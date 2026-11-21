import type { IndeksTahapSikatri } from "@/components/ar/anchors";

interface TahapBelajar {
  judul: string;
  tujuan: string;
  zona: string;
  teknik: string;
  amati: string;
  tugas: string;
}

export const TAHAP_BELAJAR: Record<IndeksTahapSikatri, TahapBelajar> = {
  0: {
    judul: "Kenali kelainan kulit",
    tujuan: "Bedakan kemerahan, bekas jerawat, flek, dark circle, dan bayangan smile line.",
    zona: "Pipi, dagu, tulang pipi, bawah mata, serta garis dari samping hidung ke sudut bibir.",
    teknik: "Amati wajah di cahaya merata. Tunjuk area yang merah atau gelap sebelum memilih produk.",
    amati: "Kamu bisa menunjukkan area yang butuh koreksi dan menjelaskan perbedaannya.",
    tugas: "Pada model, sebutkan dua area yang membutuhkan koreksi sebelum mengambil produk.",
  },
  1: {
    judul: "Primer",
    tujuan: "Siapkan permukaan kulit agar rias korektif mudah diratakan.",
    zona: "Seluruh wajah, terutama area pori dan bekas jerawat.",
    teknik: "Ratakan primer tipis. Utamakan bagian yang teksturnya paling terlihat.",
    amati: "Tekstur tampak sedikit lebih rata. Warna kemerahan dan noda masih terlihat.",
    tugas: "Pada model, periksa area pori setelah primer dan tunjukkan satu bagian yang masih perlu koreksi warna.",
  },
  2: {
    judul: "Korektor",
    tujuan: "Pilih korektor sesuai rona yang ingin disamarkan.",
    zona: "Hijau di area merah. Peach atau oranye di area gelap seperti bawah mata, flek, dan smile line.",
    teknik: "Totolkan tipis pada titik sasaran, lalu tepuk tepi totolan hingga menyatu.",
    amati: "Warna korektor terkonsentrasi pada zona yang membutuhkan koreksi.",
    tugas: "Pada model, jelaskan pilihan warna di dua area yang berbeda dan periksa apakah totolan melebar.",
  },
  3: {
    judul: "Foundation",
    tujuan: "Satukan warna dasar kulit tanpa menggeser korektor.",
    zona: "Seluruh wajah, termasuk batas rahang menuju leher.",
    teknik: "Gunakan foundation sewarna kulit. Aplikasikan tipis dengan tepukan ringan.",
    amati: "Warna hijau atau peach tersamarkan dan batas rahang menyatu dengan leher.",
    tugas: "Pada model, lihat batas rahang dari samping dan cek satu titik yang sebelumnya dikoreksi.",
  },
  4: {
    judul: "Shading",
    tujuan: "Bentuk dimensi dengan bayangan yang membaur.",
    zona: "Pinggir dahi dekat garis rambut, kedua sisi batang hidung, garis rahang, dan cekungan bawah tulang pipi.",
    teknik: "Sapukan cokelat keabuan tipis pada area bayangan. Baurkan tepinya mengikuti bentuk wajah.",
    amati: "Dimensi wajah terbaca tanpa garis shading yang keras.",
    tugas: "Pada model, lihat wajah dari depan dan samping lalu tunjukkan batas shading yang perlu dirapikan.",
  },
  5: {
    judul: "Highlight",
    tujuan: "Tonjolkan area yang menangkap cahaya secara halus.",
    zona: "Tengah dahi, tulang hidung, dan bawah mata.",
    teknik: "Aplikasikan krem terang atau champagne tipis pada titik cahaya, lalu baurkan tepinya.",
    amati: "Titik cahaya terlihat lembut dan tidak membentuk garis terang yang tajam.",
    tugas: "Pada model, geser arah cahaya sedikit dan cek apakah tepi highlight masih terlihat.",
  },
  6: {
    judul: "Bedak",
    tujuan: "Kunci riasan sambil menjaga highlight.",
    zona: "Area yang mudah berkilap, seperti dahi, sisi hidung, dan dagu. Jaga area highlight.",
    teknik: "Tekan bedak matte tipis di area yang perlu dikunci. Gunakan sedikit produk di sekitar titik cahaya.",
    amati: "Kilap berlebih berkurang dan highlight masih terlihat.",
    tugas: "Pada model, bandingkan area T dan titik highlight. Sebutkan satu area yang perlu tambahan bedak bila ada.",
  },
  7: {
    judul: "Sebelum vs Sesudah",
    tujuan: "Nilai hasil koreksi dan tentukan perbaikan berikutnya.",
    zona: "Amati zona yang sama, terutama pipi, batas rahang, dan tulang hidung.",
    teknik: "Bandingkan pada posisi wajah dan pencahayaan yang sama. Fokus pada satu zona setiap kali.",
    amati: "Kemerahan tersamarkan, batas foundation membaur, dan highlight tetap terlihat.",
    tugas: "Pada model, catat satu perubahan yang berhasil dan satu bagian yang perlu diperbaiki.",
  },
};

const TAHAP_PER_MODUL: Partial<Record<number, IndeksTahapSikatri[]>> = {
  1: [0, 1],
  2: [2, 3],
  3: [4, 5, 6, 7],
};

export function tahapUntukModul(urutan: number) {
  return TAHAP_PER_MODUL[urutan] ?? [];
}
