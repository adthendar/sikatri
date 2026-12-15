# Dokumen Sikatri AR Lab

Sikatri adalah aplikasi web untuk belajar rias wajah korektif di UPT BLK Jember.

- [Panduan penggunaan](PANDUAN-PENGGUNAAN-SIKATRI.md) memuat langkah untuk peserta dan instruktur.
- [FSD aktif](FSD_Sikatri_AR_Lab.md) memuat alur delapan tahap dan kriteria penerimaan.
- [Backlog](BACKLOG-SIKATRI.md) memuat 18 tiket, keputusan produk, dan progres.
- [Panduan proyek](../README.md) memuat pemasangan, konfigurasi kelas dan konten.
- [Panduan lokal dan migrasi MySQL](PANDUAN-LOKAL-DAN-MIGRASI-SIKATRI.md) memuat cara membuka aplikasi dengan MySQL dan mengganti instrumen yang sudah terbit.
- [Deploy staging dari Supabase ke MySQL](DEPLOY-STAGING-MYSQL.md) memuat langkah pull, `.env` baru, build dan pemeriksaan di server.
- [Pengujian dan pilot](../TESTING.md) memuat bukti uji dan langkah pengujian dengan HP asli.
- [Rilis dan pemulihan](../DOCKER_DEPLOY.md) memuat HTTPS, pencadangan dan pemulihan.
- [Kamus CSV](CSV-REKAP-SIKATRI.md) memuat kolom dan dasar perhitungan.

`STACK.md`, `database/` dan `mockup/` menyimpan rancangan awal (masih PostgreSQL/Supabase). Database aktif adalah MySQL 8.4. Lihat [skema aktif](../prisma/schema.prisma) dan [migrasi](../prisma/migrations/), termasuk view `rekap_peserta`. SQL lama untuk Supabase disimpan di [arsip-postgres](arsip-postgres/README.md).
