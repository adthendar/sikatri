import { wajibAksesBelajar } from "@/lib/pengukuran-awal";
import React from "react";
import { unstable_cache } from "next/cache";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { MateriClient, type MateriItem } from "./MateriClient";
import { bacaKontenMateri } from "@/lib/konten-materi";

const getDaftarMateri = unstable_cache(
  async (): Promise<MateriItem[]> => {
    const rows = await prisma.materi.findMany({
      where: { aktif: true },
      orderBy: { urutan: "asc" },
      select: {
        id: true,
        urutan: true,
        judul: true,
        ringkasan: true,
        estimasiMenit: true,
        kontenJson: true,
      },
    });
    return rows.map((r) => ({
      ...r,
      kontenJson: bacaKontenMateri(r.kontenJson),
    }));
  },
  ["daftar-materi-aktif-v4"],
  { revalidate: 300, tags: ["materi-aktif"] }
);

export default async function MateriPage() {
  await wajibAksesBelajar();
  await connection();
  const daftarMateri = await getDaftarMateri();
  return <MateriClient daftarMateri={daftarMateri} />;
}
