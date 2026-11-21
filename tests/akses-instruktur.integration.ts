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
    const buatKelas = (instrukturId: string, demo = false) =>
      prisma.angkatan.create({ data: { nama, instrukturId, demo } });
    const [kelasA, kelasB, kelasDemo] = await Promise.all([
      buatKelas(a.id), buatKelas(b.id), buatKelas(a.id, true),
    ]);
    const buatPeserta = (angkatanId: string) => prisma.peserta.create({
      data: { angkatanId, kodePeserta: randomUUID(), kodeAksesHash: "fixture" },
    });
    const [pesertaA, pesertaB] = await Promise.all([
      buatPeserta(kelasA.id), buatPeserta(kelasB.id), buatPeserta(kelasDemo.id),
    ]);

    async function kodeRekap(instrukturId: string, angkatanId?: string) {
      const rows = await rekapInstruktur<{ kode_peserta: string }>(instrukturId, { angkatanId });
      return rows.map(({ kode_peserta }) => kode_peserta).sort();
    }

    assert.deepEqual(await kodeRekap(a.id), [pesertaA.kodePeserta]);
    assert.deepEqual(await kodeRekap(a.id, kelasB.id), []);
    assert.deepEqual(await kodeRekap(a.id, kelasDemo.id), []);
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
