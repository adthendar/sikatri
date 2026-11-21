/**
 * Seed data produksi Sikatri AR Lab — Rias Wajah Sikatri (Korektif Kelainan Kulit Wajah).
 * Idempoten dan aman dijalankan berulang kali.
 * - Memastikan akun Supabase Auth instruktur + upsert tabel instruktur
 * - Memastikan bucket publik Storage "sikatri"
 * - Seed 1 angkatan SKKNI S.96KEC01.032.2 (UPT BLK Jember)
 * - Seed 4 preset korektif (korektor-hijau, korektor-oranye, shading-kontur, highlight-glow)
 *   serta membersihkan data lama non-korektif secara aman
 * - Seed 3 modul materi interaktif Rias Wajah Sikatri Korektif (Tahap 0–7) dengan 3 kuis cepat per modul
 * - Seed 8 langkah praktik yang cocok 1-ke-1 dengan Tahap 0 sampai Tahap 7 di AR Studio
 * - Seed 4 evaluasi bawaan (Pretest 8 soal, Posttest 8 soal, Angket X1 & Efikasi Diri)
 * - Seed 16 peserta (JBR-TK-01..16) + 1 akun demo validator (DEMO-01) beserta aktivitas kelas realistis
 *   (JBR-TK-16 dijaga bersih untuk pengujian lockout 5x gagal login E2E)
 */
import { PrismaClient, Jangkar, JenisTes, TipeEventAR, Prisma } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";
import bcrypt from "bcryptjs";
import type {
  KontenMateriJson,
  SoalPilihanGanda,
  PernyataanAngket,
} from "../lib/konten-types";

if (!process.env.DATABASE_URL && typeof process.loadEnvFile === "function") {
  try {
    process.loadEnvFile(".env");
  } catch {
    // Abaikan jika file .env tidak ada
  }
}

const prisma = new PrismaClient();

const INSTRUKTUR_EMAIL = "instruktur@sikatri.id";
const INSTRUKTUR_PASSWORD = process.env.SEED_INSTRUKTUR_PASSWORD ?? "password";
const INSTRUKTUR_NAMA = "Kharisma Hermawati, S.Pd.";

const ANGKATAN_NAMA = "Rias Wajah Angkatan 1 Tahun 2027";
const ANGKATAN_KEJURUAN = "Tata Kecantikan";
const ANGKATAN_LOKASI = "UPT BLK Jember";
const ANGKATAN_KODE_UNIT = "S.96KEC01.032.2";
const ANGKATAN_JUDUL_UNIT =
  "Rias Wajah Sikatri (Korektif Kelainan Kulit Wajah)";

// ============================================================
// 1. KONTEN 3 MODUL MATERI INTERAKTIF (RIAS WAJAH SIKATRI KOREKTIF)
// ============================================================

const MODUL_MATERI: Array<{
  urutan: number;
  judul: string;
  ringkasan: string;
  estimasiMenit: number;
  kontenJson: KontenMateriJson;
}> = [
  {
    urutan: 1,
    judul: "Analisis Kelainan Kulit Wajah dan Persiapan Primer (Tahap 0–1)",
    ringkasan:
      "Mengenali kelainan kulit wajah seperti jerawat kemerahan, bekas jerawat, flek hiperpigmentasi, dark circle, dan smile line, serta peran primer menghaluskan pori sebelum koreksi.",
    estimasiMenit: 15,
    kontenJson: {
      subjudul: "Tahap 0 dan Tahap 1: Identifikasi Kelainan Kulit & Aplikasi Primer",
      tujuanPembelajaran: [
        "Mengidentifikasi lima kelainan kulit utama pada rias wajah sikatri: jerawat kemerahan, bekas jerawat, flek hitam, dark circle, dan smile line.",
        "Menentukan jenis dan formula primer yang sesuai dengan kondisi pori, minyak, dan kelembapan kulit klien.",
        "Menerapkan sanitasi kulit wajah serta aplikasi primer tipis merata sebagai dasar koreksi warna.",
      ],
      bagian: [
        {
          judul: "Tahap 0: Identifikasi Lima Kelainan Kulit Wajah",
          uraian:
            "Rias wajah sikatri adalah teknik rias korektif untuk menyamarkan kelainan warna dan tekstur kulit wajah agar tampilan akhir tampak merata, halus, dan alami. Sebelum mengaplikasikan produk kosmetik, penata rias wajib menganalisis kondisi kulit klien di bawah pencahayaan merata.",
          poinPenting: [
            "Jerawat kemerahan (eritema): noda merah meradang pada pipi, dahi, atau dagu yang membutuhkan penetral warna hijau.",
            "Bekas jerawat (bopeng atau noda kecokelatan): perubahan tekstur pori serta pigmentasi pascainflamasi pada pipi.",
            "Flek atau hiperpigmentasi: bercak kecokelatan di tulang pipi atas akibat paparan sinar matahari atau faktor hormonal.",
            "Dark circle dan smile line: bayangan gelap kebiruan di bawah mata serta lipatan garis senyum dari sisi hidung ke sudut bibir.",
          ],
          anatomiTarget: "Pipi, bawah mata (orbital bawah), tulang pipi, dagu, dan garis senyum",
          alatBahan: ["Cermin lampu merata", "Kartu analisis kondisi kulit", "Filter AR Tahap 0"],
          tipsKlinis:
            "Jangan memencet jerawat aktif dan pastikan seluruh kuas serta tangan telah disanitasi sebelum menyentuh kulit klien.",
          sikatriSlug: "korektor-hijau",
        },
        {
          judul: "Persiapan Kebersihan Wajah dan Uji Kenyamanan Kulit",
          uraian:
            "Kulit yang berminyak berlebih atau masih menyimpan sisa sebum membuat korektor dan foundation cepat bergeser (creasing). Pembersihan dengan micellar water lembut diikuti pelembap non-komedogenik menciptakan permukaan yang siap menerima primer.",
          poinPenting: [
            "Bersihkan wajah menggunakan micellar water lembut dan kapas bersih satu kali usap per sisi.",
            "Aplikasikan pelembap berbahan dasar air tipis-tipis, terutama di area bawah mata dan smile line agar tidak pecah.",
            "Tunggu 2 sampai 3 menit hingga pelembap meresap sempurna sebelum masuk ke Tahap 1.",
          ],
          anatomiTarget: "Seluruh area wajah termasuk T-zone dan bawah mata",
          alatBahan: ["Micellar water lembut", "Kapas bersih", "Pelembap ringan non-komedogenik"],
          tipsKlinis:
            "Hindari produk beralkohol tinggi pada area jerawat meradang agar kulit tidak mengelupas saat dirias.",
          sikatriSlug: "korektor-hijau",
        },
        {
          judul: "Tahap 1: Peran Primer Menghaluskan Pori dan Bekas Jerawat",
          uraian:
            "Primer bekerja sebagai lapisan penyangga tipis antara kulit dan riasan. Pada rias wajah sikatri, primer jenis pore-blurring atau smoothing mengisi cekungan pori dan bekas jerawat ringan sehingga korektor serta foundation menempel lebih rata dan tahan lama.",
          poinPenting: [
            "Ambil primer seukuran biji kacang hijau dan ratakan tipis ke seluruh wajah.",
            "Tekan lembut (pressing) pada zona pori besar, pipi berbekas jerawat, dan area T-zone agar permukaan tampak halus.",
            "Jangan menumpuk primer terlalu tebal karena lapisan berlebih dapat menggumpal (pilling) saat ditimpa korektor.",
          ],
          anatomiTarget: "Zona T (dahi, hidung, dagu) dan pipi bagian dalam",
          alatBahan: ["Pore-blurring / smoothing primer", "Spatula bersih", "Jari bersih atau kuas primer"],
          tipsKlinis:
            "Biarkan primer set selama 60 detik hingga terasa lembut seperti beludru sebelum memulai koreksi warna.",
          sikatriSlug: "korektor-oranye",
        },
      ],
      kuisCepat: [
        {
          id: "m1-q1",
          tanya:
            "Apakah tujuan utama dari Rias Wajah Sikatri dalam kompetensi Tata Kecantikan?",
          opsi: [
            "Membuat efek luka berdarah untuk film horor",
            "Menyamarkan kelainan warna dan tekstur kulit wajah secara korektif agar tampak halus dan merata",
            "Mengubah warna rambut klien agar serasi dengan busana",
            "Melakukan perawatan pengelupasan kulit kimiawi",
          ],
          kunciIndex: 1,
          pembahasan:
            "Rias wajah sikatri adalah teknik rias wajah korektif untuk menyamarkan kelainan kulit seperti jerawat, bekas jerawat, flek, dark circle, dan smile line.",
        },
        {
          id: "m1-q2",
          tanya:
            "Apa fungsi utama aplikasi primer tipis pada Tahap 1 sebelum korektor warna?",
          opsi: [
            "Menggantikan warna foundation sepenuhnya",
            "Menghaluskan tampilan pori dan bekas jerawat agar korektor dan foundation menempel lebih rata dan awet",
            "Menghilangkan kebutuhan bedak pengunci di tahap akhir",
            "Membuat kontur rahang terlihat lebih gelap",
          ],
          kunciIndex: 1,
          pembahasan:
            "Primer membentuk lapisan tipis yang menghaluskan pori dan menjaga daya lekat produk korektif di atasnya.",
        },
        {
          id: "m1-q3",
          tanya:
            "Mengapa primer tidak boleh diaplikasikan terlalu tebal pada area jerawat dan garis senyum?",
          opsi: [
            "Karena primer akan berubah warna menjadi hijau",
            "Karena lapisan terlalu tebal mudah menggumpal (pilling) dan mempertegas lipatan saat ditimpa foundation",
            "Karena primer hanya boleh dipakai di kelopak mata",
            "Karena primer akan mengeringkan bedak tabur",
          ],
          kunciIndex: 1,
          pembahasan:
            "Lapisan primer yang tipis dan ditekan lembut menyatu mulus, sedangkan lapisan berlebih mudah menggumpal dan bergeser.",
        },
      ],
    },
  },
  {
    urutan: 2,
    judul: "Teori Warna Color Corrector dan Teknik Foundation Merata (Tahap 2–3)",
    ringkasan:
      "Menguasai roda warna komplementer untuk concealer korektor hijau dan oranye/peach, serta teknik tap/stippling foundation agar korektor tidak bergeser.",
    estimasiMenit: 20,
    kontenJson: {
      subjudul: "Tahap 2 dan Tahap 3: Netralisasi Warna & Perataan Foundation",
      tujuanPembelajaran: [
        "Menjelaskan prinsip roda warna komplementer pada penetralan noda kemerahan dan area gelap wajah.",
        "Membedakan area aplikasi korektor hijau (jerawat/kemerahan) dan korektor oranye/peach (dark circle, flek, smile line).",
        "Menerapkan teknik tepuk (tap/stippling) saat meratakan foundation semi-transparan agar lapisan korektor tetap utuh.",
      ],
      bagian: [
        {
          judul: "Tahap 2A: Roda Warna Komplementer dan Korektor Hijau",
          uraian:
            "Dalam roda warna, warna yang saling berseberangan akan saling menetralkan. Warna hijau berada tepat berseberangan dengan merah, sehingga concealer korektor hijau lembut sangat efektif meredam kemerahan pada jerawat aktif, bekas jerawat merah, dan rona kemerahan di sekitar cuping hidung.",
          poinPenting: [
            "Aplikasikan korektor hijau hanya tepat di atas titik jerawat atau area kemerahan, bukan ke seluruh pipi.",
            "Gunakan kuas concealer kecil atau ujung spons bersih dengan teknik totol tipis.",
            "Baurkan hanya bagian tepi noda agar warna kulit sekitar tidak berubah kehijauan.",
          ],
          anatomiTarget: "Titik jerawat kemerahan di pipi, dagu, dahi, dan cuping hidung",
          alatBahan: ["Color corrector hijau lembut", "Kuas concealer detail", "Palet pencampur stainless"],
          tipsKlinis:
            "Cukup gunakan lapisan tipis sampai rona merah tampak netral keabu-abuan, jangan menumpuk terlalu pekat.",
          sikatriSlug: "korektor-hijau",
        },
        {
          judul: "Tahap 2B: Korektor Oranye/Peach untuk Area Gelap",
          uraian:
            "Lingkaran hitam bawah mata (dark circle), flek kecokelatan di tulang pipi, serta bayangan gelap pada smile line memiliki rona dasar kebiruan hingga cokelat keabuan. Warna komplementernya adalah peach (untuk kulit terang hingga kuning langsat) dan oranye lembut (untuk kulit sawo matang hingga gelap).",
          poinPenting: [
            "Oleskan korektor oranye/peach tipis membentuk bulan sabit di bawah mata mengikuti cekungan dark circle.",
            "Totolkan sedikit pada flek hiperpigmentasi tulang pipi dan sepanjang bayangan smile line.",
            "Tepuk lembut memakai jari manis atau mini beauty sponge agar lapisan tipis meresap tanpa mengumpul di garis halus.",
          ],
          anatomiTarget: "Bawah mata (dark circle), tulang pipi (flek), dan lipatan smile line",
          alatBahan: ["Color corrector peach dan oranye", "Mini beauty sponge lembap", "Kuas korektor"],
          tipsKlinis:
            "Sesuaikan intensitas korektor dengan warna kulit klien: pilih peach untuk kulit terang dan oranye hangat untuk kulit sawo matang.",
          sikatriSlug: "korektor-oranye",
        },
        {
          judul: "Tahap 3: Teknik Tap/Stippling Foundation Merata",
          uraian:
            "Setelah warna kelainan kulit dinetralkan pada Tahap 2, foundation yang sesuai warna kulit asli klien diaplikasikan ke seluruh wajah untuk menyatukan warna kulit. Kesalahan paling umum pemula adalah menggeser spons sehingga lapisan korektor hijau dan oranye ikut terhapus.",
          poinPenting: [
            "Pilih shade foundation yang menyatu dengan garis rahang dan leher (Ivory/Terang, Natural/Kuning Langsat, atau Sawo Matang).",
            "Gunakan teknik tepuk vertikal (tap atau stippling) menggunakan spons lembap, bukan menggosok atau menyeret.",
            "Pastikan mata, alis, dan bibir tetap bersih, serta baurkan tipis ke arah garis rahang dan leher agar tidak belang.",
          ],
          anatomiTarget: "Seluruh permukaan wajah merata dengan batas halus ke leher",
          alatBahan: ["Foundation medium-to-full coverage", "Beauty sponge lembap", "Palet pencampur"],
          tipsKlinis:
            "Periksa kembali di bawah cahaya terang: tidak boleh ada semburat hijau atau oranye yang masih mencolok setelah foundation rata.",
          sikatriSlug: "korektor-oranye",
        },
      ],
      kuisCepat: [
        {
          id: "m2-q1",
          tanya:
            "Berdasarkan roda warna komplementer, korektor warna apakah yang tepat untuk menetralkan jerawat kemerahan?",
          opsi: [
            "Korektor ungu pastel",
            "Korektor hijau lembut",
            "Korektor biru muda",
            "Korektor cokelat tua",
          ],
          kunciIndex: 1,
          pembahasan:
            "Hijau berseberangan dengan merah pada roda warna sehingga menetralkan kemerahan jerawat sebelum ditimpa foundation.",
        },
        {
          id: "m2-q2",
          tanya:
            "Korektor warna oranye atau peach pada Tahap 2 terutama digunakan untuk menyamarkan...",
          opsi: [
            "Kilap minyak di tengah dahi",
            "Dark circle bawah mata, flek kecokelatan, dan bayangan smile line",
            "Bulu alis yang terlalu tipis",
            "Garis bibir bagian atas",
          ],
          kunciIndex: 1,
          pembahasan:
            "Rona peach/oranye menetralkan pigmen kebiruan dan gelap keabuan pada dark circle, flek, serta bayangan smile line.",
        },
        {
          id: "m2-q3",
          tanya:
            "Mengapa foundation pada Tahap 3 harus diaplikasikan dengan teknik tepuk (tap/stippling) dan bukan digosok?",
          opsi: [
            "Agar warna foundation berubah lebih gelap",
            "Agar lapisan korektor hijau dan oranye di bawahnya tidak tergeser atau terhapus",
            "Agar pori kulit terbuka lebih lebar",
            "Agar proses rias menghabiskan lebih banyak produk",
          ],
          kunciIndex: 1,
          pembahasan:
            "Teknik tepuk mengunci lapisan korektor tetap di tempatnya sambil menyatukan warna kulit secara halus.",
        },
      ],
    },
  },
  {
    urutan: 3,
    judul: "Teknik Shading, Highlight, dan Penguncian Bedak Matte (Tahap 4–7)",
    ringkasan:
      "Mengembalikan dimensi wajah pascafoundation melalui shading kontur, highlight terang, penguncian bedak matte tipis, dan evaluasi keseimbangan Before vs After.",
    estimasiMenit: 20,
    kontenJson: {
      subjudul: "Tahap 4 sampai Tahap 7: Dimensi Kontur, Highlight, Bedak & Evaluasi Akhir",
      tujuanPembelajaran: [
        "Memetakan empat zona shading wajah (pinggir dahi, sisi batang hidung, cekungan tulang pipi, garis rahang) dengan gradasi alami.",
        "Menerapkan highlight pada titik cahaya utama (tengah dahi, tulang hidung, dan bawah mata) untuk efek segar berdimensi.",
        "Mengunci riasan memakai bedak matte tipis tanpa meredam kilau highlight serta melakukan evaluasi Before vs After.",
      ],
      bagian: [
        {
          judul: "Tahap 4: Pemetaan Shading dan Kontur Wajah",
          uraian:
            "Setelah foundation meratakan warna kulit pada Tahap 3, wajah cenderung tampak datar. Shading memakai warna cokelat keabuan lembut (2 tingkat lebih gelap dari kulit) mengembalikan bayangan dimensi alami dan memberi ilusi wajah lebih proporsional.",
          poinPenting: [
            "Pinggir dahi dekat garis rambut untuk menyeimbangkan lebar dahi.",
            "Sisi kanan dan kiri batang hidung secara tipis sejajar untuk mempertegas struktur hidung.",
            "Cekungan bawah tulang pipi (ditarik ke arah atas-luar menuju telinga) dan sepanjang garis rahang.",
            "Baurkan tepi shading hingga tanpa garis tajam (seamless blending).",
          ],
          anatomiTarget: "Pinggir dahi, sisi kiri/kanan hidung, cekungan tulang pipi, dan garis rahang",
          alatBahan: ["Contour cream/powder cokelat keabuan", "Kuas kontur miring", "Kuas hidung kecil"],
          tipsKlinis:
            "Pilih rona cokelat berdasar netral-dingin (taupe), hindari cokelat terlalu kemerahan atau oranye untuk bayangan kontur.",
          sikatriSlug: "shading-kontur",
        },
        {
          judul: "Tahap 5: Highlight untuk Titik Cahaya Segar",
          uraian:
            "Highlight menggunakan concealer 1 hingga 2 tingkat lebih terang atau highlighter krem/champagne lembut untuk mengangkat bagian tengah wajah agar tampak segar, cerah, dan berdimensi seimbang terhadap shading.",
          poinPenting: [
            "Tengah dahi berbentuk oval lembut untuk membuka area wajah bagian atas.",
            "Garis tipis lurus di puncak tulang hidung hingga ujung hidung secukupnya.",
            "Segitiga terbalik tipis di bawah mata (under eye) agar area mata tampak cerah dan segar.",
          ],
          anatomiTarget: "Tengah dahi, puncak tulang hidung, dan segitiga bawah mata",
          alatBahan: ["Concealer terang / highlighter krem champagne", "Spons ujung runcing", "Kuas highlight halus"],
          tipsKlinis:
            "Hindari menempatkan highlighter berkilau (shimmer) tepat di atas bekas jerawat bertekstur atau bopeng karena dapat menonjolkan pori.",
          sikatriSlug: "highlight-glow",
        },
        {
          judul: "Tahap 6 & 7: Penguncian Bedak Matte dan Evaluasi Sebelum vs Sesudah",
          uraian:
            "Tahap 6 mengunci seluruh riasan krim dengan translucent/matte setting powder secara tipis agar bebas kilap berlebih dan tahan lama, dengan menjaga zona highlight tetap lembut bercahaya. Pada Tahap 7, penata rias melakukan evaluasi menyeluruh Sebelum vs Sesudah.",
          poinPenting: [
            "Tekan lembut bedak tabur matte di zona T, pipi, dan rahang menggunakan powder puff atau kuas lembut.",
            "Hindari menumpuk bedak tebal di garis smile line dan bawah mata agar tidak timbul garis pecah (creasing).",
            "Evaluasi Tahap 7 (Sebelum vs Sesudah): periksa apakah noda jerawat, flek, dark circle, dan smile line sudah tersamar, batas shading mulus, dan warna wajah serasi dengan leher.",
          ],
          anatomiTarget: "Seluruh wajah (penguncian matte) dan perbandingan menyeluruh Before vs After",
          alatBahan: ["Translucent / matte loose powder", "Velvet puff", "Kuas bedak besar", "Cermin evaluasi"],
          tipsKlinis:
            "Gunakan mode Split-Screen Sebelum vs Sesudah pada AR Studio Tahap 7 untuk melatih kepekaan mata menilai keseimbangan koreksi.",
          sikatriSlug: "highlight-glow",
        },
      ],
      kuisCepat: [
        {
          id: "m3-q1",
          tanya:
            "Manakah kombinasi zona wajah yang tepat untuk aplikasi Shading pada Tahap 4?",
          opsi: [
            "Tengah dahi, ujung hidung, dan segitiga bawah mata",
            "Pinggir dahi, sisi kanan-kiri batang hidung, cekungan bawah tulang pipi, dan garis rahang",
            "Kelopak mata atas dan tengah dagu saja",
            "Seluruh permukaan pipi dan leher secara merata",
          ],
          kunciIndex: 1,
          pembahasan:
            "Keempat titik tersebut menciptakan bayangan alami yang menegaskan struktur dan proporsi dimensi wajah.",
        },
        {
          id: "m3-q2",
          tanya:
            "Mengapa highlighter berkilau (shimmer) sebaiknya tidak ditempatkan tepat di atas area bekas jerawat bertekstur?",
          opsi: [
            "Karena shimmer akan melunturkan primer",
            "Karena pantulan cahaya shimmer justru menonjolkan tekstur tidak rata dan pori besar",
            "Karena shimmer hanya bereaksi pada kulit kering",
            "Karena warna shimmer berubah menjadi cokelat gelap",
          ],
          kunciIndex: 1,
          pembahasan:
            "Partikel pantul cahaya menyoroti elevasi tekstur kulit sehingga area berbekas jerawat lebih tepat dibuat matte halus.",
        },
        {
          id: "m3-q3",
          tanya:
            "Bagaimana cara mengaplikasikan bedak matte pada Tahap 6 agar highlight tetap terlihat segar dan riasan tidak cakey?",
          opsi: [
            "Menumpuk bedak padat tebal di seluruh wajah termasuk puncak tulang hidung",
            "Menekan lembut bedak tabur tipis di zona T, pipi, dan rahang tanpa menumpuk berlebihan di zona highlight dan garis senyum",
            "Menyemprotkan air sebelum mengoleskan bedak tabur",
            "Menggosok wajah kuat memakai spons kering",
          ],
          kunciIndex: 1,
          pembahasan:
            "Penekanan tipis bedak tabur mengunci minyak dan menjaga ketahanan korektor tanpa meredam kilau alami highlight.",
        },
      ],
    },
  },
];

// ============================================================
// 2. 8 LANGKAH PRAKTIK (COCOK 1-KE-1 DENGAN TAHAP 0 SAMPAI TAHAP 7)
// ============================================================

const LANGKAH_PRAKTIK_DATA = [
  {
    urutan: 1,
    judul: "Tahap 0: Identifikasi Kelainan Kulit Wajah (Jerawat, Bekas Jerawat, Flek, Dark Circle, Smile Line)",
    isi: "Bersihkan wajah klien dengan micellar water lembut, pasang bandana pelindung rambut, lalu amati seluruh permukaan wajah di bawah cahaya terang merata. Petakan lokasi jerawat kemerahan, bekas jerawat bertekstur, flek kecokelatan di tulang pipi, dark circle bawah mata, dan lipatan smile line sebagai dasar rencana koreksi warna.",
    estimasiMenit: 5,
    alatBahan: [
      "Micellar water lembut dan kapas bersih",
      "Bandana pelindung rambut klien",
      "Kartu analisis kulit wajah",
      "AR Studio Tahap 0",
    ],
    kriteriaK3:
      "Cuci tangan dan sanitasi seluruh kuas serta spatula sebelum memulai. Jangan memencet jerawat aktif atau menggosok area kulit yang sensitif.",
    sikatriSlug: "korektor-hijau",
  },
  {
    urutan: 2,
    judul: "Tahap 1: Aplikasi Primer Tipis pada Area Pori dan Bekas Jerawat",
    isi: "Setelah pelembap ringan meresap, ambil pore-blurring primer seukuran biji kacang hijau ke palet bersih. Ratakan tipis ke seluruh wajah dengan penekanan lembut (pressing) pada zona pori besar, area bekas jerawat, dan zona T agar permukaan kulit lebih halus dan siap menerima korektor.",
    estimasiMenit: 5,
    alatBahan: [
      "Pelembap ringan non-komedogenik",
      "Pore-blurring / smoothing primer",
      "Palet dan spatula stainless bersih",
    ],
    kriteriaK3:
      "Ambil produk selalu memakai spatula bersih ke palet agar terhindar dari kontaminasi silang, serta hindari mengoles terlalu dekat garis bulu mata.",
    sikatriSlug: "korektor-hijau",
  },
  {
    urutan: 3,
    judul: "Tahap 2: Aplikasi Concealer Korektor Hijau dan Oranye/Peach",
    isi: "Totolkan concealer korektor hijau tipis tepat di atas jerawat kemerahan dan area eritema memakai kuas kecil. Selanjutnya aplikasikan korektor oranye/peach tipis membentuk bulan sabit pada dark circle bawah mata, flek tulang pipi, dan bayangan smile line, lalu tepuk lembut bagian tepinya hingga menyatu.",
    estimasiMenit: 10,
    alatBahan: [
      "Color corrector hijau lembut",
      "Color corrector peach / oranye",
      "Kuas concealer detail",
      "Mini beauty sponge lembap",
    ],
    kriteriaK3:
      "Gunakan spons atau kuas bersih terpisah antara warna hijau dan oranye agar pigmen tidak bercampur keruh dan tidak menyebarkan bakteri jerawat.",
    sikatriSlug: "korektor-oranye",
  },
  {
    urutan: 4,
    judul: "Tahap 3: Perataan Foundation Semi-Transparan ke Seluruh Wajah",
    isi: "Pilih shade foundation yang serasi dengan warna rahang dan leher klien (Terang/Ivory, Natural/Kuning Langsat, atau Sawo Matang). Ratakan ke seluruh wajah memakai beauty sponge lembap dengan teknik tepuk vertikal (tap/stippling) agar lapisan korektor hijau dan oranye tetap utuh dan seluruh kelainan kulit tersamar merata.",
    estimasiMenit: 10,
    alatBahan: [
      "Foundation sesuai undertone klien",
      "Beauty sponge lembap bersih",
      "Palet pencampur",
    ],
    kriteriaK3:
      "Pastikan beauty sponge dalam keadaan bersih dan lembap diperas tisu. Baurkan hingga garis rahang dan leher atas tanpa mengenai area mata dan bibir.",
    sikatriSlug: "korektor-oranye",
  },
  {
    urutan: 5,
    judul: "Tahap 4: Aplikasi Shading Kontur (Dahi, Hidung, Rahang, dan Pipi)",
    isi: "Aplikasikan shading cokelat keabuan lembut pada empat zona kontur: pinggir dahi dekat garis rambut, sisi kiri dan kanan batang hidung, cekungan bawah tulang pipi (diarahkan naik ke pelipis), serta sepanjang garis rahang. Baurkan hingga gradasi halus tanpa garis batas keras.",
    estimasiMenit: 10,
    alatBahan: [
      "Contour cream / powder cokelat keabuan",
      "Kuas kontur miring",
      "Kuas shading hidung kecil",
    ],
    kriteriaK3:
      "Ketuk kelebihan produk bubuk di tepi palet sebelum menyentuh wajah klien agar serbuk tidak jatuh ke area mata.",
    sikatriSlug: "shading-kontur",
  },
  {
    urutan: 6,
    judul: "Tahap 5: Aplikasi Highlight (Tengah Dahi, Tulang Hidung, dan Bawah Mata)",
    isi: "Terapkan concealer terang atau highlight krem champagne lembut di tiga titik cahaya utama: bagian tengah dahi, garis tipis lurus sepanjang tulang hidung, dan segitiga terbalik di bawah mata. Tepuk lembut hingga menyatu halus dengan foundation dan shading.",
    estimasiMenit: 8,
    alatBahan: [
      "Concealer terang / cream highlight champagne",
      "Spons ujung runcing",
      "Kuas highlight lembut",
    ],
    kriteriaK3:
      "Jaga tekanan tangan sangat ringan di kulit bawah mata yang tipis serta hindari produk shimmer di atas bekas jerawat bertekstur.",
    sikatriSlug: "highlight-glow",
  },
  {
    urutan: 7,
    judul: "Tahap 6: Penguncian Riasan dengan Bedak Matte Tipis",
    isi: "Kunci seluruh riasan korektif memakai translucent atau matte setting powder tipis dengan teknik tekan lembut (press and roll) pada zona T, pipi, dan garis rahang. Hindari menumpuk bedak tebal di atas area highlight dan smile line agar hasil akhir tetap halus, matte alami, dan tidak pecah.",
    estimasiMenit: 5,
    alatBahan: [
      "Translucent / matte loose setting powder",
      "Velvet powder puff bersih",
      "Kuas bedak besar lembut",
    ],
    kriteriaK3:
      "Gunakan puff bersih khusus per klien dan minta klien menutup mata sejenak saat pengaplikasian bedak tabur di sekitar bawah mata.",
    sikatriSlug: "highlight-glow",
  },
  {
    urutan: 8,
    judul: "Tahap 7: Evaluasi Akhir Sebelum vs Sesudah (Keseimbangan Koreksi)",
    isi: "Lakukan pengecekan menyeluruh di bawah pencahayaan alami dan bandingkan hasil akhir dengan kondisi awal (gunakan fitur Split-Screen Sebelum vs Sesudah di AR Studio sebagai pembanding). Pastikan noda kemerahan, flek, dark circle, dan smile line tersamar alami, gradasi kontur-highlight seimbang, serta area kerja dibersihkan kembali.",
    estimasiMenit: 7,
    alatBahan: [
      "Cermin pencahayaan netral",
      "AR Studio Tahap 7 (Split-Screen Sebelum vs Sesudah)",
      "Alkohol 70 persen dan pembersih kuas",
    ],
    kriteriaK3:
      "Setelah evaluasi selesai, bersihkan riasan klien dengan pembersih lembut pH seimbang dan sterilkan seluruh peralatan kerja.",
    sikatriSlug: "highlight-glow",
  },
];

// ============================================================
// 3. INSTRUMEN EVALUASI & ANGKET BAWAAN (100% RIAS SIKATRI KOREKTIF)
// ============================================================

const SOAL_PRETEST: SoalPilihanGanda[] = [
  {
    id: "pre-1",
    pertanyaan:
      "Dalam pembelajaran Tata Kecantikan, Rias Wajah Sikatri merujuk pada teknik...",
    opsi: [
      "Rias fantasi panggung dengan warna neon mencolok",
      "Rias wajah korektif untuk menyamarkan kelainan kulit seperti jerawat, bekas jerawat, flek, dark circle, dan smile line",
      "Perawatan sulam alis semi-permanen",
      "Penataan sanggul tradisional daerah",
    ],
    kunciIndex: 1,
    pembahasan:
      "Rias wajah sikatri adalah teknik rias wajah korektif untuk menyamarkan kelainan warna dan tekstur kulit sehingga wajah tampak halus dan merata.",
    kompetensi: "Analisis Kulit & Primer",
  },
  {
    id: "pre-2",
    pertanyaan:
      "Urutan awal yang benar sebelum mengaplikasikan concealer korektor warna pada wajah klien adalah...",
    opsi: [
      "Bedak matte lalu shading lalu primer",
      "Identifikasi kelainan kulit, pembersihan wajah, pelembap ringan, lalu aplikasi primer tipis",
      "Langsung mengoleskan foundation tebal tanpa pembersihan",
      "Highlight bawah mata sebelum korektor oranye",
    ],
    kunciIndex: 1,
    pembahasan:
      "Tahap 0 (identifikasi & pembersihan) dan Tahap 1 (primer tipis) menyiapkan permukaan kulit yang halus agar korektor menempel optimal.",
    kompetensi: "Analisis Kulit & Primer",
  },
  {
    id: "pre-3",
    pertanyaan:
      "Sesuai roda warna komplementer, warna concealer korektor yang paling tepat untuk menetralkan jerawat kemerahan adalah...",
    opsi: ["Kuning muda", "Hijau lembut", "Biru pastel", "Ungu tua"],
    kunciIndex: 1,
    pembahasan:
      "Warna hijau berseberangan dengan merah pada roda warna sehingga menetralkan kemerahan jerawat sebelum ditimpa foundation.",
    kompetensi: "Color Corrector",
  },
  {
    id: "pre-4",
    pertanyaan:
      "Kelainan kulit wajah manakah yang paling tepat dinetralkan menggunakan concealer korektor warna oranye atau peach?",
    opsi: [
      "Jerawat baru yang berwarna merah terang",
      "Dark circle bawah mata, flek kecokelatan, dan bayangan gelap smile line",
      "Pori kulit yang mengilap berminyak",
      "Kemerahan di sekitar cuping hidung",
    ],
    kunciIndex: 1,
    pembahasan:
      "Pigmen kebiruan hingga cokelat gelap pada dark circle, flek, dan smile line dinetralkan oleh rona hangat peach atau oranye.",
    kompetensi: "Color Corrector",
  },
  {
    id: "pre-5",
    pertanyaan:
      "Teknik aplikasi foundation pada Tahap 3 agar lapisan korektor hijau dan oranye di bawahnya tidak bergeser adalah...",
    opsi: [
      "Menggosok cepat bolak-balik memakai kapas kering",
      "Menepuk perlahan secara vertikal (tap/stippling) memakai spons lembap",
      "Menyeret kuas keras dari dahi ke dagu",
      "Mencampur foundation dengan air keran langsung di pipi",
    ],
    kunciIndex: 1,
    pembahasan:
      "Teknik tap/stippling menjaga lapisan korektor tetap pada titik noda sambil menyatukan warna kulit secara merata.",
    kompetensi: "Teknik Foundation",
  },
  {
    id: "pre-6",
    pertanyaan:
      "Saat membuat shading cekungan pipi dari pangkal telinga mengarah ke sudut bibir, di manakah batas akhir yang benar agar wajah tidak tampak turun?",
    opsi: [
      "Ditarik penuh sampai menyentuh sudut bibir",
      "Berhenti sejajar garis vertikal tengah pupil (atau sudut luar mata), lalu dibaurkan ke atas",
      "Ditarik turun hingga ke bawah dagu",
      "Hanya ditotol di dekat cuping hidung",
    ],
    kunciIndex: 1,
    pembahasan:
      "Shading pipi dimulai dari atas telinga di bawah tulang pipi dan berhenti di garis tengah pupil/sudut luar mata agar memberi efek lifting.",
    kompetensi: "Pemetaan Shading",
  },
  {
    id: "pre-7",
    pertanyaan:
      "Area wajah manakah yang tepat diberi Highlight pada Tahap 5 agar wajah tampak cerah dan berdimensi?",
    opsi: [
      "Garis rahang dan pinggir rambut",
      "Tengah dahi, garis tipis puncak tulang hidung, dan segitiga terbalik bawah mata (under eye)",
      "Seluruh area bekas jerawat yang menonjol",
      "Sisi kiri dan kanan batang hidung",
    ],
    kunciIndex: 1,
    pembahasan:
      "Highlight pada tengah dahi, garis tipis tulang hidung, dan segitiga terbalik under eye menonjolkan pusat cahaya wajah agar tampak segar.",
    kompetensi: "Highlight & Bedak",
  },
  {
    id: "pre-8",
    pertanyaan:
      "Apa tujuan utama Tahap 6 mengaplikasikan bedak matte tipis di akhir tahapan koreksi warna?",
    opsi: [
      "Mengubah undertone kulit klien menjadi jauh lebih gelap",
      "Mengunci riasan krim agar tahan lama dan bebas kilap berlebih tanpa meredam efek highlight",
      "Menghapus seluruh shading yang sudah dibuat",
      "Menggantikan fungsi pelembap sebelum merias",
    ],
    kunciIndex: 1,
    pembahasan:
      "Bedak matte/translucent tipis mengunci korektor dan foundation agar tidak bergeser serta mengontrol minyak di zona T.",
    kompetensi: "Highlight & Bedak",
  },
];

const SOAL_POSTTEST: SoalPilihanGanda[] = [
  {
    id: "post-1",
    pertanyaan:
      "Klien datang dengan jerawat kemerahan di kedua pipi dan dark circle kebiruan di bawah mata. Kombinasi korektor Tahap 2 yang paling tepat adalah...",
    opsi: [
      "Korektor hijau untuk seluruh wajah termasuk bawah mata",
      "Korektor hijau tipis tepat di titik jerawat pipi, serta korektor peach/oranye tipis di area dark circle bawah mata",
      "Korektor oranye di titik jerawat dan hijau di bawah mata",
      "Langsung menumpuk bedak tabur tebal tanpa korektor",
    ],
    kunciIndex: 1,
    pembahasan:
      "Setiap kelainan warna memerlukan pasangan warna komplementer tepat: hijau untuk merah jerawat dan peach/oranye untuk dark circle gelap.",
    kompetensi: "Color Corrector",
  },
  {
    id: "post-2",
    pertanyaan:
      "Saat meratakan foundation di pipi klien yang sudah diberi korektor hijau, tiba-tiba warna merah jerawat muncul kembali. Penyebab paling mungkin adalah...",
    opsi: [
      "Spons terlalu sering ditepuk lembut secara vertikal",
      "Foundation diaplikasikan dengan cara digosok/diseret sehingga korektor hijau tergeser dari titik jerawat",
      "Klien mengenakan bandana pelindung rambut",
      "Pencahayaan ruangan terlalu terang",
    ],
    kunciIndex: 1,
    pembahasan:
      "Gerakan menggosok mengangkat lapisan korektor di bawahnya. Solusinya adalah teknik tap/stippling perlahan.",
    kompetensi: "Teknik Foundation",
  },
  {
    id: "post-3",
    pertanyaan:
      "Pada klien berkulit sawo matang dengan flek kecokelatan di tulang pipi dan smile line gelap, pilihan warna korektor yang tidak membuat wajah terlihat abu-abu (ashy) adalah...",
    opsi: [
      "Concealer putih terang langsung tanpa korektor",
      "Korektor oranye hangat tipis sebelum foundation sewarna kulit sawo matang",
      "Korektor hijau pekat di seluruh tulang pipi",
      "Bedak tabur putih tebal di garis senyum",
    ],
    kunciIndex: 1,
    pembahasan:
      "Korektor oranye hangat menetralkan pigmen gelap pada kulit sawo matang sehingga hasil foundation tetap hangat alami dan tidak keabuan.",
    kompetensi: "Color Corrector",
  },
  {
    id: "post-4",
    pertanyaan:
      "Klien memiliki bekas jerawat bertekstur (pori besar) di pipi bagian dalam. Langkah persiapan Tahap 1 dan pemilihan produk Tahap 5 yang paling tepat adalah...",
    opsi: [
      "Melewatkan primer dan menambahkan highlighter shimmer tebal di pipi dalam",
      "Menekan pore-blurring primer tipis pada pipi dalam dan menghindari shimmer di area bertekstur",
      "Mengoleskan minyak wajah tebal di atas bekas jerawat",
      "Menggunakan shading gelap di tengah pipi",
    ],
    kunciIndex: 1,
    pembahasan:
      "Pore-blurring primer menghaluskan tampilan pori, sedangkan shimmer dihindari pada area bertekstur karena menonjolkan ketidakrataan kulit.",
    kompetensi: "Analisis Kulit & Primer",
  },
  {
    id: "post-5",
    pertanyaan:
      "Saat melakukan shading dahi dan hidung pada Tahap 4, area manakah yang paling tepat agar wajah proporsional dan tidak terlihat kotor?",
    opsi: [
      "Menutup seluruh tengah dahi dan ujung hidung dengan warna cokelat gelap",
      "Pelipis dan pinggir garis rambut dahi atas (membiarkan tengah dahi bersih) serta dua garis tipis sejajar di sisi batang hidung",
      "Mengoleskan shading di bawah mata sampai pipi tengah",
      "Menarik garis tebal dari alis sampai bibir atas",
    ],
    kunciIndex: 1,
    pembahasan:
      "Shading dahi difokuskan di pelipis dan pinggir garis rambut agar tengah dahi tetap cerah, sementara shading hidung dibuat dua garis tipis sejajar di sisi batang hidung.",
    kompetensi: "Pemetaan Shading",
  },
  {
    id: "post-6",
    pertanyaan:
      "Pada Tahap 6, peserta mengunci riasan memakai bedak matte, namun garis smile line klien justru tampak retak (creasing) 15 menit kemudian. Perbaikan teknis terbaik adalah...",
    opsi: [
      "Menambahkan lapisan bedak tabur jauh lebih tebal di lipatan senyum",
      "Meratakan lipatan terlebih dahulu dengan spons lembap lalu mengunci bedak sangat tipis saja di area smile line",
      "Mengoleskan primer di atas bedak tabur",
      "Menambahkan contour gelap di sepanjang smile line",
    ],
    kunciIndex: 1,
    pembahasan:
      "Penumpukan produk krim dan bedak berlebih di area gerak tinggi seperti smile line memicu creasing; ratakan dulu lalu set sangat tipis.",
    kompetensi: "Highlight & Bedak",
  },
  {
    id: "post-7",
    pertanyaan:
      "Bagaimana peletakan shading rahang dan pipi yang benar pada Tahap 4 untuk membentuk ilusi wajah lebih tirus dan tegas?",
    opsi: [
      "Di atas tulang pipi tepat di bawah bulu mata bawah",
      "Di bawah garis tulang rahang dari bawah telinga ke dagu, serta di cekungan bawah tulang pipi berhenti sejajar tengah pupil",
      "Di tengah dagu berbentuk lingkaran besar",
      "Di sepanjang garis senyum hingga cuping hidung",
    ],
    kunciIndex: 1,
    pembahasan:
      "Shading rahang diletakkan tepat di bawah tulang rahang dan shading pipi berhenti di garis tengah pupil membentuk pola huruf 3 yang halus.",
    kompetensi: "Pemetaan Shading",
  },
  {
    id: "post-8",
    pertanyaan:
      "Pada Tahap 7 (Evaluasi Sebelum vs Sesudah), indikator keberhasilan utama Rias Wajah Sikatri yang baik adalah...",
    opsi: [
      "Warna korektor hijau dan oranye masih terlihat jelas agar proses tampak menonjol",
      "Kelainan kulit tersamar alami, warna wajah serasi dengan leher, gradasi shading-highlight menyatu tanpa garis tajam, dan kulit tetap tampak halus",
      "Wajah tampak dua tingkat jauh lebih putih dibandingkan warna leher",
      "Seluruh wajah mengilap berminyak tanpa penguncian bedak",
    ],
    kunciIndex: 1,
    pembahasan:
      "Keberhasilan rias korektif sikatri dinilai dari penyamaran noda yang halus, warna menyatu dengan leher, dan dimensi wajah yang seimbang.",
    kompetensi: "Teknik Foundation",
  },
];

const ANGKET_LITERASI_DIGITAL: PernyataanAngket[] = [
  {
    id: "ld-1",
    pernyataan:
      "Saya mampu mengoperasikan aplikasi pembelajaran web dan filter AR 8 tahap pada ponsel tanpa kesulitan navigasi.",
    dimensi: "Operasional Teknis",
  },
  {
    id: "ld-2",
    pernyataan:
      "Saya dapat memanfaatkan fitur panduan garis putus-putus dan Mode Tap Jerawat di AR Studio untuk memetakan area koreksi sebelum praktik nyata.",
    dimensi: "Evaluasi Informasi Visual",
  },
  {
    id: "ld-3",
    pernyataan:
      "Saya terbiasa mengakses modul pembelajaran digital secara mandiri untuk mengulang materi teori warna korektor, shading, dan highlight.",
    dimensi: "Kemandirian Belajar Digital",
  },
  {
    id: "ld-4",
    pernyataan:
      "Saya memahami pentingnya privasi data wajah serta memastikan foto hasil simulasi AR hanya tersimpan secara lokal di perangkat pribadi.",
    dimensi: "Keamanan & Etika Digital",
  },
  {
    id: "ld-5",
    pernyataan:
      "Saya mampu memanfaatkan fitur Split-Screen Sebelum vs Sesudah dan Galeri lokal sebagai bahan perbandingan saat praktik langsung.",
    dimensi: "Pemanfaatan Media Hybrid",
  },
  {
    id: "ld-6",
    pernyataan:
      "Saya dapat mengatasi kendala teknis dasar seperti pengaturan pencahayaan kamera dan izin akses browser saat memakai WebAR.",
    dimensi: "Pemecahan Masalah Digital",
  },
];

const ANGKET_EFIKASI_DIRI: PernyataanAngket[] = [
  {
    id: "ed-1",
    pernyataan:
      "Saya yakin mampu mengidentifikasi kelainan kulit wajah (jerawat, bekas jerawat, flek, dark circle, dan smile line) secara tepat pada Tahap 0.",
    dimensi: "Keyakinan Analisis Kulit",
  },
  {
    id: "ed-2",
    pernyataan:
      "Saya merasa percaya diri menentukan pasangan warna korektor hijau dan oranye/peach sesuai kelainan kulit dan warna kulit klien.",
    dimensi: "Keyakinan Color Correcting",
  },
  {
    id: "ed-3",
    pernyataan:
      "Saya yakin dapat meratakan foundation dengan teknik tap/stippling tanpa menggeser lapisan korektor di bawahnya.",
    dimensi: "Keyakinan Teknik Foundation",
  },
  {
    id: "ed-4",
    pernyataan:
      "Saya percaya diri memetakan zona shading (dahi, hidung, pipi, rahang) dan highlight (tengah dahi, tulang hidung, bawah mata) secara seimbang.",
    dimensi: "Keyakinan Shading & Highlight",
  },
  {
    id: "ed-5",
    pernyataan:
      "Saya mampu menyelesaikan seluruh 8 tahapan Rias Wajah Sikatri sesuai standar K3 Tata Kecantikan pada berbagai jenis kulit klien.",
    dimensi: "Ketangguhan Praktik K3",
  },
  {
    id: "ed-6",
    pernyataan:
      "Latihan simulasi 8 tahap di AR Studio membuat saya lebih tenang dan siap saat menjalani uji kompetensi praktik di depan asesor.",
    dimensi: "Kesiapan Uji Kompetensi",
  },
];

// ============================================================
// 4. PROFIL AKTIVITAS KELAS REALISTIS (15 PESERTA + DEMO-01)
// ============================================================

interface ProfilPesertaSeed {
  kodePeserta: string;
  kodeAkses: string;
  namaPanggilan: string | null;
  aktif: boolean;
  preSalahIds: string[];
  postSalahIds: string[] | null;
  materiSelesaiCount: number;
  kuisMateriSkor: number[];
  sesiArList: Array<{
    durasiDetik: number;
    rataFps: number;
    jumlahFoto: number;
    sikatriSlugs: string[];
    jangkar: Jangkar;
  }>;
  langkahCount: number;
  likertLD: number[] | null;
  likertED: number[] | null;
  hariLaluLogin: number;
}

const PROFIL_KELAS: ProfilPesertaSeed[] = [
  {
    kodePeserta: "JBR-TK-01",
    kodeAkses: "password",
    namaPanggilan: "Ayu Lestari",
    aktif: true,
    preSalahIds: ["pre-4", "pre-6", "pre-8"],
    postSalahIds: [],
    materiSelesaiCount: 3,
    kuisMateriSkor: [100, 100, 100],
    sesiArList: [
      { durasiDetik: 245, rataFps: 31.4, jumlahFoto: 3, sikatriSlugs: ["korektor-hijau", "korektor-oranye"], jangkar: Jangkar.PIPI_KIRI },
      { durasiDetik: 175, rataFps: 32.8, jumlahFoto: 2, sikatriSlugs: ["shading-kontur", "highlight-glow"], jangkar: Jangkar.DAHI },
    ],
    langkahCount: 8,
    likertLD: [5, 5, 4, 5, 5, 4],
    likertED: [5, 5, 5, 4, 5, 5],
    hariLaluLogin: 0,
  },
  {
    kodePeserta: "JBR-TK-02",
    kodeAkses: "password",
    namaPanggilan: "Dewi Kusuma Wardhani",
    aktif: true,
    preSalahIds: ["pre-4", "pre-6"],
    postSalahIds: [],
    materiSelesaiCount: 3,
    kuisMateriSkor: [100, 100, 67],
    sesiArList: [
      { durasiDetik: 310, rataFps: 29.2, jumlahFoto: 4, sikatriSlugs: ["korektor-hijau", "shading-kontur", "highlight-glow"], jangkar: Jangkar.PIPI_KANAN },
    ],
    langkahCount: 8,
    likertLD: [5, 4, 5, 5, 4, 5],
    likertED: [4, 5, 4, 5, 5, 5],
    hariLaluLogin: 0,
  },
  {
    kodePeserta: "JBR-TK-03",
    kodeAkses: "password",
    namaPanggilan: "Nadia Putri Rahmawati",
    aktif: true,
    preSalahIds: ["pre-3", "pre-4", "pre-6", "pre-7"],
    postSalahIds: ["post-5"],
    materiSelesaiCount: 3,
    kuisMateriSkor: [67, 100, 100],
    sesiArList: [
      { durasiDetik: 190, rataFps: 26.5, jumlahFoto: 2, sikatriSlugs: ["korektor-hijau", "korektor-oranye"], jangkar: Jangkar.PIPI_KIRI },
      { durasiDetik: 140, rataFps: 27.1, jumlahFoto: 2, sikatriSlugs: ["shading-kontur"], jangkar: Jangkar.PELIPIS_KIRI },
    ],
    langkahCount: 7,
    likertLD: [4, 4, 4, 5, 4, 4],
    likertED: [4, 4, 5, 4, 4, 5],
    hariLaluLogin: 1,
  },
  {
    kodePeserta: "JBR-TK-04",
    kodeAkses: "password",
    namaPanggilan: "Rina Wulandari",
    aktif: true,
    preSalahIds: ["pre-4", "pre-6", "pre-8"],
    postSalahIds: ["post-5", "post-7"],
    materiSelesaiCount: 3,
    kuisMateriSkor: [100, 67, 67],
    sesiArList: [
      { durasiDetik: 215, rataFps: 34.0, jumlahFoto: 3, sikatriSlugs: ["korektor-oranye", "highlight-glow"], jangkar: Jangkar.PIPI_KANAN },
    ],
    langkahCount: 6,
    likertLD: [4, 5, 4, 4, 5, 4],
    likertED: [4, 5, 4, 4, 5, 4],
    hariLaluLogin: 1,
  },
  {
    kodePeserta: "JBR-TK-05",
    kodeAkses: "password",
    namaPanggilan: "Siti Aminah",
    aktif: true,
    preSalahIds: ["pre-2", "pre-4", "pre-6", "pre-7"],
    postSalahIds: ["post-3"],
    materiSelesaiCount: 3,
    kuisMateriSkor: [67, 100, 67],
    sesiArList: [
      { durasiDetik: 280, rataFps: 25.4, jumlahFoto: 3, sikatriSlugs: ["korektor-hijau", "shading-kontur", "highlight-glow"], jangkar: Jangkar.DAGU },
    ],
    langkahCount: 8,
    likertLD: [4, 4, 5, 4, 4, 4],
    likertED: [5, 4, 4, 4, 4, 5],
    hariLaluLogin: 1,
  },
  {
    kodePeserta: "JBR-TK-06",
    kodeAkses: "password",
    namaPanggilan: "Putri Anggraini",
    aktif: true,
    preSalahIds: ["pre-6", "pre-8"],
    postSalahIds: [],
    materiSelesaiCount: 3,
    kuisMateriSkor: [100, 100, 100],
    sesiArList: [
      { durasiDetik: 185, rataFps: 37.5, jumlahFoto: 2, sikatriSlugs: ["korektor-hijau", "korektor-oranye"], jangkar: Jangkar.PIPI_KIRI },
      { durasiDetik: 205, rataFps: 36.8, jumlahFoto: 3, sikatriSlugs: ["shading-kontur", "highlight-glow"], jangkar: Jangkar.HIDUNG },
    ],
    langkahCount: 8,
    likertLD: [5, 5, 5, 5, 4, 5],
    likertED: [5, 5, 5, 5, 4, 5],
    hariLaluLogin: 0,
  },
  {
    kodePeserta: "JBR-TK-07",
    kodeAkses: "password",
    namaPanggilan: "Fitri Handayani",
    aktif: true,
    preSalahIds: ["pre-4", "pre-5", "pre-6"],
    postSalahIds: ["post-7"],
    materiSelesaiCount: 3,
    kuisMateriSkor: [100, 67, 100],
    sesiArList: [
      { durasiDetik: 165, rataFps: 28.9, jumlahFoto: 2, sikatriSlugs: ["korektor-hijau", "shading-kontur"], jangkar: Jangkar.PIPI_KIRI },
    ],
    langkahCount: 6,
    likertLD: [4, 5, 4, 4, 4, 4],
    likertED: [4, 4, 4, 5, 4, 5],
    hariLaluLogin: 2,
  },
  {
    kodePeserta: "JBR-TK-08",
    kodeAkses: "password",
    namaPanggilan: "Maya Puspitasari",
    aktif: true,
    preSalahIds: ["pre-2", "pre-3", "pre-4", "pre-6", "pre-7"],
    postSalahIds: ["post-5", "post-6", "post-7"],
    materiSelesaiCount: 2,
    kuisMateriSkor: [67, 100],
    sesiArList: [
      { durasiDetik: 120, rataFps: 24.3, jumlahFoto: 1, sikatriSlugs: ["korektor-hijau"], jangkar: Jangkar.PIPI_KIRI },
    ],
    langkahCount: 4,
    likertLD: [4, 4, 3, 4, 4, 4],
    likertED: [4, 4, 4, 4, 4, 4],
    hariLaluLogin: 2,
  },
  {
    kodePeserta: "JBR-TK-09",
    kodeAkses: "password",
    namaPanggilan: "Laila Nur Fadilah",
    aktif: true,
    preSalahIds: ["pre-4", "pre-6", "pre-8"],
    postSalahIds: [],
    materiSelesaiCount: 3,
    kuisMateriSkor: [100, 100, 100],
    sesiArList: [
      { durasiDetik: 230, rataFps: 33.1, jumlahFoto: 3, sikatriSlugs: ["korektor-hijau", "korektor-oranye", "shading-kontur"], jangkar: Jangkar.DAHI },
    ],
    langkahCount: 8,
    likertLD: [5, 5, 4, 5, 5, 4],
    likertED: [5, 4, 5, 5, 5, 5],
    hariLaluLogin: 1,
  },
  {
    kodePeserta: "JBR-TK-10",
    kodeAkses: "password",
    namaPanggilan: "Dinda Kartika Sari",
    aktif: true,
    preSalahIds: ["pre-4", "pre-6"],
    postSalahIds: ["post-5"],
    materiSelesaiCount: 3,
    kuisMateriSkor: [100, 67, 100],
    sesiArList: [
      { durasiDetik: 195, rataFps: 30.6, jumlahFoto: 2, sikatriSlugs: ["korektor-oranye", "highlight-glow"], jangkar: Jangkar.PIPI_KANAN },
    ],
    langkahCount: 7,
    likertLD: [4, 5, 5, 4, 4, 4],
    likertED: [5, 4, 4, 5, 4, 4],
    hariLaluLogin: 1,
  },
  {
    kodePeserta: "JBR-TK-11",
    kodeAkses: "password",
    namaPanggilan: "Ratna Oktaviani",
    aktif: true,
    preSalahIds: ["pre-3", "pre-5", "pre-6", "pre-7"],
    postSalahIds: ["post-6", "post-7"],
    materiSelesaiCount: 3,
    kuisMateriSkor: [67, 67, 67],
    sesiArList: [
      { durasiDetik: 260, rataFps: 27.8, jumlahFoto: 3, sikatriSlugs: ["korektor-hijau", "shading-kontur", "highlight-glow"], jangkar: Jangkar.PIPI_KIRI },
    ],
    langkahCount: 6,
    likertLD: [4, 4, 4, 4, 5, 4],
    likertED: [4, 4, 4, 4, 5, 5],
    hariLaluLogin: 2,
  },
  {
    kodePeserta: "JBR-TK-12",
    kodeAkses: "password",
    namaPanggilan: "Intan Permatasari",
    aktif: true,
    preSalahIds: ["pre-4", "pre-6", "pre-8"],
    postSalahIds: ["post-2"],
    materiSelesaiCount: 3,
    kuisMateriSkor: [100, 100, 67],
    sesiArList: [
      { durasiDetik: 150, rataFps: 31.2, jumlahFoto: 2, sikatriSlugs: ["korektor-hijau", "korektor-oranye"], jangkar: Jangkar.PELIPIS_KANAN },
      { durasiDetik: 135, rataFps: 30.4, jumlahFoto: 2, sikatriSlugs: ["highlight-glow"], jangkar: Jangkar.PIPI_KIRI },
    ],
    langkahCount: 8,
    likertLD: [5, 4, 4, 5, 4, 4],
    likertED: [4, 5, 4, 5, 4, 5],
    hariLaluLogin: 1,
  },
  {
    kodePeserta: "JBR-TK-13",
    kodeAkses: "password",
    namaPanggilan: "Vina Maulida",
    aktif: true,
    preSalahIds: ["pre-4", "pre-5", "pre-6", "pre-8"],
    postSalahIds: ["post-3", "post-5", "post-6"],
    materiSelesaiCount: 2,
    kuisMateriSkor: [100, 67],
    sesiArList: [
      { durasiDetik: 110, rataFps: 25.0, jumlahFoto: 1, sikatriSlugs: ["korektor-hijau", "shading-kontur"], jangkar: Jangkar.DAHI },
    ],
    langkahCount: 5,
    likertLD: [4, 4, 4, 4, 4, 3],
    likertED: [4, 4, 4, 4, 4, 4],
    hariLaluLogin: 3,
  },
  {
    kodePeserta: "JBR-TK-14",
    kodeAkses: "password",
    namaPanggilan: "Tiara Kusumaningrum",
    aktif: true,
    preSalahIds: ["pre-4", "pre-6"],
    postSalahIds: [],
    materiSelesaiCount: 3,
    kuisMateriSkor: [100, 100, 100],
    sesiArList: [
      { durasiDetik: 240, rataFps: 35.5, jumlahFoto: 4, sikatriSlugs: ["korektor-hijau", "korektor-oranye", "shading-kontur", "highlight-glow"], jangkar: Jangkar.PIPI_KIRI },
    ],
    langkahCount: 8,
    likertLD: [5, 5, 5, 5, 5, 4],
    likertED: [5, 5, 5, 5, 5, 5],
    hariLaluLogin: 0,
  },
  {
    kodePeserta: "JBR-TK-15",
    kodeAkses: "password",
    namaPanggilan: "Nabila Azzahra",
    aktif: true,
    preSalahIds: ["pre-3", "pre-4", "pre-6", "pre-7"],
    postSalahIds: ["post-5", "post-7"],
    materiSelesaiCount: 3,
    kuisMateriSkor: [67, 100, 67],
    sesiArList: [
      { durasiDetik: 180, rataFps: 29.7, jumlahFoto: 2, sikatriSlugs: ["korektor-oranye", "shading-kontur"], jangkar: Jangkar.PIPI_KANAN },
    ],
    langkahCount: 7,
    likertLD: [4, 5, 4, 4, 4, 4],
    likertED: [4, 4, 5, 4, 5, 4],
    hariLaluLogin: 1,
  },
  // JBR-TK-16 dijaga bersih untuk pengujian lockout 5x gagal login E2E
  {
    kodePeserta: "JBR-TK-16",
    kodeAkses: "password",
    namaPanggilan: "Salsa Dwi Rahayu",
    aktif: false,
    preSalahIds: [],
    postSalahIds: null,
    materiSelesaiCount: 0,
    kuisMateriSkor: [],
    sesiArList: [],
    langkahCount: 0,
    likertLD: null,
    likertED: null,
    hariLaluLogin: 0,
  },
  // DEMO-01 (Validator Ahli): progres parsial agar Beranda kaya data sekaligus memberi ruang uji interaktif
  {
    kodePeserta: "DEMO-01",
    kodeAkses: "password",
    namaPanggilan: "Validator Ahli",
    aktif: true,
    preSalahIds: ["pre-4", "pre-6"],
    postSalahIds: null,
    materiSelesaiCount: 2,
    kuisMateriSkor: [100, 67],
    sesiArList: [
      { durasiDetik: 145, rataFps: 31.8, jumlahFoto: 2, sikatriSlugs: ["korektor-hijau", "korektor-oranye"], jangkar: Jangkar.PIPI_KIRI },
    ],
    langkahCount: 4,
    likertLD: [5, 4, 5, 5, 4, 5],
    likertED: null,
    hariLaluLogin: 0,
  },
];

function buatJawabanPilihanGanda(
  soalList: SoalPilihanGanda[],
  salahIds: string[],
  variasiSeed = 0
): Record<string, number> {
  const salahSet = new Set(salahIds);
  const jawaban: Record<string, number> = {};
  soalList.forEach((soal, idx) => {
    if (!salahSet.has(soal.id)) {
      jawaban[soal.id] = soal.kunciIndex;
    } else {
      const offset = 1 + ((variasiSeed + idx) % Math.max(1, soal.opsi.length - 1));
      jawaban[soal.id] = (soal.kunciIndex + offset) % soal.opsi.length;
    }
  });
  return jawaban;
}

function buatJawabanAngket(
  pernyataanList: PernyataanAngket[],
  skorList: number[]
): { jawaban: Record<string, number>; nilai: number } {
  const jawaban: Record<string, number> = {};
  let total = 0;
  pernyataanList.forEach((item, idx) => {
    const rating = skorList[idx] ?? 4;
    jawaban[item.id] = rating;
    total += rating;
  });
  const nilai = Math.round((total / (pernyataanList.length * 5)) * 100);
  return { jawaban, nilai };
}

async function ensureSupabaseAuthAndStorage(): Promise<string> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib tersedia di .env untuk seeding."
    );
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  let authUserId: string | null = null;
  const { data: listData, error: listError } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 100,
  });

  if (listError) {
    throw new Error(`Gagal membaca daftar user Supabase Auth: ${listError.message}`);
  }

  const existingUser = listData.users.find(
    (u) => u.email?.toLowerCase() === INSTRUKTUR_EMAIL.toLowerCase()
  );

  if (existingUser) {
    authUserId = existingUser.id;
    const { error: updateErr } = await supabase.auth.admin.updateUserById(authUserId, {
      password: INSTRUKTUR_PASSWORD,
      email_confirm: true,
      user_metadata: { nama: INSTRUKTUR_NAMA, peran: "instruktur" },
    });
    if (updateErr) {
      throw new Error(`Gagal memperbarui user instruktur: ${updateErr.message}`);
    }
    console.log(`[Auth] User instruktur siap (${INSTRUKTUR_EMAIL}, id=${authUserId})`);
  } else {
    const { data: created, error: createErr } = await supabase.auth.admin.createUser({
      email: INSTRUKTUR_EMAIL,
      password: INSTRUKTUR_PASSWORD,
      email_confirm: true,
      user_metadata: { nama: INSTRUKTUR_NAMA, peran: "instruktur" },
    });
    if (createErr || !created.user) {
      throw new Error(`Gagal membuat user instruktur: ${createErr?.message ?? "unknown"}`);
    }
    authUserId = created.user.id;
    console.log(`[Auth] User instruktur baru dibuat (${INSTRUKTUR_EMAIL}, id=${authUserId})`);
  }

  const { data: buckets, error: bucketListErr } = await supabase.storage.listBuckets();
  if (bucketListErr) {
    throw new Error(`Gagal memeriksa daftar bucket Storage: ${bucketListErr.message}`);
  }

  const existingBucket = buckets.find((b) => b.name === "sikatri");
  if (!existingBucket) {
    const { error: createBucketErr } = await supabase.storage.createBucket("sikatri", {
      public: true,
      allowedMimeTypes: ["image/png", "image/webp", "image/jpeg"],
      fileSizeLimit: 2 * 1024 * 1024,
    });
    if (createBucketErr) {
      throw new Error(`Gagal membuat bucket 'sikatri': ${createBucketErr.message}`);
    }
    console.log("[Storage] Bucket publik 'sikatri' berhasil dibuat.");
  } else {
    if (!existingBucket.public) {
      await supabase.storage.updateBucket("sikatri", { public: true });
    }
    console.log("[Storage] Bucket publik 'sikatri' tersedia.");
  }

  return authUserId;
}

async function main() {
  console.log("Memulai seeding data Rias Wajah Sikatri (Korektif 8 Tahap)...");

  // 1. Supabase Auth & Storage
  const authUserId = await ensureSupabaseAuthAndStorage();

  // 2. Upsert Instruktur
  const instruktur = await prisma.instruktur.upsert({
    where: { email: INSTRUKTUR_EMAIL },
    update: {
      authUserId,
      nama: INSTRUKTUR_NAMA,
    },
    create: {
      authUserId,
      email: INSTRUKTUR_EMAIL,
      nama: INSTRUKTUR_NAMA,
    },
  });
  console.log(`[DB] Instruktur siap: ${instruktur.nama}`);

  // 3. Upsert Angkatan dengan judul unit Rias Wajah Sikatri Korektif
  let angkatan = await prisma.angkatan.findFirst({
    where: {
      nama: ANGKATAN_NAMA,
      instrukturId: instruktur.id,
    },
  });

  if (angkatan) {
    angkatan = await prisma.angkatan.update({
      where: { id: angkatan.id },
      data: {
        kejuruan: ANGKATAN_KEJURUAN,
        lokasi: ANGKATAN_LOKASI,
        kodeUnit: ANGKATAN_KODE_UNIT,
        judulUnit: ANGKATAN_JUDUL_UNIT,
        tanggalMulai: new Date("2027-02-01"),
        tanggalSelesai: new Date("2027-03-15"),
      },
    });
  } else {
    angkatan = await prisma.angkatan.create({
      data: {
        nama: ANGKATAN_NAMA,
        kejuruan: ANGKATAN_KEJURUAN,
        lokasi: ANGKATAN_LOKASI,
        kodeUnit: ANGKATAN_KODE_UNIT,
        judulUnit: ANGKATAN_JUDUL_UNIT,
        tanggalMulai: new Date("2027-02-01"),
        tanggalSelesai: new Date("2027-03-15"),
        instrukturId: instruktur.id,
      },
    });
  }
  console.log(`[DB] Angkatan siap: ${angkatan.nama} (${angkatan.kodeUnit} - ${angkatan.judulUnit})`);

  // 4. Upsert 4 Preset Korektif Rias Wajah Sikatri
  const daftarPreset: Array<{
    slug: string;
    nama: string;
    gambarUrl: string;
    jangkarDefault: Jangkar;
    skalaDefault: number;
    urutan: number;
  }> = [
    {
      slug: "korektor-hijau",
      nama: "Korektor Hijau Jerawat",
      gambarUrl: "/sikatri/korektor-hijau.png",
      jangkarDefault: Jangkar.PIPI_KIRI,
      skalaDefault: 0.25,
      urutan: 1,
    },
    {
      slug: "korektor-oranye",
      nama: "Korektor Oranye Area Gelap",
      gambarUrl: "/sikatri/korektor-oranye.png",
      jangkarDefault: Jangkar.PIPI_KANAN,
      skalaDefault: 0.3,
      urutan: 2,
    },
    {
      slug: "shading-kontur",
      nama: "Shading Kontur Wajah",
      gambarUrl: "/sikatri/shading-kontur.png",
      jangkarDefault: Jangkar.DAGU,
      skalaDefault: 0.35,
      urutan: 3,
    },
    {
      slug: "highlight-glow",
      nama: "Highlight dan Kunci Bedak",
      gambarUrl: "/sikatri/highlight-glow.png",
      jangkarDefault: Jangkar.DAHI,
      skalaDefault: 0.3,
      urutan: 4,
    },
  ];

  const sikatriBySlug: Record<string, string> = {};
  for (const s of daftarPreset) {
    const record = await prisma.jenisSikatri.upsert({
      where: { slug: s.slug },
      update: {
        nama: s.nama,
        gambarUrl: s.gambarUrl,
        jangkarDefault: s.jangkarDefault,
        skalaDefault: s.skalaDefault,
        urutan: s.urutan,
        aktif: true,
      },
      create: {
        slug: s.slug,
        nama: s.nama,
        gambarUrl: s.gambarUrl,
        jangkarDefault: s.jangkarDefault,
        skalaDefault: s.skalaDefault,
        urutan: s.urutan,
        aktif: true,
      },
    });
    sikatriBySlug[s.slug] = record.id;
  }

  // Migrasi & bersihkan preset lama (sayat-pendek, sayat-panjang, jahitan, luka-bakar)
  const legacyMapping: Record<string, string> = {
    "sayat-pendek": "korektor-hijau",
    "sayat-panjang": "korektor-oranye",
    jahitan: "shading-kontur",
    "luka-bakar": "highlight-glow",
  };
  for (const [oldSlug, newSlug] of Object.entries(legacyMapping)) {
    const oldRec = await prisma.jenisSikatri.findUnique({ where: { slug: oldSlug } });
    if (oldRec) {
      const replacementId = sikatriBySlug[newSlug];
      await prisma.eventAR.updateMany({
        where: { sikatriId: oldRec.id },
        data: { sikatriId: replacementId },
      });
      await prisma.langkahPraktik.updateMany({
        where: { sikatriId: oldRec.id },
        data: { sikatriId: replacementId },
      });
      await prisma.jenisSikatri.delete({ where: { id: oldRec.id } });
    }
  }
  console.log("[DB] 4 preset korektif sikatri siap (preset lama dibersihkan).");

  // 5. Upsert 3 Modul Materi Interaktif Korektif
  const materiRecords: Array<{ id: string; urutan: number }> = [];
  for (const m of MODUL_MATERI) {
    const existing = await prisma.materi.findFirst({ where: { urutan: m.urutan } });
    const dataPayload = {
      judul: m.judul,
      ringkasan: m.ringkasan,
      estimasiMenit: m.estimasiMenit,
      geniallyUrl: "",
      kontenJson: m.kontenJson as unknown as Prisma.InputJsonValue,
      aktif: true,
    };

    const rec = existing
      ? await prisma.materi.update({ where: { id: existing.id }, data: dataPayload })
      : await prisma.materi.create({ data: { urutan: m.urutan, ...dataPayload } });
    materiRecords.push({ id: rec.id, urutan: rec.urutan });
  }
  console.log("[DB] 3 modul materi Rias Wajah Sikatri Korektif siap.");

  // 6. Upsert 8 Langkah Praktik (Tahap 0 sampai Tahap 7)
  const langkahRecords: Array<{ id: string; urutan: number }> = [];
  for (const l of LANGKAH_PRAKTIK_DATA) {
    const sikatriId = l.sikatriSlug ? sikatriBySlug[l.sikatriSlug] ?? null : null;
    const existing = await prisma.langkahPraktik.findFirst({ where: { urutan: l.urutan } });
    const dataPayload = {
      judul: l.judul,
      isi: l.isi,
      estimasiMenit: l.estimasiMenit,
      alatBahan: l.alatBahan,
      kriteriaK3: l.kriteriaK3,
      sikatriId,
    };

    const rec = existing
      ? await prisma.langkahPraktik.update({ where: { id: existing.id }, data: dataPayload })
      : await prisma.langkahPraktik.create({ data: { urutan: l.urutan, ...dataPayload } });
    langkahRecords.push({ id: rec.id, urutan: rec.urutan });
  }
  console.log("[DB] 8 langkah praktik korektif (Tahap 0–7) siap.");

  // 7. Upsert 4 Instrumen Evaluasi & Angket Bawaan (100% Korektif)
  const daftarTes: Array<{
    jenis: JenisTes;
    judul: string;
    deskripsi: string;
    durasiMenit: number;
    url: string;
    soalJson: unknown;
  }> = [
    {
      jenis: JenisTes.PRETEST,
      judul: "Pretest Kompetensi Rias Wajah Sikatri (Korektif)",
      deskripsi:
        "Evaluasi pemahaman awal peserta mengenai analisis 5 kelainan kulit, primer, teori warna korektor hijau dan oranye, foundation, shading, highlight, dan bedak matte.",
      durasiMenit: 15,
      url: "",
      soalJson: SOAL_PRETEST,
    },
    {
      jenis: JenisTes.POSTTEST,
      judul: "Posttest Evaluasi Kompetensi Rias Wajah Sikatri",
      deskripsi:
        "Evaluasi pencapaian kompetensi akhir berbasis studi kasus praktik rias korektif 8 tahap setelah mempelajari modul dan simulasi AR Studio.",
      durasiMenit: 15,
      url: "",
      soalJson: SOAL_POSTTEST,
    },
    {
      jenis: JenisTes.ANGKET_LITERASI_DIGITAL,
      judul: "Angket Literasi Digital (Variabel X1)",
      deskripsi:
        "Skala Likert 1 sampai 5 untuk mengukur kemampuan peserta dalam memanfaatkan media pembelajaran interaktif, filter AR 8 tahap, serta kesadaran privasi digital.",
      durasiMenit: 10,
      url: "",
      soalJson: ANGKET_LITERASI_DIGITAL,
    },
    {
      jenis: JenisTes.ANGKET_EFIKASI_DIRI,
      judul: "Angket Efikasi Diri Praktik Rias Sikatri",
      deskripsi:
        "Skala Likert 1 sampai 5 untuk mengukur tingkat keyakinan diri peserta dalam merencanakan dan mengeksekusi 8 tahapan Rias Wajah Sikatri Korektif.",
      durasiMenit: 10,
      url: "",
      soalJson: ANGKET_EFIKASI_DIRI,
    },
  ];

  for (const t of daftarTes) {
    await prisma.tautanTes.upsert({
      where: { jenis: t.jenis },
      update: {
        judul: t.judul,
        deskripsi: t.deskripsi,
        durasiMenit: t.durasiMenit,
        url: t.url,
        soalJson: t.soalJson as Prisma.InputJsonValue,
        aktif: true,
      },
      create: {
        jenis: t.jenis,
        judul: t.judul,
        deskripsi: t.deskripsi,
        durasiMenit: t.durasiMenit,
        url: t.url,
        soalJson: t.soalJson as Prisma.InputJsonValue,
        aktif: true,
      },
    });
  }
  console.log("[DB] 4 instrumen evaluasi & angket korektif siap.");

  // 8. Upsert 17 Peserta + Aktivitas Kelas Realistis
  const now = Date.now();
  const catatanLangkahDefault = [
    "Lima titik kelainan kulit (jerawat pipi, flek tulang pipi, dark circle, smile line) sudah dipetakan di bawah lampu terang.",
    "Pore-blurring primer ditekan lembut di zona T dan pipi berbekas jerawat hingga terasa halus.",
    "Korektor hijau ditotol tipis di titik jerawat merah dan korektor oranye/peach dibaurkan di dark circle serta smile line.",
    "Foundation sewarna rahang diratakan memakai spons lembap dengan teknik tap/stippling tanpa menggeser korektor.",
    "Shading cokelat keabuan dibaurkan mulus di pinggir dahi, sisi hidung, cekungan tulang pipi, dan rahang.",
    "Highlight krem lembut diterapkan di tengah dahi, puncak tulang hidung, dan segitiga bawah mata.",
    "Bedak matte tipis dikunci di zona T dan pipi tanpa menumpuk di garis senyum atau meredam highlight.",
    "Evaluasi Before vs After selesai: noda kulit tersamar alami dan warna wajah serasi dengan leher.",
  ];

  for (let profilIdx = 0; profilIdx < PROFIL_KELAS.length; profilIdx++) {
    const profil = PROFIL_KELAS[profilIdx];
    const hash = await bcrypt.hash(profil.kodeAkses, 10);
    const waktuLogin = profil.aktif
      ? new Date(now - profil.hariLaluLogin * 86400 * 1000 - 3600 * 1000)
      : null;
    const waktuSetuju = profil.aktif
      ? new Date(now - (profil.hariLaluLogin + 5) * 86400 * 1000)
      : null;

    const peserta = await prisma.peserta.upsert({
      where: { kodePeserta: profil.kodePeserta },
      update: {
        angkatanId: angkatan.id,
        kodeAksesHash: hash,
        namaPanggilan: profil.namaPanggilan,
        gagalLogin: 0,
        terkunciSampai: null,
        ...(profil.aktif
          ? { persetujuanAt: waktuSetuju, lastLoginAt: waktuLogin }
          : { persetujuanAt: null, lastLoginAt: null }),
      },
      create: {
        angkatanId: angkatan.id,
        kodePeserta: profil.kodePeserta,
        kodeAksesHash: hash,
        namaPanggilan: profil.namaPanggilan,
        persetujuanAt: waktuSetuju,
        lastLoginAt: waktuLogin,
      },
    });

    if (!profil.aktif) {
      continue;
    }

    // 8a. Progres Materi + Skor Kuis
    for (let i = 0; i < profil.materiSelesaiCount; i++) {
      const mRec = materiRecords[i];
      if (!mRec) continue;
      const skor = profil.kuisMateriSkor[i] ?? 100;
      const bukaAt = new Date(now - (4 - i) * 86400 * 1000);
      await prisma.progresMateri.upsert({
        where: {
          pesertaId_materiId: { pesertaId: peserta.id, materiId: mRec.id },
        },
        update: {
          skorKuis: skor,
          selesai: true,
          terakhirDibukaAt: bukaAt,
        },
        create: {
          pesertaId: peserta.id,
          materiId: mRec.id,
          pertamaDibukaAt: new Date(bukaAt.getTime() - 1800 * 1000),
          terakhirDibukaAt: bukaAt,
          jumlahBuka: 2 + (i % 2),
          skorKuis: skor,
          selesai: true,
        },
      });
    }

    // 8b. Progres Langkah Praktik (hingga 8 langkah)
    for (let i = 0; i < profil.langkahCount; i++) {
      const lRec = langkahRecords[i];
      if (!lRec) continue;
      await prisma.progresLangkah.upsert({
        where: {
          pesertaId_langkahId: { pesertaId: peserta.id, langkahId: lRec.id },
        },
        update: {
          catatan: catatanLangkahDefault[i] ?? null,
        },
        create: {
          pesertaId: peserta.id,
          langkahId: lRec.id,
          selesaiAt: new Date(now - (4 - Math.min(4, Math.floor(i / 2))) * 21600 * 1000),
          catatan: catatanLangkahDefault[i] ?? null,
        },
      });
    }

    // 8c. StatusTes (Pretest, Posttest, Angket Literasi Digital, Angket Efikasi Diri)
    const preBenar = Math.max(0, SOAL_PRETEST.length - profil.preSalahIds.length);
    if (preBenar > 0) {
      const nilaiPre = Math.round((preBenar / SOAL_PRETEST.length) * 100);
      const jawabanPre = buatJawabanPilihanGanda(
        SOAL_PRETEST,
        profil.preSalahIds,
        profilIdx
      );
      const tglPre = new Date(now - 5 * 86400 * 1000);
      await prisma.statusTes.upsert({
        where: {
          pesertaId_jenis: { pesertaId: peserta.id, jenis: JenisTes.PRETEST },
        },
        update: {
          selesaiAt: tglPre,
          nilai: nilaiPre,
          benar: preBenar,
          totalSoal: SOAL_PRETEST.length,
          jawabanJson: jawabanPre as Prisma.InputJsonValue,
        },
        create: {
          pesertaId: peserta.id,
          jenis: JenisTes.PRETEST,
          dibukaAt: new Date(tglPre.getTime() - 600 * 1000),
          selesaiAt: tglPre,
          nilai: nilaiPre,
          benar: preBenar,
          totalSoal: SOAL_PRETEST.length,
          jawabanJson: jawabanPre as Prisma.InputJsonValue,
        },
      });
    }

    if (profil.postSalahIds !== null) {
      const postBenar = Math.max(0, SOAL_POSTTEST.length - profil.postSalahIds.length);
      const nilaiPost = Math.round((postBenar / SOAL_POSTTEST.length) * 100);
      const jawabanPost = buatJawabanPilihanGanda(
        SOAL_POSTTEST,
        profil.postSalahIds,
        profilIdx + 3
      );
      const tglPost = new Date(
        now - Math.max(0, profil.hariLaluLogin) * 86400 * 1000 - 1800 * 1000
      );
      await prisma.statusTes.upsert({
        where: {
          pesertaId_jenis: { pesertaId: peserta.id, jenis: JenisTes.POSTTEST },
        },
        update: {
          selesaiAt: tglPost,
          nilai: nilaiPost,
          benar: postBenar,
          totalSoal: SOAL_POSTTEST.length,
          jawabanJson: jawabanPost as Prisma.InputJsonValue,
        },
        create: {
          pesertaId: peserta.id,
          jenis: JenisTes.POSTTEST,
          dibukaAt: new Date(tglPost.getTime() - 720 * 1000),
          selesaiAt: tglPost,
          nilai: nilaiPost,
          benar: postBenar,
          totalSoal: SOAL_POSTTEST.length,
          jawabanJson: jawabanPost as Prisma.InputJsonValue,
        },
      });
    }

    if (profil.likertLD) {
      const { jawaban, nilai } = buatJawabanAngket(ANGKET_LITERASI_DIGITAL, profil.likertLD);
      const tglLD = new Date(now - 4 * 86400 * 1000);
      await prisma.statusTes.upsert({
        where: {
          pesertaId_jenis: {
            pesertaId: peserta.id,
            jenis: JenisTes.ANGKET_LITERASI_DIGITAL,
          },
        },
        update: {
          selesaiAt: tglLD,
          nilai,
          totalSoal: ANGKET_LITERASI_DIGITAL.length,
          jawabanJson: jawaban as Prisma.InputJsonValue,
        },
        create: {
          pesertaId: peserta.id,
          jenis: JenisTes.ANGKET_LITERASI_DIGITAL,
          dibukaAt: new Date(tglLD.getTime() - 300 * 1000),
          selesaiAt: tglLD,
          nilai,
          totalSoal: ANGKET_LITERASI_DIGITAL.length,
          jawabanJson: jawaban as Prisma.InputJsonValue,
        },
      });
    }

    if (profil.likertED) {
      const { jawaban, nilai } = buatJawabanAngket(ANGKET_EFIKASI_DIRI, profil.likertED);
      const tglED = new Date(now - 2 * 86400 * 1000);
      await prisma.statusTes.upsert({
        where: {
          pesertaId_jenis: {
            pesertaId: peserta.id,
            jenis: JenisTes.ANGKET_EFIKASI_DIRI,
          },
        },
        update: {
          selesaiAt: tglED,
          nilai,
          totalSoal: ANGKET_EFIKASI_DIRI.length,
          jawabanJson: jawaban as Prisma.InputJsonValue,
        },
        create: {
          pesertaId: peserta.id,
          jenis: JenisTes.ANGKET_EFIKASI_DIRI,
          dibukaAt: new Date(tglED.getTime() - 300 * 1000),
          selesaiAt: tglED,
          nilai,
          totalSoal: ANGKET_EFIKASI_DIRI.length,
          jawabanJson: jawaban as Prisma.InputJsonValue,
        },
      });
    }

    // 8d. Sesi AR & Event AR (idempoten)
    const existingSesiCount = await prisma.sesiAR.count({
      where: { pesertaId: peserta.id },
    });

    if (existingSesiCount === 0 && profil.sesiArList.length > 0) {
      for (let sIdx = 0; sIdx < profil.sesiArList.length; sIdx++) {
        const sItem = profil.sesiArList[sIdx];
        const mulaiAt = new Date(now - (3 - sIdx) * 86400 * 1000);
        const selesaiAt = new Date(mulaiAt.getTime() + sItem.durasiDetik * 1000);

        const sesi = await prisma.sesiAR.create({
          data: {
            pesertaId: peserta.id,
            mulaiAt,
            selesaiAt,
            durasiDetik: sItem.durasiDetik,
            rataFps: sItem.rataFps,
            jumlahFoto: sItem.jumlahFoto,
            perangkat: "Android 13 / Chrome 131",
          },
        });

        const eventsData: Prisma.EventARCreateManyInput[] = [
          {
            sesiId: sesi.id,
            waktu: mulaiAt,
            tipe: TipeEventAR.MULAI,
            sikatriId: sikatriBySlug[sItem.sikatriSlugs[0]] ?? null,
            jangkar: sItem.jangkar,
          },
        ];

        for (let slugIdx = 0; slugIdx < sItem.sikatriSlugs.length; slugIdx++) {
          const slug = sItem.sikatriSlugs[slugIdx];
          eventsData.push({
            sesiId: sesi.id,
            waktu: new Date(mulaiAt.getTime() + (slugIdx + 1) * 25000),
            tipe: TipeEventAR.GANTI_SIKATRI,
            sikatriId: sikatriBySlug[slug] ?? null,
            jangkar: sItem.jangkar,
          });
        }

        eventsData.push({
          sesiId: sesi.id,
          waktu: new Date(mulaiAt.getTime() + 45000),
          tipe: TipeEventAR.ATUR_SLIDER,
          sikatriId: sikatriBySlug[sItem.sikatriSlugs[0]] ?? null,
          jangkar: sItem.jangkar,
          data: { tahap: 3, intensitas: 80, tone: "natural" },
        });

        for (let f = 0; f < sItem.jumlahFoto; f++) {
          eventsData.push({
            sesiId: sesi.id,
            waktu: new Date(mulaiAt.getTime() + (65 + f * 20) * 1000),
            tipe: TipeEventAR.AMBIL_FOTO,
            sikatriId:
              sikatriBySlug[sItem.sikatriSlugs[f % sItem.sikatriSlugs.length]] ??
              null,
            jangkar: sItem.jangkar,
          });
        }

        eventsData.push({
          sesiId: sesi.id,
          waktu: selesaiAt,
          tipe: TipeEventAR.SELESAI,
          jangkar: sItem.jangkar,
        });

        await prisma.eventAR.createMany({ data: eventsData });
      }
    }
  }

  console.log(
    "[DB] 17 akun peserta (JBR-TK-01..15 aktif, JBR-TK-16 bersih untuk uji lockout, DEMO-01 parsial) siap."
  );
  console.log("Seeding Rias Wajah Sikatri (Korektif 8 Tahap) selesai tanpa galat.");
}

main()
  .catch((err) => {
    console.error("Gagal menjalankan seed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
