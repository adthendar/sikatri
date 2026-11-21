import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";

test("instrumen angkatan dan pengiriman final bertahan saat soal berubah atau dikirim serentak", async () => {
  const database = new URL(process.env.DATABASE_URL ?? "");
  assert.equal(database.hostname, "127.0.0.1");
  assert.equal(database.pathname, "/sikatri_test");

  const { prisma } = await import("../lib/prisma");
  const { siapkanInstrumenAngkatan, daftarTesUntukPeserta, simpanHasilTes } =
    await import("../lib/instrumen-tes");
  const { nilaiInstrumen } = await import("../lib/penilaian");

  try {
    const pengajar = await prisma.instruktur.create({
      data: { nama: "Instruktur Uji", email: randomUUID() + "@example.test", authUserId: randomUUID() },
    });
    const buatAngkatan = (nama: string) =>
      prisma.angkatan.create({ data: { nama, instrukturId: pengajar.id } });
    const buatSoal = (kunciIndex: number) => [{
      id: "korektor",
      pertanyaan: "Zona koreksi?",
      opsi: ["Pipi", "Dahi"],
      kompetensi: "Korektor",
      kunciIndex,
    }];
    const bankSoal = await prisma.tautanTes.upsert({
      where: { jenis: "PRETEST" },
      create: { jenis: "PRETEST", judul: "Pretest", soalJson: buatSoal(0) },
      update: { aktif: true, soalJson: buatSoal(0) },
    });

    const angkatanA = await buatAngkatan("Uji versi awal");
    const awal = (await siapkanInstrumenAngkatan(prisma, angkatanA.id)).find((tes) => tes.jenis === "PRETEST");
    assert.ok(awal);
    await prisma.tautanTes.update({ where: { id: bankSoal.id }, data: { soalJson: buatSoal(1) } });
    const angkatanB = await buatAngkatan("Uji versi terbaru");
    const baru = (await siapkanInstrumenAngkatan(prisma, angkatanB.id)).find((tes) => tes.jenis === "PRETEST");
    const tesA = (await daftarTesUntukPeserta(angkatanA.id)).find((tes) => tes.jenis === "PRETEST");
    assert.ok(baru && tesA);
    assert.equal(tesA.id, awal.id);
    assert.notEqual(baru.id, awal.id);
    assert.deepEqual(awal.soalJson, buatSoal(0));
    assert.deepEqual(baru.soalJson, buatSoal(1));
    assert.equal(JSON.stringify(tesA).includes("kunciIndex"), false);

    const peserta = await prisma.peserta.create({
      data: { angkatanId: angkatanA.id, kodePeserta: randomUUID(), kodeAksesHash: "fixture" },
    });
    const kirim = (pilihan: number, pesertaId = peserta.id) => {
      const jawaban = { korektor: pilihan };
      const nilai = nilaiInstrumen("PRETEST", awal.soalJson, jawaban);
      assert.ok(nilai);
      return simpanHasilTes({
        pesertaId, jenis: "PRETEST", instrumenId: awal.id, jawaban, nilai, waktu: new Date(),
      });
    };

    const [hasil1, hasil2] = await Promise.all([kirim(0), kirim(1)]);
    assert.deepEqual(hasil1, hasil2);
    assert.deepEqual(await kirim(0), hasil1);
    assert.equal(hasil1.instrumenId, awal.id);
    assert.equal(hasil1.nilai, nilaiInstrumen("PRETEST", awal.soalJson, hasil1.jawabanJson as Record<string, number>)?.nilai);
    assert.equal(await prisma.statusTes.count({ where: { pesertaId: peserta.id } }), 1);

    const pesertaLama = await prisma.peserta.create({
      data: { angkatanId: angkatanA.id, kodePeserta: randomUUID(), kodeAksesHash: "fixture" },
    });
    const hasilLama = await prisma.statusTes.create({
      data: { pesertaId: pesertaLama.id, jenis: "PRETEST", nilai: 0 },
    });
    assert.deepEqual(await kirim(0, pesertaLama.id), hasilLama);
  } finally {
    await prisma.$disconnect();
  }
});
