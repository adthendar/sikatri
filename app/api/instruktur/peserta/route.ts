import { JUDUL_UNIT_SKKNI, KODE_UNIT_SKKNI } from "@/lib/unit-skkni";
import { randomInt } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { persetujuanBerlaku } from "@/lib/persetujuan";
import { prisma } from "@/lib/prisma";
import { jadwalSchema } from "@/lib/jadwal-kelas";
import { siapkanInstrumenAngkatan } from "@/lib/instrumen-tes";
import { angkatanInstruktur, rekapInstruktur } from "@/lib/akses-instruktur";
import { getInstrukturSession } from "@/lib/instruktur-server";

const buatAngkatanSchema = z.object({
  action: z.literal("buat_angkatan"),
  jenisAngkatan: z.enum(["PENELITIAN", "UJI_COBA", "DEMO"]).default("PENELITIAN"),
  nama: z.string().trim().min(2, "Nama angkatan minimal 2 karakter").max(120),
  kejuruan: z.string().trim().min(2).max(100).default("Tata Kecantikan"),
  lokasi: z.string().trim().min(2).max(100).default("UPT BLK Jember"),
  kodeUnit: z.string().trim().min(2).max(50).default(KODE_UNIT_SKKNI),
  judulUnit: z
    .string()
    .trim()
    .min(2)
    .max(200)
    .default(JUDUL_UNIT_SKKNI),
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

const tambahPesertaSchema = z.object({
  action: z.literal("tambah_peserta"),
  angkatanId: z.uuid(),
  jumlahPeserta: buatAngkatanSchema.shape.jumlahPeserta.unwrap().default(1),
});

const resetKodeSchema = z.object({
  action: z.literal("reset_kode"),
  pesertaId: z.string().uuid("ID peserta tidak valid"),
});

const aturPengajarSchema = z.object({
  action: z.literal("atur_pengajar"),
  angkatanId: z.uuid(),
  email: z.string().trim().email().max(254),
  ditugaskan: z.boolean(),
});

const postUnionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("atur_jadwal"), angkatanId: z.uuid(), jadwalKelas: jadwalSchema }),
  buatAngkatanSchema,
  tambahPesertaSchema,
  resetKodeSchema,
  aturPengajarSchema,
]);

const hapusLogSchema = z.union([
  z.object({
    action: z.literal("hapus_log_angkatan").optional(),
    angkatanId: z.string().uuid(),
  }),
  z.object({
    action: z.literal("hapus_log_peserta"),
    pesertaId: z.string().uuid(),
  }),
]);

const ALFABET_KODE = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateKodeAkses(panjang = 6): string {
  let hasil = "";
  for (let i = 0; i < panjang; i++) {
    hasil += ALFABET_KODE[randomInt(0, ALFABET_KODE.length)];
  }
  return hasil;
}

async function simpanPesertaBaru(
  tx: Prisma.TransactionClient,
  angkatanId: string,
  prefix: string,
  akses: { kodeAkses: string; kodeAksesHash: string }[],
) {
  const akun = await tx.peserta.findMany({
    where: { kodePeserta: { startsWith: `${prefix}-` } },
    select: { kodePeserta: true },
  });

  let nomorAwal = 1;
  for (const { kodePeserta } of akun) {
    const akhiran = kodePeserta.slice(prefix.length + 1);
    const nomor = Number(akhiran);
    if (/^\d+$/.test(akhiran) && Number.isSafeInteger(nomor) && nomor >= nomorAwal) {
      nomorAwal = nomor + 1;
    }
  }

  const peserta = akses.map(({ kodeAkses, kodeAksesHash }, indeks) => ({
    kodePeserta: `${prefix}-${String(nomorAwal + indeks).padStart(2, "0")}`,
    kodeAkses,
    kodeAksesHash,
  }));
  await tx.peserta.createMany({
    data: peserta.map(({ kodePeserta, kodeAksesHash }) => ({
      angkatanId, kodePeserta, kodeAksesHash,
      formPretest: /[02468]$/.test(kodePeserta) ? "B" : "A",
    })),
  });
  return peserta.map(({ kodePeserta, kodeAkses }) => ({ kodePeserta, kodeAkses }));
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
  nilai_praktik: number | null;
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
        where: {
          angkatan: angkatanInstruktur(session.instruktur.id),
          ...(pesertaIdParam
            ? { id: pesertaIdParam }
            : { kodePeserta: kodePesertaParam!.toUpperCase() }),
        },
        select: {
          id: true,
          kodePeserta: true,
          namaPanggilan: true,
          persetujuanAt: true,
          persetujuanVersi: true,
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
              instrumen: { select: { id: true, judul: true, soalJson: true } },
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

      const instrumen = pesertaDetail.statusTes.flatMap(({ jenis, instrumen }) =>
        instrumen ? [{ jenis, ...instrumen }] : []
      );
      return NextResponse.json({ detail: pesertaDetail, instrumen });
    }

    const includeRekap = url.searchParams.get("rekap") === "1";

    const [angkatanList, pesertaList] = await Promise.all([
      prisma.angkatan.findMany({
        where: angkatanInstruktur(session.instruktur.id),
        orderBy: { createdAt: "desc" },
        include: {
        pengajar: { select: { instruktur: { select: { nama: true, email: true } } } },
          _count: {
            select: { peserta: true },
          },
        },
      }),
      prisma.peserta.findMany({
        where: { angkatan: angkatanInstruktur(session.instruktur.id) },
        orderBy: [{ createdAt: "asc" }, { kodePeserta: "asc" }],
        select: {
          id: true,
          angkatanId: true,
          kodePeserta: true,
          namaPanggilan: true,
          persetujuanAt: true,
          persetujuanVersi: true,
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

    const angkatanPublik = angkatanList.map(({ instrukturId, pengajar, ...angkatan }) => ({
      ...angkatan,
      bisaAturPengajar: instrukturId === session.instruktur.id,
      pengajar: pengajar.map(({ instruktur }) => instruktur),
    }));

    const pesertaPublik = pesertaList.map((peserta) => ({
      ...peserta,
      persetujuanAt: persetujuanBerlaku(peserta) ? peserta.persetujuanAt : null,
    }));
    if (!includeRekap) {
      return NextResponse.json({ angkatanList: angkatanPublik, pesertaList: pesertaPublik });
    }

    const rawRekap = await rekapInstruktur<RekapPesertaRow>(session.instruktur.id);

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
        nilai_praktik: row.nilai_praktik,
        rata_kuis_materi:
          row.rata_kuis_materi !== null && row.rata_kuis_materi !== undefined
            ? Number(row.rata_kuis_materi)
            : null,
      };
    });

    return NextResponse.json({ angkatanList: angkatanPublik, pesertaList: pesertaPublik, rekap });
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
    if (input.action === "atur_jadwal") {
      const { count } = await prisma.angkatan.updateMany({
        where: { id: input.angkatanId, ...angkatanInstruktur(session.instruktur.id) },
        data: { jadwalKelas: input.jadwalKelas },
      });
      return count ? NextResponse.json({ ok: true })
        : NextResponse.json({ error: "Angkatan tidak ditemukan." }, { status: 404 });
    }

    if (input.action === "buat_angkatan" || input.action === "tambah_peserta") {
      const angkatanLama = input.action === "tambah_peserta"
        ? await prisma.angkatan.findFirst({
            where: { id: input.angkatanId, ...angkatanInstruktur(session.instruktur.id) },
            select: {
              id: true,
              nama: true,
              peserta: {
                where: { kodePeserta: { not: "DEMO-01" } },
                orderBy: [{ createdAt: "asc" }, { kodePeserta: "asc" }],
                select: { kodePeserta: true },
              },
            },
          })
        : null;
      if (input.action === "tambah_peserta" && !angkatanLama) {
        return NextResponse.json({ error: "Angkatan tidak ditemukan." }, { status: 404 });
      }

      const kodeBernomor = angkatanLama?.peserta.find(
        ({ kodePeserta }) => /^[A-Z0-9-]{2,16}-\d+$/.test(kodePeserta),
      )?.kodePeserta;
      const prefix = input.action === "buat_angkatan"
        ? input.prefixKode.toUpperCase()
        : kodeBernomor?.slice(0, kodeBernomor.lastIndexOf("-")) ?? "JBR-TK";
      const akses = await Promise.all(Array.from({ length: input.jumlahPeserta }, async () => {
        const kodeAkses = generateKodeAkses();
        return { kodeAkses, kodeAksesHash: await bcrypt.hash(kodeAkses, 10) };
      }));

      const hasil = await prisma.$transaction(async (tx) => {
        // Ambil kunci sebelum pembacaan pertama agar snapshot MySQL melihat nomor terbaru.
        await tx.$queryRaw`SELECT id FROM instruktur ORDER BY id LIMIT 1 FOR UPDATE`;
        if (input.action === "tambah_peserta") {
          const angkatan = await tx.angkatan.findFirst({
            where: { id: input.angkatanId, ...angkatanInstruktur(session.instruktur.id) },
            select: { id: true, nama: true },
          });
          if (!angkatan) return null;
          const pesertaBaru = await simpanPesertaBaru(tx, angkatan.id, prefix, akses);
          return { angkatan, pesertaBaru };
        }

        const tanggalMulai = input.tanggalMulai ? new Date(input.tanggalMulai) : null;
        const tanggalSelesai = input.tanggalSelesai ? new Date(input.tanggalSelesai) : null;
        const angkatan = await tx.angkatan.create({
          data: {
            nama: input.nama,
            jenisAngkatan: input.jenisAngkatan,
            demo: input.jenisAngkatan === "DEMO",
            kejuruan: input.kejuruan,
            lokasi: input.lokasi,
            kodeUnit: input.kodeUnit,
            judulUnit: input.judulUnit,
            tanggalMulai: tanggalMulai && !Number.isNaN(tanggalMulai.getTime()) ? tanggalMulai : null,
            tanggalSelesai: tanggalSelesai && !Number.isNaN(tanggalSelesai.getTime()) ? tanggalSelesai : null,
            instrukturId: session.instruktur.id,
          },
        });
        await siapkanInstrumenAngkatan(tx, angkatan.id);
        const pesertaBaru = await simpanPesertaBaru(tx, angkatan.id, prefix, akses);
        return { angkatan, pesertaBaru };
      });
      if (!hasil) {
        return NextResponse.json({ error: "Angkatan tidak ditemukan." }, { status: 404 });
      }

      return NextResponse.json(
        { ok: true, ...hasil },
        { status: 201, headers: { "Cache-Control": "no-store" } },
      );
    }

    if (input.action === "atur_pengajar") {
      const angkatan = await prisma.angkatan.findFirst({
        where: { id: input.angkatanId, instrukturId: session.instruktur.id },
        select: { id: true },
      });
      if (!angkatan) {
        return NextResponse.json({ error: "Angkatan tidak ditemukan." }, { status: 404 });
      }
      const pengajar = await prisma.instruktur.findFirst({
        where: { email: input.email },
        select: { id: true, nama: true },
      });
      if (!pengajar || pengajar.id === session.instruktur.id) {
        return NextResponse.json({ error: "Gunakan email instruktur lain yang sudah terdaftar." }, { status: 400 });
      }
      const data = { angkatanId: angkatan.id, instrukturId: pengajar.id };
      if (input.ditugaskan) {
        await prisma.pengajarAngkatan.createMany({ data, skipDuplicates: true });
      } else {
        await prisma.pengajarAngkatan.deleteMany({ where: data });
      }
      return NextResponse.json({ ok: true, nama: pengajar.nama });
    }

    const peserta = await prisma.peserta.findFirst({
      where: { id: input.pesertaId, angkatan: angkatanInstruktur(session.instruktur.id) },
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

    const reset = await prisma.peserta.updateMany({
      where: { id: peserta.id, angkatan: angkatanInstruktur(session.instruktur.id) },
      data: {
        kodeAksesHash,
        gagalLogin: 0,
        terkunciSampai: null,
      },
    });

    if (reset.count === 0) {
      return NextResponse.json({ error: "Peserta tidak ditemukan." }, { status: 404 });
    }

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
        { error: "ID angkatan atau siswa tidak valid." },
        { status: 400 }
      );
    }

    const akses = angkatanInstruktur(session.instruktur.id);
    const target = parsed.data;
    const hasil = await prisma.$transaction(async (tx) => {
      let pengguna: Prisma.PesertaWhereInput;
      let label: { angkatan: string } | { peserta: string };
      if ("pesertaId" in target) {
        const siswa = await tx.peserta.findFirst({
          where: { id: target.pesertaId, angkatan: akses },
          select: { id: true, namaPanggilan: true, kodePeserta: true },
        });
        if (!siswa) return null;
        pengguna = { id: siswa.id };
        label = { peserta: siswa.namaPanggilan || siswa.kodePeserta };
      } else {
        const angkatan = await tx.angkatan.findFirst({
          where: { id: target.angkatanId, ...akses },
          select: { id: true, nama: true },
        });
        if (!angkatan) return null;
        pengguna = { angkatanId: angkatan.id };
        label = { angkatan: angkatan.nama };
      }

      const eventAR = await tx.eventAR.deleteMany({
        where: { sesi: { peserta: pengguna } },
      });
      const sesiAR = await tx.sesiAR.deleteMany({
        where: { peserta: pengguna },
      });
      const progresMateri = await tx.progresMateri.deleteMany({
        where: { peserta: pengguna },
      });
      const progresLangkah = await tx.progresLangkah.deleteMany({
        where: { peserta: pengguna },
      });
      const penilaianPraktik = await tx.penilaianPraktik.deleteMany({ where: { peserta: pengguna } });
      const statusTes = await tx.statusTes.deleteMany({
        where: { peserta: pengguna },
      });

      return {
        ...label,
        deleted: {
          eventAR: eventAR.count,
          sesiAR: sesiAR.count,
          progresMateri: progresMateri.count,
          progresLangkah: progresLangkah.count,
          statusTes: statusTes.count,
          penilaianPraktik: penilaianPraktik.count,
        },
      };
    }, { isolationLevel: "RepeatableRead" });

    if (!hasil) {
      return NextResponse.json({ error: "Angkatan atau siswa tidak ditemukan." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, ...hasil });
  } catch (error) {
    console.error("Error DELETE /api/instruktur/peserta:", error);
    return NextResponse.json(
      { error: "Gagal mereset hasil belajar." },
      { status: 500 }
    );
  }
}
