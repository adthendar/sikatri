# Deploy staging: pindah dari Supabase ke MySQL

Panduan ini untuk server yang masih menjalankan versi Supabase (commit `c2c1b0e` atau lebih lama) dan akan dimulai ulang dari awal dengan MySQL di Docker. Data Supabase tidak dipindahkan. Semua perintah dijalankan di folder `~/sikatri`.

## 1. Simpan konfigurasi lama

```bash
cd ~/sikatri
cp .env ~/sikatri-env-supabase.bak
grep SIKATRI_HOST_PORT ~/sikatri-env-supabase.bak
```

Catat port yang tampil. Reverse proxy atau Cloudflare Tunnel di server mengarah ke port ini, sehingga `.env` baru harus memakai port yang sama. Staging `sikatri.ptrck.my.id` memakai `3100`.

## 2. Hentikan dan hapus kontainer lama

```bash
sudo docker compose down --remove-orphans
sudo docker ps -a
```

Jika masih ada kontainer Sikatri lama, hapus dengan `sudo docker rm -f NAMA_KONTAINER`.

## 3. Ambil kode terbaru

```bash
git status
git checkout -- .
git pull origin main
git log --oneline -1
```

`git checkout -- .` membuang perubahan lokal di server (misalnya hasil edit dengan nano). Lewati perintah itu bila ada perubahan yang ingin disimpan.

## 4. Buat `.env` baru

Perintah di bawah membuat rahasia acak dan menulis `.env` baru. Jalankan sekali saja, karena kata sandi MySQL tersimpan di volume database saat pertama kali dibuat.

```bash
DB_PASS=$(openssl rand -hex 16)
ROOT_PASS=$(openssl rand -hex 16)
ADMIN_PASS=$(openssl rand -hex 8)
SESSION=$(openssl rand -hex 32)

cat > .env <<EOF
MYSQL_ROOT_PASSWORD=$ROOT_PASS
MYSQL_PASSWORD=$DB_PASS
DATABASE_URL=mysql://sikatri:$DB_PASS@sikatri-mysql:3306/sikatri
DIRECT_URL=mysql://sikatri:$DB_PASS@sikatri-mysql:3306/sikatri
SIKATRI_MYSQL_PORT=3307
SEED_INSTRUKTUR_PASSWORD=$ADMIN_PASS
SESSION_SECRET=$SESSION
SIKATRI_HOST_PORT=3100
COOKIE_SECURE=true
SIKATRI_VERSI_PERSETUJUAN=sikatri-2026-12-v2
SIKATRI_KONTAK_DATA=
SIKATRI_MASA_SIMPAN=
NEXT_PUBLIC_APP_REVISION=sikatri-mysql-v2
EOF

chmod 600 .env
grep SEED_INSTRUKTUR_PASSWORD .env
```

Catat kata sandi instruktur yang tampil. Isi juga `SIKATRI_KONTAK_DATA` dan `SIKATRI_MASA_SIMPAN` sesuai lembar persetujuan penelitian.

`COOKIE_SECURE=true` dipakai bila staging dibuka lewat `https://`. Bila staging masih dibuka lewat `http://` (alamat IP tanpa HTTPS), ubah menjadi `false`. Tanpa HTTPS, kamera AR tidak dapat dibuka di HP.

## 5. Bangun dan jalankan

```bash
sudo docker compose up -d --build
```

Build pertama memerlukan beberapa menit. Bila build berhenti dengan `exit code 137` atau `Killed`, memori server kurang. Tambahkan swap 2 GB lalu ulangi:

```bash
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile
sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

## 6. Periksa

```bash
sudo docker compose ps -a
sudo docker compose logs init | tail -5
curl -s http://127.0.0.1:3100/api/kesehatan
```

Hasil yang benar:

- `init` berstatus `Exited (0)`, dan lognya diakhiri `The seed command has been executed`.
- `web` dan `sikatri-mysql` berstatus `healthy`.
- `curl` menjawab `{"siap":true}`.
- Alamat publik terbuka. Bila Cloudflare menampilkan galat 502 atau 1033, periksa `sudo docker logs --tail 20 sikatri-cloudflared`. Pesan `connection refused` ke `127.0.0.1:PORT` berarti `SIKATRI_HOST_PORT` di `.env` berbeda dengan port tujuan tunnel. Samakan lalu jalankan `sudo docker compose up -d`.

## 7. Masuk

Buka alamat staging lalu `/masuk`. Masuk sebagai instruktur dengan `instruktur@sikatri.id` dan `SEED_INSTRUKTUR_PASSWORD`. Buat angkatan baru dari menu Peserta untuk mendapatkan kode peserta.

## 8. Bersihkan

Setelah staging berjalan normal:

```bash
sudo docker image prune -f
```

Proyek Supabase lama boleh dihapus dari dashboard Supabase bila datanya memang hanya data uji.

## Pembaruan berikutnya

```bash
cd ~/sikatri
git pull origin main
sudo docker compose up -d --build
curl -s http://127.0.0.1:3100/api/kesehatan
```

Jangan menjalankan `docker compose down -v` pada pembaruan biasa. Opsi `-v` menghapus volume database beserta seluruh data penelitian.
