# FSD + Panduan Agent: Media Hybrid Genially dan AR Sikatri Berbasis Web

> Dokumen ini adalah **Functional Specification Document (FSD)** sekaligus **instruksi kerja untuk AI coding agent** (misalnya Antigravity CLI, Claude Code, atau sejenisnya).
> Agent wajib membaca seluruh dokumen ini sebelum menulis kode.

| Item | Keterangan |
|---|---|
| Nama produk (sementara) | **Sikatri AR Lab** (boleh diganti) |
| Pemilik | Kharisma Hermawati, S.Pd. (Instruktur Tata Kecantikan, UPT BLK Jember) |
| Konteks | Media penelitian tesis S2 Teknologi Pembelajaran |
| Jenis aplikasi | Progressive Web App (PWA) full-stack: Next.js + PostgreSQL (Supabase) |
| Bahasa antarmuka | Bahasa Indonesia |
| Versi dokumen | 2.0 (20 November 2026), stack Next.js + Supabase |

---

## 0. Aturan Wajib untuk Agent

1. **Baca juga `STACK.md` dan `database/DATABASE.md`** sebelum menulis kode. Stack dan skema di sana bersifat mengikat.
2. **Jangan mengarang konten materi.** Teks materi, langkah praktik, kode unit kompetensi SKKNI, dan rubrik ditulis sebagai placeholder bertanda `[ ... ]` atau `TODO-ISI-INSTRUKTUR`. Konten asli diisi instruktur lewat dashboard.
3. **Data wajah tidak pernah keluar dari HP.** Video kamera, landmark wajah, dan foto hasil AR diproses dan disimpan di perangkat. Yang dikirim ke server hanya log pemakaian (jumlah sesi, durasi, jenis sikatri, jangkar, nilai slider). Ini syarat etika penelitian.
4. **Database hanya diakses dari server Next.js** (Route Handler atau Server Action lewat Prisma). Jangan memakai Supabase client di browser untuk membaca atau menulis tabel.
5. **Mobile-first** untuk halaman peserta (target 360 x 800 px). Dashboard instruktur desktop-first tetapi tetap bisa dibuka di HP.
6. Gunakan **TypeScript strict**, Tailwind CSS, dan komponen kecil yang mudah dibaca.
7. **Kerjakan berurutan sesuai Milestone (Bagian 12).** Setelah tiap milestone, jalankan pengujian di Bagian 11 dan laporkan hasilnya.
8. Jika ada keputusan teknis yang tidak dijelaskan, pilih opsi paling sederhana dan catat di `DECISIONS.md`.
9. Hindari tanda baca em dash dan titik koma pada teks antarmuka berbahasa Indonesia.
10. Jangan menyimpan rahasia (kunci Supabase, `SESSION_SECRET`) di repo. Gunakan `.env.local` dan `.env.example`.

## 1. Latar Belakang Singkat

Pelatihan berbasis kompetensi kejuruan Tata Kecantikan di UPT BLK Jember diikuti oleh 16 peserta per angkatan. Salah satu kompetensi yang dilatihkan adalah **rias wajah sikatri** (rias efek bekas luka). Peserta sering kesulitan membayangkan letak, ukuran, dan bentuk sikatri pada wajah sebelum praktik langsung.

Penelitian tesis menggunakan **media hybrid**:
- **Genially** untuk materi interaktif (sudah tersedia, cukup di-embed).
- **AR wajah berbasis web** (aplikasi ini) untuk menampilkan sikatri virtual di wajah peserta secara real-time melalui kamera HP, sebagai pengganti efek TikTok AR.

Desain penelitian: satu kelompok, pretest dan posttest. Variabel: literasi digital (X1), pemanfaatan media hybrid (X2), efikasi diri sebagai moderator, prestasi kompetensi (Y). Aplikasi ini adalah **perlakuan (treatment)**, bukan alat ukur. Alat ukur tetap memakai instrumen terpisah (Google Form dan rubrik ahli).

---

## 2. Tujuan Produk

| Kode | Tujuan |
|---|---|
| T-01 | Peserta dapat mempelajari materi sikatri melalui Genially dari satu pintu masuk. |
| T-02 | Peserta dapat mencoba sikatri virtual di wajahnya sendiri (AR) sebelum praktik. |
| T-03 | Peserta dapat mengatur letak, ukuran, rotasi, dan transparansi sikatri virtual. |
| T-04 | Peserta dapat menyimpan foto hasil AR sebagai acuan praktik. |
| T-05 | Peserta dapat mengakses pretest dan posttest dari aplikasi. |
| T-06 | Aplikasi dapat dibuka tanpa instal dari Play Store dan bisa ditambahkan ke layar utama HP. |

## 3. Ruang Lingkup

**Termasuk:**
- Aplikasi peserta: login kode akses, beranda, materi, AR studio, galeri, langkah praktik, tes, panduan, tentang.
- Modul AR wajah memakai MediaPipe Face Landmarker (berjalan di browser).
- Backend di dalam Next.js: autentikasi, pencatatan progres, log pemakaian AR.
- Dashboard instruktur: kelola angkatan dan peserta, kelola konten, rekap pemakaian, ekspor CSV.
- PWA (manifest dan service worker).

**Tidak termasuk:**
- Penilaian otomatis kompetensi atau pengolahan nilai Google Form.
- Upload foto atau video wajah ke server.
- Pembuatan konten Genially.
- Backend terpisah (NestJS atau sejenisnya).

## 4. Pengguna

| Peran | Cara masuk | Kebutuhan utama |
|---|---|---|
| Peserta pelatihan (16 per angkatan) | Kode peserta + kode akses 6 karakter dari instruktur | Navigasi sederhana, tombol besar, petunjuk jelas |
| Instruktur | Email dan kata sandi (Supabase Auth) | Kelola konten tanpa coding, pantau pemakaian, ekspor data |
| Validator ahli | Akun peserta demo (`DEMO-01`) | Mencoba semua fitur dan menilai kelayakan |

## 5. Arsitektur dan Teknologi

Rincian versi dan alasan pemilihan ada di `STACK.md`. Ringkasnya:

```
HP peserta (Chrome)                       Vercel                         Supabase
┌──────────────────────────┐   HTTPS   ┌───────────────────────┐   SQL   ┌──────────────────┐
│ Next.js client           │ ────────▶ │ Next.js server         │ ──────▶ │ PostgreSQL        │
│ - halaman peserta        │           │ - Route Handlers /api  │ Prisma  │ - 12 tabel        │
│ - MediaPipe (AR, lokal)  │ ◀──────── │ - Server Actions       │         │ - RLS aktif       │
│ - IndexedDB (foto AR)    │   JSON    │ - sesi cookie (JWT)    │         ├──────────────────┤
└──────────────────────────┘           └───────────────────────┘         │ Auth (instruktur) │
                                                                         │ Storage (PNG      │
                                                                         │  sikatri, publik) │
                                                                         └──────────────────┘
```

### 5.1 Struktur Folder

```
sikatri-ar-lab/
├── app/
│   ├── (peserta)/
│   │   ├── masuk/page.tsx           # login kode akses
│   │   ├── persetujuan/page.tsx     # informed consent sekali di awal
│   │   ├── beranda/page.tsx
│   │   ├── materi/page.tsx
│   │   ├── materi/[id]/page.tsx
│   │   ├── ar/page.tsx              # AR Studio (client component)
│   │   ├── galeri/page.tsx
│   │   ├── praktik/page.tsx
│   │   ├── tes/page.tsx
│   │   ├── panduan/page.tsx
│   │   └── tentang/page.tsx
│   ├── instruktur/
│   │   ├── masuk/page.tsx
│   │   ├── page.tsx                 # ringkasan angkatan
│   │   ├── peserta/page.tsx         # buat kode peserta massal, reset kode akses
│   │   ├── konten/page.tsx          # materi, tautan tes, jenis sikatri, langkah praktik
│   │   └── ekspor/route.ts          # unduh CSV dari view rekap_peserta
│   ├── api/
│   │   ├── auth/masuk/route.ts
│   │   ├── auth/keluar/route.ts
│   │   ├── progres/materi/route.ts
│   │   ├── progres/langkah/route.ts
│   │   ├── progres/tes/route.ts
│   │   └── ar/sesi/route.ts         # POST mulai, PATCH selesai, POST event (batch)
│   ├── manifest.ts
│   └── layout.tsx
├── components/
│   ├── ui/                          # Button, Card, BottomNav, Header, Toast
│   └── ar/
│       ├── ArStudio.tsx
│       ├── useCamera.ts
│       ├── useFaceLandmarker.ts
│       ├── anchors.ts
│       └── drawOverlay.ts
├── lib/
│   ├── prisma.ts
│   ├── session.ts                   # buat dan verifikasi cookie sesi peserta (jose)
│   ├── supabase-server.ts           # hanya untuk Auth instruktur
│   ├── galeri-idb.ts                # IndexedDB untuk foto AR
│   └── antrian-log.ts               # antre log saat offline, kirim saat online
├── prisma/
│   ├── schema.prisma                # salin dari database/schema.prisma
│   └── seed.ts
├── public/
│   ├── models/face_landmarker.task
│   ├── sikatri/                     # PNG sikatri bawaan
│   └── icons/
├── middleware.ts                    # proteksi rute peserta dan instruktur
├── .env.example
├── DECISIONS.md
└── README.md
```

### 5.2 Variabel Lingkungan (`.env.example`)

```
DATABASE_URL=postgresql://...:6543/postgres?pgbouncer=true
DIRECT_URL=postgresql://...:5432/postgres
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SESSION_SECRET=string-acak-minimal-32-karakter
```

## 6. Kebutuhan Fungsional

Format: **FR-xx**, prioritas **M** (Must), **S** (Should), **C** (Could).

### 6.1 Umum dan Autentikasi

| Kode | Kebutuhan | Prioritas |
|---|---|---|
| FR-01 | Peserta masuk dengan kode peserta dan kode akses. Server mencocokkan dengan `kode_akses_hash` (bcrypt), lalu mengisi cookie sesi httpOnly berisi JWT (masa berlaku 30 hari). | M |
| FR-02 | Login gagal 5 kali berturut-turut dari kode peserta yang sama dikunci 10 menit. | S |
| FR-03 | Saat login pertama, peserta wajib membaca dan menyetujui halaman persetujuan (informed consent). Waktunya disimpan di `peserta.persetujuan_at`. | M |
| FR-04 | Navigasi bawah berisi 5 menu: Beranda, Materi, AR, Praktik, Tes. Galeri, Panduan, Tentang, dan Keluar ada di menu header. | M |
| FR-05 | Konten (materi, sikatri, langkah, tautan tes) diambil dari database lewat Server Component dan di-cache 5 menit. | M |
| FR-06 | Progres peserta disimpan ke server. Jika offline, aksi dimasukkan ke antrean lokal lalu dikirim otomatis saat online kembali. | S |
| FR-07 | Tombol "Pasang di HP" muncul saat browser mendukung instal PWA. | S |

### 6.2 Beranda

| Kode | Kebutuhan | Prioritas |
|---|---|---|
| FR-10 | Menampilkan sapaan, nama unit kompetensi, dan kartu 4 langkah belajar: Pretest, Materi, Coba AR, Praktik dan Posttest. | M |
| FR-11 | Tiap kartu menunjukkan status (belum atau sudah) berdasarkan progres lokal. | S |
| FR-12 | Kolom isi nama panggilan (opsional) disimpan lokal untuk sapaan. Tidak dikirim ke mana pun. | C |

### 6.3 Materi (Genially)

| Kode | Kebutuhan | Prioritas |
|---|---|---|
| FR-20 | Menampilkan daftar materi dari tabel `materi`. | M |
| FR-21 | Mengetuk materi membuka embed Genially (iframe) layar penuh dengan tombol kembali. | M |
| FR-22 | Jika iframe gagal dimuat, tampilkan tombol "Buka di browser" yang membuka URL asli. | M |
| FR-23 | Menandai materi sebagai "sudah dibuka" di progres lokal. | S |

### 6.4 AR Studio (fitur inti)

| Kode | Kebutuhan | Prioritas |
|---|---|---|
| FR-30 | Sebelum kamera dibuka, tampilkan layar izin yang menjelaskan bahwa gambar wajah **tidak disimpan dan tidak dikirim**. | M |
| FR-31 | Membuka kamera depan (`facingMode: "user"`) dengan resolusi 640 x 480 atau mendekati. | M |
| FR-32 | Memuat MediaPipe Face Landmarker dengan `runningMode: "VIDEO"`, `numFaces: 1`. Tampilkan indikator memuat beserta persentase atau teks status. | M |
| FR-33 | Mendeteksi wajah setiap frame dan menempelkan PNG sikatri pada titik jangkar yang dipilih. Sikatri ikut bergerak, berputar, dan berubah ukuran mengikuti wajah. | M |
| FR-34 | Peserta dapat memilih jenis sikatri dari carousel thumbnail (tabel `jenis_sikatri`). | M |
| FR-35 | Peserta dapat memilih titik jangkar: Dahi, Pelipis kiri, Pelipis kanan, Pipi kiri, Pipi kanan, Dagu, Hidung. | M |
| FR-36 | Slider pengaturan: Ukuran (10 sampai 60 persen lebar wajah), Rotasi (-90 sampai 90 derajat), Transparansi (30 sampai 100 persen), Geser halus X dan Y (-20 sampai 20 persen lebar wajah). | M |
| FR-37 | Tombol "Cermin" untuk membalik tampilan kiri dan kanan. Default: tampilan cermin aktif. | S |
| FR-38 | Tombol "Ambil Foto" menggabungkan frame video dan overlay ke satu gambar PNG lalu menyimpannya ke galeri lokal (IndexedDB) dan menawarkan unduh. | M |
| FR-39 | Jika wajah tidak terdeteksi lebih dari 1 detik, tampilkan petunjuk "Arahkan wajah ke kamera dan cari cahaya terang". | M |
| FR-40 | Tombol "Reset" mengembalikan pengaturan ke nilai default sikatri. | S |
| FR-41 | Mencatat sesi AR ke server: `POST /api/ar/sesi` saat kamera aktif, event (ganti sikatri, ganti jangkar, ambil foto, wajah hilang) dikirim per batch tiap 15 detik, dan `PATCH` saat selesai berisi durasi, rata FPS, dan jumlah foto. | M |
| FR-42 | Jika perangkat terlalu lambat (rata-rata di bawah 10 FPS selama 5 detik), turunkan resolusi deteksi otomatis dan tampilkan info kecil. | S |

#### 6.4.1 Titik Jangkar (anchors.js)

Indeks berikut mengacu ke peta 478 titik MediaPipe Face Mesh. **Agent wajib memverifikasi indeks ini secara visual** dengan mode debug (FR-43) dan menyesuaikannya bila meleset.

| Nama jangkar | Indeks utama (perkiraan awal) |
|---|---|
| dahi | 151 |
| pelipisKiri | 54 |
| pelipisKanan | 284 |
| pipiKiri | 50 |
| pipiKanan | 280 |
| hidung | 1 |
| dagu | 152 |

Titik acuan transformasi:
- **Lebar wajah**: jarak titik 234 dan 454.
- **Sudut kepala (roll)**: sudut garis antara sudut luar mata 33 dan 263.

| Kode | Kebutuhan | Prioritas |
|---|---|---|
| FR-43 | Mode debug (aktif lewat `?debug=1`) menampilkan titik landmark dan nomor indeks untuk kalibrasi. | S |

#### 6.4.2 Algoritma Overlay (overlay.js)

```
untuk setiap frame:
  hasil = faceLandmarker.detectForVideo(video, waktuSekarang)
  jika tidak ada wajah: tampilkan petunjuk, lewati
  L = hasil.faceLandmarks[0]
  lebarWajah = jarak(L[234], L[454]) * lebarCanvas
  sudut = atan2(L[263].y - L[33].y, L[263].x - L[33].x)
  pusat = L[indeksJangkar] dikonversi ke piksel canvas
  pusat += rotasi(geserX, geserY, sudut) * lebarWajah
  ukuran = lebarWajah * skala
  ctx.save()
  ctx.globalAlpha = transparansi
  ctx.translate(pusat)
  ctx.rotate(sudut + rotasiPengguna)
  ctx.drawImage(pngSikatri, -ukuran/2, -ukuran/2 * rasio, ukuran, ukuran * rasio)
  ctx.restore()
```

Tambahkan **smoothing** (rata-rata bergerak eksponensial, alpha sekitar 0.5) pada posisi, ukuran, dan sudut agar sikatri tidak bergetar.

### 6.5 Galeri

| Kode | Kebutuhan | Prioritas |
|---|---|---|
| FR-50 | Menampilkan foto hasil AR yang tersimpan di IndexedDB dalam grid 2 kolom. | M |
| FR-51 | Mengetuk foto membuka tampilan besar dengan tombol Unduh dan Hapus. | M |
| FR-52 | Tombol "Hapus semua" dengan konfirmasi. | S |

### 6.6 Langkah Praktik

| Kode | Kebutuhan | Prioritas |
|---|---|---|
| FR-60 | Menampilkan langkah praktik rias sikatri dari tabel `langkah_praktik` dalam bentuk kartu bernomor. | M |
| FR-61 | Tiap langkah memiliki kotak centang "Sudah saya lakukan" yang tersimpan lokal. | S |
| FR-62 | Tombol "Lihat di AR" pada langkah tertentu membuka AR Studio dengan sikatri terpilih. | C |

### 6.7 Tes

| Kode | Kebutuhan | Prioritas |
|---|---|---|
| FR-70 | Menampilkan tombol menuju Pretest, Posttest, Angket Efikasi Diri, dan Angket Literasi Digital dari tabel `tautan_tes`. | M |
| FR-71 | Tautan dibuka di tab baru (Google Form). | M |
| FR-72 | Instruktur dapat menyembunyikan tombol tertentu dengan menonaktifkan tautan di dashboard. | S |

### 6.8 Panduan dan Tentang

| Kode | Kebutuhan | Prioritas |
|---|---|---|
| FR-80 | Panduan berisi cara pakai AR bergambar, tips pencahayaan, dan cara memasang aplikasi di layar utama. | M |
| FR-81 | Halaman Tentang berisi identitas pengembang, lembaga, tujuan penelitian, dan pernyataan privasi. | M |

---

### 6.9 Dashboard Instruktur

| Kode | Kebutuhan | Prioritas |
|---|---|---|
| FR-90 | Instruktur masuk dengan email dan kata sandi (Supabase Auth). Hanya email yang terdaftar di tabel `instruktur` yang diizinkan. | M |
| FR-91 | Membuat angkatan baru dan membuat 16 kode peserta sekaligus (format `JBR-TK-01` dst.) beserta kode akses acak. Kode akses hanya ditampilkan sekali dan bisa dicetak sebagai kartu. | M |
| FR-92 | Mereset kode akses peserta yang lupa. | M |
| FR-93 | Mengelola materi, tautan tes, jenis sikatri (unggah PNG ke Supabase Storage), dan langkah praktik. | M |
| FR-94 | Halaman ringkasan menampilkan kartu statistik dan tabel rekap per peserta dari view `rekap_peserta`. | M |
| FR-95 | Mengunduh rekap sebagai CSV untuk diolah di SPSS atau Excel. Kolom identitas hanya `kode_peserta`. | M |
| FR-96 | Menghapus seluruh data log satu angkatan setelah penelitian selesai. | S |

---

## 7. Kebutuhan Non-Fungsional

| Kode | Kebutuhan |
|---|---|
| NFR-01 | JavaScript halaman peserta (tanpa model AR) di bawah 250 KB gzip. Model AR dimuat hanya di halaman AR. |
| NFR-02 | AR berjalan minimal 15 FPS di HP Android kelas menengah ke bawah (RAM 3 GB). |
| NFR-03 | Halaman beranda tampil kurang dari 3 detik di 4G. |
| NFR-04 | Kompatibel dengan Chrome Android 100 ke atas. Safari iOS 16 ke atas sebagai target tambahan. |
| NFR-05 | Semua lalu lintas lewat HTTPS. Cookie sesi `httpOnly`, `secure`, `sameSite=lax`. |
| NFR-06 | **Privasi:** tidak ada data wajah, video, atau foto yang dikirim ke server. Tidak ada analitik pihak ketiga. Data tesis hanya memakai `kode_peserta`. |
| NFR-07 | **Keamanan database:** RLS aktif di semua tabel tanpa policy publik. Akses hanya lewat Prisma di server. Input divalidasi dengan Zod. |
| NFR-08 | Aksesibilitas: kontras teks minimal 4.5:1, target sentuh minimal 44 x 44 px, teks dasar 16 px. |
| NFR-09 | Biaya operasional nol rupiah dengan paket gratis Vercel dan Supabase untuk skala 1 sampai 3 angkatan. |
| NFR-10 | Kode diberi komentar berbahasa Indonesia secukupnya. |

## 8. Desain Tampilan (UI)

### 8.1 Design Tokens (`tailwind.config.ts` dan `app/globals.css`)

Nuansa lembut khas tata rias, tetapi tetap profesional.

| Token | Nilai | Pemakaian |
|---|---|---|
| `--warna-utama` | `#B4536A` (rose tua) | Tombol utama, ikon aktif |
| `--warna-utama-muda` | `#F6E3E7` | Latar kartu aktif |
| `--warna-aksen` | `#C89B6D` (nude keemasan) | Badge, garis aksen |
| `--warna-latar` | `#FFF9F7` | Latar halaman |
| `--warna-permukaan` | `#FFFFFF` | Kartu |
| `--warna-teks` | `#2B2024` | Teks utama |
| `--warna-teks-redup` | `#6E5E63` | Teks sekunder |
| `--warna-sukses` | `#3F8F6B` | Status selesai |
| `--warna-peringatan` | `#C9822B` | Petunjuk AR |
| `--radius` | `16px` | Kartu dan tombol |
| `--font-judul` | "Playfair Display", serif | Judul halaman |
| `--font-isi` | "Plus Jakarta Sans", sans-serif | Isi dan tombol |
| `--spasi` | kelipatan 4 px (8, 12, 16, 24, 32) | Jarak |

Font dimuat dari Google Fonts dengan `display=swap`, dan sediakan fallback sistem.

### 8.2 Komponen Global

- **Header**: tinggi 56 px, judul halaman di kiri, ikon menu (Galeri, Panduan, Tentang) di kanan.
- **Bottom nav**: tinggi 64 px, 5 ikon dengan label. Ikon AR di tengah sedikit lebih besar (tombol bulat menonjol).
- **Kartu**: latar putih, radius 16 px, bayangan halus.
- **Tombol utama**: penuh lebar, tinggi 48 px, warna utama, teks putih tebal.
- **Toast**: muncul di atas bottom nav selama 2.5 detik.

### 8.3 Wireframe Tiap Halaman

Mockup visual final ada di folder `mockup/` (8 gambar PNG). Wireframe di bawah adalah acuan struktur. Jika berbeda, ikuti mockup.

#### A. Beranda `#/beranda`

```
┌────────────────────────────────┐
│ Sikatri AR Lab            [≡]  │  header
├────────────────────────────────┤
│ Halo, Peserta 👋               │
│ Rias Wajah Sikatri             │
│ Unit: TODO-ISI-INSTRUKTUR      │
│                                │
│ ┌────────────────────────────┐ │
│ │ ① Pretest          [Belum] │ │
│ └────────────────────────────┘ │
│ ┌────────────────────────────┐ │
│ │ ② Pelajari Materi  [2/3]   │ │
│ └────────────────────────────┘ │
│ ┌────────────────────────────┐ │
│ │ ③ Coba Sikatri di AR  ▶    │ │  kartu disorot warna utama
│ └────────────────────────────┘ │
│ ┌────────────────────────────┐ │
│ │ ④ Praktik & Posttest       │ │
│ └────────────────────────────┘ │
│                                │
│ [ Pasang di HP ]               │  muncul jika didukung
├────────────────────────────────┤
│ 🏠   📖   (◉ AR)   ✂️   📝      │  bottom nav
└────────────────────────────────┘
```

#### B. Materi `#/materi`

```
┌────────────────────────────────┐
│ ← Materi                       │
├────────────────────────────────┤
│ ┌──────┬─────────────────────┐ │
│ │ [ic] │ Materi 1: TODO      │ │
│ │      │ ✓ Sudah dibuka      │ │
│ └──────┴─────────────────────┘ │
│ ┌──────┬─────────────────────┐ │
│ │ [ic] │ Materi 2: TODO      │ │
│ └──────┴─────────────────────┘ │
└────────────────────────────────┘

Saat dibuka (layar penuh):
┌────────────────────────────────┐
│ ← Kembali     [Buka di browser]│
├────────────────────────────────┤
│                                │
│     iframe Genially            │
│                                │
└────────────────────────────────┘
```

#### C. AR Studio `#/ar`

Layar izin (sebelum kamera):
```
┌────────────────────────────────┐
│ ← AR Studio                    │
├────────────────────────────────┤
│        [ilustrasi wajah]       │
│                                │
│  Coba sikatri di wajahmu       │
│  Kamera hanya dipakai di HP    │
│  ini. Wajahmu tidak direkam,   │
│  tidak disimpan, dan tidak     │
│  dikirim ke mana pun.          │
│                                │
│  Tips: cari tempat terang dan  │
│  lepas kacamata.               │
│                                │
│  [   Buka Kamera   ]           │
└────────────────────────────────┘
```

Layar AR aktif:
```
┌────────────────────────────────┐
│ ←            [⇋ Cermin] [⟲]    │  overlay transparan di atas video
│                                │
│                                │
│        ( video wajah )         │
│          + sikatri PNG         │
│                                │
│  ⚠ Arahkan wajah ke kamera     │  muncul jika wajah hilang
│                                │
├────────────────────────────────┤
│ Jenis: [img][img][img][img] →  │  carousel thumbnail
│ Posisi: (Dahi)(Pipi Ki)(Pipi Ka)│  chip, bisa digeser
│         (Pelipis)(Dagu)(Hidung)│
│ Ukuran      ───●──────         │
│ Rotasi      ─────●────         │
│ Transparan  ───────●──         │
│ [Geser halus ▾]                │  panel lipat: slider X dan Y
│                                │
│        (  📸  Ambil Foto  )     │
└────────────────────────────────┘
```
Panel kontrol berbentuk bottom sheet yang bisa ditarik naik atau diturunkan agar wajah tidak tertutup.

#### D. Galeri `#/galeri`

```
┌────────────────────────────────┐
│ ← Galeri Hasil AR  [Hapus semua]│
├────────────────────────────────┤
│ ┌──────────┐ ┌──────────┐      │
│ │  foto 1  │ │  foto 2  │      │
│ └──────────┘ └──────────┘      │
│ ┌──────────┐                   │
│ │  foto 3  │                   │
│ └──────────┘                   │
│  Belum ada foto? Coba AR dulu. │  state kosong
└────────────────────────────────┘
```

#### E. Langkah Praktik `#/praktik`

```
┌────────────────────────────────┐
│ ← Langkah Praktik              │
├────────────────────────────────┤
│ ┌────────────────────────────┐ │
│ │ 1  TODO judul langkah      │ │
│ │    TODO isi langkah        │ │
│ │    [gambar opsional]       │ │
│ │    ☐ Sudah saya lakukan    │ │
│ │    [Lihat di AR]           │ │
│ └────────────────────────────┘ │
│ ┌────────────────────────────┐ │
│ │ 2  ...                     │ │
│ └────────────────────────────┘ │
└────────────────────────────────┘
```

#### F. Tes `#/tes`

```
┌────────────────────────────────┐
│ ← Tes dan Angket               │
├────────────────────────────────┤
│ Kerjakan sesuai arahan         │
│ instruktur.                    │
│                                │
│ [ 📝 Pretest              ↗ ]  │
│ [ 📊 Angket Literasi Digital↗ ]│
│ [ 💪 Angket Efikasi Diri   ↗ ] │
│ [ ✅ Posttest             ↗ ]  │
└────────────────────────────────┘
```

#### G. Panduan dan Tentang
Halaman teks sederhana dengan judul, ikon, dan paragraf pendek. Tentang memuat pernyataan privasi (lihat FR-30 dan NFR-06).

### 8.4 State Penting yang Harus Didesain

| State | Tampilan |
|---|---|
| Memuat model AR | Spinner + teks "Menyiapkan AR... (sekali saja, butuh internet)" |
| Izin kamera ditolak | Ilustrasi + teks cara mengizinkan kamera di Chrome + tombol Coba lagi |
| Browser tidak didukung | Pesan "Buka aplikasi ini di Google Chrome terbaru" |
| Offline | Banner kuning tipis di bawah header |
| Wajah tidak terdeteksi | Petunjuk di tengah bawah video (FR-39) |

---

## 9. Alur Pengguna Utama

```
Buka tautan → Beranda → Pretest (Google Form) → kembali
           → Materi (Genially) → AR Studio → pilih sikatri → atur posisi
           → Ambil Foto → Galeri → Langkah Praktik (praktik nyata dengan
             model) → Posttest
```

---

## 10. Data

Skema lengkap ada di `database/schema.prisma`, penjelasan dan diagram relasi di `database/DATABASE.md`.

| Lokasi | Isi |
|---|---|
| PostgreSQL (server) | Instruktur, angkatan, peserta, konten, progres, sesi dan event AR |
| IndexedDB (HP peserta) | Foto hasil AR (`sal-galeri` / `foto`) |
| localStorage (HP peserta) | Pengaturan terakhir AR Studio dan antrean log saat offline |

## 11. Pengujian

### 11.1 Uji Black Box (juga dipakai sebagai lampiran validasi ahli media)

| No | Skenario | Langkah | Hasil yang diharapkan |
|---|---|---|---|
| 1 | Buka aplikasi | Buka URL di Chrome Android | Beranda tampil kurang dari 3 detik |
| 2 | Navigasi | Ketuk tiap menu bottom nav | Halaman berganti sesuai menu |
| 3 | Buka materi | Ketuk Materi 1 | Genially tampil di iframe |
| 4 | Materi gagal | Matikan internet lalu buka materi | Pesan butuh internet dan tombol Buka di browser |
| 5 | Izin kamera | Ketuk Buka Kamera lalu Izinkan | Video wajah tampil |
| 6 | Tolak kamera | Ketuk Buka Kamera lalu Tolak | Pesan cara mengizinkan kamera |
| 7 | Deteksi wajah | Hadapkan wajah ke kamera | Sikatri menempel di jangkar terpilih |
| 8 | Gerak kepala | Miringkan dan gerakkan kepala | Sikatri ikut bergerak dan berputar tanpa getar berlebihan |
| 9 | Ganti sikatri | Pilih thumbnail lain | Gambar sikatri berganti |
| 10 | Ganti posisi | Pilih chip Dahi | Sikatri pindah ke dahi |
| 11 | Slider | Geser Ukuran, Rotasi, Transparan | Tampilan sikatri berubah real-time |
| 12 | Wajah hilang | Tutup kamera dengan tangan | Petunjuk muncul dalam 1 detik |
| 13 | Ambil foto | Ketuk Ambil Foto | Foto tersimpan di Galeri dan bisa diunduh |
| 14 | Hapus foto | Buka foto lalu Hapus | Foto hilang dari Galeri |
| 15 | Tes | Ketuk Pretest | Google Form terbuka di tab baru |
| 16 | Pasang PWA | Ketuk Pasang di HP | Ikon muncul di layar utama |
| 17 | Offline | Buka ulang tanpa internet | Halaman statis tetap tampil |

| 18 | Login peserta | Masukkan kode peserta dan kode akses benar | Masuk ke halaman persetujuan atau beranda |
| 19 | Login salah | Masukkan kode akses salah 5 kali | Akun terkunci 10 menit dengan pesan jelas |
| 20 | Log AR | Pakai AR 1 menit lalu keluar | Satu baris baru di `sesi_ar` dengan durasi sekitar 60 detik |
| 21 | Dashboard | Instruktur membuka ringkasan | Tabel rekap sesuai data peserta |
| 22 | Ekspor | Klik Unduh CSV | File CSV berisi kolom view `rekap_peserta` |
| 23 | Keamanan | Panggil REST Supabase dengan anon key ke tabel `peserta` | Hasil kosong atau ditolak |

### 11.2 Uji Performa
- Ukur FPS AR di minimal 3 HP berbeda (kelas bawah, menengah, atas). Catat merek, RAM, dan FPS rata-rata di `TESTING.md`.
- Jalankan Lighthouse (mobile). Target: Performance 80 ke atas, PWA lulus, Accessibility 90 ke atas.

### 11.3 Uji Privasi
- Buka DevTools tab Network selama sesi AR 1 menit. Pastikan **tidak ada** request yang membawa gambar atau video.

---

## 12. Milestone Pengerjaan untuk Agent

| No | Milestone | Keluaran | Selesai jika |
|---|---|---|---|
| M1 | Fondasi | Proyek Next.js + TypeScript + Tailwind, design tokens, Header, BottomNav, semua halaman kosong | Navigasi lancar di layar 360 px |
| M2 | Database | Prisma schema, migrasi ke Supabase, `supabase_tambahan.sql`, seed (1 instruktur, 1 angkatan, 16 peserta, peserta `DEMO-01`) | Tabel dan view terbentuk, uji 23 lulus |
| M3 | Autentikasi | Login peserta (kode akses + JWT cookie), halaman persetujuan, login instruktur, `middleware.ts` | Uji 18 dan 19 lulus |
| M4 | Konten peserta | Beranda, Materi, Praktik, Tes membaca database dan mencatat progres | Uji 1 sampai 4 dan 15 lulus |
| M5 | AR dasar | Kamera, MediaPipe, satu sikatri menempel di pipi kiri | Uji 5 sampai 8 lulus |
| M6 | AR lengkap + log | Pilihan sikatri, jangkar, slider, cermin, reset, smoothing, petunjuk wajah hilang, mode debug, pencatatan sesi dan event | Uji 9 sampai 12 dan 20 lulus |
| M7 | Foto dan Galeri | Ambil foto, IndexedDB, galeri, unduh, hapus | Uji 13 dan 14 lulus |
| M8 | Dashboard instruktur | Ringkasan, kelola peserta, kelola konten, ekspor CSV | Uji 21 dan 22 lulus |
| M9 | PWA dan offline | Manifest, ikon, service worker, antrean log offline | Uji 16 dan 17 lulus |
| M10 | Poles, uji, deploy | State error, aksesibilitas, Lighthouse, uji privasi, README deploy ke Vercel | Semua bagian 11 lulus dan aplikasi bisa dibuka lewat HTTPS |

## 13. Yang Harus Disiapkan Instruktur (bukan tugas agent)

1. **Gambar PNG sikatri** transparan (latar bening), ukuran sekitar 512 x 512 px, tampak depan, pencahayaan rata. Minimal 3 jenis.
2. **Tautan Genially** untuk tiap materi (dimasukkan lewat dashboard).
3. **Tautan Google Form** pretest, posttest, dan angket. Tambahkan isian "Kode peserta" di tiap form agar bisa dicocokkan dengan data aplikasi.
4. **Teks langkah praktik** dan kode unit kompetensi SKKNI yang dipakai.
6. **Akun Supabase dan Vercel** (gratis) atas nama sendiri, supaya data penelitian tetap milikmu.
5. **Validasi** produk oleh ahli media dan ahli materi sebelum dipakai pada perlakuan penelitian.

---

## 14. Catatan Risiko

| Risiko | Dampak | Mitigasi |
|---|---|---|
| HP peserta lambat | AR patah-patah | FR-42 turun resolusi otomatis, sediakan 1 sampai 2 HP cadangan di kelas |
| Pencahayaan kelas redup | Wajah sulit terdeteksi | Petunjuk pencahayaan, sarankan praktik dekat jendela atau ring light |
| Genially diblokir dalam iframe | Materi tidak tampil | Tombol Buka di browser (FR-22) |
| Koneksi internet BLK lemah | Model AR lama dimuat | Muat model sekali saat di Wi-Fi, lalu tersimpan di cache |
| Hijab menutupi pelipis atau dahi | Jangkar dahi kurang tepat | Sediakan jangkar pipi, hidung, dan dagu yang tetap terlihat |

---

## 15. Referensi Teknis

- MediaPipe Face Landmarker untuk Web: https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker/web_js
- Next.js App Router: https://nextjs.org/docs/app
- Prisma dengan Supabase: https://www.prisma.io/docs/orm/overview/databases/supabase
- Supabase Row Level Security: https://supabase.com/docs/guides/database/postgres/row-level-security
- Penjelasan PWA (web.dev): https://web.dev/explore/progressive-web-apps
- MDN getUserMedia: https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia
