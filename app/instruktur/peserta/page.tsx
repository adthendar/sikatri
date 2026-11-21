import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getInstrukturSession } from "@/lib/supabase-server";
import { InstrukturShell } from "../_components/InstrukturShell";
import { PesertaClient } from "./PesertaClient";

export default async function InstrukturPesertaPage() {
  const session = await getInstrukturSession();
  if (!session) {
    redirect("/instruktur/masuk");
  }

  const [angkatanRaw, pesertaRaw] = await Promise.all([
    prisma.angkatan.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { peserta: true } },
      },
    }),
    prisma.peserta.findMany({
      orderBy: [{ createdAt: "asc" }, { kodePeserta: "asc" }],
      select: {
        id: true,
        angkatanId: true,
        kodePeserta: true,
        namaPanggilan: true,
        persetujuanAt: true,
        lastLoginAt: true,
        gagalLogin: true,
        terkunciSampai: true,
        angkatan: { select: { id: true, nama: true } },
      },
    }),
  ]);

  const angkatanList = angkatanRaw.map((a) => ({
    id: a.id,
    nama: a.nama,
    kejuruan: a.kejuruan,
    lokasi: a.lokasi,
    jumlahPeserta: a._count.peserta,
  }));

  const pesertaList = pesertaRaw.map((p) => ({
    id: p.id,
    angkatanId: p.angkatanId,
    angkatanNama: p.angkatan.nama,
    kodePeserta: p.kodePeserta,
    namaPanggilan: p.namaPanggilan ?? null,
    persetujuanAt: p.persetujuanAt ? p.persetujuanAt.toISOString() : null,
    lastLoginAt: p.lastLoginAt ? p.lastLoginAt.toISOString() : null,
    gagalLogin: p.gagalLogin,
    terkunciSampai: p.terkunciSampai ? p.terkunciSampai.toISOString() : null,
  }));

  return (
    <Suspense fallback={<div className="p-8 text-sm text-teks-redup">Memuat data peserta...</div>}>
      <InstrukturShell namaInstruktur={session.instruktur.nama}>
        <PesertaClient
          initialAngkatan={angkatanList}
          initialPeserta={pesertaList}
        />
      </InstrukturShell>
    </Suspense>
  );
}
