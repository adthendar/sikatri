import { NextResponse } from "next/server";
import { z } from "zod";
import { permintaanSesuaiPeserta } from "@/lib/cakupan-peserta";
import { VERSI_PERSETUJUAN } from "@/lib/persetujuan";
import { prisma } from "@/lib/prisma";
import { getPesertaSession, setPesertaSessionCookie } from "@/lib/session";

const persetujuanSchema = z.object({ setuju: z.literal(true), versi: z.string().min(1) });

export async function POST(request: Request) {
  try {
    const session = await getPesertaSession();
    if (!session) return NextResponse.json({ error: "Silakan masuk kembali." }, { status: 401 });
    if (!permintaanSesuaiPeserta(request, session.pesertaId)) {
      return NextResponse.json({ error: "Akun peserta telah berganti." }, { status: 409 });
    }

    const data = persetujuanSchema.safeParse(await request.json().catch(() => null));
    if (!data.success) {
      return NextResponse.json({ error: "Centang persetujuan terlebih dahulu." }, { status: 400 });
    }
    if (data.data.versi !== VERSI_PERSETUJUAN) {
      return NextResponse.json({ error: "Penjelasan telah diperbarui. Muat ulang halaman." }, { status: 409 });
    }

    const hasil = await prisma.$transaction(async (tx) => {
      // Urutkan persetujuan ganda sebelum membaca versi dan menulis riwayat di MySQL.
      await tx.$queryRaw`SELECT id FROM peserta WHERE id = ${session.pesertaId} FOR UPDATE`;
      const peserta = await tx.peserta.findUnique({ where: { id: session.pesertaId },
        select: { id: true, kodePeserta: true, angkatanId: true, persetujuanAt: true, persetujuanVersi: true },
      });
      if (!peserta) return null;
      if (peserta.persetujuanAt && peserta.persetujuanVersi !== VERSI_PERSETUJUAN) {
        await tx.persetujuanPeserta.createMany({
          data: { pesertaId: peserta.id, versi: peserta.persetujuanVersi ?? "lama-tanpa-versi",
            waktu: peserta.persetujuanAt },
          skipDuplicates: true,
        });
      }

      await tx.persetujuanPeserta.createMany({
        data: { pesertaId: peserta.id, versi: VERSI_PERSETUJUAN },
        skipDuplicates: true,
      });
      const bukti = await tx.persetujuanPeserta.findUniqueOrThrow({
        where: { pesertaId_versi: { pesertaId: peserta.id, versi: VERSI_PERSETUJUAN } },
      });
      await tx.peserta.update({ where: { id: peserta.id },
        data: { persetujuanAt: bukti.waktu, persetujuanVersi: bukti.versi },
      });
      return { peserta, bukti };
    });
    if (!hasil) return NextResponse.json({ error: "Data peserta tidak ditemukan." }, { status: 404 });

    const { peserta, bukti } = hasil;
    const persetujuanAt = bukti.waktu.toISOString();
    const response = NextResponse.json({ ok: true, persetujuanAt, versi: bukti.versi });
    await setPesertaSessionCookie(response, {
      pesertaId: peserta.id, kodePeserta: peserta.kodePeserta, angkatanId: peserta.angkatanId,
      persetujuanAt, persetujuanVersi: bukti.versi,
    });

    return response;
  } catch (error) {
    console.error("Error POST /api/auth/persetujuan:", error);
    return NextResponse.json({ error: "Gagal menyimpan persetujuan." }, { status: 500 });
  }
}
