import { NextResponse } from "next/server";
import { z } from "zod";
import { angkatanInstruktur } from "@/lib/akses-instruktur";
import { prisma } from "@/lib/prisma";
import { koreksiNilaiTes, pilihRiwayatKoreksi } from "@/lib/koreksi-nilai";
import { getInstrukturSession } from "@/lib/instruktur-server";

const koreksiSchema = z.object({
  pesertaId: z.uuid(),
  jenis: z.enum(["PRETEST", "POSTTEST"]),
  revisi: z.number().int().nonnegative(),
  nilai: z.number().int().min(0).max(100),
  alasan: z.string().trim().min(5).max(500),
});

const pesanGagal = {
  tidak_ditemukan: { status: 404, error: "Hasil tes tidak ditemukan." },
  belum_selesai: { status: 409, error: "Tes harus selesai sebelum nilainya dapat dikoreksi." },
  konflik: { status: 409, error: "Nilai telah berubah. Muat ulang rapor dan coba lagi." },
  nilai_sama: { status: 400, error: "Masukkan nilai yang berbeda dari nilai saat ini." },
} as const;

export async function GET(request: Request) {
  const session = await getInstrukturSession();
  if (!session) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });

  const id = z.uuid().safeParse(new URL(request.url).searchParams.get("pesertaId"));
  if (!id.success) return NextResponse.json({ error: "Peserta tidak valid." }, { status: 400 });

  try {
    const peserta = await prisma.peserta.findFirst({
      where: { id: id.data, angkatan: angkatanInstruktur(session.instruktur.id) },
      select: {
        statusTes: {
          where: {
            jenis: { in: ["PRETEST", "POSTTEST"] },
            selesaiAt: { not: null },
            nilai: { not: null },
          },
          orderBy: { jenis: "asc" },
          select: {
            jenis: true,
            nilai: true,
            revisiNilai: true,
            koreksi: { orderBy: { revisi: "asc" }, select: pilihRiwayatKoreksi },
          },
        },
      },
    });
    if (!peserta) return NextResponse.json({ error: "Peserta tidak ditemukan." }, { status: 404 });
    return NextResponse.json({ statusTes: peserta.statusTes }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("Error GET /api/instruktur/nilai:", error);
    return NextResponse.json({ error: "Riwayat koreksi gagal dimuat." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getInstrukturSession();
  if (!session) {
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
  }

  const parsed = koreksiSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Isi nilai bulat 0 sampai 100 dan alasan 5 sampai 500 karakter." },
      { status: 400 }
    );
  }

  try {
    const hasil = await koreksiNilaiTes({ ...parsed.data, instrukturId: session.instruktur.id });
    if (hasil.jenis === "tersimpan") return NextResponse.json({ ok: true });
    const { status, error } = pesanGagal[hasil.jenis];
    return NextResponse.json({ error }, { status });
  } catch (error) {
    console.error("Error POST /api/instruktur/nilai:", error);
    return NextResponse.json({ error: "Koreksi nilai gagal disimpan." }, { status: 500 });
  }
}
