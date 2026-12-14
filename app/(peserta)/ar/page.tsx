import { wajibAksesBelajar } from "@/lib/pengukuran-awal";
import React from "react";
import { unstable_cache } from "next/cache";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { ArPageClient } from "./ArPageClient";
import type { SikatriItem } from "@/components/ar/ArStudio";

const getDaftarSikatri = unstable_cache(
  async (): Promise<SikatriItem[]> => {
    const rows = await prisma.jenisSikatri.findMany({
      where: { aktif: true },
      orderBy: { urutan: "asc" },
      select: {
        id: true,
        slug: true,
        nama: true,
        gambarUrl: true,
        jangkarDefault: true,
        skalaDefault: true,
        urutan: true,
      },
    });
    return rows;
  },
  ["daftar-jenis-sikatri-aktif"],
  { revalidate: 300 }
);

export default async function ArPage() {
  await wajibAksesBelajar();
  await connection();
  const daftarSikatri = await getDaftarSikatri();
  return <ArPageClient initialSikatri={daftarSikatri} />;
}
