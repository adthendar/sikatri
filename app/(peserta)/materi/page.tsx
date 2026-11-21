import React from "react";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { MateriClient, type MateriItem } from "./MateriClient";
import type { KontenMateriJson } from "@/lib/konten-types";

const getDaftarMateri = unstable_cache(
  async (): Promise<MateriItem[]> => {
    const rows = await prisma.materi.findMany({
      where: { aktif: true },
      orderBy: { urutan: "asc" },
      select: {
        id: true,
        urutan: true,
        judul: true,
        geniallyUrl: true,
        ringkasan: true,
        estimasiMenit: true,
        kontenJson: true,
      },
    });
    return rows.map((r) => ({
      ...r,
      kontenJson: (r.kontenJson as KontenMateriJson | null) ?? null,
    }));
  },
  ["daftar-materi-aktif-v2"],
  { revalidate: 300 }
);

export default async function MateriPage() {
  const daftarMateri = await getDaftarMateri();
  return <MateriClient daftarMateri={daftarMateri} />;
}
