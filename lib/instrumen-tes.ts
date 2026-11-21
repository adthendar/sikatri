import { Prisma, type JenisTes } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { soalUntukPeserta, tesSatuPengiriman } from "@/lib/penilaian";

export async function siapkanInstrumenAngkatan(db: Prisma.TransactionClient, angkatanId: string) {
  const [tersimpan, tersedia] = await Promise.all([
    db.instrumenTesAngkatan.findMany({ where: { angkatanId } }),
    db.tautanTes.findMany({ where: { aktif: true } }),
  ]);

  const jenisTersimpan = new Set(tersimpan.map(({ jenis }) => jenis));
  const instrumenBaru = tersedia.filter(({ jenis }) => !jenisTersimpan.has(jenis));
  if (instrumenBaru.length === 0) return tersimpan;

  await db.instrumenTesAngkatan.createMany({
    data: instrumenBaru.map(({ jenis, judul, deskripsi, durasiMenit, url, soalJson }) => ({
      angkatanId,
      jenis,
      judul,
      deskripsi,
      durasiMenit,
      url,
      soalJson: soalJson ?? Prisma.DbNull,
    })),
    skipDuplicates: true,
  });

  return db.instrumenTesAngkatan.findMany({ where: { angkatanId } });
}

export async function daftarTesUntukPeserta(angkatanId: string) {
  const instrumen = await siapkanInstrumenAngkatan(prisma, angkatanId);
  return instrumen.map(({ id, jenis, judul, deskripsi, durasiMenit, soalJson }) => ({
    id,
    jenis,
    judul,
    deskripsi,
    durasiMenit,
    aktif: true,
    soalJson: soalUntukPeserta(jenis, soalJson),
  }));
}

export async function simpanHasilTes(input: {
  pesertaId: string;
  jenis: JenisTes;
  instrumenId: string;
  jawaban: Record<string, number>;
  nilai: { nilai: number; benar: number | null; totalSoal: number };
  waktu: Date;
}) {
  const { pesertaId, jenis, instrumenId, jawaban, nilai, waktu } = input;
  const kunci = { pesertaId, jenis };

  return prisma.$transaction(async (tx) => {
    await tx.statusTes.createMany({ data: { ...kunci, dibukaAt: waktu }, skipDuplicates: true });
    await tx.statusTes.updateMany({
      where: { ...kunci, ...(tesSatuPengiriman(jenis) ? { selesaiAt: null, nilai: null } : {}) },
      data: { ...nilai, selesaiAt: waktu, jawabanJson: jawaban, instrumenId },
    });
    return tx.statusTes.findUniqueOrThrow({ where: { pesertaId_jenis: kunci } });
  });
}
