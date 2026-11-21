# Desain Upgrade Sikatri AR Lab: Presisi Zona, Auto-Scan Kulit, Beauty WebGL di Materi & Diagnosis 5 Kompetensi

Tanggal: 21 November 2026

## 1. Tujuan
Menyelaraskan penuh aplikasi **Sikatri AR Lab** dengan kebutuhan nyata pelatihan Tata Kecantikan UPT BLK Jember (Ibu Kharisma Hermawati, S.Pd.):
1. **Presisi Zona 478 Landmark** berbasis referensi makeup profesional (MECCA, Maybelline, Bobbi Brown, Charlotte Tilbury, Female Daily, IPSY).
2. **Auto-Scan Kelainan Kulit Asli di Browser** (termasuk perluasan area dahi atas di atas landmark MediaPipe) + penyesuaian tap manual.
3. **Pemisahan Jelas Materi vs AR Studio**:
   - **Materi (`/materi/[id]`)**: Foto studio *Before vs After* model konsisten (perempuan Jawa Timur 22 tahun, kulit kuning langsat, rambut bob pendek) + **Embedded Live Beauty Filter WebGL** (skin smoothing + makeup jadi ala TikTok/IG tanpa garis putus-putus) sesuai topik tiap bab.
   - **AR Studio (`/ar`)**: Mode latihan interaktif 8 tahap (Tahap 0–7) dengan garis panduan oval putus-putus, Auto-Scan kulit, tap manual, dan Split-Screen Sebelum vs Sesudah.
4. **Laporan Diagnosis 5 Kompetensi di Dashboard Instruktur (`/instruktur`)**: Peta kelemahan kelas per kompetensi (*Analisis Kulit & Primer*, *Color Corrector*, *Teknik Foundation*, *Pemetaan Shading*, *Highlight & Bedak*), rekomendasi penguatan materi otomatis untuk guru, dan Rapor Individual per siswa (dengan nama lengkap real siswa + rincian soal salah vs kunci jawaban).
5. **Kemudahan Pengujian Produksi**: Nama lengkap siswa real untuk 16 peserta (`JBR-TK-01`..`JBR-TK-16`) + `DEMO-01`, dengan kode akses/password diseragamkan menjadi `password`.

## 2. Pendekatan Teknis
- **Hybrid WebGL + Canvas 2D**: WebGL fragment shader melakukan *bilateral skin smoothing* real-time pada frame video (tetap menjaga ketajaman mata/alis/bibir) dan di-composite bersama Canvas 2D feathered gradients & mask cutout 478 titik. Semua pemrosesan berjalan 100% di browser (privasi tesis NFR-06 terjaga).
- **Local Skin Scanner (`components/ar/skinScanner.ts`)**: Analisis warna LAB/RGB lokal pada zona dahi (termasuk ekstensi ke atas di atas landmark 10/109/338), pipi kiri/kanan, dan dagu untuk mendeteksi titik kemerahan (jerawat) dan titik gelap (flek/bekas luka).
- **Analitik 5 Kompetensi (`app/api/instruktur/analitik/route.ts`)**: Menghitung akurasi kelas dan per siswa untuk 5 kompetensi inti langsung dari `status_tes.jawaban_json` dan `progres_materi`.
