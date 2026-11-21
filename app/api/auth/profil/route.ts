import { persetujuanBerlaku } from "@/lib/persetujuan";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { permintaanSesuaiPeserta } from "@/lib/cakupan-peserta";
import { getPesertaSession } from "@/lib/session";

const profilPatchSchema = z.object({
  namaPanggilan: z.string().trim().max(50, "Nama panggilan maksimal 50 karakter").nullable().optional(),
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

    const [peserta, totalMateri, totalLangkah, progresMateri, progresLangkah, statusTes, jumlahSesiAR] =
      await Promise.all([
        prisma.peserta.findUnique({
          where: { id: session.pesertaId },
          select: {
            id: true,
            kodePeserta: true,
            namaPanggilan: true,
            persetujuanAt: true,
            lastLoginAt: true,
            angkatan: {
              select: {
                id: true,
                nama: true,
                kejuruan: true,
                lokasi: true,
              },
            },
          },
        }),
        prisma.materi.count({ where: { aktif: true } }),
        prisma.langkahPraktik.count(),
        prisma.progresMateri.findMany({
          where: { pesertaId: session.pesertaId },
          select: {
            materiId: true,
            pertamaDibukaAt: true,
            terakhirDibukaAt: true,
            jumlahBuka: true,
          },
        }),
        prisma.progresLangkah.findMany({
          where: { pesertaId: session.pesertaId },
          select: {
            langkahId: true,
            selesaiAt: true,
          },
        }),
        prisma.statusTes.findMany({
          where: { pesertaId: session.pesertaId },
          select: {
            jenis: true,
            dibukaAt: true,
          },
        }),
        prisma.sesiAR.count({
          where: { pesertaId: session.pesertaId },
        }),
      ]);

    if (!peserta) {
      return NextResponse.json({ error: "Peserta tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({
      peserta,
      progres: {
        totalMateri,
        materiDibuka: progresMateri.length,
        daftarMateri: progresMateri,
        totalLangkah,
        langkahSelesai: progresLangkah.length,
        daftarLangkah: progresLangkah,
        statusTes,
        jumlahSesiAR,
      },
    });
  } catch (error) {
    console.error("Error GET /api/auth/profil:", error);
    return NextResponse.json({ error: "Gagal memuat profil peserta." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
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

    const body = await request.json().catch(() => null);
    const parsed = profilPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Input profil tidak valid." }, { status: 400 });
    }

    const namaPanggilan =
      parsed.data.namaPanggilan && parsed.data.namaPanggilan.length > 0
        ? parsed.data.namaPanggilan
        : null;

    const updated = await prisma.peserta.update({
      where: { id: session.pesertaId },
      data: { namaPanggilan },
      select: {
        id: true,
        kodePeserta: true,
        namaPanggilan: true,
      },
    });

    return NextResponse.json({ ok: true, peserta: updated });
  } catch (error) {
    console.error("Error PATCH /api/auth/profil:", error);
    return NextResponse.json({ error: "Gagal memperbarui profil." }, { status: 500 });
  }
}
