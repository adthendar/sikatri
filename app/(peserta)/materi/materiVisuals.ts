export type BeautyFilterPreset =
  | "primer"
  | "korektor-foundation"
  | "full-beauty";

export interface MateriStudioVisual {
  urutan: number;
  imageSrc: string;
  alt: string;
  caption: string;
  stageTag: string;
  preset: BeautyFilterPreset;
  beautyTitle: string;
  beautyDescription: string;
  referenceLabel: string;
  referenceSource: string;
  referenceUrl: string;
}

const VISUAL_BY_URUTAN: Record<number, MateriStudioVisual> = {
  1: {
    urutan: 1,
    imageSrc: "/materi/before-after-bab1-primer.jpg",
    alt: "Perbandingan sebelum dan sesudah tahap 1 primer penghalus pori pada model studio",
    caption: "Perbandingan Sebelum & Sesudah Tahap 1: Primer Penghalus Pori",
    stageTag: "Tahap 1 · Analisis Kulit & Primer",
    preset: "primer",
    beautyTitle: "Filter Hasil Primer Penghalus Pori",
    beautyDescription:
      "Lihat langsung efek tekstur kulit yang lebih halus dan pori tersamarkan sebagai fondasi sebelum rias korektif, tanpa garis panduan latihan.",
    referenceLabel: "Bacaan Tambahan: Panduan Skin Prep & Primer",
    referenceSource: "Female Daily",
    referenceUrl: "https://editorial.femaledaily.com/",
  },
  2: {
    urutan: 2,
    imageSrc: "/materi/before-after-bab2-korektor.jpg",
    alt: "Perbandingan tahap 2 korektor hijau-oranye dan tahap 3 foundation merata pada model studio",
    caption:
      "Perbandingan Tahap 2 Korektor Hijau-Oranye & Tahap 3 Foundation Merata",
    stageTag: "Tahap 2–3 · Color Corrector & Foundation",
    preset: "korektor-foundation",
    beautyTitle: "Filter Hasil Korektor & Foundation Merata",
    beautyDescription:
      "Rasakan pratinjau hasil warna kulit yang sudah dinetralkan dari kemerahan jerawat serta flek gelap dengan alas bedak menyatu alami.",
    referenceLabel: "Bacaan Tambahan: Panduan Color Corrector & Foundation",
    referenceSource: "Bobbi Brown",
    referenceUrl: "https://www.bobbibrowncosmetics.com/how-to",
  },
  3: {
    urutan: 3,
    imageSrc: "/materi/before-after-bab3-final.jpg",
    alt: "Perbandingan sebelum dan sesudah rias wajah sikatri lengkap dengan shading, highlight, dan bedak",
    caption:
      "Perbandingan Sebelum & Sesudah Rias Wajah Sikatri Lengkap (Shading, Highlight, Bedak)",
    stageTag: "Tahap 4–6 · Shading, Highlight & Bedak",
    preset: "full-beauty",
    beautyTitle: "Filter Hasil Jadi Rias Wajah Sikatri Lengkap",
    beautyDescription:
      "Pratinjau hasil akhir rias wajah korektif penuh dengan dimensi shading lembut, highlight alami, dan penguncian bedak halus.",
    referenceLabel: "Bacaan Tambahan: Teknik Contour, Highlight & Setting",
    referenceSource: "MECCA Beauty",
    referenceUrl: "https://www.mecca.com/en-au/mecca-memo/",
  },
};

export function getMateriStudioVisual(urutan: number): MateriStudioVisual {
  if (urutan === 1) return VISUAL_BY_URUTAN[1];
  if (urutan === 2) return VISUAL_BY_URUTAN[2];
  return VISUAL_BY_URUTAN[3];
}
