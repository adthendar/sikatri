# Menjalankan Sikatri di Docker Kiri

Salin `.env.example` ke file konfigurasi privat. Untuk instalasi laptop ini, PowerShell memakai file yang sudah disiapkan di luar repositori. Gunakan empat rahasia berbeda, minimal 32 karakter acak untuk sesi dan 12 sampai 72 byte untuk kata sandi instruktur. Docker Compose mengisi URL koneksi dari variabel MySQL.

```powershell
$konfigurasi = Join-Path $env:LOCALAPPDATA 'Sikatri-Kiri/mysql.env'
docker --context kiri compose --env-file $konfigurasi up -d --build --wait
docker --context kiri compose --env-file $konfigurasi ps -a
Invoke-RestMethod http://localhost:3000/api/kesehatan
```

Layanan init menjalankan migrasi Prisma dan seed sebelum web dimulai. Status keluar 0 menandakan init selesai. Akun awal memakai instruktur@sikatri.id dan SEED_INSTRUKTUR_PASSWORD. Seed berulang mempertahankan kata sandi akun aktif. Foto latihan tetap di perangkat. Volume database dan uploads menyimpan data MySQL dan aset instruktur secara terpisah.

## Migrasi data dan instrumen

Migrasi awal membuat skema pada MySQL 8.4 kosong. Untuk berpindah dari PostgreSQL, pertahankan cadangan sumber dan uji salinan lebih dahulu. Migrasi Prisma ini khusus MySQL. Pindahkan data dengan mempertahankan ID, relasi, waktu UTC, hash akses, riwayat persetujuan dan salinan instrumen yang terhubung dengan jawaban. Akun instruktur lama memerlukan kata sandi lokal. Cocokkan jumlah rekaman dan rekap per kelas sebelum mengalihkan port. Instalasi demo laptop hanya memiliki satu peserta tanpa hasil atau progres. Kelas demo memakai instrumen baru.

Kode dan judul unit data lama diperbarui otomatis oleh migrasi `202612160001_kode_unit_skkni` saat `prisma migrate deploy` berjalan. Migrasi hanya mengubah kolom `kode_unit` dan `judul_unit` pada tabel `angkatan`. Nilai yang dipakai aplikasi ada di `prisma/unit-skkni.ts`.

## Mengganti instrumen yang sudah terbit

1. Cadangkan database dan cek daftar kelas yang sudah memiliki entri status_tes. Pastikan salinan instrumen lama tetap tersedia untuk setiap kelas yang pernah dipakai.
2. Di Kelola Konten, buka masing-masing tes dan angket. Masukkan isi dari prisma/instrumen.ts persis sesuai Lampiran A dan SIK-20. Periksa 20 soal per form, urutan opsi, kunci dan enam butir per angket. Simpan draf, pratinjau, kemudian terbitkan setelah validasi ahli.
3. Buat angkatan uji coba baru setelah keempat instrumen aktif. Angkatan yang sudah ada mempertahankan versi lama. Untuk kelas kosong yang memerlukan instrumen baru, buat angkatan pengganti sebelum membagikan kode akses.
4. Cocokkan jawaban uji pada kelas baru dengan hasil 0, 75, dan 100 untuk 0, 15, dan 20 jawaban benar. Periksa bahwa hasil lama dan ID instrumennya tetap sama. Seed ulang hanya menambah bank yang belum tersedia.
