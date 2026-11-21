# Panduan Deployment Produksi Docker — Sikatri AR Lab

Dokumen ini menjelaskan cara menjalankan **Sikatri AR Lab** (Next.js 15 Standalone + Prisma + MediaPipe AR + Serwist PWA) menggunakan Docker pada server produksi.

## Jalankan di laptop atau VPS

Aplikasi dijalankan dari folder repo dengan Docker Compose. Isi satu file konfigurasi dari `.env.example` menggunakan proyek Supabase untuk lingkungan yang akan dipakai. Untuk database baru, jalankan inisialisasi skema, aturan akses, dan konten di bagian 5 sebelum membuat akun kelas. Inisialisasi dapat dijalankan dari laptop yang memiliki Node.js dan akses database. Setelah itu VPS cukup menjalankan Docker Compose.

```bash
test -f .env || cp .env.example .env
# Isi .env sebelum build dan menjalankan aplikasi.
docker compose --env-file .env config --quiet
docker compose --env-file .env up -d --build --wait
docker compose ps
```

Di laptop, buka **http://localhost:3000/masuk**. Di VPS, aplikasi mendengarkan pada loopback. Setelah domain mengarah ke VPS, pasang Caddy atau Nginx untuk meneruskan HTTPS ke port aplikasi. Kamera dari Android atau iPhone memerlukan URL HTTPS yang dipercaya browser pada perangkat.

Jika memakai file konfigurasi selain `.env`, isi `SIKATRI_ENV_FILE` dengan path yang sama dengan argumen `--env-file` agar Compose memakai file itu untuk build dan proses aplikasi.

## 1. Prasyarat
- Docker Engine dan Docker Compose v2. Image memakai Node.js 22.
- File `.env` yang valid (salin dari `.env.example` dan isi kredensial Supabase PostgreSQL, Auth, Storage, serta `SESSION_SECRET`)
- **Domain dengan HTTPS (SSL/TLS)** untuk deployment publik

> **PERINGATAN HTTPS:**
> Browser modern mewajibkan koneksi **HTTPS** untuk mengizinkan akses kamera (`navigator.mediaDevices.getUserMedia()`) dan pendaftaran Service Worker PWA. Di `localhost` / `127.0.0.1` kamera bekerja tanpa SSL, namun pada server publik atau IP LAN **HTTPS wajib diaktifkan** melalui reverse proxy (Caddy atau Nginx).

## 2. Build & Jalankan Container

```bash
docker compose --env-file .env config --quiet
docker compose --env-file .env up -d --build --wait
```

Periksa status kontainer. Health check memakai endpoint /api/kesehatan untuk memeriksa koneksi PostgreSQL, skema persetujuan, dan view rekap. Jika status unhealthy, cocokkan tujuan database di file konfigurasi dan terapkan langkah inisialisasi atau migrasi pada bagian 5 sesuai kondisi skema.

```bash
docker compose ps
docker compose logs -f sikatri-ar-lab
```

Isi `NEXT_PUBLIC_APP_REVISION` dengan identitas versi yang berbeda untuk setiap rilis agar cache PWA dapat diperbarui. Nilai Supabase publik dibaca saat build. Simpan kredensial database, kunci server, dan rahasia sesi di konfigurasi runtime.

Compose menerbitkan aplikasi hanya di `http://127.0.0.1:3000` pada host. Jika mengubah `SIKATRI_HOST_PORT`, samakan port tujuan pada reverse proxy. Jika reverse proxy berada dalam jaringan Compose yang sama, arahkan ke `sikatri-ar-lab:3000`. Periksa login, pembacaan konten dan ekspor pada URL HTTPS sesudah healthcheck lulus.

## 3. Contoh Reverse Proxy HTTPS (Caddy — Otomatis SSL)

Buat `Caddyfile`:
```caddyfile
sikatri.blk-jember.id {
  encode zstd gzip
  reverse_proxy 127.0.0.1:3000
}
```

## 4. Contoh Reverse Proxy HTTPS (Nginx + Certbot)

```nginx
server {
    listen 443 ssl http2;
    server_name sikatri.blk-jember.id;

    ssl_certificate /etc/letsencrypt/live/sikatri.blk-jember.id/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/sikatri.blk-jember.id/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

## 5. Inisialisasi Database (Jika Belum Dilakukan)

Untuk database kosong, jalankan dari mesin dengan akses ke database. Isi koneksi Prisma dan variabel `SIKATRI_BACKUP_SOURCE_URL` dengan tujuan yang sama. Gunakan koneksi langsung milik operator untuk perintah `psql`.
```bash
npx prisma db push
psql -X --single-transaction -v ON_ERROR_STOP=1 --dbname="$SIKATRI_BACKUP_SOURCE_URL" \
  --file=prisma/supabase_rls_and_view.sql
npx prisma db seed
```

Seed standar menyiapkan konten bawaan dan akses instruktur. Untuk akun instruktur baru, isi `SEED_INSTRUKTUR_PASSWORD` minimal 12 karakter. Akun yang sudah ada tetap menggunakan kredensialnya. Jika akun instruktur masih memakai kata sandi seed versi awal, perbarui kata sandinya melalui Supabase Auth sebelum dipakai untuk kelas penelitian. Buat angkatan penelitian melalui **Instruktur lalu Peserta**.

Siapkan data contoh hanya di database demo terpisah yang belum memiliki angkatan. Seed memeriksa ini sebelum menghubungi Supabase Auth atau Storage. Angkatan, akun peserta contoh dan aktivitasnya dibuat dalam satu transaksi. Jika proses terhenti di tengah, perbaiki penyebabnya lalu jalankan ulang pada database demo. Dari checkout pengembangan yang terhubung ke database demo, jalankan:

```bash
SIKATRI_ALLOW_DEMO_SEED=true npm run db:seed -- -- --demo
```

### Memperbarui database dari versi awal

Jika database masih memakai skema commit `05967c6`, gunakan skrip pembaruan satu kali setelah membuat cadangan. Jalankan dulu pada salinan database untuk mencocokkan kelas, peserta, jawaban, nilai dan rekap. Untuk skema yang berbeda, periksa perbedaannya di salinan sebelum menjadwalkan rilis.

```bash
psql -X --single-transaction -v ON_ERROR_STOP=1 --dbname="$SIKATRI_BACKUP_SOURCE_URL" \
  --file=prisma/upgrade-05967c6.sql \
  --file=prisma/supabase_rls_and_view.sql
```

Jika satu perintah gagal, PostgreSQL membatalkan perubahan dalam transaksi tersebut. Indeks log AR baru berlaku bagi log yang memiliki ID lokal. Log dari versi awal tetap tersimpan dengan ID lokal kosong. Setelah pembaruan, periksa kembali kelas, peserta, jawaban, nilai dan rekap, lalu jalankan versi aplikasi baru.

Angkatan baru menyalin instrumen aktif saat dibuat. Angkatan lama memperoleh salinan ketika evaluasinya pertama kali dibuka melalui versi aplikasi ini. Perubahan di **Kelola Konten** menjadi acuan angkatan baru. Nilai lama tanpa versi soal tetap tersimpan, dengan rincian per soal hanya tersedia jika instrumen aslinya tercatat.


### Penugasan pengajar dan data demo

Pemilik angkatan membuka **Instruktur / Peserta**, memilih angkatan, lalu menggunakan **Pengajar tambahan** untuk memberi atau mencabut akses instruktur terdaftar. Ringkasan dan CSV penelitian mengecualikan angkatan yang ditandai demo serta akun validator lama DEMO-01. Sebelum ekspor penelitian, pemilik data perlu meninjau angkatan lama yang berasal dari seed sebelumnya dan mengonfirmasi statusnya dari sumber data kelas. Angkatan baru mulai tanpa aktivitas contoh.


### Menambah peserta susulan

Buka **Instruktur**, pilih **Peserta**, lalu pilih nama angkatan yang sudah ada pada daftar **Angkatan**. Klik **Tambah Peserta**, isi jumlah akun baru, lalu klik **Buat Kode Peserta**. Jumlah awal adalah 1. Kartu akses hanya menampilkan peserta yang baru ditambahkan. Gunakan **Salin Daftar** atau **Cetak Kartu**, lalu bagikan setiap kode ke pemiliknya. Jika kartu sudah ditutup, gunakan **Reset Kode** pada baris peserta tersebut bila perlu.

Peserta susulan mulai dari persetujuan dengan progres kosong. Mereka memakai versi soal angkatannya. Kode, persetujuan, dan nilai peserta lama tetap berlaku. Awalan kode mengikuti akun tertua yang memakai format bernomor di angkatan itu. Nomor baru melanjutkan nomor terbesar yang sudah dipakai pada awalan tersebut.

### Meninjau angkatan dari seed lama

Operator dapat mencari kandidat pada database tujuan rilis tanpa mengubah data. Gunakan koneksi langsung yang disetujui.

```bash
psql -X -v ON_ERROR_STOP=1 --dbname="$SIKATRI_BACKUP_SOURCE_URL" --file=prisma/audit-demo-warisan.sql
```

Laporan hanya memuat ID dan nama angkatan, jumlah peserta, jumlah kode yang cocok dengan seed, serta status tinjau. Pola lengkap berarti seluruh 17 kode bawaan berada dalam satu kelas. Data dengan nama sama, sebagian kode yang cocok, atau kombinasi kode seed dan kode lain perlu dicocokkan dengan daftar kelas. Nama dan pola kode dapat dipakai oleh kelas asli.

Setelah pemilik data mengonfirmasi bahwa seluruh isi angkatan adalah data contoh, operator yang berwenang dapat mencadangkan database dan menandai angkatan berdasarkan **ID** hasil audit. Jalankan di sesi interaktif `psql` agar baris yang berubah bisa diperiksa sebelum disimpan.

```sql
\set angkatan_id 'ISI_UUID_ANGKATAN_TERVERIFIKASI'
BEGIN;
UPDATE angkatan SET demo = true
WHERE id = :'angkatan_id'::uuid AND NOT demo
RETURNING id, nama, demo;
```

Periksa ID dan nama yang dikembalikan. Gunakan `COMMIT` untuk menyimpan atau `ROLLBACK` untuk membatalkan. Jalankan laporan ulang dan cocokkan CSV dari kelas penelitian. Untuk kelas dengan gabungan peserta asli dan contoh, catat peserta yang dikonfirmasi oleh pemilik data sebelum memutuskan penanganannya.

### Koreksi nilai

Dari **Ringkasan Angkatan**, buka **Rapor** peserta lalu **Koreksi nilai tes**. Pilih pretest atau posttest yang sudah selesai, isi nilai pengganti dan alasannya, lalu simpan. Riwayat menampilkan nilai sebelum dan sesudah, pengajar serta waktu koreksi. Rekap menggunakan nilai terbaru. Jawaban awal menjadi dasar analisis per butir.


### Penyimpanan peserta pada perangkat bersama

Galeri, pengaturan AR, dan antrean disimpan terpisah setelah peserta masuk. Antrean dikirim saat akun pemilik aktif dan koneksi kembali. Foto dan antrean yang dibuat sebelum penyimpanan dipisah tetap berada di perangkat tanpa pemilik yang dapat diverifikasi. Aplikasi tidak mengimpor atau mengirim data lama tersebut secara otomatis.

Saat PWA diperbarui, halaman pribadi dimuat dari jaringan agar browser bersama tidak membuka salinan akun lain. Jika peserta membuka ulang halaman pribadi dalam keadaan offline, PWA menampilkan halaman offline. Aktivitas yang sudah dibuka dapat tetap membuat antrean lokal.


### Menilai praktik pada model

Dari **Ringkasan Angkatan**, buka **Rapor** peserta lalu **Praktik pada model / Isi rubrik praktik**. Pilih skor pada keenam indikator dan isi catatan perbaikan. Setelah disimpan, hasil muncul di menu **Langkah Praktik** peserta. Jika pengajar lain sudah menyimpan penilaian, klik **Muat ulang penilaian**. Periksa nilai terbaru, buka **Perbarui penilaian**, lalu pilih **Pulihkan isian saya** bila ingin meninjau draf sebelumnya. Draf tersedia selama rapor terbuka. Gunakan **Simpan nilai praktik** untuk mencatat revisi. Tinjau indikator dan skala bersama instruktur sebelum rubrik dipakai untuk penelitian. Daftar dan arti kolom ekspor tersedia di [kamus CSV](docs/CSV-REKAP-SIKATRI.md).


### Redaksi persetujuan peserta

Sahkan redaksi, masa simpan, dan kontak permintaan penghapusan bersama penanggung jawab penelitian. Isi `SIKATRI_MASA_SIMPAN` dan `SIKATRI_KONTAK_DATA` pada lingkungan server. Tetapkan `SIKATRI_VERSI_PERSETUJUAN` yang baru setiap kali perubahan redaksi, masa simpan, atau kontak perlu diberlakukan sebagai persetujuan baru. Rilis versi skema, server dan konfigurasi bersama. Jika memakai beberapa kontainer, arahkan trafik ke kontainer dengan versi dan redaksi persetujuan yang sama. Uji sebagai peserta lama, lalu cocokkan versi serta waktu persetujuan lama dan baru.

Persetujuan terdahulu tanpa versi dipertahankan sebagai riwayat lama. Peserta membaca ulang dan menyetujui penjelasan aktif sebelum server mencatat aktivitas baru. Halaman memakai arahan menghubungi instruktur jika kontak atau uraian masa simpan belum diisi.


## Rilis untuk kelas penelitian

1. Catat versi kode, operator, waktu, dan hasil [pengujian rilis](TESTING.md). Catat ketentuan penelitian yang dipakai oleh penanggung jawab kelas. Instruktur mengatur penutupan dan penghapusan data secara manual.
2. Cadangkan PostgreSQL sebelum perubahan skema. DB operator menjalankan perubahan aditif, SQL RLS dan view, lalu build aplikasi. Simpan versi rilis sebelumnya untuk pemulihan layanan bila pemeriksaan gagal.
3. Masuk sebagai instruktur di URL HTTPS. Pilih **Kelola Konten**. Pastikan tiga modul, pretest, posttest, dan dua angket yang akan dipakai dalam penelitian sudah aktif sebelum angkatan dibuat. Angkatan memakai versi soal yang tersimpan saat dibuat.
4. Buka **Peserta**, pilih **Buat Angkatan Baru**, isi jumlah peserta, lalu **Buat Angkatan dan Kode**. Simpan atau cetak kode akses sekali tampil melalui jalur yang disetujui. Jika perlu, tetapkan pengajar tambahan dari halaman **Peserta**.
5. Sebelum membagikan kode, cek kartu akses, jumlah peserta, dan hasil yang masih kosong di **Ringkasan Angkatan**. Unduh CSV kelas dan cocokkan kode serta jumlah baris. Simpan bukti kesiapan kelas dengan akses terbatas.

## Cadangan dan pemulihan PostgreSQL

Operator menyimpan cadangan di penyimpanan terbatas sesuai masa simpan yang disahkan. Gunakan koneksi langsung yang dikelola operator. Isi variabel melalui penyimpanan rahasia atau konfigurasi shell yang disetujui.

```bash
pg_dump --format=custom --no-owner --file=sikatri-release.dump "$SIKATRI_BACKUP_SOURCE_URL"
pg_restore --exit-on-error --single-transaction --no-owner --dbname="$SIKATRI_RESTORE_TEST_URL" sikatri-release.dump
```

Pulihkan ke database uji kosong yang terpisah. Siapkan peran PostgreSQL yang diperlukan oleh RLS sebelum pemulihan. Pemulihan memakai satu transaksi agar kegagalan membatalkan perubahan dari perintah tersebut. Cocokkan versi skema dan view, jumlah angkatan dan peserta, serta jumlah hasil tes final. Bandingkan kode peserta, nilai, instrumen asal, jawaban, nilai praktik dan catatan perbaikan untuk sampel yang disetujui. Catat waktu pemulihan dan lokasi cadangan. Backup PostgreSQL ini mencakup data aplikasi di database. Foto peserta berada di HP. Jalankan aplikasi dengan koneksi database tujuan. Buka URL HTTPS dan periksa login instruktur serta satu akun peserta uji, rapor, CSV, dan hak akses pengajar yang tidak ditugaskan. Cek juga ketersediaan akun Auth instruktur dan aset Storage pada lingkungan pemulihan.

## Penutupan kelas dan penghapusan data

1. Tetapkan tanggal tutup kelas dan hentikan sesi yang berjalan. Minta peserta kembali online bila masih ada aktivitas offline. Pastikan angka pada **Ringkasan Angkatan**, rapor, dan CSV sesuai.
2. Simpan CSV berkode dan bukti penerimaan di lokasi penelitian yang disetujui. Batasi akses rapor bernama dan perlakukan cadangan sesuai aturan masa simpan. Catat persetujuan penanggung jawab sebelum penghapusan.
3. Jika disahkan, buka **Peserta**, pilih kelas yang tepat, lalu **Reset Angkatan**. Untuk satu peserta, pilih **Reset Siswa** pada barisnya. Periksa nama target di dialog. Pilih **Batal** jika ada keraguan. Tombol konfirmasi reset menghapus log AR, progres, hasil praktik, jawaban serta nilai, dan riwayat koreksi yang terkait hasil. Operasi ini mempertahankan akun, angkatan, dan bukti persetujuan. Tanggal selesai kelas merupakan informasi jadwal. Koordinasikan penghentian pemakaian dan antrean perangkat sebelum penghapusan.
4. Untuk permintaan penghapusan identitas atau data yang masih ada di cadangan, penanggung jawab memverifikasi permintaan dan menugaskan operator sesuai persetujuan penelitian. Foto lokal dikelola melalui **Galeri** pada HP peserta. Catat tindakan dan waktunya pada register terbatas.
