# Panduan Deployment Produksi Docker — Sikatri AR Lab

Dokumen ini menjelaskan cara menjalankan **Sikatri AR Lab** (Next.js 15 Standalone + Prisma + MediaPipe AR + Serwist PWA) menggunakan Docker pada server produksi.

## 1. Prasyarat
- Docker Engine & Docker Compose v2
- File `.env` yang valid (salin dari `.env.example` dan isi kredensial Supabase PostgreSQL, Auth, Storage, serta `SESSION_SECRET`)
- **Domain dengan HTTPS (SSL/TLS)** untuk deployment publik

> **PERINGATAN HTTPS:**
> Browser modern mewajibkan koneksi **HTTPS** untuk mengizinkan akses kamera (`navigator.mediaDevices.getUserMedia()`) dan pendaftaran Service Worker PWA. Di `localhost` / `127.0.0.1` kamera bekerja tanpa SSL, namun pada server publik atau IP LAN **HTTPS wajib diaktifkan** melalui reverse proxy (Caddy atau Nginx).

## 2. Build & Jalankan Container

```bash
# Pastikan .env sudah terisi (termasuk NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY)
docker compose --env-file .env up -d --build
```

Periksa status healthcheck container:

```bash
docker compose ps
docker compose logs -f sikatri-ar-lab
```

Aplikasi berjalan di `http://127.0.0.1:3000` (atau port di balik reverse proxy HTTPS).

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

Jalankan dari mesin dengan akses ke `DATABASE_URL` / `DIRECT_URL`:
```bash
npx prisma db push
npx prisma db seed
```
Pastikan juga SQL RLS dan view `rekap_peserta` di `prisma/supabase_rls_and_view.sql` sudah diterapkan di Supabase SQL Editor.
