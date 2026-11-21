import { NextResponse } from "next/server";
import { JenisTes, Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getPesertaSession } from "@/lib/session";
import type { PernyataanAngket, SoalPilihanGanda } from "@/lib/konten-types";

const tesProgresSchema = z.object({
  jenis: z.nativeEnum(JenisTes),
  jawaban: z.record(z.string(), z.number().int().min(0).max(20)).optional(),
  selesai: z.boolean().optional(),
});

export async function GET() {
  try {
    const session = await getPesertaSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
    }

    const status = await prisma.statusTes.findMany({
      where: { pesertaId: session.pesertaId },
    });

    return NextResponse.json({ status });
  } catch (error) {
    console.error("Error GET /api/progres/tes:", error);
    return NextResponse.json({ error: "Gagal membaca status tes." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getPesertaSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = tesProgresSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Data evaluasi tidak valid." }, { status: 400 });
    }

    const { jenis, jawaban } = parsed.data;
    const now = new Date();

    // Jika hanya membuka tautan atau mulai mengerjakan (tanpa payload jawaban)
    if (!jawaban) {
      const status = await prisma.statusTes.upsert({
        where: {
          pesertaId_jenis: {
            pesertaId: session.pesertaId,
            jenis,
          },
        },
        create: {
          pesertaId: session.pesertaId,
          jenis,
          dibukaAt: now,
        },
        update: {
          dibukaAt: now,
        },
      });

      return NextResponse.json({ ok: true, status });
    }

    // Penilaian jawaban bawaan di server
    const instrumen = await prisma.tautanTes.findUnique({
      where: { jenis },
      select: { jenis: true, soalJson: true },
    });

    if (!instrumen || !Array.isArray(instrumen.soalJson) || instrumen.soalJson.length === 0) {
      return NextResponse.json(
        { error: "Instrumen soal belum tersedia di database." },
        { status: 400 }
      );
    }

    const isPilihanGanda =
      jenis === JenisTes.PRETEST || jenis === JenisTes.POSTTEST;

    if (isPilihanGanda) {
      const soalList = instrumen.soalJson as unknown as SoalPilihanGanda[];
      let benar = 0;

      const pembahasan = soalList.map((soal) => {
        const jawabanPeserta = jawaban[soal.id];
        const validIndex =
          typeof jawabanPeserta === "number" &&
          jawabanPeserta >= 0 &&
          jawabanPeserta < soal.opsi.length;
        const isBenar = validIndex && jawabanPeserta === soal.kunciIndex;
        if (isBenar) benar += 1;

        return {
          id: soal.id,
          pertanyaan: soal.pertanyaan,
          kompetensi: soal.kompetensi,
          jawabanPeserta: validIndex ? jawabanPeserta : null,
          kunciIndex: soal.kunciIndex,
          benar: isBenar,
          pembahasan: soal.pembahasan,
        };
      });

      const totalSoal = soalList.length;
      const nilai = totalSoal > 0 ? Math.round((benar / totalSoal) * 100) : 0;

      const status = await prisma.statusTes.upsert({
        where: {
          pesertaId_jenis: {
            pesertaId: session.pesertaId,
            jenis,
          },
        },
        create: {
          pesertaId: session.pesertaId,
          jenis,
          dibukaAt: now,
          selesaiAt: now,
          nilai,
          benar,
          totalSoal,
          jawabanJson: jawaban as Prisma.InputJsonValue,
        },
        update: {
          selesaiAt: now,
          nilai,
          benar,
          totalSoal,
          jawabanJson: jawaban as Prisma.InputJsonValue,
        },
      });

      return NextResponse.json({ ok: true, status, pembahasan });
    }

    // Penilaian Angket Skala Likert 1-5
    const pernyataanList = instrumen.soalJson as unknown as PernyataanAngket[];
    let totalSkor = 0;
    const jawabanTervalidasi: Record<string, number> = {};

    const pembahasan = pernyataanList.map((item) => {
      const rawSkor = jawaban[item.id];
      const skor =
        typeof rawSkor === "number" && rawSkor >= 1 && rawSkor <= 5
          ? Math.round(rawSkor)
          : 0;
      if (skor > 0) {
        totalSkor += skor;
        jawabanTervalidasi[item.id] = skor;
      }
      return {
        id: item.id,
        dimensi: item.dimensi,
        pernyataan: item.pernyataan,
        skor,
      };
    });

    const totalSoal = pernyataanList.length;
    const nilai =
      totalSoal > 0 ? Math.round((totalSkor / (totalSoal * 5)) * 100) : 0;

    const status = await prisma.statusTes.upsert({
      where: {
        pesertaId_jenis: {
          pesertaId: session.pesertaId,
          jenis,
        },
      },
      create: {
        pesertaId: session.pesertaId,
        jenis,
        dibukaAt: now,
        selesaiAt: now,
        nilai,
        benar: null,
        totalSoal,
        jawabanJson: jawabanTervalidasi as Prisma.InputJsonValue,
      },
      update: {
        selesaiAt: now,
        nilai,
        benar: null,
        totalSoal,
        jawabanJson: jawabanTervalidasi as Prisma.InputJsonValue,
      },
    });

    return NextResponse.json({ ok: true, status, pembahasan });
  } catch (error) {
    console.error("Error POST /api/progres/tes:", error);
    return NextResponse.json({ error: "Gagal mencatat evaluasi." }, { status: 500 });
  }
}
