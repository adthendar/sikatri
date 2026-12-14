import { persetujuanBerlaku } from "@/lib/persetujuan";
import { NextResponse, type NextRequest } from "next/server";
import { INSTRUKTUR_COOKIE_NAME, verifyInstrukturToken, PESERTA_COOKIE_NAME, verifyPesertaToken } from "@/lib/session";

import { rutePesertaPribadi } from "@/lib/cakupan-peserta";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 0. Halaman login tunggal: /instruktur/masuk dialihkan ke /masuk
  if (pathname === "/instruktur/masuk") {
    return NextResponse.redirect(new URL("/masuk", request.url));
  }

  // 1. Proteksi rute instruktur (/instruktur/*)
  if (pathname === "/instruktur" || pathname.startsWith("/instruktur/")) {
    const user = await verifyInstrukturToken(request.cookies.get(INSTRUKTUR_COOKIE_NAME)?.value);

    if (!user) {
      return NextResponse.redirect(new URL("/masuk", request.url));
    }

    return NextResponse.next();
  }

  // 2. Halaman masuk terpadu: arahkan ke halaman tujuan bila sudah punya sesi valid
  if (pathname === "/masuk") {
    const token = request.cookies.get(PESERTA_COOKIE_NAME)?.value;
    const pesertaSession = await verifyPesertaToken(token);
    if (pesertaSession) {
      const target = persetujuanBerlaku(pesertaSession) ? "/beranda" : "/persetujuan";
      return NextResponse.redirect(new URL(target, request.url));
    }

    return NextResponse.next();
  }

  // 3. Rute peserta terlindungi: wajib punya cookie JWT valid dan sudah menyetujui informed consent
  if (rutePesertaPribadi(pathname)) {
    const token = request.cookies.get(PESERTA_COOKIE_NAME)?.value;
    const session = await verifyPesertaToken(token);

    if (!session) {
      return NextResponse.redirect(new URL("/masuk", request.url));
    }

    if (!persetujuanBerlaku(session) && pathname !== "/persetujuan") {
      return NextResponse.redirect(new URL("/persetujuan", request.url));
    }

    if (persetujuanBerlaku(session) && pathname === "/persetujuan") {
      return NextResponse.redirect(new URL("/beranda", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|manifest\\.webmanifest|sw\\.js|icons/|sikatri/|models/).*)",
  ],
};
