import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";

test("draf privat, konflik revisi, riwayat materi dan pin instrumen sebelum terbit", async () => {
  const database = new URL(process.env.DATABASE_URL ?? "");
  assert.equal(database.hostname, "127.0.0.1");
  assert.equal(database.pathname, "/sikatri_test");

  const { prisma } = await import("../lib/prisma");
  const { bacaEditor, simpanDraf, terbitkanDraf } = await import("../lib/penerbitan-konten");
  const { daftarTesUntukPeserta } = await import("../lib/instrumen-tes");
  const { nilaiInstrumen } = await import("../lib/penilaian");

  try {
    const pengajar = await prisma.instruktur.create({
      data: { nama: "Instruktur Uji", email: randomUUID() + "@example.test", authUserId: randomUUID() },
    });
    const materi = await prisma.materi.create({ data: { judul: "Materi Awal", urutan: 1 } });
    const target = { jenis: "MATERI", targetId: materi.id } as const;
    const modul = {
      judul: "Materi Revisi", ringkasan: "", estimasiMenit: 12, aktif: true,
      kontenJson: {
        subjudul: "", tujuanPembelajaran: ["Pilih zona"], kuisCepat: [],
        bagian: [{
          judul: "Contoh baru", uraian: "Ratakan tipis.", anatomiTarget: "Pipi",
          poinPenting: [], alatBahan: [], tipsKlinis: "",
          contohGambar: { url: "/materi/before-after-bab3-final.jpg", alt: "Hasil rias pipi" },
        }],
      },
    };
    const draf = await simpanDraf(target, null, modul);
    assert.equal((await prisma.materi.findUniqueOrThrow({ where: { id: materi.id } })).judul, "Materi Awal");
    assert.deepEqual((await bacaEditor(target)).draf?.isi, modul);
    await assert.rejects(simpanDraf(target, null, modul), { status: 409 });
    const berikutnya = await simpanDraf(target, draf.revisi, modul);
    await assert.rejects(terbitkanDraf(target, draf.revisi, pengajar.id), { status: 409 });
    const terbit = await Promise.allSettled([
      terbitkanDraf(target, berikutnya.revisi, pengajar.id),
      terbitkanDraf(target, berikutnya.revisi, pengajar.id),
    ]);
    assert.equal(terbit.filter(({ status }) => status === "fulfilled").length, 1);
    assert.deepEqual((await bacaEditor(target)).riwayat.map(({ nomor }) => nomor), [2, 1]);
    assert.deepEqual((await prisma.materi.findUniqueOrThrow({ where: { id: materi.id } })).kontenJson, modul.kontenJson);
    assert.equal((await bacaEditor(target)).draf, null);

    const soal = {
      id: "warna", pertanyaan: "Pilih warna korektor", kompetensi: "Korektor",
      opsi: ["Hijau", "Jingga"], kunciIndex: 0, pembahasan: "Lihat zona.",
    };
    const bank = await prisma.tautanTes.create({ data: { jenis: "PRETEST", soalJson: [soal] } });
    const tes = { jenis: "TES", targetId: bank.id } as const;
    const baru = { judul: "Tes berikutnya", deskripsi: "", aktif: true, durasiMenit: 10 };
    await assert.rejects(simpanDraf(tes, null, { ...baru, soalJson: [{ ...soal, kunciIndex: 3 }] }), { name: "ZodError" });
    await assert.rejects(simpanDraf(tes, null, { ...baru, soalJson: [soal, soal] }), { name: "ZodError" });
    const kelas = (nama: string) => prisma.angkatan.create({ data: { nama, instrukturId: pengajar.id } });
    const lama = await kelas("Kelas lama tanpa snapshot");
    assert.equal(await prisma.instrumenTesAngkatan.count({ where: { angkatanId: lama.id } }), 0);
    const drafTes = await simpanDraf(tes, null, { ...baru, soalJson: [{ ...soal, kunciIndex: 1 }] });
    assert.deepEqual((await prisma.tautanTes.findUniqueOrThrow({ where: { id: bank.id } })).soalJson, [soal]);
    await terbitkanDraf(tes, drafTes.revisi, pengajar.id);
    const angkatanBaru = await kelas("Kelas baru");
    const akun = (angkatanId: string) => prisma.peserta.create({
      data: { angkatanId, kodePeserta: randomUUID(), kodeAksesHash: "fixture" },
    });
    const [lamaPublik] = await daftarTesUntukPeserta(lama.id, (await akun(lama.id)).id);
    const [baruPublik] = await daftarTesUntukPeserta(angkatanBaru.id, (await akun(angkatanBaru.id)).id);
    assert.equal(JSON.stringify(baruPublik).includes("kunciIndex"), false);
    const [instrumenLama, instrumenBaru] = await Promise.all(
      [lamaPublik, baruPublik].map(({ id }) => prisma.instrumenTesAngkatan.findUniqueOrThrow({ where: { id } })),
    );
    assert.equal(nilaiInstrumen("PRETEST", instrumenLama.soalJson, { warna: 0 })?.nilai, 100);
    assert.equal(nilaiInstrumen("PRETEST", instrumenBaru.soalJson, { warna: 0 })?.nilai, 0);
  } finally {
    await prisma.$disconnect();
  }
});
