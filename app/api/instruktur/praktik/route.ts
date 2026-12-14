import { NextResponse } from "next/server";
import { z } from "zod";
import { angkatanInstruktur } from "@/lib/akses-instruktur";
import { simpanPenilaianPraktik } from "@/lib/penilaian-praktik";
import { prisma } from "@/lib/prisma";
import { indikatorPraktikSchema } from "@/lib/rubrik-praktik";
import { getInstrukturSession } from "@/lib/instruktur-server";

const rubrikSchema = z.object({
  pesertaId: z.uuid(),
  revisi: z.number().int().nonnegative(),
  indikator: indikatorPraktikSchema,
  catatan: z.string().trim().min(1).max(1000),
});

export async function GET(request: Request) {
  const session = await getInstrukturSession();
  if (!session) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });

  const id = z.uuid().safeParse(new URL(request.url).searchParams.get("pesertaId"));
  if (!id.success) return NextResponse.json({ error: "Peserta tidak valid." }, { status: 400 });

  const peserta = await prisma.peserta.findFirst({
    where: { id: id.data, angkatan: angkatanInstruktur(session.instruktur.id) },
    select: {
      penilaianPraktik: {
        take: 1,
        orderBy: { revisi: "desc" },
        select: {
          nilai: true, revisi: true, versiRubrik: true, indikator: true, catatan: true,
          dinilaiAt: true, instruktur: { select: { nama: true } },
        },
      },
    },
  });
  if (!peserta) return NextResponse.json({ error: "Peserta tidak ditemukan." }, { status: 404 });
  return NextResponse.json({ penilaian: peserta.penilaianPraktik[0] ?? null }, {
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function POST(request: Request) {
  const session = await getInstrukturSession();
  if (!session) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });

  const input = rubrikSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) {
    return NextResponse.json({ error: "Isi semua indikator dan catatan perbaikan." }, { status: 400 });
  }

  try {
    const hasil = await simpanPenilaianPraktik({ ...input.data, instrukturId: session.instruktur.id });
    if (hasil === "tidak_ditemukan") {
      return NextResponse.json({ error: "Peserta tidak ditemukan." }, { status: 404 });
    }
    if (hasil === "konflik") {
      return NextResponse.json(
        { error: "Nilai praktik telah berubah. Muat ulang penilaian sebelum menyimpan." }, { status: 409 }
      );
    }
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error("Error POST /api/instruktur/praktik:", error);
    return NextResponse.json({ error: "Nilai praktik gagal disimpan." }, { status: 500 });
  }
}
