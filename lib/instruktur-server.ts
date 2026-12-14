import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  INSTRUKTUR_COOKIE_NAME,
  clearPesertaSessionCookie,
  setInstrukturSessionCookie,
  verifyInstrukturToken,
} from "@/lib/session";

const profil = { id: true, nama: true, email: true } as const;

export async function masukInstruktur(email: string, password: string) {
  const akun = await prisma.instruktur.findUnique({
    where: { email: email.toLowerCase() },
    select: { ...profil, passwordHash: true },
  });
  if (!akun?.passwordHash || bcrypt.truncates(password) || !(await bcrypt.compare(password, akun.passwordHash))) {
    return NextResponse.json(
      { error: "Email atau kata sandi instruktur tidak sesuai." },
      { status: 401 }
    );
  }

  const response = NextResponse.json({
    ok: true,
    role: "INSTRUKTUR",
    redirectTo: "/instruktur",
    instruktur: { id: akun.id, nama: akun.nama, email: akun.email },
  });
  clearPesertaSessionCookie(response);
  await setInstrukturSessionCookie(response, akun.id);
  return response;
}

export async function getInstrukturSession() {
  const token = (await cookies()).get(INSTRUKTUR_COOKIE_NAME)?.value;
  const id = await verifyInstrukturToken(token);
  if (!id) return null;
  const instruktur = await prisma.instruktur.findUnique({
    where: { id, passwordHash: { not: null } },
    select: profil,
  });
  return instruktur ? { instruktur } : null;
}
