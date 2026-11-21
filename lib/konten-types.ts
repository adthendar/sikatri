/**
 * Tipe data terstruktur untuk konten pembelajaran dan evaluasi bawaan aplikasi
 * (kolom JSON `materi.konten_json`, `tautan_tes.soal_json`, `status_tes.jawaban_json`).
 */

export type JenisTesEnum =
  | "PRETEST"
  | "POSTTEST"
  | "ANGKET_LITERASI_DIGITAL"
  | "ANGKET_EFIKASI_DIRI";

export interface BagianMateri {
  judul: string;
  uraian: string;
  poinPenting: string[];
  anatomiTarget: string;
  alatBahan: string[];
  tipsKlinis: string;
  sikatriSlug?: string;
  contohGambar?: { url: string; alt: string };
}

export interface KuisCepatMateri {
  id: string;
  tanya: string;
  opsi: string[];
  kunciIndex: number;
  pembahasan: string;
}

export interface KontenMateriJson {
  subjudul: string;
  tujuanPembelajaran: string[];
  bagian: BagianMateri[];
  kuisCepat: KuisCepatMateri[];
}

export interface SoalPilihanGanda {
  id: string;
  pertanyaan: string;
  opsi: string[];
  kunciIndex: number;
  pembahasan: string;
  kompetensi: string;
}

export interface PernyataanAngket {
  id: string;
  pernyataan: string;
  dimensi: string;
}

export type SoalTesJson = SoalPilihanGanda[] | PernyataanAngket[];

export interface ProgresMateriServer {
  materiId: string;
  jumlahBuka?: number;
  pertamaDibukaAt?: string | null;
  terakhirDibukaAt?: string | null;
  skorKuis?: number | null;
  selesai?: boolean;
}

export interface StatusTesServer {
  jenis: JenisTesEnum;
  dibukaAt?: string | null;
  selesaiAt?: string | null;
  nilai?: number | null;
  benar?: number | null;
  totalSoal?: number | null;
  jawabanJson?: Record<string, number> | null;
  revisiNilai?: number;
}

export function evaluasiTercatat(
  status: { selesaiAt?: Date | string | null; nilai?: number | null } | null | undefined
) {
  return status != null && (status.selesaiAt != null || status.nilai != null);
}

export interface PenilaianPraktikPeserta {
  nilai: number;
  catatan: string;
  dinilaiAt: string;
}
