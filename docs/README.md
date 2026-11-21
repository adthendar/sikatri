# Paket Rancangan Sikatri AR Lab

Media hybrid Genially dan AR sikatri berbasis web untuk pelatihan Tata Kecantikan di UPT BLK Jember.

## Isi Paket

| File atau folder | Isi |
|---|---|
| `FSD_Sikatri_AR_Lab.md` | Functional Specification Document v2 sekaligus instruksi kerja untuk AI agent |
| `STACK.md` | Stack teknologi: Next.js, Supabase, Prisma, MediaPipe, Vercel |
| `database/DATABASE.md` | Rancangan database, ERD, kamus data, hubungan dengan variabel tesis |
| `database/schema.prisma` | Skema database (Prisma) |
| `database/supabase_tambahan.sql` | Pengamanan RLS, view rekap, data awal |
| `mockup/` | 8 gambar tampilan aplikasi (PNG) |

## Daftar Mockup

1. `01_beranda.png`
2. `02_materi.png`
3. `03_ar_izin_kamera.png`
4. `04_ar_studio_aktif.png`
5. `05_langkah_praktik.png`
6. `06_tes_angket.png`
7. `07_galeri.png`
8. `08_dashboard_instruktur.png`

Teks dalam tanda kurung siku seperti `[JUDUL MATERI 1]` adalah tempat isian konten dari instruktur. Gambar sikatri di mockup hanya contoh dan akan diganti PNG buatan sendiri.

## Cara Memberikan ke AI Agent

1. Ekstrak zip ini ke folder kosong, misalnya `sikatri-ar-lab-docs/`.
2. Buka terminal di folder tempat proyek akan dibuat, lalu jalankan agent (misalnya `agy` untuk Antigravity CLI).
3. Berikan perintah awal seperti ini:

```
Baca semua file di folder sikatri-ar-lab-docs/ (FSD_Sikatri_AR_Lab.md, STACK.md,
database/DATABASE.md, database/schema.prisma, database/supabase_tambahan.sql,
dan gambar di mockup/). Kerjakan proyek sesuai FSD mulai Milestone M1.
Berhenti setiap selesai satu milestone, laporkan hasil uji, lalu tunggu persetujuan saya.
```

4. Siapkan akun Supabase dan Vercel atas nama sendiri sebelum Milestone M2.
