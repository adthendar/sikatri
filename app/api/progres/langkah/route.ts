import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getPesertaSession } from "@/lib/session";

const langkahProgresSchema = z.object({
  langkahId: z.string().uuid("ID langkah tidak valid"),
  selesai: z.boolean().default(true),
  catatan: z.string().trim().max(500).nullable().optional(),
  fotoIdLokal: z.string().trim().max(100).nullable().optional(),
});

export async function GET() {
  try {
    const session = await getPesertaSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
    }

    const daftar = await prisma.progresLangkah.findMany({
      where: { pesertaId: session.pesertaId },
    });

    return NextResponse.json({ progres: daftar });
  } catch (error) {
    console.error("Error GET /api/progres/langkah:", error);
    return NextResponse.json({ error: "Gagal membaca progres langkah." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getPesertaSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = langkahProgresSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Data langkah praktik tidak valid." }, { status: 400 });
    }

    const langkah = await prisma.langkahPraktik.findUnique({
      where: { id: parsed.data.langkahId },
      select: { id: true },
    });

    if (!langkah) {
      return NextResponse.json({ error: "Langkah praktik tidak ditemukan." }, { status: 404 });
    }

    if (parsed.data.selesai) {
      const progres = await prisma.progresLangkah.upsert({
        where: {
          pesertaId_langkahId: {
            pesertaId: session.pesertaId,
            langkahId: langkah.id,
          },
        },
        create: {
          pesertaId: session.pesertaId,
          langkahId: langkah.id,
          catatan: parsed.data.catatan ?? null,
          fotoIdLokal: parsed.data.fotoIdLokal ?? null,
        },
        update: {
          selesaiAt: new Date(),
          ...(parsed.data.catatan !== undefined ? { catatan: parsed.data.catatan } : {}),
          ...(parsed.data.fotoIdLokal !== undefined
            ? { fotoIdLokal: parsed.data.fotoIdLokal }
            : {}),
        },
      });
      return NextResponse.json({ ok: true, selesai: true, progres });
    }

    await prisma.progresLangkah.deleteMany({
      where: {
        pesertaId: session.pesertaId,
        langkahId: langkah.id,
      },
    });

    return NextResponse.json({ ok: true, selesai: false });
  } catch (error) {
    console.error("Error POST /api/progres/langkah:", error);
    return NextResponse.json({ error: "Gagal mencatat progres langkah." }, { status: 500 });
  }
}
