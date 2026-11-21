import { randomInt } from "node:crypto";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getInstrukturSession } from "@/lib/supabase-server";

const buatAngkatanSchema = z.object({
  action: z.literal("buat_angkatan"),
  nama: z.string().trim().min(2, "Nama angkatan minimal 2 karakter").max(120),
  kejuruan: z.string().trim().min(2).max(100).default("Tata Kecantikan"),
  lokasi: z.string().trim().min(2).max(100).default("UPT BLK Jember"),
  kodeUnit: z.string().trim().min(2).max(50).default("S.96KEC01.032.2"),
  judulUnit: z
    .string()
    .trim()
    .min(2)
    .max(200)
    .default("Merias Wajah Karakter dan Efek Khusus (Sikatri)"),
  tanggalMulai: z.string().optional().nullable(),
  tanggalSelesai: z.string().optional().nullable(),
  jumlahPeserta: z.number().int().min(1).max(50).default(16),
  prefixKode: z
    .string()
    .trim()
    .min(2)
    .max(16)
    .regex(/^[A-Za-z0-9-]+$/, "Prefix kode hanya boleh huruf, angka, dan tanda hubung")
    .default("JBR-TK"),
});

const resetKodeSchema = z.object({
  action: z.literal("reset_kode"),
  pesertaId: z.string().uuid("ID peserta tidak valid"),
});

const postUnionSchema = z.discriminatedUnion("action", [
  buatAngkatanSchema,
  resetKodeSchema,
]);

const hapusLogSchema = z.object({
  action: z.literal("hapus_log_angkatan").optional(),
  angkatanId: z.string().uuid("ID angkatan tidak valid"),
});

const ALFABET_KODE = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateKodeAkses(panjang = 6): string {
  let hasil = "";
  for (let i = 0; i < panjang; i++) {
    hasil += ALFABET_KODE[randomInt(0, ALFABET_KODE.length)];
  }
  return hasil;
}

interface RekapPesertaRow {
  kode_peserta: string;
  angkatan: string;
  materi_dibuka: bigint | number;
  total_materi: bigint | number;
  total_buka_materi: bigint | number;
  jumlah_sesi_ar: bigint | number;
  total_detik_ar: bigint | number;
  total_foto_ar: bigint | number;
  variasi_sikatri_dicoba: bigint | number;
  langkah_selesai: bigint | number;
  total_langkah: bigint | number;
  pretest_dibuka: boolean;
  posttest_dibuka: boolean;
  last_login_at: Date | null;
  nilai_pretest: number | null;
  nilai_posttest: number | null;
  skor_literasi_digital: number | null;
  skor_efikasi_diri: number | null;
  rata_kuis_materi: unknown;
}

export async function GET(request: Request) {
  try {
    const session = await getInstrukturSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
    }

    const url = new URL(request.url);
    const pesertaIdParam = url.searchParams.get("pesertaId")?.trim();
    const kodePesertaParam = url.searchParams.get("kodePeserta")?.trim();

    // Detail bukti belajar & jawaban individu peserta untuk modal instruktur
    if (pesertaIdParam || kodePesertaParam) {
      const pesertaDetail = await prisma.peserta.findFirst({
        where: pesertaIdParam
          ? { id: pesertaIdParam }
          : { kodePeserta: kodePesertaParam!.toUpperCase() },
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
              kodeUnit: true,
              judulUnit: true,
            },
          },
          progresMateri: {
            orderBy: { materi: { urutan: "asc" } },
            select: {
              materiId: true,
              pertamaDibukaAt: true,
              terakhirDibukaAt: true,
              jumlahBuka: true,
              skorKuis: true,
              selesai: true,
              materi: {
                select: {
                  urutan: true,
                  judul: true,
                },
              },
            },
          },
          progresLangkah: {
            orderBy: { langkah: { urutan: "asc" } },
            select: {
              langkahId: true,
              selesaiAt: true,
              catatan: true,
              langkah: {
                select: {
                  urutan: true,
                  judul: true,
                },
              },
            },
          },
          statusTes: {
            select: {
              jenis: true,
              dibukaAt: true,
              selesaiAt: true,
              nilai: true,
              benar: true,
              totalSoal: true,
              jawabanJson: true,
            },
          },
          sesiAR: {
            orderBy: { mulaiAt: "desc" },
            take: 10,
            select: {
              id: true,
              mulaiAt: true,
              selesaiAt: true,
              durasiDetik: true,
              rataFps: true,
              jumlahFoto: true,
              perangkat: true,
            },
          },
        },
      });

      if (!pesertaDetail) {
        return NextResponse.json(
          { error: "Peserta tidak ditemukan." },
          { status: 404 }
        );
      }

      const instrumen = await prisma.tautanTes.findMany({
        select: {
          jenis: true,
          judul: true,
          soalJson: true,
        },
      });

      return NextResponse.json({
        detail: pesertaDetail,
        instrumen,
      });
    }

    const includeRekap = url.searchParams.get("rekap") === "1";

    const [angkatanList, pesertaList] = await Promise.all([
      prisma.angkatan.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          _count: {
            select: { peserta: true },
          },
        },
      }),
      prisma.peserta.findMany({
        orderBy: [{ createdAt: "asc" }, { kodePeserta: "asc" }],
        select: {
          id: true,
          angkatanId: true,
          kodePeserta: true,
          namaPanggilan: true,
          persetujuanAt: true,
          lastLoginAt: true,
          gagalLogin: true,
          terkunciSampai: true,
          createdAt: true,
          angkatan: {
            select: {
              id: true,
              nama: true,
            },
          },
        },
      }),
    ]);

    if (!includeRekap) {
      return NextResponse.json({ angkatanList, pesertaList });
    }

    const rawRekap = await prisma.$queryRaw<RekapPesertaRow[]>`
      SELECT * FROM rekap_peserta ORDER BY kode_peserta ASC
    `;

    const pesertaByKode = new Map(
      pesertaList.map((p) => [p.kodePeserta, p])
    );

    const rekap = rawRekap.map((row) => {
      const namaPanggilan =
        pesertaByKode.get(row.kode_peserta)?.namaPanggilan ?? null;
      return {
        kode_peserta: row.kode_peserta,
        nama_panggilan: namaPanggilan,
        nama: namaPanggilan ?? row.kode_peserta,
        angkatan: row.angkatan,
        materi_dibuka: Number(row.materi_dibuka),
        total_materi: Number(row.total_materi),
        total_buka_materi: Number(row.total_buka_materi),
        jumlah_sesi_ar: Number(row.jumlah_sesi_ar),
        total_detik_ar: Number(row.total_detik_ar),
        total_foto_ar: Number(row.total_foto_ar),
        variasi_sikatri_dicoba: Number(row.variasi_sikatri_dicoba),
        langkah_selesai: Number(row.langkah_selesai),
        total_langkah: Number(row.total_langkah),
        pretest_dibuka: Boolean(row.pretest_dibuka),
        posttest_dibuka: Boolean(row.posttest_dibuka),
        last_login_at: row.last_login_at ? row.last_login_at.toISOString() : null,
        nilai_pretest:
          row.nilai_pretest !== null && row.nilai_pretest !== undefined
            ? Number(row.nilai_pretest)
            : null,
        nilai_posttest:
          row.nilai_posttest !== null && row.nilai_posttest !== undefined
            ? Number(row.nilai_posttest)
            : null,
        skor_literasi_digital:
          row.skor_literasi_digital !== null && row.skor_literasi_digital !== undefined
            ? Number(row.skor_literasi_digital)
            : null,
        skor_efikasi_diri:
          row.skor_efikasi_diri !== null && row.skor_efikasi_diri !== undefined
            ? Number(row.skor_efikasi_diri)
            : null,
        rata_kuis_materi:
          row.rata_kuis_materi !== null && row.rata_kuis_materi !== undefined
            ? Number(row.rata_kuis_materi)
            : null,
      };
    });

    return NextResponse.json({ angkatanList, pesertaList, rekap });
  } catch (error) {
    console.error("Error GET /api/instruktur/peserta:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data peserta." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getInstrukturSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = postUnionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Data permintaan tidak valid.",
        },
        { status: 400 }
      );
    }

    const input = parsed.data;

    if (input.action === "buat_angkatan") {
      const prefix = input.prefixKode.toUpperCase();

      // Cari nomor urut tertinggi yang sudah ada agar kode peserta unik tetap berformat JBR-TK-XX
      const existingWithPrefix = await prisma.peserta.findMany({
        where: { kodePeserta: { startsWith: `${prefix}-` } },
        select: { kodePeserta: true },
      });

      let startNum = 1;
      for (const item of existingWithPrefix) {
        const suffix = item.kodePeserta.slice(prefix.length + 1);
        const num = Number.parseInt(suffix, 10);
        if (!Number.isNaN(num) && num >= startNum) {
          startNum = num + 1;
        }
      }

      const pesertaPlaintext: Array<{
        kodePeserta: string;
        kodeAkses: string;
        kodeAksesHash: string;
      }> = await Promise.all(
        Array.from({ length: input.jumlahPeserta }, async (_, idx) => {
          const nomor = String(startNum + idx).padStart(2, "0");
          const kodePeserta = `${prefix}-${nomor}`;
          const kodeAkses = generateKodeAkses(6);
          const kodeAksesHash = await bcrypt.hash(kodeAkses, 10);
          return { kodePeserta, kodeAkses, kodeAksesHash };
        })
      );

      const tanggalMulai = input.tanggalMulai
        ? new Date(input.tanggalMulai)
        : null;
      const tanggalSelesai = input.tanggalSelesai
        ? new Date(input.tanggalSelesai)
        : null;

      const result = await prisma.$transaction(async (tx) => {
        const angkatan = await tx.angkatan.create({
          data: {
            nama: input.nama,
            kejuruan: input.kejuruan,
            lokasi: input.lokasi,
            kodeUnit: input.kodeUnit,
            judulUnit: input.judulUnit,
            tanggalMulai:
              tanggalMulai && !Number.isNaN(tanggalMulai.getTime())
                ? tanggalMulai
                : null,
            tanggalSelesai:
              tanggalSelesai && !Number.isNaN(tanggalSelesai.getTime())
                ? tanggalSelesai
                : null,
            instrukturId: session.instruktur.id,
          },
        });

        await tx.peserta.createMany({
          data: pesertaPlaintext.map((p) => ({
            angkatanId: angkatan.id,
            kodePeserta: p.kodePeserta,
            kodeAksesHash: p.kodeAksesHash,
          })),
        });

        return angkatan;
      });

      return NextResponse.json(
        {
          ok: true,
          angkatan: result,
          pesertaBaru: pesertaPlaintext.map(({ kodePeserta, kodeAkses }) => ({
            kodePeserta,
            kodeAkses,
          })),
        },
        { status: 201 }
      );
    }

    // Reset kode akses peserta (FR-92)
    const peserta = await prisma.peserta.findUnique({
      where: { id: input.pesertaId },
      select: { id: true, kodePeserta: true },
    });

    if (!peserta) {
      return NextResponse.json(
        { error: "Peserta tidak ditemukan." },
        { status: 404 }
      );
    }

    const kodeAksesBaru = generateKodeAkses(6);
    const kodeAksesHash = await bcrypt.hash(kodeAksesBaru, 10);

    await prisma.peserta.update({
      where: { id: peserta.id },
      data: {
        kodeAksesHash,
        gagalLogin: 0,
        terkunciSampai: null,
      },
    });

    return NextResponse.json({
      ok: true,
      pesertaId: peserta.id,
      kodePeserta: peserta.kodePeserta,
      kodeAkses: kodeAksesBaru,
    });
  } catch (error) {
    console.error("Error POST /api/instruktur/peserta:", error);
    return NextResponse.json(
      { error: "Gagal memproses data peserta." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getInstrukturSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
    }

    const url = new URL(request.url);
    const queryAngkatanId = url.searchParams.get("angkatanId");
    const body = await request.json().catch(() => null);

    const parsed = hapusLogSchema.safeParse(
      body ?? (queryAngkatanId ? { angkatanId: queryAngkatanId } : null)
    );

    if (!parsed.success) {
      return NextResponse.json(
        { error: "ID angkatan tidak valid." },
        { status: 400 }
      );
    }

    const angkatan = await prisma.angkatan.findUnique({
      where: { id: parsed.data.angkatanId },
      select: { id: true, nama: true },
    });

    if (!angkatan) {
      return NextResponse.json(
        { error: "Angkatan tidak ditemukan." },
        { status: 404 }
      );
    }

    // Hapus seluruh log pemakaian satu angkatan tanpa menghapus akun peserta (FR-96)
    const deleted = await prisma.$transaction(async (tx) => {
      const eventAR = await tx.eventAR.deleteMany({
        where: { sesi: { peserta: { angkatanId: angkatan.id } } },
      });
      const sesiAR = await tx.sesiAR.deleteMany({
        where: { peserta: { angkatanId: angkatan.id } },
      });
      const progresMateri = await tx.progresMateri.deleteMany({
        where: { peserta: { angkatanId: angkatan.id } },
      });
      const progresLangkah = await tx.progresLangkah.deleteMany({
        where: { peserta: { angkatanId: angkatan.id } },
      });
      const statusTes = await tx.statusTes.deleteMany({
        where: { peserta: { angkatanId: angkatan.id } },
      });

      return {
        eventAR: eventAR.count,
        sesiAR: sesiAR.count,
        progresMateri: progresMateri.count,
        progresLangkah: progresLangkah.count,
        statusTes: statusTes.count,
      };
    });

    return NextResponse.json({
      ok: true,
      angkatan: angkatan.nama,
      deleted,
    });
  } catch (error) {
    console.error("Error DELETE /api/instruktur/peserta:", error);
    return NextResponse.json(
      { error: "Gagal menghapus log angkatan." },
      { status: 500 }
    );
  }
}
