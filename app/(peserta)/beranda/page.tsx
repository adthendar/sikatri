import React from "react";
import { unstable_cache } from "next/cache";
import { connection } from "next/server";
import { bacaKontenMateri } from "@/lib/konten-materi";
import { prisma } from "@/lib/prisma";
import { getPesertaSession } from "@/lib/session";
import { BerandaClient } from "./BerandaClient";

// FR-05: Cache ringkasan konten aktif selama 5 menit (300 detik)
const getRingkasanKonten = unstable_cache(
  async () => {
    const [materi, totalLangkah, daftarSikatri] =
      await Promise.all([
        prisma.materi.findMany({ where: { aktif: true }, select: { id: true, kontenJson: true } }),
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
      ]);

    return {
      materiTersedia: materi.filter(({ kontenJson }) => bacaKontenMateri(kontenJson)).map(({ id }) => id),
      totalLangkah,
      daftarSikatri,
    };
  },
  ["ringkasan-konten-beranda-v5"],
  { revalidate: 300, tags: ["materi-aktif"] }
);

export default async function BerandaPage() {
  await connection();
  const [ringkasan, peserta] = await Promise.all([
    getRingkasanKonten(),
    getPesertaSession().then((session) =>
      session && prisma.peserta.findUnique({
        where: { id: session.pesertaId },
        select: {
          namaPanggilan: true,
          angkatan: { select: { kodeUnit: true, judulUnit: true } },
        },
      })
    ),
  ]);

  return (
    <BerandaClient
      {...ringkasan}
      kodeUnit={peserta?.angkatan.kodeUnit}
      judulUnit={peserta?.angkatan.judulUnit}
      namaPanggilanAwal={peserta?.namaPanggilan}
    />
  );
}
