import { SignJWT } from "jose/jwt/sign";
import { jwtVerify } from "jose/jwt/verify";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";

export const PESERTA_COOKIE_NAME = "sal_sesi";
export const INSTRUKTUR_COOKIE_NAME = "sal_instruktur";
const opsiCookie = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false",
  sameSite: "lax",
} as const;

const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 30; // 30 hari (FR-01)

export interface PesertaSessionPayload {
  pesertaId: string;
  kodePeserta: string;
  angkatanId: string;
  persetujuanAt: string | null;
  persetujuanVersi: string | null;
}

function getSessionSecretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SESSION_SECRET wajib diatur di lingkungan produksi.");
    }
    return new TextEncoder().encode("dev-sikatri-ar-lab-fallback-secret-key-2026");
  }
  return new TextEncoder().encode(secret);
}

/** Membuat token JWT sesi peserta yang berlaku 30 hari */
export async function signPesertaToken(payload: PesertaSessionPayload): Promise<string> {
  return new SignJWT({
    pesertaId: payload.pesertaId,
    kodePeserta: payload.kodePeserta,
    angkatanId: payload.angkatanId,
    persetujuanAt: payload.persetujuanAt,
    persetujuanVersi: payload.persetujuanVersi,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getSessionSecretKey());
}

/** Memverifikasi token JWT peserta (kompatibel Edge Runtime untuk middleware) */
export async function verifyPesertaToken(
  token: string | undefined | null
): Promise<PesertaSessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSessionSecretKey());
    if (
      typeof payload.pesertaId !== "string" ||
      typeof payload.kodePeserta !== "string" ||
      typeof payload.angkatanId !== "string"
    ) {
      return null;
    }
    return {
      pesertaId: payload.pesertaId,
      kodePeserta: payload.kodePeserta,
      angkatanId: payload.angkatanId,
      persetujuanAt:
        typeof payload.persetujuanAt === "string" ? payload.persetujuanAt : null,
      persetujuanVersi: typeof payload.persetujuanVersi === "string" ? payload.persetujuanVersi : null,
    };
  } catch {
    return null;
  }
}

/** Memasang cookie sesi httpOnly pada NextResponse */
export async function setPesertaSessionCookie(
  response: NextResponse,
  payload: PesertaSessionPayload
): Promise<void> {
  const token = await signPesertaToken(payload);
  response.cookies.set(PESERTA_COOKIE_NAME, token, {
    ...opsiCookie,
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
}

/** Menghapus cookie sesi peserta */
export function clearPesertaSessionCookie(response: NextResponse): void {
  response.cookies.set(PESERTA_COOKIE_NAME, "", {
    ...opsiCookie,
    path: "/",
    maxAge: 0,
  });
}

/** Membaca sesi peserta aktif dari cookie server Next.js */
export async function getPesertaSession(): Promise<PesertaSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(PESERTA_COOKIE_NAME)?.value;
  return verifyPesertaToken(token);
}

const INSTRUKTUR_SECONDS = 8 * 60 * 60;

export async function setInstrukturSessionCookie(response: NextResponse, id: string) {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setAudience("instruktur")
    .setSubject(id)
    .setIssuedAt()
    .setExpirationTime(`${INSTRUKTUR_SECONDS}s`)
    .sign(getSessionSecretKey());
  response.cookies.set(INSTRUKTUR_COOKIE_NAME, token, {
    ...opsiCookie, path: "/", maxAge: INSTRUKTUR_SECONDS,
  });
}

export async function verifyInstrukturToken(token?: string) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSessionSecretKey(), {
      audience: "instruktur", algorithms: ["HS256"], requiredClaims: ["exp", "sub"],
    });
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

export function clearInstrukturSessionCookie(response: NextResponse) {
  response.cookies.set(INSTRUKTUR_COOKIE_NAME, "", { ...opsiCookie, path: "/", maxAge: 0 });
}
