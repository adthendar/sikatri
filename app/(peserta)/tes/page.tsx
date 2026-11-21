import React from "react";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { TesClient, type TautanTesItem } from "./TesClient";
import type {
  PernyataanAngket,
  SoalPilihanGanda,
} from "@/lib/konten-types";

const getDaftarTautanTes = unstable_cache(
  async (): Promise<TautanTesItem[]> => {
    const rows = await prisma.tautanTes.findMany({
      where: { aktif: true },
      select: {
        id: true,
        jenis: true,
        url: true,
        aktif: true,
        judul: true,
        deskripsi: true,
        durasiMenit: true,
        soalJson: true,
      },
    });

    return rows.map((r) => ({
      ...r,
      soalJson:
        (r.soalJson as Array<SoalPilihanGanda | PernyataanAngket> | null) ??
        null,
    }));
  },
  ["daftar-tautan-tes-aktif-v2"],
  { revalidate: 300 }
);

export default async function TesPage() {
  const daftarTes = await getDaftarTautanTes();
  return <TesClient daftarTes={daftarTes} />;
}
