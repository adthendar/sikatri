import { persetujuanBerlaku } from "@/lib/persetujuan";
import { NextResponse } from "next/server";
import { JenisTes } from "@prisma/client";
import { z } from "zod";
import { evaluasiTercatat } from "@/lib/konten-types";
import { prisma } from "@/lib/prisma";
import { instrumenPeserta, simpanHasilTes } from "@/lib/instrumen-tes";
import { permintaanSesuaiPeserta } from "@/lib/cakupan-peserta";
import { getPesertaSession } from "@/lib/session";
import { nilaiInstrumen, tesSatuPengiriman } from "@/lib/penilaian";

const tesProgresSchema = z.object({
  jenis: z.nativeEnum(JenisTes),
  jawaban: z.record(z.string(), z.number().int().nonnegative()).optional(),
  selesai: z.boolean().optional(),
  instrumenId: z.uuid().optional(),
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
    if (!permintaanSesuaiPeserta(request, session.pesertaId)) {
      return NextResponse.json({ error: "Akun peserta telah berganti." }, { status: 409 });
    }
    if (!persetujuanBerlaku(session)) {
      return NextResponse.json({ error: "Persetujuan peserta diperlukan." }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    const parsed = tesProgresSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Data evaluasi tidak valid." }, { status: 400 });
    }

    const { jenis, jawaban, instrumenId } = parsed.data;
    const now = new Date();
    const kunci = { pesertaId: session.pesertaId, jenis };
    const where = { pesertaId_jenis: kunci };
    const satuPengiriman = tesSatuPengiriman(jenis);

    const statusLama = await prisma.statusTes.findUnique({ where });
    if (statusLama && (!jawaban || (satuPengiriman && evaluasiTercatat(statusLama)))) {
      return NextResponse.json({ ok: true, status: statusLama });
    }

    const daftarInstrumen = await instrumenPeserta(session.angkatanId, session.pesertaId);
    const instrumen = daftarInstrumen.find((item) => item.jenis === jenis);
    if (!instrumen) {
      return NextResponse.json({ error: "Evaluasi ini tidak aktif." }, { status: 400 });
    }

    if (!jawaban) {
      await prisma.statusTes.createMany({ data: { ...kunci, form: instrumen.form, instrumenId: instrumen.id, dibukaAt: now }, skipDuplicates: true });
      const status = await prisma.statusTes.findUniqueOrThrow({ where });
      return NextResponse.json({ ok: true, status });
    }

    if (instrumen.id !== instrumenId) {
      return NextResponse.json(
        { error: "Versi soal berbeda. Buka ulang halaman Tes sebelum mengirim jawaban." },
        { status: 409 }
      );
    }

    const nilai = nilaiInstrumen(jenis, instrumen.soalJson, jawaban);
    if (!nilai) {
      return NextResponse.json(
        { error: "Periksa kembali jawaban. Semua butir harus diisi dengan pilihan yang valid." },
        { status: 400 }
      );
    }

    const status = await simpanHasilTes({
      ...kunci, form: instrumen.form, instrumenId: instrumen.id, jawaban, nilai, waktu: now,
    });
    return NextResponse.json({ ok: true, status });
  } catch (error) {
    console.error("Error POST /api/progres/tes:", error);
    return NextResponse.json({ error: "Gagal mencatat evaluasi." }, { status: 500 });
  }
}
