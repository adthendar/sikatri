import { randomUUID } from "node:crypto";
import { JenisTes, Prisma, type JenisKontenEditor } from "@prisma/client";
import { angketSchema, materiEditorSchema, tesPilihanSchema } from "@/lib/editor-konten";
import { prisma } from "@/lib/prisma";

type Target = { jenis: JenisKontenEditor; targetId: string };
type BasisData = Prisma.TransactionClient;

export class GalatEditor extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function bacaKonten(db: BasisData, target: Target) {
  const { jenis, targetId: id } = target;
  if (jenis === "MATERI") {
    const materi = await db.materi.findUnique({
      where: { id },
      select: { id: true, urutan: true, judul: true, ringkasan: true, estimasiMenit: true, aktif: true, kontenJson: true, geniallyUrl: true },
    });
    if (materi) return { jenis, data: materi };
  } else {
    const tes = await db.tautanTes.findUnique({
      where: { id },
      select: { id: true, jenis: true, judul: true, deskripsi: true, durasiMenit: true, aktif: true, soalJson: true, url: true },
    });
    if (tes) return { jenis, data: tes };
  }
  throw new GalatEditor("Konten tidak ditemukan.", 404);
}

function instrumenPilihanGanda(jenis: JenisTes) {
  return jenis === JenisTes.PRETEST || jenis === JenisTes.POSTTEST;
}

function validasiIsi(konten: Awaited<ReturnType<typeof bacaKonten>>, isi: unknown) {
  if (konten.jenis === "MATERI") return materiEditorSchema.parse(isi);
  return instrumenPilihanGanda(konten.data.jenis) ? tesPilihanSchema.parse(isi) : angketSchema.parse(isi);
}

export async function bacaEditor(target: Target) {
  return prisma.$transaction(async (tx) => {
    const konten = await bacaKonten(tx, target);
    const draf = await tx.drafKonten.findUnique({ where: { jenis_targetId: target } });
    const riwayat = await tx.versiKonten.findMany({
      where: target,
      orderBy: { nomor: "desc" },
      take: 12,
      select: { nomor: true, diterbitkanAt: true },
    });
    return { konten, draf, riwayat, versi: riwayat[0]?.nomor ?? 1 };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
}

export async function simpanDraf(target: Target, revisi: string | null, isi: unknown) {
  const konten = await bacaKonten(prisma, target);
  const data = validasiIsi(konten, isi);
  const tokenBaru = randomUUID();
  const perintah = { isi: data, revisi: tokenBaru };
  const hasil = revisi
    ? await prisma.drafKonten.updateMany({ where: { ...target, revisi }, data: perintah })
    : await prisma.drafKonten.createMany({ data: { ...target, ...perintah }, skipDuplicates: true });
  if (hasil.count !== 1) throw new GalatEditor("Draf sudah berubah. Muat ulang sebelum menyimpan.", 409);
  return { revisi: tokenBaru, isi: data };
}

export async function terbitkanDraf(target: Target, revisi: string, instrukturId: string) {
  return prisma.$transaction(async (tx) => {
    const draf = await tx.drafKonten.findUnique({ where: { jenis_targetId: target } });
    if (draf?.revisi !== revisi) throw new GalatEditor("Draf sudah berubah. Muat ulang sebelum menerbitkan.", 409);

    // Serializes with cohort creation before reading or replacing the question bank.
    if (target.jenis === "TES") await tx.$executeRaw`LOCK TABLE angkatan IN SHARE ROW EXCLUSIVE MODE`;

    const konten = await bacaKonten(tx, target);
    const isi = validasiIsi(konten, draf.isi);
    const hapus = await tx.drafKonten.deleteMany({ where: { ...target, revisi } });
    if (hapus.count !== 1) throw new GalatEditor("Draf sudah berubah. Muat ulang sebelum menerbitkan.", 409);

    const lama = await tx.versiKonten.findFirst({ where: target, orderBy: { nomor: "desc" } });
    if (!lama) {
      await tx.versiKonten.create({ data: { ...target, nomor: 1, isi: konten.data } });
    }

    const nomor = (lama?.nomor ?? 1) + 1;
    if (konten.jenis === "MATERI") {
      const materi = materiEditorSchema.parse(isi);
      await tx.materi.update({ where: { id: target.targetId }, data: { ...materi, geniallyUrl: "" } });
    } else {
      const { jenis, judul, deskripsi, durasiMenit, aktif, soalJson, url } = konten.data;
      if (aktif) {
        const angkatanLama = await tx.angkatan.findMany({
          where: { instrumenTes: { none: { jenis } } },
          select: { id: true },
        });
        await tx.instrumenTesAngkatan.createMany({
          data: angkatanLama.map(({ id }) => ({
            angkatanId: id, jenis, judul, deskripsi, durasiMenit, url, soalJson: soalJson ?? Prisma.DbNull,
          })),
          skipDuplicates: true,
        });
      }
      const tes = instrumenPilihanGanda(jenis) ? tesPilihanSchema.parse(isi) : angketSchema.parse(isi);
      await tx.tautanTes.update({ where: { id: target.targetId }, data: { ...tes, url: "" } });
    }
    return tx.versiKonten.create({
      data: { ...target, nomor, isi, penerbitId: instrukturId },
      select: { nomor: true, diterbitkanAt: true },
    });
  });
}
