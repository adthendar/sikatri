import React from "react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { MateriDetailClient } from "./MateriDetailClient";
import type { KontenMateriJson } from "@/lib/konten-types";

export default async function MateriDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const materi = await prisma.materi
    .findUnique({
      where: { id },
      select: {
        id: true,
        urutan: true,
        judul: true,
        geniallyUrl: true,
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
        kontenJson: (materi.kontenJson as KontenMateriJson | null) ?? null,
      }}
    />
  );
}
