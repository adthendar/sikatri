import { penolakanBelajar } from "@/lib/pengukuran-awal";
import { persetujuanBerlaku } from "@/lib/persetujuan";
import { NextResponse } from "next/server";
import { z } from "zod";
import { bacaKontenMateri } from "@/lib/konten-materi";
import { prisma } from "@/lib/prisma";
import { simpanMutasiProgres } from "@/lib/mutasi-progres";
import { permintaanSesuaiPeserta } from "@/lib/cakupan-peserta";
import { getPesertaSession } from "@/lib/session";

const materiProgresSchema = z.object({
  materiId: z.string().uuid("ID materi tidak valid"),
  skorKuis: z.number().int().min(0).max(100).nullable().optional(),
  selesai: z.boolean().optional(),
});

export async function GET(request: Request) {
  try {
    const session = await getPesertaSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
    }
    if (!permintaanSesuaiPeserta(request, session.pesertaId)) {
      return NextResponse.json({ error: "Akun peserta telah berganti." }, { status: 409 });
    }
    if (!persetujuanBerlaku(session)) {
      return NextResponse.json({ error: "Persetujuan peserta diperlukan." }, { status: 403 });
    }
    const ditolak = await penolakanBelajar(session.pesertaId);
    if (ditolak) return ditolak;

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
    if (!permintaanSesuaiPeserta(request, session.pesertaId)) {
      return NextResponse.json({ error: "Akun peserta telah berganti." }, { status: 409 });
    }
    if (!persetujuanBerlaku(session)) {
      return NextResponse.json({ error: "Persetujuan peserta diperlukan." }, { status: 403 });
    }
    const ditolak = await penolakanBelajar(session.pesertaId);
    if (ditolak) return ditolak;

    const id = z.string().regex(/^[a-z0-9-]{1,80}$/i).nullable()
      .safeParse(request.headers.get("x-sikatri-permintaan"));
    if (!id.success) {
      return NextResponse.json({ error: "ID pengiriman tidak valid." }, { status: 400 });
    }

    const body = await request.json().catch(() => null);
    const parsed = materiProgresSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Data progres materi tidak valid." }, { status: 400 });
    }

    const materi = await prisma.materi.findUnique({
      where: { id: parsed.data.materiId, aktif: true },
      select: { id: true, kontenJson: true },
    });

    if (!materi) {
      return NextResponse.json({ error: "Materi tidak ditemukan." }, { status: 404 });
    }

    const { skorKuis, selesai } = parsed.data;
    const resolvedSelesai =
      selesai !== undefined ? selesai : skorKuis !== undefined && skorKuis !== null ? true : undefined;

    const dibuka = skorKuis === undefined && selesai === undefined;
    if (!dibuka && !bacaKontenMateri(materi.kontenJson)) {
      return NextResponse.json({ error: "Isi modul sedang disiapkan." }, { status: 422 });
    }

    const now = new Date();
    const progres = await simpanMutasiProgres(session.pesertaId, "materi", id.data, (tx) =>
      tx.progresMateri.upsert({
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
          ...(dibuka ? { jumlahBuka: { increment: 1 } } : {}),
          ...(skorKuis !== undefined ? { skorKuis } : {}),
          ...(resolvedSelesai ? { selesai: true } : {}),
        },
      }),
    );

    return NextResponse.json({ ok: true, progres });
  } catch (error) {
    console.error("Error POST /api/progres/materi:", error);
    return NextResponse.json({ error: "Gagal mencatat progres materi." }, { status: 500 });
  }
}
