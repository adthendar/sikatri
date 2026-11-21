import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";

test("koreksi nilai mencatat hasil awal dan menolak pengajar luar serta revisi lama", async () => {
  const database = new URL(process.env.DATABASE_URL ?? "");
  assert.equal(database.hostname, "127.0.0.1");
  assert.equal(database.pathname, "/sikatri_test");

  const { prisma } = await import("../lib/prisma");
  const { koreksiNilaiTes } = await import("../lib/koreksi-nilai");
  const { rekapInstruktur } = await import("../lib/akses-instruktur");
  try {
    const buatPengajar = (nama: string) => prisma.instruktur.create({
      data: { nama, email: randomUUID() + "@example.test", authUserId: randomUUID() },
    });
    const [pemilik, pengajar] = await Promise.all([buatPengajar("Pemilik"), buatPengajar("Pengajar")]);
    const angkatan = await prisma.angkatan.create({
      data: { nama: "Kelas koreksi", instrukturId: pemilik.id },
    });
    const peserta = await prisma.peserta.create({
      data: { angkatanId: angkatan.id, kodePeserta: randomUUID(), kodeAksesHash: "fixture" },
    });
    const hasilAwal = await prisma.statusTes.create({
      data: { pesertaId: peserta.id, jenis: "PRETEST", nilai: 50, benar: 1, totalSoal: 2,
        jawabanJson: { a: 0, b: 1 }, selesaiAt: new Date() },
    });
    const input = { pesertaId: peserta.id, jenis: "PRETEST" as const, revisi: 0,
      nilai: 80, alasan: "Penyesuaian administrasi tes." };

    assert.equal((await koreksiNilaiTes({ ...input, instrukturId: pengajar.id })).jenis, "tidak_ditemukan");
    await prisma.pengajarAngkatan.create({
      data: { angkatanId: angkatan.id, instrukturId: pengajar.id },
    });
    const hasil = await Promise.all([
      koreksiNilaiTes({ ...input, instrukturId: pemilik.id }),
      koreksiNilaiTes({ ...input, instrukturId: pengajar.id, nilai: 85 }),
    ]);
    assert.deepEqual(hasil.map(({ jenis }) => jenis).sort(), ["konflik", "tersimpan"]);

    const status = await prisma.statusTes.findUniqueOrThrow({
      where: { pesertaId_jenis: { pesertaId: peserta.id, jenis: "PRETEST" } },
      include: { koreksi: true },
    });
    assert.equal(status.revisiNilai, 1);
    assert.equal(status.koreksi.length, 1);
    assert.equal(status.koreksi[0].nilaiSebelum, hasilAwal.nilai);
    assert.equal(status.koreksi[0].nilaiSesudah, status.nilai);
    assert.equal(status.koreksi[0].alasan, input.alasan);
    assert.deepEqual(status.jawabanJson, hasilAwal.jawabanJson);
    assert.equal(status.benar, hasilAwal.benar);
    assert.deepEqual(status.selesaiAt, hasilAwal.selesaiAt);

    assert.equal((await koreksiNilaiTes({ ...input, instrukturId: pemilik.id, revisi: 1, nilai: 90 })).jenis,
      "tersimpan");
    const [rekap] = await rekapInstruktur<{ nilai_pretest: number }>(pengajar.id, { angkatanId: angkatan.id });
    assert.equal(rekap.nilai_pretest, 90);
    const riwayat = await prisma.koreksiNilaiTes.findMany({
      where: { pesertaId: peserta.id }, orderBy: { revisi: "asc" },
    });
    assert.deepEqual(riwayat.map(({ nilaiSebelum, nilaiSesudah }) => [nilaiSebelum, nilaiSesudah]),
      [[50, status.nilai], [status.nilai, 90]]);
  } finally {
    await prisma.$disconnect();
  }
});
