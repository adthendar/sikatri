# Sikatri AR Lab

**Aplikasi Belajar Merias Wajah Sikatri Berbasis Web (PWA)**

Dikembangkan untuk pelatihan berbasis kompetensi kejuruan **Tata Kecantikan** di **UPT BLK Jember** dalam rangka penelitian tesis S2 Teknologi Pembelajaran oleh **Kharisma Hermawati, S.Pd.**

---

## Ringkasan Fitur

- **Aplikasi Peserta (Mobile-First PWA, target 360 x 800 px):**
  - Login dengan kode peserta dan kode akses 6 karakter (cookie JWT `httpOnly`, lockout 10 menit setelah 5 kali salah).
  - Halaman persetujuan penggunaan (*informed consent*) pada login pertama.
  - **Beranda:** sapaan personal lokal, progres lima langkah belajar, dan tombol **Pasang di HP** (PWA).
  - **Materi:** tiga bab interaktif dengan kuis, contoh visual, dan pintasan ke delapan tahap simulasi.
  - **Studio AR:** kamera memproses wajah di perangkat. Ketuk pratinjau untuk mengikuti delapan tahap rias korektif, dari mengenali kondisi kulit sampai perbandingan sebelum–sesudah. Tersedia penempatan manual, mode cermin, **Ambil Foto**, dan penurunan resolusi otomatis.
  - **Galeri Lokal (IndexedDB):** seluruh foto hasil AR disimpan hanya di perangkat peserta (grid 2 kolom, unduh PNG, hapus satu/semua).
  - **Langkah Praktik:** daftar langkah bernomor, centang progres, dan pintasan **Lihat di AR**.
  - **Tes dan Angket:** Pretest, Posttest, Angket Literasi Digital, dan Angket Efikasi Diri dapat diisi di Sikatri.
  - **Panduan & Tentang:** petunjuk penggunaan, tips pencahayaan, cara pasang PWA, dan pernyataan privasi.
- **Dashboard Instruktur (Desktop-First & Responsif):**
  - Login aman dengan kata sandi lokal dan cookie sesi (terverifikasi pada tabel `instruktur`).
  - **Ringkasan Angkatan:** kartu KPI, filter angkatan, tabel dari view `rekap_peserta`, dan tombol **Unduh CSV** siap olah SPSS/Excel.
  - **Kelola Peserta:** buat angkatan, tambah siswa susulan hingga 50 per pengiriman, cetak kartu kode akses baru, reset kode, dan kelola penugasan pengajar serta log kelas.
  - **Kelola Konten:** pengaturan materi, tes, langkah praktik, dan preset AR. Editor menyediakan draf, pratinjau peserta, dan riwayat penerbitan.
- **Privasi & Keamanan Data Penelitian:**
  - **Data wajah tidak pernah meninggalkan HP peserta.** Tidak ada foto, video, atau landmark wajah yang dikirim ke server.
  - Seluruh akses database dilakukan hanya dari server Next.js melalui Prisma. Tabel aplikasi mengaktifkan **Row Level Security (RLS)** tanpa policy publik, dan view `rekap_peserta` dicabut aksesnya dari role `public`, `anon`, dan `authenticated`.

---

## Stack Teknologi

| Lapisan | Teknologi |
|---|---|
| Framework | Next.js 15 (App Router), React 19, TypeScript strict |
| Tampilan | Tailwind CSS v4, `lucide-react`, `next/font/google` (Playfair Display & Plus Jakarta Sans) |
| AR Wajah | `@mediapipe/tasks-vision` (Face Landmarker lokal di `public/models/`) + Canvas 2D |
| Database & ORM | MySQL 8.4 + Prisma 6 |
| Auth | Peserta: bcryptjs + JWT (`jose`), Instruktur: bcryptjs + JWT terpisah |
| Penyimpanan | Volume Docker uploads, IndexedDB (`idb-keyval`) untuk foto peserta |
| PWA & Offline | Serwist (`@serwist/next`, `app/sw.ts`), Web App Manifest (`app/manifest.ts`), antrean log offline (`lib/antrian-log.ts`) |
| Pengujian | Playwright E2E + verifikasi keamanan RLS & privasi jaringan |

---

## Pengaturan lokal

Ikuti [panduan Docker Kiri dan migrasi MySQL](docs/PANDUAN-LOKAL-DAN-MIGRASI-SIKATRI.md). Aplikasi memakai port 3000 di laptop. Instruktur membuat kelas dan kode peserta melalui menu Peserta.

## Pemeriksaan Kualitas dan Pengujian

```bash
# Pemeriksaan tipe TypeScript strict
npm run typecheck

# Pemeriksaan ESLint
npm run lint

# Build produksi (sekaligus membangun public/sw.js via Serwist)
npm run build

# Pengujian E2E Playwright (bila konfigurasi Playwright tersedia)
npx playwright test
```

---

## Referensi Dokumen Proyek

- `docs/FSD_Sikatri_AR_Lab.md` — Spesifikasi fungsional lengkap dan rencana uji black box
- [Indeks dokumen](docs/README.md) memuat backlog, pengujian, dan acuan teknis aktif.
- [Arsip keputusan teknis versi awal](DECISIONS.md)
