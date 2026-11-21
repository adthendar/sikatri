// Pemetaan 478 titik MediaPipe Face Mesh untuk Filter AR Rias Wajah Sikatri (Korektif 8 Tahap)
// Sesuai kurikulum Tata Kecantikan UPT BLK Jember (Kharisma Hermawati, S.Pd.)
// dan terkalibrasi dengan referensi rias wajah profesional:
// MECCA, Maybelline, Bobbi Brown, Charlotte Tilbury, Female Daily, dan IPSY.

export type JangkarEnum =
  | "DAHI"
  | "PELIPIS_KIRI"
  | "PELIPIS_KANAN"
  | "PIPI_KIRI"
  | "PIPI_KANAN"
  | "HIDUNG"
  | "DAGU";

export type JangkarCamelKey =
  | "dahi"
  | "pelipisKiri"
  | "pelipisKanan"
  | "pipiKiri"
  | "pipiKanan"
  | "hidung"
  | "dagu";

export type IndeksTahapSikatri = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type KodeWarnaFoundation = "ivory" | "natural" | "sawo";

export type TipeKelainanKulit = "kemerahan" | "gelap";

export interface TitikLandmark {
  x: number; // 0..1 ternormalisasi terhadap lebar video
  y: number; // 0..1 ternormalisasi terhadap tinggi video
  z?: number;
}

export interface TitikJerawatKustom {
  id: string;
  indeksLandmark: number;
  offsetX: number; // ternormalisasi terhadap lebar wajah
  offsetY: number; // ternormalisasi terhadap lebar wajah (mendukung dahi atas s.d. -0.48)
  ukuranFaktor: number; // 0.03..0.065 dari lebar wajah
  tipe?: TipeKelainanKulit; // "kemerahan" -> Korektor Hijau | "gelap" -> Korektor Oranye/Peach
  sumber?: "auto" | "manual";
  label?: string;
  kepercayaan?: number; // 0..1
}

export interface InfoTahapSikatri {
  indeks: IndeksTahapSikatri;
  nomor: string; // "1/8" .. "8/8"
  labelTombol: string;
  judul: string;
  instruksi: string;
  deskripsiTeknis: string;
  warnaAksen: string;
  jangkarDefault: JangkarEnum;
}

export interface InfoWarnaFoundation {
  kode: KodeWarnaFoundation;
  nama: string;
  rgb: [number, number, number];
  hex: string;
}

export interface InfoJangkar {
  kode: JangkarEnum;
  kunci: JangkarCamelKey;
  label: string;
  indeks: number;
  deskripsi: string;
  zonaStudio: string;
  warnaZona: string;
  tahapTerkait: IndeksTahapSikatri;
}

/**
 * 8 Tahap Filter AR Rias Wajah Sikatri (Korektif Kelainan Kulit Wajah)
 * Ketuk layar kamera untuk maju dari Tahap 0 (1/8) hingga Tahap 7 (8/8).
 */
export const DAFTAR_TAHAP_SIKATRI: InfoTahapSikatri[] = [
  {
    indeks: 0,
    nomor: "1/8",
    labelTombol: "Tahap 0: Kelainan Kulit",
    judul: "Identifikasi Kelainan Kulit Wajah",
    instruksi: "Tahap 0: Kenali kelainan kulit",
    deskripsiTeknis:
      "Auto-Scan mendeteksi titik kemerahan/jerawat serta bekas luka/flek gelap (termasuk area dahi atas), dark circle bawah mata, dan garis senyum (smile line dari cuping hidung ke sudut bibir).",
    warnaAksen: "#FB7185",
    jangkarDefault: "PIPI_KIRI",
  },
  {
    indeks: 1,
    nomor: "2/8",
    labelTombol: "Tahap 1: Primer",
    judul: "Aplikasi Primer Penghalus Pori",
    instruksi: "Tahap 1: Primer. Ratakan tipis ke seluruh wajah",
    deskripsiTeknis:
      "Lapisan primer menghaluskan tekstur pori-pori secara real-time (bilateral pore blur) di zona T-zone, dahi, pipi, dan dagu sebelum koreksi warna.",
    warnaAksen: "#38BDF8",
    jangkarDefault: "PIPI_KIRI",
  },
  {
    indeks: 2,
    nomor: "3/8",
    labelTombol: "Tahap 2: Korektor",
    judul: "Concealer Color Corrector (Hijau & Oranye)",
    instruksi:
      "Tahap 2: Korektor. Hijau untuk kemerahan, oranye untuk area gelap",
    deskripsiTeknis:
      "Korektor hijau menetralkan jerawat kemerahan, sedangkan korektor oranye/peach menetralkan bekas luka gelap di dahi/pipi, dark circle bawah mata, dan lipatan smile line.",
    warnaAksen: "#34D399",
    jangkarDefault: "PIPI_KIRI",
  },
  {
    indeks: 3,
    nomor: "4/8",
    labelTombol: "Tahap 3: Foundation",
    judul: "Perataan Foundation ke Seluruh Wajah",
    instruksi: "Tahap 3: Foundation. Ratakan sampai tersamar",
    deskripsiTeknis:
      "Foundation kuning langsat semi-transparan dengan WebGL skin smoothing diratakan dengan teknik tap/stippling hingga korektor hijau/oranye dan bekas luka tersamar halus.",
    warnaAksen: "#FBBF24",
    jangkarDefault: "PIPI_KANAN",
  },
  {
    indeks: 4,
    nomor: "5/8",
    labelTombol: "Tahap 4: Shading",
    judul: "Shading Kontur Dimensi Wajah",
    instruksi: "Tahap 4: Shading. Dahi, hidung, rahang, pipi",
    deskripsiTeknis:
      "Shading pelipis kiri & kanan (tengah dahi tetap bersih), dua garis lurus vertikal sisi batang hidung, cekungan tulang pipi dari atas telinga berhenti di garis tengah mata, dan garis rahang.",
    warnaAksen: "#D97706",
    jangkarDefault: "DAGU",
  },
  {
    indeks: 5,
    nomor: "6/8",
    labelTombol: "Tahap 5: Highlight",
    judul: "Highlight Penonjolan Struktur Wajah",
    instruksi: "Tahap 5: Highlight. Dahi, tulang hidung, bawah mata",
    deskripsiTeknis:
      "Highlight champagne pada tengah dahi, garis lurus tengah batang hidung + titik ujung hidung (teknik tanda seru), segitiga terbalik bawah mata, dan puncak tulang pipi.",
    warnaAksen: "#FACC15",
    jangkarDefault: "DAHI",
  },
  {
    indeks: 6,
    nomor: "7/8",
    labelTombol: "Tahap 6: Bedak",
    judul: "Penguncian Riasan dengan Bedak Matte",
    instruksi: "Tahap 6: Bedak. Kunci riasan",
    deskripsiTeknis:
      "Lapisan bedak tabur dilanjutkan bedak padat (velvet matte finish) mengunci foundation dan korektor tanpa meredam kilau dimensi highlight.",
    warnaAksen: "#F472B6",
    jangkarDefault: "HIDUNG",
  },
  {
    indeks: 7,
    nomor: "8/8",
    labelTombol: "Tahap 7: Sebelum vs Sesudah",
    judul: "Perbandingan Sebelum vs Sesudah Koreksi",
    instruksi: "Sebelum vs Sesudah",
    deskripsiTeknis:
      "Layar terbagi dua vertikal: sisi kiri menampilkan kondisi sebelum koreksi (Tahap 0) dan sisi kanan menampilkan hasil jadi rias wajah sikatri lengkap (Tahap 6).",
    warnaAksen: "#A78BFA",
    jangkarDefault: "HIDUNG",
  },
];

export const DAFTAR_WARNA_FOUNDATION: InfoWarnaFoundation[] = [
  {
    kode: "ivory",
    nama: "Ivory / Terang",
    rgb: [244, 214, 194],
    hex: "#F4D6C2",
  },
  {
    kode: "natural",
    nama: "Natural / Kuning Langsat",
    rgb: [228, 188, 156],
    hex: "#E4BC9C",
  },
  {
    kode: "sawo",
    nama: "Sawo Matang / Warm Tan",
    rgb: [198, 148, 114],
    hex: "#C69472",
  },
];

/**
 * Indeks utama 478 titik MediaPipe Face Mesh sesuai FSD 6.4.1
 */
export const INDEKS_JANGKAR_CAMEL: Record<JangkarCamelKey, number> = {
  dahi: 151,
  pelipisKiri: 54,
  pelipisKanan: 284,
  pipiKiri: 50,
  pipiKanan: 280,
  hidung: 1,
  dagu: 152,
};

export const INDEKS_JANGKAR: Record<JangkarEnum, number> = {
  DAHI: 151,
  PELIPIS_KIRI: 54,
  PELIPIS_KANAN: 284,
  PIPI_KIRI: 50,
  PIPI_KANAN: 280,
  HIDUNG: 1,
  DAGU: 152,
};

/**
 * Titik acuan transformasi wajah sesuai FSD 6.4.1:
 * - Lebar wajah: jarak titik 234 (pipi luar kiri) dan 454 (pipi luar kanan)
 * - Sudut kepala (roll): sudut garis antara sudut luar mata 33 dan 263
 */
export const TITIK_ACUAN_TRANSFORMASI = {
  lebarWajahKiri: 234,
  lebarWajahKanan: 454,
  mataLuarKiri: 33,
  mataLuarKanan: 263,
} as const;

/**
 * Titik jerawat kemerahan & bekas jerawat bawaan pada 478 landmark wajah (Tahap 0 & Tahap 2)
 */
export const TITIK_JERAWAT_BAWAAN: Array<{
  indeks: number;
  offsetX: number;
  offsetY: number;
  radiusFaktor: number; // proporsi dari lebarWajah
  label: string;
}> = [
  {
    indeks: 50,
    offsetX: -0.01,
    offsetY: 0.01,
    radiusFaktor: 0.046,
    label: "Jerawat Pipi Kiri",
  },
  {
    indeks: 187,
    offsetX: 0.018,
    offsetY: 0.01,
    radiusFaktor: 0.035,
    label: "Bekas Jerawat Pipi Kiri",
  },
  {
    indeks: 118,
    offsetX: 0.01,
    offsetY: 0.018,
    radiusFaktor: 0.031,
    label: "Kemerahan Pipi Kiri",
  },
  {
    indeks: 280,
    offsetX: 0.01,
    offsetY: 0.01,
    radiusFaktor: 0.044,
    label: "Jerawat Pipi Kanan",
  },
  {
    indeks: 411,
    offsetX: -0.018,
    offsetY: 0.012,
    radiusFaktor: 0.034,
    label: "Bekas Jerawat Pipi Kanan",
  },
  {
    indeks: 152,
    offsetX: -0.028,
    offsetY: -0.045,
    radiusFaktor: 0.036,
    label: "Jerawat Dagu",
  },
];

/**
 * Titik flek / hiperpigmentasi / bekas luka kecokelatan bawaan (Tahap 0 & Tahap 2 Korektor Oranye)
 */
export const TITIK_FLEK_BAWAAN: Array<{
  indeks: number;
  rxFaktor: number;
  ryFaktor: number;
  rotasiRad: number;
}> = [
  { indeks: 116, rxFaktor: 0.062, ryFaktor: 0.034, rotasiRad: 0.32 },
  { indeks: 123, rxFaktor: 0.052, ryFaktor: 0.03, rotasiRad: 0.24 },
  { indeks: 345, rxFaktor: 0.062, ryFaktor: 0.034, rotasiRad: -0.32 },
  { indeks: 352, rxFaktor: 0.052, ryFaktor: 0.03, rotasiRad: -0.24 },
];

/**
 * Jalur poligon & kurva 478 landmark yang telah dikalibrasi secara anatomis:
 * 1. Smile Line: dimulai tepat dari cuping hidung / alar base (98/327 -> 203/423 -> 206/426 -> 57/287 sudut mulut), BUKAN dari batang hidung (196/3).
 * 2. Shading Pipi: dimulai dari batas atas telinga/tulang pipi (127 -> 234 -> 123 -> 187 dan 356 -> 454 -> 352 -> 411), BERHENTI di garis vertikal tengah mata (tidak turun ke 216/436).
 * 3. Shading Dahi: terbagi menjadi pelipis kiri (21, 54, 103, 67, 109) dan pelipis kanan (251, 284, 332, 297, 338), membiarkan tengah dahi (10, 151) bebas bayangan.
 * 4. Shading Hidung: dua garis lurus vertikal tipis di sisi batang hidung dari bawah pangkal alis (193 -> 122 -> 196 -> 3 -> 51 dan 417 -> 351 -> 419 -> 248 -> 281) + bayangan lembut bawah ujung hidung (2).
 * 5. Highlight Hidung: garis lurus tipis tepat di tengah batang hidung (168 -> 6 -> 197 -> 195 -> 5) berhenti sebelum ujung + titik terpisah di ujung hidung (4) sesuai aturan "exclamation point" Charlotte Tilbury.
 */
export const JALUR_ZONA_WAJAH = {
  // Masker penuh oval wajah (untuk Foundation Tahap 3, Primer Tahap 1, dan Bedak Tahap 6)
  ovalWajah: [
    10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379,
    378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127,
    162, 21, 54, 103, 67, 109,
  ],

  // Landmarks batas atas dahi untuk ekspansi vertikal (ekstrapolasi dahi atas 18% di atas mesh)
  dahiAtasEkstensi: [103, 67, 109, 10, 338, 297, 332],

  // Dark Circle / Kantung Bawah Mata Kiri & Kanan (Tahap 0 & Tahap 2 Korektor Oranye)
  darkCircleKiri: [33, 144, 145, 153, 133, 118, 117],
  darkCircleKanan: [362, 380, 374, 373, 263, 346, 347],

  // BUG FIX #1: Smile Line / Lipatan Nasolabial Kiri & Kanan
  // Mulai tepat dari cuping hidung / alar base (98 / 327) menuju sudut bibir luar (57 / 287)
  smileLineKiri: [98, 203, 206, 57],
  smileLineKanan: [327, 423, 426, 287],

  // BUG FIX #3: Shading Dahi terpisah Kiri & Kanan (tengah dahi 10 & 151 bebas bayangan!)
  shadingDahiKiri: [21, 54, 103, 67, 109],
  shadingDahiKanan: [251, 284, 332, 297, 338],
  // Kompatibilitas jalur perimeter dahi
  shadingDahiPinggir: [21, 54, 103, 67, 109],

  // BUG FIX #4: Shading Sisi Batang Hidung Kiri & Kanan (garis lurus vertikal dari bawah pangkal alis)
  hidungKiri: [193, 122, 196, 3, 51],
  hidungKanan: [417, 351, 419, 248, 281],
  bawahUjungHidung: [98, 2, 327],

  // BUG FIX #2: Shading Cekungan Bawah Tulang Pipi Kiri & Kanan
  // Mulai dari batas atas telinga (127/234 & 356/454) miring ke bawah tulang pipi (123->187 & 352->411),
  // berhenti di garis vertikal tengah pupil / sudut luar mata (TIDAK sampai ke 216/436 dekat mulut!)
  shadingPipiKiri: [127, 234, 123, 187],
  shadingPipiKanan: [356, 454, 352, 411],

  // Shading Garis Rahang & Dagu (Tahap 4)
  rahangDagu: [
    234, 93, 132, 58, 172, 136, 150, 149, 176, 148, 152, 377, 400, 378, 379,
    365, 397, 288, 361, 323, 454,
  ],

  // BUG FIX #5: Highlight Tengah Dahi, Batang Hidung Lurus & Titik Ujung Hidung ("Exclamation Point")
  dahiHighlight: [10, 151, 9],
  tulangHidungHighlight: [168, 6, 197, 195, 5],
  ujungHidungHighlight: 4,

  // Highlight Segitiga Terbalik Bawah Mata / Under-Eye Inverted Triangle (Tahap 5)
  underEyeKiri: [33, 133, 101, 118, 117],
  underEyeKanan: [362, 263, 346, 347, 330],

  // Highlight Puncak Tulang Pipi Atas (Cheekbone C-Highlight)
  tulangPipiHighlightKiri: [116, 117, 118],
  tulangPipiHighlightKanan: [345, 346, 347],

  // Zona Pipi Kiri & Kanan untuk panduan oval putus-putus
  pipiKiriLoop: [116, 117, 118, 101, 36, 205, 187, 123],
  pipiKiriBawah: [127, 234, 123, 187],
  pipiKananLoop: [345, 346, 347, 330, 266, 425, 411, 352],
  pipiKananBawah: [356, 454, 352, 411],

  // Cutout Alis, Mata, dan Bibir (agar foundation/bedak/smoothing tidak mengaburkan mata, alis & bibir)
  alisKiri: [70, 63, 105, 66, 107],
  alisKanan: [336, 296, 334, 293, 300],
  mataKiri: [33, 160, 158, 133, 153, 144],
  mataKanan: [362, 385, 387, 263, 373, 380],
  bibirLuar: [61, 37, 0, 267, 291, 314, 17, 84],
} as const;

/**
 * Daftar 7 titik jangkar anatomi wajah sesuai chip di FSD FR-35
 */
export const DAFTAR_JANGKAR: InfoJangkar[] = [
  {
    kode: "DAHI",
    kunci: "dahi",
    label: "Dahi",
    indeks: 151,
    deskripsi: "Tengah dahi (Highlight) & pelipis kiri-kanan (Shading)",
    zonaStudio: "HIGHLIGHT & SHADING DAHI",
    warnaZona: "#FACC15",
    tahapTerkait: 5,
  },
  {
    kode: "PIPI_KIRI",
    kunci: "pipiKiri",
    label: "Pipi kiri",
    indeks: 50,
    deskripsi: "Zona korektor hijau jerawat & oranye flek pipi kiri",
    zonaStudio: "KOREKTOR HIJAU & ORANYE",
    warnaZona: "#34D399",
    tahapTerkait: 2,
  },
  {
    kode: "PIPI_KANAN",
    kunci: "pipiKanan",
    label: "Pipi kanan",
    indeks: 280,
    deskripsi: "Zona perataan foundation & koreksi pipi kanan",
    zonaStudio: "FOUNDATION & KOREKTOR",
    warnaZona: "#FB7185",
    tahapTerkait: 3,
  },
  {
    kode: "HIDUNG",
    kunci: "hidung",
    label: "Hidung",
    indeks: 1,
    deskripsi: "Sisi batang hidung (Shading) & tengah batang + ujung hidung (Highlight)",
    zonaStudio: "KONTUR & HIGHLIGHT HIDUNG",
    warnaZona: "#FACC15",
    tahapTerkait: 5,
  },
  {
    kode: "DAGU",
    kunci: "dagu",
    label: "Dagu",
    indeks: 152,
    deskripsi: "Garis rahang & dagu (Shading Kontur & Koreksi)",
    zonaStudio: "SHADING RAHANG & DAGU",
    warnaZona: "#F59E0B",
    tahapTerkait: 4,
  },
  {
    kode: "PELIPIS_KIRI",
    kunci: "pelipisKiri",
    label: "Pelipis kiri",
    indeks: 54,
    deskripsi: "Batas luar dahi & pelipis kiri (Shading Perimeter)",
    zonaStudio: "SHADING PELIPIS KIRI",
    warnaZona: "#38BDF8",
    tahapTerkait: 4,
  },
  {
    kode: "PELIPIS_KANAN",
    kunci: "pelipisKanan",
    label: "Pelipis kanan",
    indeks: 284,
    deskripsi: "Batas luar dahi & pelipis kanan (Shading Perimeter)",
    zonaStudio: "SHADING PELIPIS KANAN",
    warnaZona: "#38BDF8",
    tahapTerkait: 4,
  },
];

export const SEMUA_INDEKS_PENTING: number[] = [
  151, 54, 284, 50, 280, 1, 152, 234, 454, 33, 263,
];

export function getInfoJangkar(kode: JangkarEnum): InfoJangkar {
  return (
    DAFTAR_JANGKAR.find((item) => item.kode === kode) ?? DAFTAR_JANGKAR[1]
  );
}

export function getLabelJangkar(kode: JangkarEnum): string {
  return getInfoJangkar(kode).label;
}

export function getInfoTahap(indeks: number): InfoTahapSikatri {
  const aman = ((Math.round(indeks) % 8) + 8) % 8;
  return DAFTAR_TAHAP_SIKATRI[aman] ?? DAFTAR_TAHAP_SIKATRI[0];
}

/**
 * Mencari indeks landmark terdekat dari koordinat ketukan pengguna atau hasil Auto-Scan
 * pada layar, termasuk area dahi atas di atas landmark 10/109/338, agar titik kelainan
 * kulit menempel dan ikut bergerak mulus bersama kepala.
 */
export function cariLandmarkTerdekatDariKetukan(opsi: {
  normTapX: number; // 0..1 dalam koordinat layar canvas
  normTapY: number; // 0..1 dalam koordinat layar canvas
  landmarks: TitikLandmark[];
  cermin: boolean;
}): {
  indeksLandmark: number;
  offsetX: number;
  offsetY: number;
} {
  const { normTapX, normTapY, landmarks, cermin } = opsi;
  const targetVideoX = cermin ? 1 - normTapX : normTapX;
  const targetVideoY = normTapY;

  let indeksTerdekat = 50;
  let jarakMin = Number.POSITIVE_INFINITY;

  for (let i = 0; i < landmarks.length; i++) {
    const lm = landmarks[i];
    if (!lm) continue;
    const dx = lm.x - targetVideoX;
    const dy = lm.y - targetVideoY;
    const d = dx * dx + dy * dy;
    if (d < jarakMin) {
      jarakMin = d;
      indeksTerdekat = i;
    }
  }

  const lmTerpilih = landmarks[indeksTerdekat] ?? landmarks[50];
  const lmKiri = landmarks[234] ?? { x: 0.33, y: 0.47 };
  const lmKanan = landmarks[454] ?? { x: 0.67, y: 0.47 };
  const lebarNorm = Math.max(
    0.15,
    Math.hypot(lmKanan.x - lmKiri.x, lmKanan.y - lmKiri.y)
  );

  const layarLmX = cermin ? 1 - lmTerpilih.x : lmTerpilih.x;
  const offsetX = (normTapX - layarLmX) / lebarNorm;
  const offsetY = (normTapY - lmTerpilih.y) / lebarNorm;

  return {
    indeksLandmark: indeksTerdekat,
    offsetX: Math.max(-0.38, Math.min(0.38, offsetX)),
    // Izinkan offsetY negatif hingga -0.48 agar bekas luka di dahi atas (di atas landmark 10/109/338) tetap akurat
    offsetY: Math.max(-0.48, Math.min(0.38, offsetY)),
  };
}

/**
 * Menghasilkan 478 titik landmark wajah sintetis yang proporsional secara anatomi
 * untuk fallback pengujian otomatis maupun pratinjau studio saat webcam sintetis aktif.
 */
export function buatLandmarkWajahSintetis(waktuMs = 0): TitikLandmark[] {
  const ayunX = Math.sin(waktuMs / 1400) * 0.004;
  const ayunY = Math.cos(waktuMs / 1700) * 0.003;

  const titik: TitikLandmark[] = Array.from({ length: 478 }, (_, idx) => {
    const cincin = (idx % 12) / 12;
    const sudut = (idx / 478) * Math.PI * 2;
    const rx = 0.04 + cincin * 0.14;
    const ry = 0.05 + cincin * 0.21;
    return {
      x: 0.5 + Math.cos(sudut) * rx + ayunX,
      y: 0.49 + Math.sin(sudut) * ry + ayunY,
      z: 0,
    };
  });

  const set = (idx: number, x: number, y: number, z = 0) => {
    titik[idx] = { x: x + ayunX, y: y + ayunY, z };
  };

  // Titik Jangkar Utama & Garis Tengah Wajah (Dahi -> Batang Hidung -> Ujung Hidung -> Dagu)
  set(10, 0.5, 0.23, -0.01);
  set(151, 0.5, 0.295, -0.02); // DAHI
  set(9, 0.5, 0.355, -0.02);
  set(8, 0.5, 0.388, -0.02);
  set(168, 0.5, 0.412, -0.03); // Pangkal atas tulang hidung (antara mata)
  set(6, 0.5, 0.436, -0.04);
  set(197, 0.5, 0.458, -0.045);
  set(195, 0.5, 0.478, -0.05);
  set(5, 0.5, 0.494, -0.055); // Berhenti tepat sebelum ujung hidung
  set(4, 0.5, 0.514, -0.062); // Titik ujung hidung ("exclamation point" dot)
  set(1, 0.5, 0.518, -0.06); // HIDUNG
  set(2, 0.5, 0.534, -0.045); // Bawah ujung hidung (bayangan columella)
  set(54, 0.365, 0.32, -0.01); // PELIPIS_KIRI
  set(284, 0.635, 0.32, -0.01); // PELIPIS_KANAN
  set(50, 0.395, 0.525, -0.03); // PIPI_KIRI
  set(280, 0.605, 0.525, -0.03); // PIPI_KANAN
  set(152, 0.5, 0.722, -0.02); // DAGU
  set(175, 0.48, 0.685, -0.02);

  // Perimeter Oval Wajah Atas & Samping
  const ovalPts: Array<[number, number, number]> = [
    [10, 0.5, 0.23],
    [338, 0.54, 0.236],
    [297, 0.578, 0.252],
    [332, 0.61, 0.28],
    [284, 0.635, 0.32],
    [251, 0.654, 0.365],
    [389, 0.665, 0.415],
    [356, 0.67, 0.445],
    [454, 0.67, 0.47],
    [323, 0.665, 0.515],
    [361, 0.655, 0.56],
    [288, 0.64, 0.605],
    [397, 0.62, 0.645],
    [365, 0.595, 0.675],
    [379, 0.568, 0.698],
    [378, 0.544, 0.712],
    [400, 0.522, 0.718],
    [377, 0.51, 0.72],
    [152, 0.5, 0.722],
    [148, 0.49, 0.72],
    [176, 0.478, 0.718],
    [149, 0.456, 0.712],
    [150, 0.432, 0.698],
    [136, 0.405, 0.675],
    [172, 0.38, 0.645],
    [58, 0.36, 0.605],
    [132, 0.345, 0.56],
    [93, 0.335, 0.515],
    [234, 0.33, 0.47],
    [127, 0.33, 0.445],
    [162, 0.335, 0.415],
    [21, 0.346, 0.365],
    [54, 0.365, 0.32],
    [103, 0.39, 0.28],
    [67, 0.422, 0.252],
    [109, 0.46, 0.236],
  ];
  for (const [idx, ox, oy] of ovalPts) {
    set(idx, ox, oy, 0.01);
  }

  // Mata Luar & Kontur Mata
  set(33, 0.39, 0.425, -0.02);
  set(160, 0.415, 0.412, -0.02);
  set(158, 0.44, 0.413, -0.02);
  set(133, 0.46, 0.427, -0.02);
  set(153, 0.438, 0.438, -0.02);
  set(145, 0.425, 0.44, -0.02);
  set(144, 0.412, 0.437, -0.02);

  set(362, 0.54, 0.427, -0.02);
  set(385, 0.56, 0.413, -0.02);
  set(387, 0.585, 0.412, -0.02);
  set(263, 0.61, 0.425, -0.02);
  set(373, 0.588, 0.437, -0.02);
  set(374, 0.575, 0.44, -0.02);
  set(380, 0.562, 0.438, -0.02);

  // Alis Kiri & Kanan
  set(70, 0.375, 0.388);
  set(63, 0.398, 0.375);
  set(105, 0.425, 0.372);
  set(66, 0.45, 0.377);
  set(107, 0.47, 0.386);

  set(336, 0.53, 0.386);
  set(296, 0.55, 0.377);
  set(334, 0.575, 0.372);
  set(293, 0.602, 0.375);
  set(300, 0.625, 0.388);

  // Kontur Sisi Batang Hidung Kiri & Kanan (Garis Lurus Vertikal)
  set(55, 0.476, 0.398);
  set(193, 0.481, 0.418);
  set(122, 0.482, 0.446);
  set(196, 0.482, 0.474);
  set(3, 0.481, 0.498);
  set(51, 0.48, 0.516);

  set(285, 0.524, 0.398);
  set(417, 0.519, 0.418);
  set(351, 0.518, 0.446);
  set(419, 0.518, 0.474);
  set(248, 0.519, 0.498);
  set(281, 0.52, 0.516);

  // Cuping Hidung / Alar Base (98 Kiri, 327 Kanan)
  set(98, 0.468, 0.528);
  set(327, 0.532, 0.528);

  // Zona Pipi Kiri, Shading Bawah Tulang Pipi Kiri (berhenti di x=0.395 garis mata) & Smile Line Kiri (98->203->206->57)
  set(116, 0.348, 0.472);
  set(117, 0.378, 0.468);
  set(118, 0.41, 0.474);
  set(101, 0.438, 0.49);
  set(36, 0.448, 0.525);
  set(205, 0.422, 0.552);
  set(123, 0.358, 0.506);
  set(187, 0.392, 0.534); // Berhenti vertikal sejajar luar/tengah mata
  set(207, 0.41, 0.568);
  set(216, 0.438, 0.592);
  set(203, 0.456, 0.554);
  set(206, 0.446, 0.584);
  set(57, 0.438, 0.614); // Sudut luar bibir kiri

  // Zona Pipi Kanan, Shading Bawah Tulang Pipi Kanan (berhenti di x=0.608 garis mata) & Smile Line Kanan (327->423->426->287)
  set(345, 0.652, 0.472);
  set(346, 0.622, 0.468);
  set(347, 0.59, 0.474);
  set(330, 0.562, 0.49);
  set(266, 0.552, 0.525);
  set(425, 0.578, 0.552);
  set(352, 0.642, 0.506);
  set(411, 0.608, 0.534); // Berhenti vertikal sejajar luar/tengah mata
  set(427, 0.59, 0.568);
  set(436, 0.562, 0.592);
  set(423, 0.544, 0.554);
  set(426, 0.554, 0.584);
  set(287, 0.562, 0.614); // Sudut luar bibir kanan

  // Bibir
  set(61, 0.448, 0.618);
  set(37, 0.48, 0.606);
  set(0, 0.5, 0.609);
  set(267, 0.52, 0.606);
  set(291, 0.552, 0.618);
  set(314, 0.525, 0.642);
  set(17, 0.5, 0.646);
  set(84, 0.475, 0.642);

  return titik;
}
