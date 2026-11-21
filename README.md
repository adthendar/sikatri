# Sikatri AR Lab

**Aplikasi Belajar Rias Wajah Sikatri Berbasis Web (PWA)**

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
  - Login aman dengan **Supabase Auth** (terverifikasi pada tabel `instruktur`).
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
| Database & ORM | PostgreSQL (Supabase) + Prisma 6 |
| Auth | Peserta: bcryptjs + JWT (`jose`), Instruktur: Supabase Auth (`@supabase/ssr`) |
| Penyimpanan | Supabase Storage (bucket publik `sikatri` untuk aset PNG instruktur), IndexedDB (`idb-keyval`) untuk foto peserta |
| PWA & Offline | Serwist (`@serwist/next`, `app/sw.ts`), Web App Manifest (`app/manifest.ts`), antrean log offline (`lib/antrian-log.ts`) |
| Pengujian | Playwright E2E + verifikasi keamanan RLS & privasi jaringan |

---

## Pengaturan Lokal

### 1. Prasyarat
- Node.js 22 (`node -v`)
- Proyek Supabase (PostgreSQL, Auth, Storage)

### 2. Instalasi Dependensi
```bash
npm install
```

### 3. Konfigurasi Variabel Lingkungan
Salin `.env.example` menjadi `.env` dan `.env.local`, lalu isi kredensial Supabase milikmu:

```bash
cp .env.example .env
cp .env.example .env.local
```

Variabel yang diperlukan:
- `DATABASE_URL` — koneksi pooled Supabase (port `6543`, akhiran `?pgbouncer=true`)
- `DIRECT_URL` — koneksi langsung Supabase untuk migrasi (port `5432`)
- `NEXT_PUBLIC_SUPABASE_URL` — URL proyek Supabase
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — kunci publik anon Supabase (hanya untuk Auth instruktur)
- `SUPABASE_SERVICE_ROLE_KEY` — kunci rahasia server (hanya untuk seeding dan unggah aset sikatri oleh instruktur)
- `SESSION_SECRET` — string acak minimal 32 karakter untuk tanda tangan JWT sesi peserta

### 4. Sinkronisasi Skema Database, RLS, View, dan Seed Awal
```bash
# 1. Generate Prisma Client & dorong skema tabel ke Supabase
npx prisma generate
npx prisma db push

# 2. Aktifkan RLS di tabel aplikasi dan buat view rekap_peserta
npx prisma db execute --file prisma/supabase_rls_and_view.sql --schema prisma/schema.prisma

# 3. Isi data awal (idempoten)
npx prisma db seed
```

Untuk mengisi materi, langkah praktik, preset AR, dan tes pada PostgreSQL uji tanpa akses Auth atau Storage Supabase, jalankan `npx prisma db seed -- --content-only` dengan `DATABASE_URL` mengarah ke database uji.

### 5. Menjalankan Server Pengembangan
```bash
npm run dev
```
Buka `http://localhost:3000`.

Untuk menguji kamera di HP melalui jaringan lokal (HTTPS diperlukan oleh `getUserMedia`):
```bash
npx next dev --experimental-https
```

Untuk menguji mode produksi lengkap termasuk **Service Worker PWA** dan mode offline:
```bash
npm run build
npm run start
```

---

## Membuat akun dan angkatan

Seed standar menyediakan konten bawaan. Untuk akun instruktur baru, isi `SEED_INSTRUKTUR_PASSWORD` minimal 12 karakter sebelum menjalankan seed. Setelah masuk sebagai instruktur, buka **Peserta** untuk membuat angkatan dan kode akses.

Untuk menguji dengan data contoh, gunakan database demo terpisah dan ikuti bagian inisialisasi pada [panduan deploy](DOCKER_DEPLOY.md).

---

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

## Panduan Deploy ke Vercel (Gratis / Hobby)

1. **Dorong repositori ke GitHub** (pastikan `.env` dan `.env.local` **tidak** ikut ter-commit; keduanya sudah terdaftar di `.gitignore`).
2. Buka [vercel.com](https://vercel.com), pilih **Add New Project**, lalu impor repositori GitHub `sikatri-ar-lab`.
3. Pada bagian **Environment Variables**, tambahkan seluruh variabel dari `.env.example`:
   - `DATABASE_URL`
   - `DIRECT_URL`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SESSION_SECRET`
4. Gunakan pengaturan build standar Next.js:
   - **Build Command:** `npx prisma generate && npm run build`
   - **Output Directory:** `.next`
5. Klik **Deploy**. Vercel otomatis menyediakan HTTPS (syarat wajib kamera `getUserMedia` dan instalasi PWA di HP peserta).
6. Setelah deploy berhasil:
   - Buka URL produksi di Chrome Android.
   - Uji login dengan akun kelas uji, buka **AR Studio**, dan coba tombol **Pasang di HP**.
   - Masuk ke `/masuk` sebagai instruktur. Buka **Kelola Konten** untuk menyunting modul, instrumen, langkah praktik, dan preset AR.

---

## Referensi Dokumen Proyek

- `docs/FSD_Sikatri_AR_Lab.md` — Spesifikasi fungsional lengkap dan rencana uji black box
- [Indeks dokumen](docs/README.md) memuat backlog, pengujian, dan acuan teknis aktif.
- [Arsip keputusan teknis versi awal](DECISIONS.md)
