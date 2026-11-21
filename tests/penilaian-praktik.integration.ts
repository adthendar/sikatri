import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";

test("nilai observasi praktik menjaga nol, akses kelas, riwayat, dan nilai teori", async () => {
  const database = new URL(process.env.DATABASE_URL ?? "");
  assert.equal(database.hostname, "127.0.0.1");
  assert.equal(database.pathname, "/sikatri_test");

  const { prisma } = await import("../lib/prisma");
  const { simpanPenilaianPraktik } = await import("../lib/penilaian-praktik");
  const { rekapInstruktur } = await import("../lib/akses-instruktur");
  const { indikatorPraktikSchema, nilaiPraktik } = await import("../lib/rubrik-praktik");

  try {
    const nol = { persiapan: 0, pemetaan: 0, korektor: 0, foundation: 0, dimensi: 0, evaluasi: 0 };
    const skor = { persiapan: 3, pemetaan: 2, korektor: 2, foundation: 3, dimensi: 2, evaluasi: 2 };
    assert.equal(indikatorPraktikSchema.safeParse({ ...skor, evaluasi: undefined }).success, false);
    assert.equal(indikatorPraktikSchema.safeParse({ ...skor, evaluasi: 4 }).success, false);
    assert.equal(nilaiPraktik(skor), 78);

    const buatInstruktur = () => prisma.instruktur.create({
      data: { nama: "Instruktur Uji", email: randomUUID() + "@example.test", authUserId: randomUUID() },
    });
    const [pemilik, luar] = await Promise.all([buatInstruktur(), buatInstruktur()]);
    const kelas = await prisma.angkatan.create({
      data: { nama: "Kelas praktik", instrukturId: pemilik.id },
    });
    const peserta = await prisma.peserta.create({
      data: { angkatanId: kelas.id, kodePeserta: randomUUID(), kodeAksesHash: "fixture" },
    });
    await prisma.statusTes.create({
      data: { pesertaId: peserta.id, jenis: "POSTTEST", nilai: 80, selesaiAt: new Date() },
    });
    const rekap = async () => (await rekapInstruktur<{
      nilai_praktik: number | null; nilai_posttest: number; versi_rubrik_praktik: string | null;
    }>(pemilik.id, { angkatanId: kelas.id }))[0];

    assert.equal((await rekap()).nilai_praktik, null);
    const input = { pesertaId: peserta.id, revisi: 0, indikator: nol, catatan: "Perlu demonstrasi ulang." };
    assert.equal(await simpanPenilaianPraktik({ ...input, instrukturId: luar.id }), "tidak_ditemukan");
    const simpan = () => simpanPenilaianPraktik({ ...input, instrukturId: pemilik.id });
    assert.deepEqual((await Promise.all([simpan(), simpan()])).sort(), ["konflik", "tersimpan"]);
    assert.equal((await rekap()).nilai_praktik, 0);
    assert.equal(await simpanPenilaianPraktik({
      ...input, revisi: 1, indikator: skor, instrukturId: pemilik.id, catatan: "Latih baur tepi korektor.",
    }), "tersimpan");

    const hasil = await rekap();
    assert.equal(hasil.nilai_praktik, 78);
    assert.equal(hasil.nilai_posttest, 80);
    assert.equal(hasil.versi_rubrik_praktik, "sikatri-praktik-v1");
    const riwayat = await prisma.penilaianPraktik.findMany({
      where: { pesertaId: peserta.id }, orderBy: { revisi: "asc" },
    });
    assert.deepEqual(riwayat.map(({ nilai, catatan }) => [nilai, catatan]), [
      [0, "Perlu demonstrasi ulang."], [78, "Latih baur tepi korektor."],
    ]);
  } finally {
    await prisma.$disconnect();
  }
});
