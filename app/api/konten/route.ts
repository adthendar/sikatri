import { alasanTerkunci } from "@/lib/pengukuran-awal";
import { persetujuanBerlaku } from "@/lib/persetujuan";
import { NextResponse } from "next/server";
import { bacaKontenMateri } from "@/lib/konten-materi";
import { prisma } from "@/lib/prisma";
import { daftarTesUntukPeserta } from "@/lib/instrumen-tes";
import { permintaanSesuaiPeserta } from "@/lib/cakupan-peserta";
import { getPesertaSession } from "@/lib/session";

export async function GET(request: Request) {
  try {
    const session = await getPesertaSession();
    if (session && !permintaanSesuaiPeserta(request, session.pesertaId)) {
      return NextResponse.json({ error: "Akun peserta telah berganti." }, { status: 409 });
    }

    const terbuka = session && persetujuanBerlaku(session) && !(await alasanTerkunci(session.pesertaId));
    const [materi, sikatri, langkah, tautanTes, angkatan] = await Promise.all([
      terbuka ? prisma.materi.findMany({
        where: { aktif: true },
        orderBy: { urutan: "asc" },
        select: { id: true, urutan: true, judul: true, ringkasan: true, estimasiMenit: true, kontenJson: true, aktif: true },
      }) : [],
      terbuka ? prisma.jenisSikatri.findMany({
        where: { aktif: true },
        orderBy: { urutan: "asc" },
      }) : [],
      terbuka ? prisma.langkahPraktik.findMany({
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
      }) : [],
      session && persetujuanBerlaku(session) ? daftarTesUntukPeserta(session.angkatanId, session.pesertaId) : [],
      session && persetujuanBerlaku(session)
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
        : null,
    ]);

    const materiTersedia = materi.filter(({ kontenJson }) => bacaKontenMateri(kontenJson)).map(({ id }) => id);

    let progres = null;
    if (session && persetujuanBerlaku(session)) {
      const [progresMateri, progresLangkah, statusTes, jumlahSesiAR, jumlahSesiARSelesai, penilaianPraktik] =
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
              revisiNilai: true,
              jawabanJson: true,
            },
          }),
          prisma.sesiAR.count({
            where: { pesertaId: session.pesertaId },
          }),
          prisma.sesiAR.count({
            where: { pesertaId: session.pesertaId, selesaiAt: { not: null } },
          }),
          prisma.penilaianPraktik.findFirst({
            where: { pesertaId: session.pesertaId },
            orderBy: { revisi: "desc" },
            select: { nilai: true, catatan: true, dinilaiAt: true },
          }),
        ]);

      progres = {
        materi: progresMateri,
        langkah: progresLangkah,
        tes: statusTes,
        jumlahSesiAR,
        jumlahSesiARSelesai,
        penilaianPraktik,
      };
    }

    return NextResponse.json(
      {
        angkatan,
        materi,
        materiTersedia,
        sikatri,
        langkah,
        tautanTes,
        progres,
      },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("Error GET /api/konten:", error);
    return NextResponse.json(
      { error: "Gagal memuat konten pembelajaran." },
      { status: 500 }
    );
  }
}
