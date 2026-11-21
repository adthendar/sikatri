import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { persetujuanBerlaku } from "@/lib/persetujuan";
import { prisma } from "@/lib/prisma";
import {
  clearPesertaSessionCookie,
  setPesertaSessionCookie,
} from "@/lib/session";
import { createSupabaseServerClient } from "@/lib/supabase-server";

const masukSchema = z.object({
  identifier: z.string().trim().max(120).optional(),
  secret: z.string().max(120).optional(),
  kodePeserta: z.string().trim().max(120).optional(),
  kodeAkses: z.string().max(120).optional(),
  email: z.string().trim().max(120).optional(),
  password: z.string().max(120).optional(),
});

const MAX_GAGAL_LOGIN = 5;
const DURASI_KUNCI_MENIT = 10;

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = masukSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Format masukan tidak valid." },
        { status: 400 }
      );
    }

    const rawIdentifier = (
      parsed.data.identifier ??
      parsed.data.email ??
      parsed.data.kodePeserta ??
      ""
    ).trim();

    const rawSecret =
      parsed.data.secret ??
      parsed.data.password ??
      parsed.data.kodeAkses ??
      "";

    if (!rawIdentifier || !rawSecret.trim()) {
      return NextResponse.json(
        {
          error:
            "Masukkan kode peserta atau email instruktur beserta kode akses atau kata sandi.",
        },
        { status: 400 }
      );
    }

    // Deteksi otomatis peran berdasarkan format email (@) atau field email
    const isInstrukturLogin =
      rawIdentifier.includes("@") || Boolean(parsed.data.email);

    if (isInstrukturLogin) {
      const email = rawIdentifier.toLowerCase();
      const supabase = await createSupabaseServerClient();

      const { data: authData, error: authError } =
        await supabase.auth.signInWithPassword({
          email,
          password: rawSecret,
        });

      if (authError || !authData.user?.email) {
        return NextResponse.json(
          { error: "Email atau kata sandi instruktur tidak sesuai." },
          { status: 401 }
        );
      }

      const instruktur = await prisma.instruktur.findFirst({
        where: { authUserId: authData.user.id },
        select: {
          id: true,
          nama: true,
          email: true,
        },
      });

      if (!instruktur) {
        await supabase.auth.signOut();
        return NextResponse.json(
          {
            error:
              "Akun ini tidak terdaftar sebagai instruktur Sikatri AR Lab.",
          },
          { status: 403 }
        );
      }

      const response = NextResponse.json({
        ok: true,
        role: "INSTRUKTUR" as const,
        redirectTo: "/instruktur",
        instruktur,
      });

      // Bersihkan cookie sesi peserta bila sebelumnya pernah login sebagai peserta
      clearPesertaSessionCookie(response);
      return response;
    }

    // Autentikasi Peserta dengan kode peserta dan kode akses (FR-01, FR-02)
    const kodePeserta = rawIdentifier.toUpperCase();
    const trimmedKodeAkses = rawSecret.trim();
    const upperKodeAkses = trimmedKodeAkses.toUpperCase();
    const now = new Date();

    const peserta = await prisma.peserta.findUnique({
      where: { kodePeserta },
      select: {
        id: true,
        angkatanId: true,
        kodePeserta: true,
        kodeAksesHash: true,
        namaPanggilan: true,
        persetujuanAt: true,
        persetujuanVersi: true,
        gagalLogin: true,
        terkunciSampai: true,
      },
    });

    if (!peserta) {
      return NextResponse.json(
        { error: "Kode peserta atau kode akses tidak sesuai." },
        { status: 401 }
      );
    }

    // Periksa status kunci akun (FR-02)
    if (peserta.terkunciSampai && peserta.terkunciSampai > now) {
      const sisaMenit = Math.max(
        1,
        Math.ceil((peserta.terkunciSampai.getTime() - now.getTime()) / 60000)
      );
      return NextResponse.json(
        {
          error: `Akun dikunci sementara karena salah kode akses 5 kali. Coba lagi dalam ${sisaMenit} menit.`,
          terkunciSampai: peserta.terkunciSampai.toISOString(),
          sisaMenit,
        },
        { status: 429 }
      );
    }

    let valid = await bcrypt.compare(trimmedKodeAkses, peserta.kodeAksesHash);
    if (!valid && upperKodeAkses !== trimmedKodeAkses) {
      valid = await bcrypt.compare(upperKodeAkses, peserta.kodeAksesHash);
    }

    if (!valid) {
      const kunciSudahBerakhir =
        peserta.terkunciSampai !== null && peserta.terkunciSampai <= now;
      const gagalBaru = (kunciSudahBerakhir ? 0 : peserta.gagalLogin) + 1;

      if (gagalBaru >= MAX_GAGAL_LOGIN) {
        const terkunciSampai = new Date(
          now.getTime() + DURASI_KUNCI_MENIT * 60 * 1000
        );
        await prisma.peserta.update({
          where: { id: peserta.id },
          data: {
            gagalLogin: gagalBaru,
            terkunciSampai,
          },
        });

        return NextResponse.json(
          {
            error:
              "Kode akses salah 5 kali berturut-turut. Akun dikunci selama 10 menit.",
            terkunciSampai: terkunciSampai.toISOString(),
            sisaMenit: DURASI_KUNCI_MENIT,
          },
          { status: 429 }
        );
      }

      await prisma.peserta.update({
        where: { id: peserta.id },
        data: {
          gagalLogin: gagalBaru,
          terkunciSampai: null,
        },
      });

      const sisaPercobaan = MAX_GAGAL_LOGIN - gagalBaru;
      return NextResponse.json(
        {
          error: `Kode akses tidak sesuai. Sisa percobaan ${sisaPercobaan} kali lagi.`,
          sisaPercobaan,
        },
        { status: 401 }
      );
    }

    // Login berhasil: reset hitung gagal dan catat waktu login terakhir
    await prisma.peserta.update({
      where: { id: peserta.id },
      data: {
        gagalLogin: 0,
        terkunciSampai: null,
        lastLoginAt: now,
      },
    });

    // Bersihkan sesi instruktur bila ada cookie Supabase Auth aktif di browser yang sama
    const cookieHeader = request.headers.get("cookie") ?? "";
    if (cookieHeader.includes("sb-")) {
      try {
        const supabase = await createSupabaseServerClient();
        await supabase.auth.signOut();
      } catch {
        // Abaikan jika gagal membersihkan sesi lama
      }
    }

    const persetujuanIso = peserta.persetujuanAt
      ? peserta.persetujuanAt.toISOString()
      : null;
    const perluPersetujuan = !persetujuanBerlaku(peserta);
    const redirectTo = perluPersetujuan ? "/persetujuan" : "/beranda";

    const response = NextResponse.json({
      ok: true,
      role: "PESERTA" as const,
      butuhPersetujuan: perluPersetujuan,
      redirectTo,
      peserta: {
        id: peserta.id,
        kodePeserta: peserta.kodePeserta,
        namaPanggilan: peserta.namaPanggilan,
      },
    });

    await setPesertaSessionCookie(response, {
      pesertaId: peserta.id,
      kodePeserta: peserta.kodePeserta,
      angkatanId: peserta.angkatanId,
      persetujuanAt: persetujuanIso,
      persetujuanVersi: peserta.persetujuanVersi,
    });

    return response;
  } catch (error) {
    console.error("Error POST /api/auth/masuk:", error);
    return NextResponse.json(
      { error: "Terjadi gangguan pada server. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
