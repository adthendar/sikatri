# STACK Teknologi: Sikatri AR Lab

Dokumen ini menyimpan rancangan teknis awal. Sejak Desember 2026 database memakai **MySQL 8.4** di Docker dan login instruktur memakai kata sandi lokal, bukan Supabase. Gunakan [FSD aktif](FSD_Sikatri_AR_Lab.md), [panduan proyek](../README.md), dan [panduan rilis](../DOCKER_DEPLOY.md) untuk pekerjaan saat ini.

**Versi:** pakai versi stabil terbaru dari tiap paket saat proyek dibuat, lalu kunci di `package-lock.json`. Jangan memakai versi beta atau canary.

## 1. Ringkasan

| Lapisan | Teknologi | Fungsi |
|---|---|---|
| Framework | **Next.js (App Router)** + **TypeScript** | Halaman peserta, dashboard instruktur, dan API dalam satu proyek |
| Tampilan | **Tailwind CSS** | Styling sesuai design tokens di FSD bagian 8 |
| Ikon | lucide-react | Ikon garis yang konsisten |
| Font | `next/font/google`: Playfair Display (judul), Plus Jakarta Sans (isi) | Di-host sendiri oleh Next.js, tidak memanggil Google saat runtime |
| AR wajah | **@mediapipe/tasks-vision** (Face Landmarker) | Deteksi 478 titik wajah di browser |
| Render overlay | Canvas 2D | Menempelkan PNG sikatri, ringan untuk HP kelas bawah |
| Database | **PostgreSQL di Supabase** | Data peserta, konten, progres, log AR |
| ORM | **Prisma** | Skema, migrasi, query bertipe |
| Auth peserta | Kode akses + **bcryptjs** + cookie JWT (**jose**) | Peserta tidak perlu email |
| Auth instruktur | **Supabase Auth** (email dan kata sandi) via `@supabase/ssr` | Login aman tanpa membuat sistem sendiri |
| Penyimpanan file | Supabase Storage (bucket publik `sikatri`) | PNG sikatri yang diunggah instruktur |
| Validasi | **Zod** | Validasi input API dan form |
| Penyimpanan lokal | IndexedDB lewat **idb-keyval** | Foto hasil AR di HP peserta |
| PWA | **Serwist** (`@serwist/next`) | Service worker, cache aset dan model AR |
| Ekspor | Route Handler yang menghasilkan CSV | Data untuk SPSS atau Excel |
| Hosting | **Vercel** (Hobby, gratis) | HTTPS otomatis, deploy dari GitHub |
| Uji | Playwright (E2E) + Lighthouse | Uji black box otomatis dan performa |

## 2. Alasan Pemilihan

- **Next.js tanpa NestJS.** Next.js sudah menyediakan Route Handlers dan Server Actions sebagai backend. Untuk 16 peserta per angkatan, backend terpisah hanya menambah biaya hosting, waktu pengembangan, dan titik rawan.
- **Supabase.** PostgreSQL terkelola, ada Auth dan Storage, dan paket gratis cukup untuk penelitian. Data tetap milik peneliti karena akun dibuat atas nama sendiri.
- **Prisma hanya di server.** Browser tidak pernah memegang kredensial database. RLS di Supabase diaktifkan tanpa policy publik sebagai lapisan pengaman kedua.
- **Kode akses untuk peserta.** Peserta BLK tidak semuanya aktif memakai email. Kode peserta seperti `JBR-TK-01` juga langsung menjadi ID anonim di data tesis.
- **MediaPipe di browser.** Wajah diproses di HP, sesuai prinsip etika penelitian. Tidak bergantung pada TikTok.
- **Canvas 2D, bukan Three.js.** Sikatri cukup berupa gambar 2D yang mengikuti posisi, skala, dan rotasi kepala. Lebih ringan dan lebih mudah dirawat.

## 3. Paket npm

```bash
# dependensi utama
npm i @prisma/client @supabase/supabase-js @supabase/ssr @mediapipe/tasks-vision \
      bcryptjs jose zod idb-keyval lucide-react @serwist/next

# dependensi pengembangan
npm i -D prisma @types/bcryptjs serwist @playwright/test
```

## 4. Perintah Penting

| Tujuan | Perintah |
|---|---|
| Buat proyek | `npx create-next-app@latest sikatri-ar-lab --ts --tailwind --app --eslint` |
| Inisialisasi Prisma | `npx prisma init` lalu salin `database/schema.prisma` ke `prisma/schema.prisma` |
| Migrasi pertama | `npx prisma migrate dev --name awal` |
| Jalankan SQL tambahan | Tempel `database/supabase_tambahan.sql` di Supabase SQL Editor |
| Isi data awal | `npx prisma db seed` |
| Jalankan lokal | `npm run dev` lalu buka `http://localhost:3000` |
| Uji kamera di HP saat dev | Pakai `next dev --experimental-https` agar kamera HP bisa dibuka lewat jaringan lokal |
| Deploy | Hubungkan repo GitHub ke Vercel, isi variabel `.env` di dashboard Vercel |

## 5. Variabel Lingkungan

| Nama | Dipakai di | Keterangan |
|---|---|---|
| `DATABASE_URL` | Server | Koneksi pooled Supabase (port 6543, `?pgbouncer=true`) |
| `DIRECT_URL` | Migrasi | Koneksi langsung Supabase (port 5432) |
| `NEXT_PUBLIC_SUPABASE_URL` | Server dan klien | URL proyek Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Server dan klien | Hanya untuk Auth instruktur. Tidak bisa membaca tabel karena RLS |
| `SESSION_SECRET` | Server | Kunci tanda tangan JWT peserta, minimal 32 karakter acak |

## 6. Batasan Paket Gratis (cek ulang saat membuat akun)

Paket gratis Vercel dan Supabase memiliki batas pemakaian dan Supabase dapat menjeda proyek yang lama tidak aktif. Sebelum masa pelatihan dimulai, buka dashboard Supabase untuk memastikan proyek aktif, dan cek ketentuan terbaru di situs resmi masing-masing.

## 7. Struktur Folder

Lihat FSD bagian 5.1.
