import { angkatanInstruktur } from "@/lib/akses-instruktur";
import { prisma } from "@/lib/prisma";
import { nilaiPraktik, VERSI_RUBRIK_PRAKTIK, type IndikatorPraktik } from "@/lib/rubrik-praktik";

export async function simpanPenilaianPraktik(input: {
  pesertaId: string;
  instrukturId: string;
  revisi: number;
  indikator: IndikatorPraktik;
  catatan: string;
}) {
  const { pesertaId, instrukturId, revisi, indikator, catatan } = input;
  return prisma.$transaction(async (tx) => {
    const peserta = await tx.peserta.findFirst({
      where: { id: pesertaId, angkatan: angkatanInstruktur(instrukturId) },
      select: {
        penilaianPraktik: { take: 1, orderBy: { revisi: "desc" }, select: { revisi: true } },
      },
    });
    if (!peserta) return "tidak_ditemukan" as const;
    if ((peserta.penilaianPraktik[0]?.revisi ?? 0) !== revisi) return "konflik" as const;
    const hasil = await tx.penilaianPraktik.createMany({
      data: {
        pesertaId, instrukturId, revisi: revisi + 1, indikator, catatan,
        nilai: nilaiPraktik(indikator), versiRubrik: VERSI_RUBRIK_PRAKTIK,
      },
      skipDuplicates: true,
    });
    return hasil.count ? "tersimpan" as const : "konflik" as const;
  });
}
