import { NextResponse } from "next/server";
import { permintaanSesuaiPeserta } from "@/lib/cakupan-peserta";
import { clearPesertaSessionCookie, getPesertaSession } from "@/lib/session";

export async function POST(request: Request) {
  const session = await getPesertaSession();
  if (session && !permintaanSesuaiPeserta(request, session.pesertaId)) {
    return NextResponse.json(
      { error: "Akun peserta telah berganti. Muat ulang halaman sebelum keluar." },
      { status: 409 }
    );
  }

  const response = NextResponse.json({ ok: true });
  if (session) clearPesertaSessionCookie(response);
  return response;
}
