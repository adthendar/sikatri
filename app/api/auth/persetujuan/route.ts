import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPesertaSession, setPesertaSessionCookie } from "@/lib/session";

export async function POST() {
  try {
    const session = await getPesertaSession();
    if (!session) {
      return NextResponse.json(
        { error: "Sesi peserta tidak ditemukan. Silakan masuk kembali." },
        { status: 401 }
      );
    }

    const peserta = await prisma.peserta.findUnique({
      where: { id: session.pesertaId },
      select: { id: true, kodePeserta: true, angkatanId: true, persetujuanAt: true },
    });

    if (!peserta) {
      return NextResponse.json(
        { error: "Data peserta tidak ditemukan." },
        { status: 404 }
      );
    }

    const persetujuanAt = peserta.persetujuanAt ?? new Date();
    if (!peserta.persetujuanAt) {
      await prisma.peserta.update({
        where: { id: peserta.id },
        data: { persetujuanAt },
      });
    }

    const response = NextResponse.json({
      ok: true,
      persetujuanAt: persetujuanAt.toISOString(),
    });

    await setPesertaSessionCookie(response, {
      pesertaId: peserta.id,
      kodePeserta: peserta.kodePeserta,
      angkatanId: peserta.angkatanId,
      persetujuanAt: persetujuanAt.toISOString(),
    });

    return response;
  } catch (error) {
    console.error("Error POST /api/auth/persetujuan:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan persetujuan." },
      { status: 500 }
    );
  }
}
