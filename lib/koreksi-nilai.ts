import { angkatanInstruktur } from "@/lib/akses-instruktur";
import { prisma } from "@/lib/prisma";

export const pilihRiwayatKoreksi = {
  revisi: true,
  nilaiSebelum: true,
  nilaiSesudah: true,
  alasan: true,
  dibuatAt: true,
  instruktur: { select: { nama: true } },
} as const;

export async function koreksiNilaiTes(input: {
  instrukturId: string;
  pesertaId: string;
  jenis: "PRETEST" | "POSTTEST";
  revisi: number;
  nilai: number;
  alasan: string;
}) {
  const { instrukturId, pesertaId, jenis, revisi, nilai, alasan } = input;
  const where = { pesertaId, jenis };
  const cakupan = { peserta: { angkatan: angkatanInstruktur(instrukturId) } };

  return prisma.$transaction(async (tx) => {
    const status = await tx.statusTes.findFirst({
      where: { ...where, ...cakupan },
      select: { nilai: true, selesaiAt: true, revisiNilai: true },
    });

    if (!status) return { jenis: "tidak_ditemukan" } as const;
    if (!status.selesaiAt || status.nilai === null) return { jenis: "belum_selesai" } as const;
    if (status.revisiNilai !== revisi) return { jenis: "konflik" } as const;
    if (status.nilai === nilai) return { jenis: "nilai_sama" } as const;

    const nextRevisi = revisi + 1;
    const update = await tx.statusTes.updateMany({
      where: { ...where, ...cakupan, revisiNilai: revisi },
      data: { nilai, revisiNilai: nextRevisi },
    });
    if (update.count === 0) return { jenis: "konflik" } as const;

    await tx.koreksiNilaiTes.create({
      data: { ...where, instrukturId, revisi: nextRevisi, nilaiSebelum: status.nilai, nilaiSesudah: nilai, alasan },
    });
    return { jenis: "tersimpan" } as const;
  });
}
