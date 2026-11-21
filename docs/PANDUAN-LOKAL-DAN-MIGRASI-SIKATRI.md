# Panduan menjalankan Sikatri dan memperbarui Supabase

## Buka Sikatri di laptop

1. Buka terminal di folder proyek `sikatri`.
2. Siapkan `.env.local` dari `.env.example` dan isi konfigurasi Supabase. Jika `.env.local` sudah ada, pakai file itu.
3. Pada pemasangan pertama, jalankan `npm ci`. Lalu jalankan `npm run dev`.
4. Buka [halaman Masuk](http://localhost:3000/masuk) di browser laptop. Biarkan terminal tetap berjalan saat memakai aplikasi.

Jika memakai Docker di laptop atau VPS, siapkan `.env` dari `.env.example`, lalu jalankan perintah berikut dari folder proyek.

```bash
docker compose --env-file .env up -d --build --wait
```

Database kosong perlu diinisialisasi sebelum dipakai membuat kelas. Untuk pengaturan database baru, VPS dan HTTPS, ikuti [panduan Docker](../DOCKER_DEPLOY.md). Kamera di Android dan iPhone memerlukan HTTPS yang dipercaya browser.

## Jika muncul pesan Gagal menyimpan persetujuan

1. Lihat terminal server. Jika log menyebut `P2022` dan `peserta.persetujuan_versi` belum ada, aplikasi memakai database dengan skema lama.
2. Cocokkan proyek Supabase yang dipakai aplikasi dengan tujuan koneksi operator. Jika server lokal memakai `.env.local`, nilai di file itu dapat mengesampingkan `.env`.
3. Jika database masih memakai skema versi awal `05967c6`, gunakan langkah migrasi di bawah. Bila skema sudah diperbarui sebagian, periksa skema di salinan database sebelum menjalankan perubahan.

## Cadangkan dan migrasikan skema lama

Jalankan dari folder proyek dengan `psql`, `pg_dump` dan `pg_restore` yang kompatibel dengan versi PostgreSQL tujuan. Siapkan variabel `SIKATRI_BACKUP_SOURCE_URL` menggunakan koneksi langsung milik operator. Periksa bahwa targetnya sama dengan database yang dipakai aplikasi. Simpan kredensial dan cadangan di tempat dengan akses terbatas.

```bash
umask 077
backup_dir="$(mktemp -d)"
pg_dump --format=custom --schema=public --no-owner \
  --file="$backup_dir/sikatri-before-upgrade.dump" "$SIKATRI_BACKUP_SOURCE_URL" &&
  pg_restore --list "$backup_dir/sikatri-before-upgrade.dump"
```

Pastikan cadangan berisi tabel beserta data `angkatan`, `peserta` dan `status_tes`. Jika ini pertama kali memigrasikan target tersebut, coba dahulu pada [salinan database](../DOCKER_DEPLOY.md#cadangan-dan-pemulihan-postgresql) dan cocokkan jumlah akun serta hasil tes. Setelah cadangan siap, terapkan kedua skrip berikut dalam satu transaksi.

```bash
psql -X --single-transaction -v ON_ERROR_STOP=1 \
  --dbname="$SIKATRI_BACKUP_SOURCE_URL" \
  --file=prisma/upgrade-05967c6.sql \
  --file=prisma/supabase_rls_and_view.sql
```

Skrip menambahkan struktur untuk persetujuan, tes, dan fitur lain. PostgreSQL membatalkan semua perubahan dalam transaksi tersebut bila satu perintah gagal. Pindahkan cadangan ke tempat penyimpanan dengan akses terbatas di luar folder Git.

## Cek hasilnya

1. Cocokkan jumlah akun dan hasil tes sebelum dan sesudah migrasi. Pastikan tabel `persetujuan_peserta` dan kolom `peserta.persetujuan_versi` tersedia.
2. Di browser, muat ulang halaman **Persetujuan**. Centang persetujuan, lalu klik **Saya Setuju dan Lanjutkan**. Jika berhasil, aplikasi membuka **Beranda**.
3. Jika masih gagal, periksa log terbaru di terminal server dan cocokkan kembali target Supabase yang dipakai aplikasi.
