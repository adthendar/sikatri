import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";

test("rekap penelitian dan peserta mengikuti penugasan instruktur", async () => {
  const database = new URL(process.env.DATABASE_URL ?? "");
  assert.equal(database.hostname, "127.0.0.1");
  assert.equal(database.pathname, "/sikatri_test");

  const { prisma } = await import("../lib/prisma");
  const { angkatanInstruktur, pesertaPenelitianInstruktur, rekapInstruktur } =
    await import("../lib/akses-instruktur");

  try {
    const buatPengajar = (nama: string) =>
      prisma.instruktur.create({
        data: { nama, email: randomUUID() + "@example.test", authUserId: randomUUID() },
      });
    const [a, b] = await Promise.all([buatPengajar("Pengajar A"), buatPengajar("Pengajar B")]);
    const nama = "Nama Angkatan Sama";
    const buatKelas = (instrukturId: string, jenisAngkatan: "DEMO" | "UJI_COBA" | "PENELITIAN" = "PENELITIAN") =>
      prisma.angkatan.create({ data: { nama, instrukturId, jenisAngkatan, demo: jenisAngkatan === "DEMO" } });
    const [kelasA, kelasB, kelasDemo, uji] = await Promise.all([
      buatKelas(a.id), buatKelas(b.id), buatKelas(a.id, "DEMO"), buatKelas(a.id, "UJI_COBA"),
    ]);
    const buatPeserta = (angkatanId: string) => prisma.peserta.create({
      data: { angkatanId, kodePeserta: randomUUID(), kodeAksesHash: "fixture" },
    });
    const [pesertaA, pesertaB] = await Promise.all([
      buatPeserta(kelasA.id), buatPeserta(kelasB.id), buatPeserta(kelasDemo.id),
    ]);

    const pesertaUji = await buatPeserta(uji.id);
    const { eksporButir, dataTambahan } = await import("../lib/ekspor-penelitian");
    const waktu = (detik: number) => new Date(Date.parse("2026-12-14T01:00:00Z") + detik * 1000);
    const tes = await prisma.instrumenTesAngkatan.create({ data: {
      angkatanId: uji.id, jenis: "PRETEST", judul: "Uji", deskripsi: "", durasiMenit: 10, url: "",
      soalJson: [{ id: "soal-uji", pertanyaan: "?", kompetensi: "Color Corrector", opsi: ["A", "B"], kunciIndex: 1 }],
    } });
    await prisma.statusTes.create({ data: {
      pesertaId: pesertaUji.id, jenis: "PRETEST", instrumenId: tes.id, jawabanJson: { "soal-uji": 1 },
      dibukaAt: waktu(-60), selesaiAt: waktu(0),
    } });
    assert.equal(await eksporButir(a.id, kelasDemo.id), undefined);
    assert.equal(await eksporButir(b.id, uji.id), undefined);
    assert.deepEqual(await eksporButir(a.id, uji.id), [{
      kode_peserta: pesertaUji.kodePeserta, jenis_instrumen: "PRETEST", id_butir: "soal-uji",
      kompetensi_atau_dimensi: "Color Corrector", jawaban: 1, benar: 1, instrumen_id: tes.id,
    }]);
    await prisma.angkatan.update({ where: { id: kelasA.id }, data: {
      jadwalKelas: [{ hari: 1, mulai: "08:00", selesai: "08:30" }],
    } });
    const pesertaId = pesertaA.id;
    const salinan = await prisma.instrumenTesAngkatan.create({ data: {
      angkatanId: kelasA.id, jenis: "PRETEST", judul: "Penelitian", deskripsi: "", durasiMenit: 10, url: "",
      soalJson: [
        { id: "a", pertanyaan: "?", kompetensi: "Color Corrector", opsi: ["A", "B"], kunciIndex: 0 },
        { id: "b", pertanyaan: "?", kompetensi: "Teknik Foundation", opsi: ["A", "B"], kunciIndex: 1 },
      ],
    } });
    const angket = await prisma.instrumenTesAngkatan.create({ data: {
      angkatanId: kelasA.id, jenis: "ANGKET_LITERASI_DIGITAL", judul: "Angket", deskripsi: "", durasiMenit: 5, url: "",
      soalJson: [6, 5, 4, 3, 2, 1].map(i => ({ id: "ld-" + i, dimensi: "Dimensi", pernyataan: "Pernyataan" })),
    } });
    await prisma.statusTes.create({ data: {
      pesertaId, jenis: "ANGKET_LITERASI_DIGITAL", dibukaAt: waktu(-180), selesaiAt: waktu(-120),
      instrumenId: angket.id, jawabanJson: { "ld-1": 1, "ld-2": 2, "ld-3": 3, "ld-4": 4, "ld-5": 5, "ld-6": 5 },
    } });
    await prisma.statusTes.create({ data: {
      pesertaId, jenis: "PRETEST", dibukaAt: waktu(-60), selesaiAt: waktu(0),
      instrumenId: salinan.id, jawabanJson: { a: 0, b: 0 },
    } });
    await prisma.sesiAR.createMany({ data: [
      { pesertaId, mulaiAt: waktu(-1), durasiDetik: 30 },
      { pesertaId, mulaiAt: waktu(2000), durasiDetik: 600 },
    ] });
    await prisma.sesiAR.create({ data: {
      pesertaId, mulaiAt: waktu(0), durasiDetik: 1900,
      event: { create: [
        { waktu: waktu(0), tipe: "MULAI" },
        { waktu: waktu(1800), tipe: "WAJAH_HILANG" },
        { waktu: waktu(1810), tipe: "GESER_TITIK" },
      ] },
    } });
    const detail = async () => (await dataTambahan(a.id, [pesertaA.kodePeserta], waktu(3000))).get(pesertaA.kodePeserta)!;
    const sebelum = await detail();
    assert.equal(sebelum.jendela_akhir, waktu(3000).toISOString());
    assert.equal(sebelum.detik_ar_jendela, 2500);
    assert.equal(sebelum.benar_pretest, 1);
    assert.equal(sebelum.pre_benar_color_corrector, 1);
    assert.equal(sebelum.pre_benar_teknik_foundation, 0);
    assert.equal(sebelum.ld_1, 1);
    assert.equal(sebelum.ld_6, 5);
    assert.equal(sebelum.rata_literasi_digital, "3.33");
    const baris = await eksporButir(a.id, kelasA.id);
    assert.equal(baris?.length, 8);
    assert.equal(baris?.find(b => b.id_butir === "ld-1")?.benar, null);
    await prisma.statusTes.create({ data: { pesertaId, jenis: "POSTTEST", dibukaAt: waktu(2100) } });
    const hasil = await detail();
    assert.equal(hasil.detik_ar_jendela, 2000);
    assert.equal(hasil.detik_ar_dalam_kelas, 1900);
    assert.equal(hasil.detik_ar_luar_kelas, 100);
    assert.equal(hasil.jumlah_sesi_ar_jendela, 2);
    assert.equal(hasil.detik_ar_aktif_jendela, 130);
    assert.equal(hasil.jumlah_wajah_hilang_jendela, 1);
    assert.equal(hasil.jumlah_geser_titik, 1);

    async function kodeRekap(instrukturId: string, angkatanId?: string) {
      const rows = await rekapInstruktur<{ kode_peserta: string }>(instrukturId, { angkatanId });
      return rows.map(({ kode_peserta }) => kode_peserta).sort();
    }

    assert.deepEqual(await kodeRekap(a.id), [pesertaA.kodePeserta]);
    assert.deepEqual(await kodeRekap(a.id, kelasB.id), []);
    assert.deepEqual(await kodeRekap(a.id, kelasDemo.id), []);
    assert.deepEqual(await kodeRekap(a.id, uji.id), []);
    assert.equal(await prisma.peserta.findFirst({
      where: { id: pesertaA.id, angkatan: angkatanInstruktur(b.id) },
    }), null);

    const tugas = { angkatanId: kelasA.id, instrukturId: b.id };
    await prisma.pengajarAngkatan.create({ data: tugas });
    assert.deepEqual(await kodeRekap(b.id), [pesertaA.kodePeserta, pesertaB.kodePeserta].sort());
    assert.deepEqual(await kodeRekap(b.id, kelasA.id), [pesertaA.kodePeserta]);
    assert.equal(await prisma.peserta.count({ where: pesertaPenelitianInstruktur(b.id) }), 2);

    await prisma.pengajarAngkatan.deleteMany({ where: tugas });
    assert.deepEqual(await kodeRekap(b.id), [pesertaB.kodePeserta]);
  } finally {
    await prisma.$disconnect();
  }
});
