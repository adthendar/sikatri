import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPesertaSession } from "@/lib/session";

export async function GET() {
  try {
    const session = await getPesertaSession();

    const [materi, sikatri, langkah, tautanTes, angkatan] = await Promise.all([
      prisma.materi.findMany({
        where: { aktif: true },
        orderBy: { urutan: "asc" },
      }),
      prisma.jenisSikatri.findMany({
        where: { aktif: true },
        orderBy: { urutan: "asc" },
      }),
      prisma.langkahPraktik.findMany({
        orderBy: { urutan: "asc" },
        include: {
          sikatri: {
            select: {
              id: true,
              slug: true,
              nama: true,
              jangkarDefault: true,
            },
          },
        },
      }),
      prisma.tautanTes.findMany({
        where: { aktif: true },
      }),
      session
        ? prisma.angkatan.findUnique({
            where: { id: session.angkatanId },
            select: {
              id: true,
              nama: true,
              kejuruan: true,
              lokasi: true,
              kodeUnit: true,
              judulUnit: true,
            },
          })
        : prisma.angkatan.findFirst({
            orderBy: { createdAt: "desc" },
            select: {
              id: true,
              nama: true,
              kejuruan: true,
              lokasi: true,
              kodeUnit: true,
              judulUnit: true,
            },
          }),
    ]);

    let progres = null;
    if (session) {
      const [progresMateri, progresLangkah, statusTes, jumlahSesiAR] =
        await Promise.all([
          prisma.progresMateri.findMany({
            where: { pesertaId: session.pesertaId },
            select: {
              materiId: true,
              pertamaDibukaAt: true,
              terakhirDibukaAt: true,
              jumlahBuka: true,
              skorKuis: true,
              selesai: true,
            },
          }),
          prisma.progresLangkah.findMany({
            where: { pesertaId: session.pesertaId },
            select: {
              langkahId: true,
              selesaiAt: true,
              catatan: true,
              fotoIdLokal: true,
            },
          }),
          prisma.statusTes.findMany({
            where: { pesertaId: session.pesertaId },
            select: {
              jenis: true,
              dibukaAt: true,
              selesaiAt: true,
              nilai: true,
              benar: true,
              totalSoal: true,
              jawabanJson: true,
            },
          }),
          prisma.sesiAR.count({
            where: { pesertaId: session.pesertaId },
          }),
        ]);

      progres = {
        materi: progresMateri,
        langkah: progresLangkah,
        tes: statusTes,
        jumlahSesiAR,
      };
    }

    return NextResponse.json({
      angkatan,
      materi,
      sikatri,
      langkah,
      tautanTes,
      progres,
    });
  } catch (error) {
    console.error("Error GET /api/konten:", error);
    return NextResponse.json(
      { error: "Gagal memuat konten pembelajaran." },
      { status: 500 }
    );
  }
}
