import React from "react";
import { unstable_cache } from "next/cache";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { PraktikClient } from "./PraktikClient";

const getDaftarLangkah = unstable_cache(
  async () => {
    return prisma.langkahPraktik.findMany({
      orderBy: { urutan: "asc" },
      select: {
        id: true,
        urutan: true,
        judul: true,
        isi: true,
        gambarUrl: true,
        estimasiMenit: true,
        alatBahan: true,
        kriteriaK3: true,
        sikatri: {
          select: {
            id: true,
            slug: true,
            nama: true,
          },
        },
      },
    });
  },
  ["daftar-langkah-praktik-v4"],
  { revalidate: 300 }
);

export default async function PraktikPage() {
  await connection();
  const daftarLangkah = await getDaftarLangkah();
  return <PraktikClient daftarLangkah={daftarLangkah} />;
}
