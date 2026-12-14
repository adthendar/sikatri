import { z } from "zod";
import { dataTambahan, eksporButir, kolomTambahan } from "@/lib/ekspor-penelitian";
import { NextResponse } from "next/server";
import { rekapInstruktur } from "@/lib/akses-instruktur";
import { getInstrukturSession } from "@/lib/instruktur-server";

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
  versi_rubrik_praktik: string | null;
  praktik_dinilai_at: Date | null;
}

const CSV_HEADERS = [
  "kode_peserta",
  "angkatan",
  "materi_dibuka",
  "total_materi",
  "total_buka_materi",
  "jumlah_sesi_ar",
  "total_detik_ar",
  "total_foto_ar",
  "variasi_sikatri_dicoba",
  "langkah_selesai",
  "total_langkah",
  "pretest_dibuka",
  "posttest_dibuka",
  "last_login_at",
  "nilai_pretest",
  "nilai_posttest",
  "skor_literasi_digital",
  "skor_efikasi_diri",
  "rata_kuis_materi",
  "nilai_praktik",
  "versi_rubrik_praktik",
  "praktik_dinilai_at",
  ...kolomTambahan,
] as const;

function escapeCsvCell(value: string | number | boolean | null): string {
  if (value === null || value === undefined) return "";
  const raw = String(value);
  // Cegah formula injection saat dibuka di Excel
  const safe = /^\s*[=+\-@]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function unduh(lines: string[], file: string) {
  return new NextResponse(lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${file}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

export async function GET(request: Request) {
  try {
    const session = await getInstrukturSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
    }

    const url = new URL(request.url);
    const waktu = new Date();
    if (url.searchParams.get("format") === "butir") {
      const id = z.uuid().safeParse(url.searchParams.get("angkatanId"));
      if (!id.success) return NextResponse.json({ error: "Pilih satu angkatan." }, { status: 400 });
      const data = await eksporButir(session.instruktur.id, id.data);
      if (!data) return NextResponse.json({ error: "Angkatan tidak ditemukan." }, { status: 404 });
      const kolom = ["kode_peserta", "jenis_instrumen", "id_butir", "kompetensi_atau_dimensi", "jawaban", "benar", "instrumen_id"] as const;
      return unduh([kolom.join(","), ...data.map(b => kolom.map(k => escapeCsvCell(b[k])).join(","))], "jawaban_per_butir");
    }
    const filterAngkatan = url.searchParams.get("angkatan")?.trim();

    const rows = await rekapInstruktur<RekapPesertaRow>(session.instruktur.id, {
      angkatanId: url.searchParams.get("angkatanId")?.trim(),
      angkatan: filterAngkatan,
    });

    const lines: string[] = [CSV_HEADERS.join(",")];

    const tambahan = await dataTambahan(session.instruktur.id, rows.map(r => r.kode_peserta), waktu);
    for (const row of rows) {
      const detail = tambahan.get(row.kode_peserta);
      if (!detail) continue;
      if (Number(row.total_materi)) {
        detail.persen_modul_dibuka = (Number(row.materi_dibuka) * 100 / Number(row.total_materi)).toFixed(2);
      }
      const cells = [
        escapeCsvCell(row.kode_peserta),
        escapeCsvCell(row.angkatan),
        escapeCsvCell(Number(row.materi_dibuka)),
        escapeCsvCell(Number(row.total_materi)),
        escapeCsvCell(Number(row.total_buka_materi)),
        escapeCsvCell(Number(row.jumlah_sesi_ar)),
        escapeCsvCell(Number(row.total_detik_ar)),
        escapeCsvCell(Number(row.total_foto_ar)),
        escapeCsvCell(Number(row.variasi_sikatri_dicoba)),
        escapeCsvCell(Number(row.langkah_selesai)),
        escapeCsvCell(Number(row.total_langkah)),
        escapeCsvCell(Boolean(row.pretest_dibuka)),
        escapeCsvCell(Boolean(row.posttest_dibuka)),
        escapeCsvCell(row.last_login_at ? row.last_login_at.toISOString() : ""),
        escapeCsvCell(
          row.nilai_pretest !== null && row.nilai_pretest !== undefined
            ? Number(row.nilai_pretest)
            : ""
        ),
        escapeCsvCell(
          row.nilai_posttest !== null && row.nilai_posttest !== undefined
            ? Number(row.nilai_posttest)
            : ""
        ),
        escapeCsvCell(
          row.skor_literasi_digital !== null && row.skor_literasi_digital !== undefined
            ? Number(row.skor_literasi_digital)
            : ""
        ),
        escapeCsvCell(
          row.skor_efikasi_diri !== null && row.skor_efikasi_diri !== undefined
            ? Number(row.skor_efikasi_diri)
            : ""
        ),
        escapeCsvCell(
          row.rata_kuis_materi !== null && row.rata_kuis_materi !== undefined
            ? Number(row.rata_kuis_materi)
            : ""
        ),
        escapeCsvCell(row.nilai_praktik),
        escapeCsvCell(row.versi_rubrik_praktik),
        escapeCsvCell(row.praktik_dinilai_at?.toISOString() ?? null),
        ...kolomTambahan.map(k => escapeCsvCell(detail[k])),
      ];
      lines.push(cells.join(","));
    }

    return unduh(lines, "rekap_peserta");
  } catch (error) {
    console.error("Error GET /instruktur/ekspor:", error);
    return NextResponse.json(
      { error: "Gagal mengekspor data rekap CSV." },
      { status: 500 }
    );
  }
}
