import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getInstrukturSession } from "@/lib/instruktur-server";
import { InstrukturShell } from "../_components/InstrukturShell";
import { KontenClient } from "./KontenClient";

export default async function InstrukturKontenPage() {
  const session = await getInstrukturSession();
  if (!session) {
    redirect("/instruktur/masuk");
  }

  const [materi, sikatri, langkah, tautanTes] = await Promise.all([
    prisma.materi.findMany({ orderBy: { urutan: "asc" } }),
    prisma.jenisSikatri.findMany({ orderBy: { urutan: "asc" } }),
    prisma.langkahPraktik.findMany({
      orderBy: { urutan: "asc" },
      include: {
        sikatri: { select: { id: true, slug: true, nama: true } },
      },
    }),
    prisma.tautanTes.findMany({ orderBy: { jenis: "asc" } }),
  ]);

  return (
    <Suspense fallback={<div className="p-8 text-sm text-teks-redup">Memuat manajemen konten...</div>}>
      <InstrukturShell namaInstruktur={session.instruktur.nama}>
        <KontenClient
          initialMateri={materi}
          initialSikatri={sikatri}
          initialLangkah={langkah}
          initialTautanTes={tautanTes}
        />
      </InstrukturShell>
    </Suspense>
  );
}
