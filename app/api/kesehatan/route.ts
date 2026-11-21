import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  let siap = false;
  try {
    await prisma.$queryRaw`
      SELECT peserta.persetujuan_versi, rekap.nilai_praktik
      FROM public.peserta
      CROSS JOIN public.persetujuan_peserta
      CROSS JOIN public.rekap_peserta AS rekap
      LIMIT 0
    `;
    siap = true;
  } catch {
    // Docker menerima status 503 saat koneksi atau skema belum siap.
  }

  return NextResponse.json({ siap }, {
    status: siap ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
