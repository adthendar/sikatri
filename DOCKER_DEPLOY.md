# Deployment Docker Sikatri AR Lab

Ikuti [panduan instalasi dan migrasi MySQL](docs/PANDUAN-LOKAL-DAN-MIGRASI-SIKATRI.md). Untuk akses dari HP, gunakan HTTPS dengan sertifikat tepercaya dan COOKIE_SECURE=true. Port aplikasi terikat ke loopback. Gunakan NEXT_PUBLIC_APP_REVISION yang berbeda setiap rilis untuk memperbarui cache PWA.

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

### Penugasan pengajar dan data demo

Pemilik angkatan membuka **Instruktur / Peserta**, memilih angkatan, lalu menggunakan **Pengajar tambahan** untuk memberi atau mencabut akses instruktur terdaftar. Ringkasan dan CSV penelitian mengecualikan angkatan berjenis demo dan uji coba. Pengecualian ditentukan oleh jenis angkatan, bukan kode peserta. Sebelum ekspor penelitian, pemilik data perlu meninjau angkatan lama yang berasal dari seed sebelumnya dan mengonfirmasi statusnya dari sumber data kelas. Angkatan baru mulai tanpa aktivitas contoh.


### Menambah peserta susulan

Buka **Instruktur**, pilih **Peserta**, lalu pilih nama angkatan yang sudah ada pada daftar **Angkatan**. Klik **Tambah Peserta**, isi jumlah akun baru, lalu klik **Buat Kode Peserta**. Jumlah awal adalah 1. Kartu akses hanya menampilkan peserta yang baru ditambahkan. Gunakan **Salin Daftar** atau **Cetak Kartu**, lalu bagikan setiap kode ke pemiliknya. Jika kartu sudah ditutup, gunakan **Reset Kode** pada baris peserta tersebut bila perlu.

Peserta susulan mulai dari persetujuan dengan progres kosong. Mereka memakai versi soal angkatannya. Kode, persetujuan, dan nilai peserta lama tetap berlaku. Awalan kode mengikuti akun tertua yang memakai format bernomor di angkatan itu. Nomor baru melanjutkan nomor terbesar yang sudah dipakai pada awalan tersebut.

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
2. Cadangkan MySQL sebelum perubahan skema. DB operator menjalankan perubahan aditif, view MySQL, lalu build aplikasi. Simpan versi rilis sebelumnya untuk pemulihan layanan bila pemeriksaan gagal.
3. Masuk sebagai instruktur di URL HTTPS. Pilih **Kelola Konten**. Pastikan tiga modul, pretest, posttest, dan dua angket yang akan dipakai dalam penelitian sudah aktif sebelum angkatan dibuat. Angkatan memakai versi soal yang tersimpan saat dibuat.
4. Buka **Peserta**, pilih **Buat Angkatan Baru**, isi jumlah peserta, lalu **Buat Angkatan dan Kode**. Simpan atau cetak kode akses sekali tampil melalui jalur yang disetujui. Jika perlu, tetapkan pengajar tambahan dari halaman **Peserta**.
5. Sebelum membagikan kode, cek kartu akses, jumlah peserta, dan hasil yang masih kosong di **Ringkasan Angkatan**. Unduh CSV kelas dan cocokkan kode serta jumlah baris. Simpan bukti kesiapan kelas dengan akses terbatas.

## Cadangan MySQL

Cadangkan database dengan mysqldump --single-transaction dan arsipkan volume uploads saat perubahan aset dihentikan. Uji pemulihan pada MySQL 8.4 terpisah, lalu periksa akun, instrumen, hasil tes, rekap, dan file unggahan.

## Penutupan kelas dan penghapusan data

1. Tetapkan tanggal tutup kelas dan hentikan sesi yang berjalan. Minta peserta kembali online bila masih ada aktivitas offline. Pastikan angka pada **Ringkasan Angkatan**, rapor, dan CSV sesuai.
2. Simpan CSV berkode dan bukti penerimaan di lokasi penelitian yang disetujui. Batasi akses rapor bernama dan perlakukan cadangan sesuai aturan masa simpan. Catat persetujuan penanggung jawab sebelum penghapusan.
3. Jika disahkan, buka **Peserta**, pilih kelas yang tepat, lalu **Reset Angkatan**. Untuk satu peserta, pilih **Reset Siswa** pada barisnya. Periksa nama target di dialog. Pilih **Batal** jika ada keraguan. Tombol konfirmasi reset menghapus log AR, progres, hasil praktik, jawaban serta nilai, dan riwayat koreksi yang terkait hasil. Operasi ini mempertahankan akun, angkatan, dan bukti persetujuan. Tanggal selesai kelas merupakan informasi jadwal. Koordinasikan penghentian pemakaian dan antrean perangkat sebelum penghapusan.
4. Untuk permintaan penghapusan identitas atau data yang masih ada di cadangan, penanggung jawab memverifikasi permintaan dan menugaskan operator sesuai persetujuan penelitian. Foto lokal dikelola melalui **Galeri** pada HP peserta. Catat tindakan dan waktunya pada register terbatas.
