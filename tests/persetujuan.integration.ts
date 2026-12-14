import assert from "node:assert/strict";
import { randomInt, randomUUID } from "node:crypto";
import { test } from "node:test";
import bcrypt from "bcryptjs";
import { VERSI_PERSETUJUAN } from "../lib/persetujuan";

test("sesi mencatat aktivitas hanya setelah persetujuan aktif diberikan", async () => {
  const database = new URL(process.env.DATABASE_URL ?? "");
  const aplikasi = new URL(process.env.SIKATRI_TEST_BASE_URL ?? "");
  assert.equal(database.hostname, "127.0.0.1");
  assert.equal(database.pathname, "/sikatri_test");
  assert.equal(aplikasi.hostname, "127.0.0.1");
  assert.equal(aplikasi.protocol, "http:");
  const { prisma } = await import("../lib/prisma");

  try {
    const instruktur = await prisma.instruktur.create({
      data: { nama: "Instruktur Uji", email: randomUUID() + "@example.test", authUserId: randomUUID() },
    });
    const angkatan = await prisma.angkatan.create({
      data: { nama: "Uji persetujuan", demo: true, instrukturId: instruktur.id },
    });
    const kodeAkses = "SIK050";
    const waktuLama = new Date("2026-01-01T00:00:00.000Z");
    const peserta = await prisma.peserta.create({
      data: { angkatanId: angkatan.id, kodePeserta: randomUUID().toUpperCase(),
        kodeAksesHash: await bcrypt.hash(kodeAkses, 4), persetujuanAt: waktuLama },
    });
    const login = await fetch(new URL("/api/auth/masuk", aplikasi), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kodePeserta: peserta.kodePeserta, kodeAkses }),
    });
    assert.equal(login.status, 200, await login.clone().text());
    assert.equal((await login.json()).redirectTo, "/persetujuan");

    const ambilCookie = (response: Response) =>
      response.headers.getSetCookie().find((value) => value.startsWith("sal_sesi="))?.split(";")[0];
    const cookieLama = ambilCookie(login);
    assert.ok(cookieLama);

    function kirim(path: string, cookie: string, body: unknown) {
      return fetch(new URL(path, aplikasi), {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookie, "X-Sikatri-Peserta": peserta.id },
        body: JSON.stringify(body),
      });
    }

    const sesiId = randomUUID();
    const materi = await prisma.materi.create({ data: { urutan: randomInt(1000, 500_000_000) * 4 + 3, judul: "Materi uji persetujuan" } });
    const logAR = { action: "mulai", idLokal: sesiId };
    for (const [path, body] of [
      ["/api/ar/sesi", logAR],
      ["/api/progres/materi", { materiId: materi.id }],
      ["/api/progres/langkah", { langkahId: randomUUID() }],
      ["/api/progres/tes", { jenis: "PRETEST" }],
    ] as const) assert.equal((await kirim(path, cookieLama, body)).status, 403);
    assert.equal(await prisma.sesiAR.count({ where: { pesertaId: peserta.id } }), 0);

    const persetujuan = "/api/auth/persetujuan";
    assert.equal((await kirim(persetujuan, cookieLama, { setuju: false, versi: VERSI_PERSETUJUAN })).status, 400);
    assert.equal((await kirim(persetujuan, cookieLama, { setuju: true, versi: "lama" })).status, 409);
    assert.equal(await prisma.persetujuanPeserta.count({ where: { pesertaId: peserta.id } }), 0);

    const setujui = () => kirim(persetujuan, cookieLama, { setuju: true, versi: VERSI_PERSETUJUAN });
    const [pertama, kedua] = await Promise.all([setujui(), setujui()]);
    assert.equal(pertama.status, 200, await pertama.clone().text());
    assert.equal(kedua.status, 200, await kedua.clone().text());
    assert.deepEqual(await pertama.json(), await kedua.json());

    const riwayat = await prisma.persetujuanPeserta.findMany({ where: { pesertaId: peserta.id } });
    assert.equal(riwayat.length, 2);
    assert.deepEqual(riwayat.find(({ versi }) => versi === "lama-tanpa-versi")?.waktu, waktuLama);
    assert.ok(riwayat.some(({ versi, waktu }) => versi === VERSI_PERSETUJUAN && waktu > waktuLama));
    assert.equal((await kirim("/api/ar/sesi", cookieLama, logAR)).status, 403);
    const cookieBaru = ambilCookie(pertama);
    assert.ok(cookieBaru);
    assert.equal((await kirim("/api/ar/sesi", cookieBaru, logAR)).status, 200);
    assert.equal(await prisma.sesiAR.count({ where: { pesertaId: peserta.id } }), 1);
  } finally {
    await prisma.$disconnect();
  }
});
