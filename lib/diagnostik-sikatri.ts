export const BATAS_TEORI = 75;
export const BATAS_TEORI_DENGAN_KELEMAHAN = 80;

export function tentukanStatusTeori(nilaiPosttest: number | null, adaKelemahan: boolean) {
  if (nilaiPosttest === null) return "BELUM_SELESAI";
  return nilaiPosttest < BATAS_TEORI ||
    (nilaiPosttest < BATAS_TEORI_DENGAN_KELEMAHAN && adaKelemahan)
    ? "PERLU_PENGUATAN"
    : "TUNTAS";
}

export function perluDinilaiPraktik(langkahSelesai: number, totalLangkah: number, nilaiPraktik: number | null) {
  return totalLangkah > 0 && langkahSelesai >= totalLangkah && nilaiPraktik === null;
}

export function statusJadwalAngkatan(
  mulai: Date | null, selesai: Date | null, waktu = new Date(),
): keyof typeof LABEL_JADWAL_ANGKATAN {
  if (!mulai && !selesai) return "TANPA_JADWAL";
  const hari = new Date(waktu.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
  if (selesai && selesai.toISOString().slice(0, 10) < hari) return "SELESAI";
  if (mulai && mulai.toISOString().slice(0, 10) > hari) return "AKAN_DATANG";
  return "AKTIF";
}

export const LABEL_JADWAL_ANGKATAN = {
  AKTIF: "Aktif",
  SELESAI: "Jadwal selesai",
  AKAN_DATANG: "Akan datang",
  TANPA_JADWAL: "Tanpa jadwal",
} as const;
