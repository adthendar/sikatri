import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export function simpanMutasiProgres<T>(
  pesertaId: string,
  jenis: "materi" | "langkah",
  permintaanId: string | null,
  aksi: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T | null> {
  return prisma.$transaction(async (tx) => {
    if (permintaanId) {
      const catatan = await tx.mutasiProgres.createMany({
        data: { pesertaId, jenis, permintaanId },
        skipDuplicates: true,
      });
      if (catatan.count === 0) return null;
    }
    return aksi(tx);
  });
}
