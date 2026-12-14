import { NextResponse } from "next/server";
import { z } from "zod";
import { clearInstrukturSessionCookie } from "@/lib/session";
import { masukInstruktur } from "@/lib/instruktur-server";

const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid"),
  password: z.string().min(1, "Kata sandi wajib diisi"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);

    // Mendukung logout via POST { action: "keluar" } selain DELETE
    if (body && typeof body === "object" && "action" in body && body.action === "keluar") {
      return DELETE();
    }

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Masukkan email dan kata sandi dengan benar." },
        { status: 400 }
      );
    }

    return await masukInstruktur(parsed.data.email, parsed.data.password);
  } catch (error) {
    console.error("Error POST /api/instruktur/auth:", error);
    return NextResponse.json(
      { error: "Gagal memproses autentikasi instruktur." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  clearInstrukturSessionCookie(response);
  return response;
}
