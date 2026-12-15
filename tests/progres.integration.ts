import assert from "node:assert/strict";
import { randomInt, randomUUID } from "node:crypto";
import { test } from "node:test";
import bcrypt from "bcryptjs";
import { VERSI_PERSETUJUAN } from "../lib/persetujuan";

test("API menolak penyelesaian modul kosong dan mengabaikan pengiriman ulang progres", async () => {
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
      data: { nama: "Uji progres", instrukturId: instruktur.id },
    });
    const kodeAkses = "S4KTR1";
    const peserta = await prisma.peserta.create({
      data: { angkatanId: angkatan.id, kodePeserta: randomUUID().toUpperCase(),
        kodeAksesHash: await bcrypt.hash(kodeAkses, 4), persetujuanAt: new Date(), persetujuanVersi: VERSI_PERSETUJUAN },
    });
    const urutanUji = randomInt(1000, 500_000_000) * 4;
    const materi = await prisma.materi.create({
      data: { urutan: urutanUji, judul: "Materi uji", kontenJson: {
        bagian: [{ judul: "Korektor", uraian: "Baurkan tipis pada area kemerahan." }],
      } },
    });
    const materiKosong = await prisma.materi.create({
      data: { urutan: urutanUji + 1, judul: "Modul uji tanpa isi", kontenJson: {
        bagian: [{ judul: " ", uraian: " " }],
        kuisCepat: [{ tanya: "Warna korektor", opsi: [], kunciIndex: 0 }],
      } },
    });
    const materiTanpaJson = await prisma.materi.create({
      data: { urutan: urutanUji + 2, judul: "Modul uji lama" },
    });
    const langkah = await prisma.langkahPraktik.create({
      data: { urutan: urutanUji, judul: "Langkah uji", isi: "Uji perubahan progres" },
    });

    const login = await fetch(new URL("/api/auth/masuk", aplikasi), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kodePeserta: peserta.kodePeserta, kodeAkses }),
    });
    assert.equal(login.status, 200, await login.clone().text());
    const cookie = login.headers.getSetCookie().find((value) => value.startsWith("sal_sesi="))?.split(";")[0];
    assert.ok(cookie);

    async function kirim(path: string, body: unknown, id = randomUUID(), method = "POST", status = 200) {
      const response = await fetch(new URL(path, aplikasi), {
        method,
        headers: { "Content-Type": "application/json", Cookie: cookie!,
          "X-Sikatri-Peserta": peserta.id, "X-Sikatri-Permintaan": id },
        body: JSON.stringify(body),
      });
      assert.equal(response.status, status, await response.clone().text());
      if (status === 403) assert.equal((await response.json()).code, "PENGUKURAN_AWAL_BELUM_SELESAI");
    }

    await prisma.statusTes.createMany({ data: [
      { pesertaId: peserta.id, jenis: "ANGKET_LITERASI_DIGITAL", selesaiAt: new Date() },
      { pesertaId: peserta.id, jenis: "ANGKET_EFIKASI_DIRI", selesaiAt: new Date() },
      { pesertaId: peserta.id, jenis: "PRETEST" },
    ] });
    await kirim("/api/ar/sesi", { action: "mulai" }, randomUUID(), "POST", 403);
    await kirim("/api/progres/materi", { materiId: materi.id }, randomUUID(), "POST", 403);
    await kirim("/api/progres/langkah", { langkahId: langkah.id }, randomUUID(), "POST", 403);
    assert.equal(await prisma.sesiAR.count({ where: { pesertaId: peserta.id } }), 0);
    for (const path of ["/ar", "/materi", "/materi/" + materi.id, "/praktik"]) {
      const response: Response = await fetch(new URL(path, aplikasi), { headers: { Cookie: cookie } });
      assert.equal(new URL(response.url).pathname, "/beranda");
    }
    await prisma.statusTes.updateMany({
      where: { pesertaId: peserta.id, jenis: "PRETEST" }, data: { selesaiAt: new Date() },
    });

    await kirim("/api/progres/materi", { materiId: materiKosong.id, selesai: true }, randomUUID(), "POST", 422);
    await kirim("/api/progres/materi", { materiId: materiKosong.id, skorKuis: 0 }, randomUUID(), "POST", 422);
    await kirim("/api/progres/materi", { materiId: materiTanpaJson.id, selesai: true }, randomUUID(), "POST", 422);
    assert.equal(await prisma.progresMateri.count({ where: { pesertaId: peserta.id } }), 0);
    const konten = await fetch(new URL("/api/konten", aplikasi), {
      headers: { Cookie: cookie, "X-Sikatri-Peserta": peserta.id },
    });
    assert.equal(konten.status, 200);
    const { materiTersedia } = await konten.json();
    assert.ok(materiTersedia.includes(materi.id));
    assert.ok(!materiTersedia.includes(materiKosong.id));
    assert.ok(!materiTersedia.includes(materiTanpaJson.id));
    const halamanKosong = await fetch(new URL("/materi/" + materiKosong.id, aplikasi), { headers: { Cookie: cookie } });
    assert.equal(halamanKosong.status, 200);
    const html = await halamanKosong.text();
    assert.match(html, /Isi modul sedang disiapkan/);
    assert.doesNotMatch(html, /Tandai Modul Selesai|Uji Pemahaman Modul|Lihat hasil jadi di wajahmu/);

    const idMateri = randomUUID();
    await Promise.all([
      kirim("/api/progres/materi", { materiId: materi.id }, idMateri),
      kirim("/api/progres/materi", { materiId: materi.id }, idMateri),
    ]);
    await kirim("/api/progres/materi", { materiId: materi.id, selesai: true });
    const progresMateri = await prisma.progresMateri.findFirstOrThrow({ where: { pesertaId: peserta.id } });
    assert.equal(progresMateri.jumlahBuka, 1);
    assert.equal(progresMateri.selesai, true);

    const idCentang = randomUUID();
    await kirim("/api/progres/langkah", { langkahId: langkah.id, selesai: true }, idCentang);
    await kirim("/api/progres/langkah", { langkahId: langkah.id, selesai: false });
    await kirim("/api/progres/langkah", { langkahId: langkah.id, selesai: true }, idCentang);
    assert.equal(await prisma.progresLangkah.count({ where: { pesertaId: peserta.id } }), 0);

    const sesiId = randomUUID();
    await Promise.all([
      kirim("/api/ar/sesi", { action: "mulai", idLokal: sesiId }),
      kirim("/api/ar/sesi", { action: "mulai", idLokal: sesiId }),
    ]);
    const koreksi = ["TAMBAH_TITIK_MANUAL", "GESER_TITIK", "HAPUS_TITIK", "SCAN_ULANG"];
    // Event berkoordinat dibuang (tidak disimpan), tanpa menahan event valid lain di batch yang sama.
    const tolak = await fetch(new URL("/api/ar/sesi", aplikasi), {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie,
        "X-Sikatri-Peserta": peserta.id, "X-Sikatri-Permintaan": randomUUID() },
      body: JSON.stringify({ action: "event", sesiId, events: [
        { tipe: "GESER_TITIK", data: { sumber: "manual", x: 0.2 } },
      ] }),
    });
    assert.equal(tolak.status, 200);
    assert.equal((await tolak.json()).count, 0);
    await kirim("/api/ar/sesi", { action: "event", sesiId, events: koreksi.map((tipe) => ({
      tipe, data: tipe === "SCAN_ULANG" ? null : { sumber: "manual" },
    })) });
    const foto = { tipe: "AMBIL_FOTO", idLokal: randomUUID() };
    const batch = { action: "event", sesiId, events: [foto] };
    await Promise.all([kirim("/api/ar/sesi", batch), kirim("/api/ar/sesi", batch)]);
    const sesiAktif = await prisma.sesiAR.findUniqueOrThrow({ where: { id: sesiId } });
    assert.equal(sesiAktif.jumlahFoto, 1);
    const tutup = { sesiId, durasiDetik: 10, jumlahFoto: 1, events: [foto] };
    await Promise.all([
      kirim("/api/ar/sesi", tutup, randomUUID(), "PATCH"),
      kirim("/api/ar/sesi", tutup, randomUUID(), "PATCH"),
    ]);
    const event = await prisma.eventAR.findMany({ where: { sesiId }, select: { tipe: true } });
    assert.deepEqual(event.map(({ tipe }) => tipe).sort(), ["AMBIL_FOTO", "MULAI", "SELESAI", ...koreksi].sort());
    assert.equal(await prisma.sesiAR.count({ where: { pesertaId: peserta.id } }), 1);

    // Sesi offline yang disinkronkan belakangan memakai waktu mulai dan selesai asli dari perangkat.
    const sesiOffline = randomUUID();
    const mulaiOffline = new Date(Date.now() - 2 * 60 * 60 * 1000);
    const eventOffline = new Date(+mulaiOffline + 30_000).toISOString();
    await kirim("/api/ar/sesi", { action: "mulai", idLokal: sesiOffline, mulaiAt: mulaiOffline.toISOString() });
    await kirim("/api/ar/sesi", { sesiId: sesiOffline, durasiDetik: 60, events: [
      { tipe: "GESER_TITIK", waktu: eventOffline, data: { sumber: "auto" } },
    ] }, randomUUID(), "PATCH");
    const tersimpan = await prisma.sesiAR.findUniqueOrThrow({
      where: { id: sesiOffline }, include: { event: { orderBy: { waktu: "asc" } } },
    });
    assert.equal(+tersimpan.mulaiAt, +mulaiOffline);
    assert.equal(+tersimpan.selesaiAt!, +mulaiOffline + 60_000);
    assert.deepEqual(tersimpan.event.map(({ tipe }) => tipe), ["MULAI", "GESER_TITIK", "SELESAI"]);

    // Jam perangkat di masa depan tidak diterima: server memakai waktunya sendiri.
    const sesiMasaDepan = randomUUID();
    const sebelum = Date.now();
    await kirim("/api/ar/sesi", { action: "mulai", idLokal: sesiMasaDepan,
      mulaiAt: new Date(sebelum + 24 * 60 * 60 * 1000).toISOString() });
    const masaDepan = await prisma.sesiAR.findUniqueOrThrow({ where: { id: sesiMasaDepan } });
    assert.ok(+masaDepan.mulaiAt <= Date.now() && +masaDepan.mulaiAt >= sebelum - 1000);
  } finally {
    await prisma.$disconnect();
  }
});
