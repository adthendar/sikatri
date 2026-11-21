import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getInstrukturSession } from "@/lib/supabase-server";
import { InstrukturShell } from "./_components/InstrukturShell";
import { RingkasanClient, type RekapRow } from "./RingkasanClient";

interface RawRekapRow {
  kode_peserta: string;
  angkatan: string;
  materi_dibuka: bigint | number;
  total_materi: bigint | number;
  total_buka_materi: bigint | number;
  jumlah_sesi_ar: bigint | number;
  total_detik_ar: bigint | number;
  total_foto_ar: bigint | number;
  variasi_sikatri_dicoba: bigint | number;
  langkah_selesai: bigint | number;
  total_langkah: bigint | number;
  pretest_dibuka: boolean;
  posttest_dibuka: boolean;
  last_login_at: Date | null;
  nilai_pretest: number | string | null;
  nilai_posttest: number | string | null;
  skor_literasi_digital: number | string | null;
  skor_efikasi_diri: number | string | null;
  rata_kuis_materi: number | string | null;
}

function toNumberOrNull(val: number | string | null | undefined): number | null {
  if (val === null || val === undefined) return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

export default async function DashboardInstrukturPage() {
  const session = await getInstrukturSession();
  if (!session) {
    redirect("/instruktur/masuk");
  }

  const [angkatanList, rawRekap, pesertaNames] = await Promise.all([
    prisma.angkatan.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, nama: true, kejuruan: true, lokasi: true },
    }),
    prisma.$queryRaw<RawRekapRow[]>`
      SELECT * FROM rekap_peserta ORDER BY kode_peserta ASC
    `,
    prisma.peserta.findMany({
      select: { kodePeserta: true, namaPanggilan: true },
    }),
  ]);

  const namaByKode = new Map<string, string | null>(
    pesertaNames.map((p) => [p.kodePeserta, p.namaPanggilan ?? null])
  );

  const rekap: RekapRow[] = rawRekap.map((row) => ({
    kode_peserta: row.kode_peserta,
    nama_peserta: namaByKode.get(row.kode_peserta) ?? null,
    angkatan: row.angkatan,
    materi_dibuka: Number(row.materi_dibuka),
    total_materi: Number(row.total_materi),
    total_buka_materi: Number(row.total_buka_materi),
    jumlah_sesi_ar: Number(row.jumlah_sesi_ar),
    total_detik_ar: Number(row.total_detik_ar),
    total_foto_ar: Number(row.total_foto_ar),
    variasi_sikatri_dicoba: Number(row.variasi_sikatri_dicoba),
    langkah_selesai: Number(row.langkah_selesai),
    total_langkah: Number(row.total_langkah),
    pretest_dibuka: Boolean(row.pretest_dibuka),
    posttest_dibuka: Boolean(row.posttest_dibuka),
    last_login_at: row.last_login_at ? row.last_login_at.toISOString() : null,
    nilai_pretest: toNumberOrNull(row.nilai_pretest),
    nilai_posttest: toNumberOrNull(row.nilai_posttest),
    skor_literasi_digital: toNumberOrNull(row.skor_literasi_digital),
    skor_efikasi_diri: toNumberOrNull(row.skor_efikasi_diri),
    rata_kuis_materi: toNumberOrNull(row.rata_kuis_materi),
  }));

  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-teks-redup">Memuat dashboard...</div>
      }
    >
      <InstrukturShell namaInstruktur={session.instruktur.nama}>
        <RingkasanClient angkatanList={angkatanList} rekap={rekap} />
      </InstrukturShell>
    </Suspense>
  );
}
