import { wajibAksesBelajar } from "@/lib/pengukuran-awal";
import React from "react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { MateriDetailClient } from "./MateriDetailClient";
import { bacaKontenMateri } from "@/lib/konten-materi";

export default async function MateriDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await wajibAksesBelajar();
  const { id } = await params;

  const materi = await prisma.materi
    .findUnique({
      where: { id, aktif: true },
      select: {
        id: true,
        urutan: true,
        judul: true,
        ringkasan: true,
        estimasiMenit: true,
        kontenJson: true,
      },
    })
    .catch(() => null);

  if (!materi) {
    notFound();
  }

  return (
    <MateriDetailClient
      materi={{
        ...materi,
        kontenJson: bacaKontenMateri(materi.kontenJson),
      }}
    />
  );
}
