# Keputusan Teknis (DECISIONS.md)

Dokumen ini mencatat seluruh keputusan teknis yang diambil selama pengembangan **Sikatri AR Lab** sebagai pelengkap `docs/FSD_Sikatri_AR_Lab.md`, `docs/STACK.md`, dan `docs/database/DATABASE.md`.

---

## 1. Versi Framework dan ORM (M1 & M2)

### 1.1 Next.js 15.5.29 (App Router) + React 19.2.9
- **Keputusan:** Memakai `next@15.5.29` (jalur stabil 15.x) dan `eslint-config-next@15.5.29`.
- **Alasan:** Next.js 15 mendukung `middleware.ts` secara penuh tanpa peringatan depresiasi (sesuai FSD Bagian 5.1 dan M3) serta kompatibel langsung dengan `@serwist/next` (Webpack default) tanpa konflik bundler.

### 1.2 Prisma 6.19.3 (`prisma` & `@prisma/client`)
- **Keputusan:** Mengunci `prisma` dan `@prisma/client` pada versi stabil `6.19.3`.
- **Alasan:** `docs/database/schema.prisma` menggunakan format `url = env("DATABASE_URL")` dan `directUrl = env("DIRECT_URL")` untuk koneksi pooled dan direct Supabase. Prisma 7 mengubah konfigurasi datasource dan Prisma 8 masih berstatus release candidate (`rc`), sedangkan `STACK.md` mewajibkan versi stabil non-beta/rc.

### 1.3 Tailwind CSS v4 dengan Design Tokens di `app/globals.css`
- **Keputusan:** Menggunakan `tailwindcss@^4` + `@tailwindcss/postcss` dengan deklarasi seluruh design token FSD Bagian 8.1 di `:root` dan `@theme inline` pada `app/globals.css`.
- **Alasan:** Token warna (`--warna-utama`, `--warna-utama-muda`, `--warna-aksen`, `--warna-latar`, `--warna-permukaan`, `--warna-teks`, `--warna-teks-redup`, `--warna-sukses`, `--warna-peringatan`), radius (`--radius: 16px`), dan font (`--font-playfair`, `--font-jakarta` lewat `next/font/google`) otomatis tersedia baik sebagai variabel CSS maupun utilitas Tailwind (`bg-utama`, `text-utama`, `bg-latar`, `font-judul`, `font-isi`, dll.).

---

## 2. Skema Database dan Keamanan (M2)

### 2.1 Penambahan Kolom Lockout Login pada Tabel `peserta` (FR-02)
- **Keputusan:** Menambahkan dua kolom pada model `Peserta` di `prisma/schema.prisma`:
  - `gagalLogin Int @default(0) @map("gagal_login")`
  - `terkunciSampai DateTime? @map("terkunci_sampai")`
- **Alasan:** FSD FR-02 mensyaratkan akun peserta dikunci selama 10 menit setelah 5 kali percobaan login gagal berturut-turut. Menyimpan state percobaan gagal di database memastikan pembatasan tetap akurat pada lingkungan serverless (Vercel) yang tidak berbagi memori antar instance.

### 2.2 Row Level Security (RLS) dan View `rekap_peserta`
- **Keputusan:** Menjalankan `prisma/supabase_rls_and_view.sql` yang mengaktifkan RLS tanpa policy pada seluruh 12 tabel dan membuat view `rekap_peserta` dengan `revoke all on rekap_peserta from public, anon, authenticated`.
- **Alasan:** Memenuhi NFR-07 dan Uji Black Box #23 agar kunci `anon` / `authenticated` Supabase tidak dapat membaca tabel maupun view lewat REST API publik. Akses database hanya terjadi di server Next.js melalui Prisma (`lib/prisma.ts`).

### 2.3 Aset Gambar Sikatri Bawaan & Bucket Supabase Storage `sikatri`
- **Keputusan:**
  - 4 PNG transparan bawaan (`512x512`) dihasilkan dan disimpan di `public/sikatri/`:
    - `/sikatri/sayat-pendek.png`
    - `/sikatri/sayat-panjang.png`
    - `/sikatri/jahitan.png`
    - `/sikatri/luka-bakar.png`
  - Bucket publik `sikatri` juga dibuat di Supabase Storage (batas ukuran file 2 MB, tipe `image/png`, `image/webp`, `image/jpeg`) untuk keperluan unggah sikatri tambahan oleh instruktur di dashboard (FR-93).
- **Alasan:** Menyimpan 4 aset bawaan di `public/sikatri/` memudahkan caching PWA offline dan menghindari masalah CORS taint saat penggabungan video + overlay ke Canvas 2D (`Ambil Foto`).

---

## 3. Data Seed Awal dan Akun Pengujian (M2)

Seeding di `prisma/seed.ts` bersifat **idempoten** (aman dijalankan ulang dengan `npx prisma db seed`).

### 3.1 Akun Instruktur (Supabase Auth + tabel `instruktur`)
- **Nama:** Kharisma Hermawati, S.Pd.
- **Email:** `instruktur@sikatri.id`
- **Kata sandi awal:** `Sikatri2026!` (disarankan diganti sebelum penggunaan kelas nyata)

### 3.2 Angkatan dan Akun Peserta (tabel `angkatan` & `peserta`)
- **Angkatan:** `Rias Wajah Angkatan 1 Tahun 2027` (`Tata Kecantikan`, `UPT BLK Jember`)
- **16 Peserta:** `JBR-TK-01` sampai `JBR-TK-16` dengan kode akses 6 karakter deterministik untuk pengujian awal:
  - `JBR-TK-01` -> `TK01AA`
  - `JBR-TK-02` -> `TK02AA`
  - ...
  - `JBR-TK-16` -> `TK16AA`
  *(Semua kode akses disimpan sebagai hash bcrypt cost 10 di kolom `kode_akses_hash`. Instruktur dapat mereset atau membuat angkatan baru dengan kode acak lewat dashboard.)*
- **Akun Demo Validator Ahli:** `DEMO-01` dengan kode akses `DEMO01`.

### 3.3 Konten Placeholder Awal
- **Materi:** 3 baris placeholder (`[JUDUL MATERI 1]` .. `[JUDUL MATERI 3]`) dengan URL placeholder Genially.
- **Jenis Sikatri:** 4 jenis (`sayat-pendek`, `sayat-panjang`, `jahitan`, `luka-bakar`).
- **Langkah Praktik:** 4 langkah placeholder (`[JUDUL LANGKAH 1]` .. `[JUDUL LANGKAH 4]`), langkah 2 sampai 4 terhubung ke `jenis_sikatri` untuk tombol "Lihat di AR" (FR-62).
- **Tautan Tes:** 4 jenis (`PRETEST`, `POSTTEST`, `ANGKET_LITERASI_DIGITAL`, `ANGKET_EFIKASI_DIRI`) dengan URL placeholder Google Form.

---

## 4. Autentikasi, Sesi, dan Proteksi Rute (M3)

- **Sesi Peserta (`lib/session.ts`):** Cookie `sal_sesi` berisi JWT HS256 (`jose`), masa berlaku 30 hari, `httpOnly: true`, `sameSite: "lax"`, `secure: true` pada produksi. Menyimpan `{ pesertaId, kodePeserta, angkatanId, persetujuanAt }`.
- **Informed Consent (FR-03):** `middleware.ts` mengarahkan peserta yang belum memiliki `persetujuanAt` ke `/persetujuan`. Setelah menyetujui (`POST /api/auth/persetujuan`), `peserta.persetujuanAt` disimpan di PostgreSQL dan cookie JWT diperbarui.
- **Sesi Instruktur (`lib/supabase-server.ts`):** Memakai Supabase Auth via `@supabase/ssr`. Endpoint `/api/instruktur/auth` memverifikasi bahwa email user terdaftar pada tabel `instruktur` (FR-90).
- **Upload Storage Instruktur:** Mengunggah PNG sikatri ke bucket publik `sikatri` di server Next.js memakai `SUPABASE_SERVICE_ROLE_KEY` setelah memverifikasi sesi instruktur, sehingga tidak memerlukan policy tulis publik pada Supabase Storage.

---

## 5. Konten Peserta, Galeri Lokal, dan Dashboard Instruktur (M4, M7, M8)

- **Cache Konten 5 Menit (FR-05):** Halaman konten peserta (`beranda`, `materi`, `praktik`, `tes`) memuat data dari Prisma melalui Server Component dengan `revalidate = 300` (5 menit) atau pembacaan server terisolasi.
- **Penyimpanan Foto Lokal (FR-38, FR-50..52, NFR-06):** Foto hasil AR disimpan sepenuhnya di perangkat menggunakan IndexedDB (`sal-galeri` / `foto`) melalui `lib/galeri-idb.ts` (`idb-keyval`). Tidak ada foto atau video wajah yang dikirim ke server.
- **Nama Panggilan Lokal (FR-12):** Disimpan hanya di `localStorage` (`sal_nama_panggilan`) untuk sapaan personal di Beranda.
- **Ekspor CSV Rekap (FR-95):** Route handler `GET /instruktur/ekspor` membaca langsung view PostgreSQL `rekap_peserta` dan hanya menyertakan kolom anonim `kode_peserta` serta agregat pemakaian.

---

## 6. Modul AR Studio dan MediaPipe Face Landmarker (M5 & M6)

- **Aset Model & WASM Lokal (`public/models/`):** File `face_landmarker.task` (~3.6 MB) dan bundel WASM `@mediapipe/tasks-vision` (`public/models/wasm/`) di-host sendiri di server aplikasi, bukan CDN eksternal, agar tetap stabil di jaringan BLK dan dapat di-cache penuh oleh Service Worker.
- **Titik Jangkar & Transformasi (`components/ar/anchors.ts` & `drawOverlay.ts`):**
  - 7 jangkar MediaPipe Face Mesh: `DAHI` (151), `PELIPIS_KIRI` (54), `PELIPIS_KANAN` (284), `PIPI_KIRI` (50), `PIPI_KANAN` (280), `HIDUNG` (1), `DAGU` (152).
  - Skala acuan lebar wajah dari jarak landmark `234`–`454`, sudut roll kepala dari `33`–`263`, dengan EMA smoothing (`alpha = 0.5`) untuk mencegah getaran.
- **Mode Debug & Auto-Downgrade:** Query `?debug=1` menampilkan overlay titik landmark dan nomor indeks (FR-43). Jika FPS turun di bawah 10 FPS selama 5 detik, kamera menurunkan resolusi otomatis ke 320x240 dengan notifikasi kecil (FR-42).
- **Logging Sesi AR (FR-41):** `POST /api/ar/sesi` (`action: "mulai"`), pengiriman batch event tiap 15 detik (`action: "event"`), dan `PATCH /api/ar/sesi` saat selesai/tab ditutup (`keepalive: true`), dengan antrean fallback `localStorage` bila offline.

---

## 7. PWA, Service Worker, dan Sinkronisasi Offline (M9)

- **Serwist (`@serwist/next` + `app/sw.ts`):**
  - Precache saat instalasi dibatasi ke bundel Next.js, `/icons/**`, `/sikatri/**`, dan halaman fallback `/~offline` melalui `globPublicPatterns: ["icons/**/*", "sikatri/**/*"]`.
  - Model AR dan WASM (`/models/**`, total ~32 MB) **sengaja tidak di-precache saat instalasi** agar halaman Beranda tetap ringan (< 120 KB First Load JS, memenuhi NFR-01 & NFR-03), melainkan di-cache saat pertama kali AR dibuka menggunakan strategi `CacheFirst` (masa berlaku 30 hari).
  - Rute mutasi dan autentikasi (`/api/auth/*`, `/api/progres/*`, `/api/ar/*`, `/api/instruktur/*`, `/instruktur/ekspor`) selalu `NetworkOnly`.
  - `reloadOnOnline: false` dipakai agar halaman aktif (misalnya AR Studio) tidak me-reload mendadak saat koneksi kembali.
- **Sinkronisasi Antrean Offline Terpadu (`lib/antrian-log.ts`):**
  - Menyelaraskan antrean progres (`sal_antrian_progres`), antrean sesi AR (`sal_ar_antrian_offline` & alias `sal_ar_antrean_v1`), dan log umum (`sal_antrian_log_umum`).
  - Terpasang di `components/ui/PesertaShell.tsx` sehingga otomatis mengirim seluruh antrean tertunda saat aplikasi dibuka kembali dalam keadaan online atau saat event `window.online` aktif.
