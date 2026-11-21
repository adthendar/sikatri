import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getPesertaSession } from "@/lib/session";

const materiProgresSchema = z.object({
  materiId: z.string().uuid("ID materi tidak valid"),
  skorKuis: z.number().int().min(0).max(100).nullable().optional(),
  selesai: z.boolean().optional(),
});

export async function GET() {
  try {
    const session = await getPesertaSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
    }

    const daftar = await prisma.progresMateri.findMany({
      where: { pesertaId: session.pesertaId },
      orderBy: { terakhirDibukaAt: "desc" },
    });

    return NextResponse.json({ progres: daftar });
  } catch (error) {
    console.error("Error GET /api/progres/materi:", error);
    return NextResponse.json({ error: "Gagal membaca progres materi." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getPesertaSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = materiProgresSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Data progres materi tidak valid." }, { status: 400 });
    }

    const materi = await prisma.materi.findUnique({
      where: { id: parsed.data.materiId },
      select: { id: true },
    });

    if (!materi) {
      return NextResponse.json({ error: "Materi tidak ditemukan." }, { status: 404 });
    }

    const { skorKuis, selesai } = parsed.data;
    const resolvedSelesai =
      selesai !== undefined ? selesai : skorKuis !== undefined && skorKuis !== null ? true : undefined;

    const now = new Date();
    const progres = await prisma.progresMateri.upsert({
      where: {
        pesertaId_materiId: {
          pesertaId: session.pesertaId,
          materiId: materi.id,
        },
      },
      create: {
        pesertaId: session.pesertaId,
        materiId: materi.id,
        pertamaDibukaAt: now,
        terakhirDibukaAt: now,
        jumlahBuka: 1,
        skorKuis: skorKuis ?? null,
        selesai: resolvedSelesai ?? false,
      },
      update: {
        terakhirDibukaAt: now,
        jumlahBuka: { increment: 1 },
        ...(skorKuis !== undefined ? { skorKuis } : {}),
        ...(resolvedSelesai !== undefined ? { selesai: resolvedSelesai } : {}),
      },
    });

    return NextResponse.json({ ok: true, progres });
  } catch (error) {
    console.error("Error POST /api/progres/materi:", error);
    return NextResponse.json({ error: "Gagal mencatat progres materi." }, { status: 500 });
  }
}
