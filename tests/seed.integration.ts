import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";

import { test } from "node:test";
import { promisify } from "node:util";

const exec = promisify(execFile);
const instrukturEmail = "instruktur@sikatri.id";

function pastikanDatabaseUji() {
  const url = new URL(process.env.DATABASE_URL ?? "");
  assert.equal(url.hostname, "127.0.0.1");
  assert.equal(url.pathname, "/sikatri_test");
}

function seed(...opsi: string[]) {
  return exec(process.execPath, ["--import", "tsx", "prisma/seed.ts", ...opsi], {
    env: { ...process.env, SIKATRI_ALLOW_DEMO_SEED: "true", SEED_INSTRUKTUR_PASSWORD: randomUUID() },
  });
}

test("seed konten menjaga kelas dan konten terbit, seed demo menolak database berisi angkatan", async () => {
  pastikanDatabaseUji();
  const { prisma } = await import("../lib/prisma");
  const authUserId = randomUUID();

  try {
    assert.equal(await prisma.angkatan.count(), 0, "Gunakan database uji baru.");
    await seed("--content-only");
    const instruktur = await prisma.instruktur.create({
      data: { authUserId, nama: "Instruktur Penelitian", email: instrukturEmail },
    });
    const angkatan = await prisma.angkatan.create({
      data: { nama: "Demo Sikatri", kodeUnit: "UNIT-PENELITIAN", instrukturId: instruktur.id },
    });
    const peserta = await prisma.peserta.create({
      data: { angkatanId: angkatan.id, kodePeserta: "PENELITIAN-01", kodeAksesHash: "fixture" },
    });
    const nilai = await prisma.statusTes.create({
      data: { pesertaId: peserta.id, jenis: "PRETEST", nilai: 0, selesaiAt: new Date() },
    });
    const modul = await prisma.materi.findFirstOrThrow({ where: { urutan: 1 } });
    const modulTerbit = await prisma.materi.update({
      where: { id: modul.id },
      data: { judul: "Materi terbit instruktur", aktif: false },
    });

    await seed("--content-only");
    assert.deepEqual(await prisma.materi.findUnique({ where: { id: modul.id } }), modulTerbit);
    assert.deepEqual(await prisma.statusTes.findFirst({ where: { pesertaId: peserta.id } }), nilai);
    assert.equal(await prisma.materi.count(), 3);
    assert.equal(await prisma.langkahPraktik.count(), 8);

    await assert.rejects(seed("--demo"), (error: unknown) =>
      typeof error === "object" && error !== null && "stderr" in error &&
      typeof error.stderr === "string" && error.stderr.includes("Seed demo memerlukan database tanpa angkatan.")
    );

    assert.deepEqual(await prisma.angkatan.findUnique({ where: { id: angkatan.id } }), angkatan);
    assert.equal(await prisma.peserta.count(), 1);
    assert.deepEqual(await prisma.instruktur.findUnique({ where: { id: instruktur.id } }), instruktur);

    await prisma.peserta.delete({ where: { id: peserta.id } });
    await prisma.angkatan.delete({ where: { id: angkatan.id } });
    await prisma.instruktur.delete({ where: { id: instruktur.id } });
  } finally {
    await prisma.$disconnect();

  }
});

test("seed demo membuat satu angkatan utuh dan dapat diulang setelah galat transaksi", async () => {
  pastikanDatabaseUji();
  const { prisma } = await import("../lib/prisma");


  try {
    assert.equal(await prisma.angkatan.count(), 0, "Gunakan database uji baru.");
    await prisma.$executeRaw`
      ALTER TABLE peserta ADD CONSTRAINT gagal_demo_uji CHECK (kode_peserta <> 'JBR-TK-03')
    `;
    await assert.rejects(seed("--demo"), /gagal_demo_uji/);
    assert.equal(await prisma.angkatan.count(), 0);
    assert.equal(await prisma.peserta.count(), 0);
    assert.equal(await prisma.statusTes.count(), 0);
    assert.equal(await prisma.sesiAR.count(), 0);
    await prisma.$executeRaw`ALTER TABLE peserta DROP CHECK gagal_demo_uji`;


    const hasil = await Promise.allSettled([seed("--demo"), seed("--demo")]);
    assert.equal(hasil.filter(({ status }) => status === "fulfilled").length, 1);
    assert.ok(hasil.some((hasilSeed) => hasilSeed.status === "rejected" &&
      String(hasilSeed.reason.stderr).includes("Seed demo memerlukan database tanpa angkatan.")));
    const kelas = await prisma.angkatan.findFirstOrThrow({ include: { _count: { select: { peserta: true } } } });
    assert.equal(await prisma.angkatan.count(), 1);
    assert.equal(kelas.demo, true);
    assert.equal(kelas._count.peserta, 17);
    assert.ok(await prisma.statusTes.count());
    assert.ok(await prisma.sesiAR.count());
  } finally {
    await prisma.$disconnect();

  }
});
