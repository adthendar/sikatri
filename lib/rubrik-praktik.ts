import { z } from "zod";

export const VERSI_RUBRIK_PRAKTIK = "sikatri-praktik-v1";

export const INDIKATOR_PRAKTIK = [
  { id: "persiapan", label: "Persiapan dan kebersihan", panduan: "Siapkan model, tangan, alat, dan bahan dengan bersih." },
  { id: "pemetaan", label: "Pemetaan area koreksi", panduan: "Kenali kemerahan, noda gelap, dan area wajah yang perlu dikoreksi." },
  { id: "korektor", label: "Primer dan korektor", panduan: "Pakai lapisan tipis dan pilih produk yang sesuai pada zona yang tepat." },
  { id: "foundation", label: "Foundation dan pembauran", panduan: "Ratakan warna kulit dengan tepukan tanpa menggeser korektor." },
  { id: "dimensi", label: "Shading, highlight, dan bedak", panduan: "Baurkan dimensi wajah dan kendalikan kilap sambil menjaga highlight." },
  { id: "evaluasi", label: "Evaluasi hasil akhir", panduan: "Bandingkan sebelum dan sesudah dan jelaskan area yang perlu diperbaiki." },
] as const;

export const SKALA_PRAKTIK = [
  { nilai: 0, label: "Belum ditunjukkan" },
  { nilai: 1, label: "Perlu banyak arahan" },
  { nilai: 2, label: "Perlu sedikit arahan" },
  { nilai: 3, label: "Mandiri dan tepat" },
] as const;

type Kriteria = (typeof INDIKATOR_PRAKTIK)[number]["id"];
const batasSkor = z.number().int().min(0).max(SKALA_PRAKTIK.length - 1);
export const indikatorPraktikSchema = z.strictObject(
  Object.fromEntries(INDIKATOR_PRAKTIK.map(({ id }) => [id, batasSkor])) as Record<Kriteria, typeof batasSkor>
);
export type IndikatorPraktik = z.infer<typeof indikatorPraktikSchema>;

export function nilaiPraktik(indikator: IndikatorPraktik) {
  const jumlah = INDIKATOR_PRAKTIK.reduce((total, { id }) => total + indikator[id], 0);
  return Math.round(jumlah * 100 / (INDIKATOR_PRAKTIK.length * (SKALA_PRAKTIK.length - 1)));
}
