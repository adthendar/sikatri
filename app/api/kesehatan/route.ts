import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  let siap = false;
  try {
    await prisma.$queryRaw`
      SELECT peserta.persetujuan_versi, peserta.form_pretest, status_tes.form,
        angkatan.jenis_angkatan, angkatan.jadwal_kelas, rekap.nilai_praktik
      FROM peserta
      CROSS JOIN angkatan
      CROSS JOIN status_tes
      CROSS JOIN persetujuan_peserta
      CROSS JOIN rekap_peserta AS rekap
      LIMIT 0
    `;
    siap = true;
  } catch {
    // Docker menerima status 503 saat koneksi atau skema belum siap (termasuk migrasi yang belum dijalankan).
  }

  return NextResponse.json({ siap }, {
    status: siap ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
