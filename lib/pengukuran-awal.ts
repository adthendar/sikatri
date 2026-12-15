import { cache } from "react";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPesertaSession } from "@/lib/session";
import { persetujuanBerlaku } from "@/lib/persetujuan";

const syarat = [
  ["ANGKET_LITERASI_DIGITAL", "angket literasi"],
  ["ANGKET_EFIKASI_DIRI", "angket efikasi"],
  ["PRETEST", "pretest"],
] as const;

// Cache React hanya berlaku selama render permintaan ini.
export const alasanTerkunci = cache(async (pesertaId: string) => {
  const peserta = await prisma.peserta.findUnique({
    where: { id: pesertaId },
    select: {
      angkatan: { select: { demo: true, jenisAngkatan: true } },
      statusTes: { where: { selesaiAt: { not: null } }, select: { jenis: true } },
    },
  });
  // Pengecualian hanya berdasarkan jenis angkatan, bukan kode peserta, agar peserta penelitian tidak lolos karena kodenya.
  if (peserta?.angkatan.demo || peserta?.angkatan.jenisAngkatan === "DEMO") return null;
  const selesai = new Set(peserta?.statusTes.map(({ jenis }) => jenis));
  const kurang = syarat.filter(([jenis]) => !selesai.has(jenis)).map(([, nama]) => nama);
  return kurang.length ? `Selesaikan ${new Intl.ListFormat("id").format(kurang)} di menu Tes.` : null;
});

export async function wajibAksesBelajar() {
  const session = await getPesertaSession();
  if (!session) redirect("/masuk");
  if (!persetujuanBerlaku(session)) redirect("/persetujuan");
  if (await alasanTerkunci(session.pesertaId)) redirect("/beranda");
}

export async function penolakanBelajar(pesertaId: string) {
  const error = await alasanTerkunci(pesertaId);
  return error ? NextResponse.json({ code: "PENGUKURAN_AWAL_BELUM_SELESAI", error }, { status: 403 }) : null;
}
