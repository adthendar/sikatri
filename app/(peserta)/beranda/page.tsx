import React from "react";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { BerandaClient } from "./BerandaClient";

// FR-05: Cache ringkasan konten aktif selama 5 menit (300 detik)
const getRingkasanKonten = unstable_cache(
  async () => {
    const [totalMateri, totalLangkah, daftarSikatri, angkatan] =
      await Promise.all([
        prisma.materi.count({ where: { aktif: true } }),
        prisma.langkahPraktik.count(),
        prisma.jenisSikatri.findMany({
          where: { aktif: true },
          orderBy: { urutan: "asc" },
          select: {
            id: true,
            slug: true,
            nama: true,
            gambarUrl: true,
          },
        }),
        prisma.angkatan.findFirst({
          orderBy: { createdAt: "desc" },
          select: {
            kodeUnit: true,
            judulUnit: true,
          },
        }),
      ]);

    return {
      totalMateri,
      totalLangkah,
      daftarSikatri,
      kodeUnit: angkatan?.kodeUnit ?? "S.96KEC01.032.2",
      judulUnit:
        angkatan?.judulUnit ??
        "Rias Wajah Sikatri (Korektif Kelainan Kulit Wajah)",
    };
  },
  ["ringkasan-konten-beranda-v2"],
  { revalidate: 300 }
);

export default async function BerandaPage() {
  const { totalMateri, totalLangkah, daftarSikatri, kodeUnit, judulUnit } =
    await getRingkasanKonten();

  return (
    <BerandaClient
      totalMateri={totalMateri}
      totalLangkah={totalLangkah}
      daftarSikatri={daftarSikatri}
      kodeUnit={kodeUnit}
      judulUnit={judulUnit}
    />
  );
}
