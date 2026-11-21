import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { PESERTA_COOKIE_NAME, verifyPesertaToken } from "@/lib/session";

const PESERTA_PROTECTED_PREFIXES = [
  "/beranda",
  "/materi",
  "/ar",
  "/galeri",
  "/praktik",
  "/tes",
  "/panduan",
  "/tentang",
  "/persetujuan",
];

function isPesertaProtectedPath(pathname: string): boolean {
  return PESERTA_PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

async function checkSupabaseUser(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return { user: null, response };
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { user, response };
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 0. Halaman login tunggal: /instruktur/masuk dialihkan ke /masuk
  if (pathname === "/instruktur/masuk") {
    return NextResponse.redirect(new URL("/masuk", request.url));
  }

  // 1. Proteksi rute instruktur (/instruktur/*) dengan Supabase Auth
  if (pathname === "/instruktur" || pathname.startsWith("/instruktur/")) {
    const { user, response } = await checkSupabaseUser(request);

    if (!user) {
      return NextResponse.redirect(new URL("/masuk", request.url));
    }

    return response;
  }

  // 2. Halaman masuk terpadu: arahkan ke halaman tujuan bila sudah punya sesi valid
  if (pathname === "/masuk") {
    const token = request.cookies.get(PESERTA_COOKIE_NAME)?.value;
    const pesertaSession = await verifyPesertaToken(token);
    if (pesertaSession) {
      const target = pesertaSession.persetujuanAt ? "/beranda" : "/persetujuan";
      return NextResponse.redirect(new URL(target, request.url));
    }

    const hasSupabaseCookie = request.cookies
      .getAll()
      .some((cookie) => cookie.name.startsWith("sb-"));

    if (hasSupabaseCookie) {
      const { user, response } = await checkSupabaseUser(request);
      if (user) {
        return NextResponse.redirect(new URL("/instruktur", request.url));
      }
      return response;
    }

    return NextResponse.next();
  }

  // 3. Rute peserta terlindungi: wajib punya cookie JWT valid dan sudah menyetujui informed consent
  if (isPesertaProtectedPath(pathname)) {
    const token = request.cookies.get(PESERTA_COOKIE_NAME)?.value;
    const session = await verifyPesertaToken(token);

    if (!session) {
      return NextResponse.redirect(new URL("/masuk", request.url));
    }

    if (!session.persetujuanAt && pathname !== "/persetujuan") {
      return NextResponse.redirect(new URL("/persetujuan", request.url));
    }

    if (session.persetujuanAt && pathname === "/persetujuan") {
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
