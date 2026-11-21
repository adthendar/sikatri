import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase-server";

const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid"),
  password: z.string().min(1, "Kata sandi wajib diisi"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);

    // Mendukung logout via POST { action: "keluar" } selain DELETE
    if (body && typeof body === "object" && "action" in body && body.action === "keluar") {
      const supabase = await createSupabaseServerClient();
      await supabase.auth.signOut();
      return NextResponse.json({ ok: true });
    }

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Masukkan email dan kata sandi dengan benar." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const supabase = await createSupabaseServerClient();

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: parsed.data.password,
    });

    if (error || !data.user?.email) {
      return NextResponse.json(
        { error: "Email atau kata sandi instruktur tidak sesuai." },
        { status: 401 }
      );
    }

    // Pastikan email terdaftar di tabel instruktur (FR-90)
    const instruktur = await prisma.instruktur.findFirst({
      where: {
        email: {
          equals: data.user.email,
          mode: "insensitive",
        },
      },
      select: {
        id: true,
        nama: true,
        email: true,
      },
    });

    if (!instruktur) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { error: "Akun ini tidak terdaftar sebagai instruktur Sikatri AR Lab." },
        { status: 403 }
      );
    }

    return NextResponse.json({
      ok: true,
      instruktur,
    });
  } catch (error) {
    console.error("Error POST /api/instruktur/auth:", error);
    return NextResponse.json(
      { error: "Gagal memproses autentikasi instruktur." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error DELETE /api/instruktur/auth:", error);
    return NextResponse.json(
      { error: "Gagal keluar dari sesi instruktur." },
      { status: 500 }
    );
  }
}
