# Tiket Perubahan Sikatri AR Lab untuk Penelitian Tesis (SIK-19 sampai SIK-29)

Dokumen ini adalah satu-satunya bahan kerja untuk agen pelaksana. Semua yang diperlukan ada di sini, termasuk daftar soal lengkap pada Lampiran A. Format tiket mengikuti `docs/BACKLOG-SIKATRI.md` (penomorannya melanjutkan SIK-18).

## 0. Konteks yang wajib dibaca dulu

**Repo:** https://github.com/adthendar/sikatri (Next.js, Prisma, Supabase, MediaPipe Face Landmarker, PWA). Dokumen acuan di repo: `docs/FSD_Sikatri_AR_Lab.md`, `docs/BACKLOG-SIKATRI.md`, `docs/CSV-REKAP-SIKATRI.md`, `TESTING.md`, `DOCKER_DEPLOY.md`.

**Tujuan perubahan.** Aplikasi dipakai sebagai media dalam penelitian tesis S2 Teknologi Pembelajaran (peneliti: Kharisma Hermawati, instruktur Tata Kecantikan UPT BLK Jember). Desain penelitian adalah satu kelompok dengan pretest dan posttest, 16 peserta (angkatan 2027), unit SKKNI Merias Wajah Sikatri. Isi instrumen di aplikasi harus sama dengan yang tertulis di proposal, karena penguji akan mencocokkannya.

**Peta variabel penelitian ke aplikasi.**

| Variabel | Arti | Cara diukur | Ada di aplikasi? |
|---|---|---|---|
| X1 Literasi digital | Kemampuan memakai teknologi digital untuk belajar | Angket 6 butir (skala 1 sampai 5), diisi sebelum memakai aplikasi | Ya (angket literasi) |
| M Efikasi diri awal | Keyakinan menyelesaikan tugas rias sikatri (moderator) | Angket 6 butir (skala 1 sampai 5), diisi sebelum memakai aplikasi | Ya (angket efikasi) |
| X2 Pemanfaatan | Intensitas pemakaian aktual | Total durasi Studio AR (menit) dari log aplikasi, dari akses dibuka sampai sebelum posttest. Pendukung deskriptif: jumlah sesi AR dan persentase modul dibuka | Ya (log sesi AR) |
| Y1 Nilai unjuk kerja | Utama | Rubrik 13 aspek KUK SKKNI skala 1 sampai 4, dinilai langsung oleh dua penilai eksternal (perias profesional), dilakukan di luar aplikasi | Tidak |
| Y2 Tes pengetahuan | Pendukung | Pilihan ganda 20 soal per form (Form A pretest, Form B posttest), skor 0 sampai 100 | Ya |
| Persepsi aplikasi dan efikasi akhir | Variabel pendukung | Google Form di pertemuan terakhir sebelum posttest | Tidak (jangan dibuat di aplikasi) |

**Urutan pengukuran pada sesi pretest:** angket literasi dan efikasi, lalu tes pengetahuan Form A di aplikasi, lalu unjuk kerja (di luar aplikasi). Modul, Studio AR, dan praktik harus terkunci sampai angket dan pretest selesai. Setelah itu akses dibuka bebas selama 20 hari pelatihan, termasuk di luar jam kelas, sampai posttest.

**Fakta privasi yang tidak boleh berubah.** Video wajah diproses di perangkat peserta. Foto hasil AR hanya tersimpan di IndexedDB perangkat peserta dan tidak dikirim ke server. Server hanya menyimpan log sesi dan event (durasi, jumlah foto sebagai angka, ringkasan perangkat). CSV penelitian memakai kode peserta tanpa nama.

**Kondisi kode saat tiket ditulis (diverifikasi pada HEAD `c2c1b0e`, agen wajib memeriksa ulang sebelum mengubah).**

- Skor tes dihitung generik: `lib/penilaian.ts`, fungsi `nilaiInstrumen`, memakai `totalSoal` dari jumlah soal sehingga tidak terkunci pada 8 soal.
- Bank soal di `prisma/seed.ts`: `SOAL_PRETEST` (baris 490) dan `SOAL_POSTTEST` (baris 608), masing-masing hanya 8 soal dan **seluruh kunci adalah indeks 1**.
- `seed.ts` memakai `tautanTes.upsert` dengan `update: {}`. Artinya menjalankan ulang seed **tidak mengubah** instrumen yang sudah ada di database. Instrumen juga disalin per angkatan ke tabel `instrumen_tes_angkatan`. Perubahan isi harus lewat jalur yang dijelaskan di SIK-19.
- Kunci komposit `status_tes` adalah (pesertaId, jenis), sehingga satu peserta hanya punya satu catatan per jenis tes.

**Konvensi pengerjaan untuk semua tiket.**

- Jalankan typecheck, lint, dan uji sesuai `TESTING.md` sebelum menyatakan selesai.
- Setiap perubahan skema database harus berupa migrasi Prisma yang bisa dijalankan di database yang sudah berisi data, tanpa menghapus data.
- Jangan mengubah isi instrumen angkatan yang sudah memiliki jawaban peserta (`status_tes` terisi).
- Teks antarmuka berbahasa Indonesia, gaya sama dengan teks yang sudah ada.
- Jangan menambahkan data pribadi ke CSV penelitian dan jangan mengirim foto ke server.
- Satu tiket boleh dikerjakan dalam satu cabang atau permintaan penggabungan sendiri. Jangan menggabungkan perubahan antartiket tanpa alasan.

## 1. Ringkasan tiket

| Tiket | Judul | Prioritas | Dependensi |
|---|---|---|---|
| SIK-19 | Ganti bank soal tes pengetahuan menjadi 20 soal per form | P0 | — |
| SIK-20 | Samakan isi angket literasi digital dan efikasi diri dengan proposal | P0 | — |
| SIK-21 | Hapus fallback titik sintetis pada auto-scan | P0 | — |
| SIK-22 | Kunci modul, Studio AR, dan praktik sampai angket dan pretest selesai | P0 | SIK-20 |
| SIK-23 | Ganti kode unit SKKNI menjadi S.96KEC01.081.2 | P1 | — |
| SIK-24 | Angkatan uji coba dan ekspor jawaban per butir | P1 | SIK-19, SIK-20 |
| SIK-25 | Perluas CSV penelitian (butir angket, durasi jendela, dalam dan luar kelas) | P1 | SIK-20, SIK-22 |
| SIK-26 | Pisahkan nilai praktik aplikasi dari nilai unjuk kerja penelitian | P1 | — |
| SIK-27 | Catat koreksi manual pada auto-scan (event baru) | P2 | SIK-21 |
| SIK-28 | Perbarui teks persetujuan dan panduan agar sesuai penelitian | P2 | SIK-22, SIK-25 |
| SIK-29 | Penukaran urutan Form A dan Form B per peserta (butuh keputusan pemilik) | P3 | SIK-19 |

P0 harus selesai sebelum angket dan tes dipakai pada angkatan uji coba atau angkatan penelitian.

---

## SIK-19 · Ganti bank soal tes pengetahuan menjadi 20 soal per form

**Prioritas** P0 · **Dependensi** —

**Latar belakang.** Proposal menetapkan tes pengetahuan dua form paralel, 20 soal per form, empat soal untuk masing-masing dari lima kompetensi, kunci disebar lima per opsi. Bank di repo hanya 8 soal per form, kompetensinya tidak seimbang (2/2/2/1/1), dan semua kuncinya opsi B sehingga peserta dapat menjawab B terus. Beberapa soal lama juga memiliki kunci sebagai opsi terpanjang.

**Kondisi saat ini.** `prisma/seed.ts` baris 490 sampai 729. Skor dihitung generik di `lib/penilaian.ts`. Data demo di `seed.ts` (sekitar baris 841 sampai 963) memakai `preSalahIds` dan `postSalahIds` dengan id soal lama (`pre-1` sampai `pre-8`, `post-1` sampai `post-8`).

**Yang dikerjakan.**

1. Ganti isi `SOAL_PRETEST` dan `SOAL_POSTTEST` di `seed.ts` dengan isi Lampiran A (dua array berformat `SoalPilihanGanda`, id `pre-1` sampai `pre-20` dan `post-1` sampai `post-20`). Jangan mengacak ulang posisi kunci. Soal nomor k di Form A (pretest) berpasangan dengan soal nomor k di Form B (posttest) dan penyebaran kuncinya sengaja lima soal untuk masing-masing indeks 0 sampai 3.
2. Perbarui data demo yang merujuk id lama agar tetap valid. `preSalahIds` dan `postSalahIds` hanya boleh memuat id yang ada pada bank baru. Pilihlah id baru secara bebas, selama distribusi nilai demo tetap masuk akal.
3. Karena `upsert` memakai `update: {}`, tentukan dan dokumentasikan jalur untuk menaruh soal baru ke database yang sudah berjalan. Pilih yang paling aman dan tuliskan langkahnya di `docs/PANDUAN-LOKAL-DAN-MIGRASI-SIKATRI.md`. Opsi yang masuk akal adalah (a) skrip sekali jalan yang memperbarui `tautan_tes.soal_json` dan `instrumen_tes_angkatan.soal_json` hanya untuk angkatan yang belum memiliki hasil, atau (b) petunjuk memasukkan soal lewat editor konten instruktur (SIK-13, batas 150 soal sudah cukup). Skrip tidak boleh menyentuh angkatan yang `status_tes`-nya sudah terisi.
4. Pastikan tidak ada teks di aplikasi atau dokumen yang menyebut "8 soal".
5. Tambahkan uji unit yang memeriksa bank: tepat 20 soal per form, setiap soal 4 opsi unik, `kunciIndex` antara 0 dan 3, tepat 5 soal untuk setiap indeks kunci per form, tepat 4 soal untuk setiap nama kompetensi per form, id unik. Nama kompetensi yang sah: `Analisis Kulit & Primer`, `Color Corrector`, `Teknik Foundation`, `Pemetaan Shading`, `Highlight & Bedak`.

**Diterima jika.**

- Uji bank di atas lulus dan seluruh uji yang sudah ada tetap lulus.
- Peserta uji mengerjakan pretest dan menerima nilai 0 sampai 100 kelipatan 5 yang benar untuk jawaban yang diketahui (uji integrasi: semua kunci benar memberi 100, semua salah memberi 0, 15 benar memberi 75).
- Rute pretest dan posttest hanya mengirim data soal yang diperlukan (perilaku SIK-06 tidak berubah, kunci tidak ikut dikirim ke peserta).
- Dokumen langkah migrasi ke database berjalan sudah ditulis dan sudah dicoba pada salinan database uji.

**Di luar lingkup.** Mengubah teks soal. Teks adalah draf yang akan divalidasi dua ahli kecantikan. Kalau ahli merevisi, perubahan dikerjakan sebagai tiket baru.

---

## SIK-20 · Samakan isi angket literasi digital dan efikasi diri dengan proposal

**Prioritas** P0 · **Dependensi** —

**Latar belakang.** Angket di aplikasi tidak sama dengan angket yang tertulis di proposal.

- Beberapa butir literasi (`ld-1`, `ld-2`, `ld-3`, `ld-5`) menyebut fitur Sikatri AR Lab (filter AR 8 tahap, Mode Tap Jerawat, modul, Split-Screen, Galeri). Angket ini diisi sebelum peserta memakai aplikasi, sehingga butir tersebut tidak bisa dijawab secara wajar dan tumpang tindih dengan variabel pemanfaatan aplikasi (X2).
- Butir efikasi `ed-6` ("Latihan simulasi 8 tahap di AR Studio membuat saya lebih tenang…") mengandaikan peserta sudah memakai aplikasi. Padahal efikasi awal adalah moderator dan harus diukur sebelum pemakaian. `ed-5` menyebut "seluruh 8 tahapan … standar K3", sedangkan proposal memakai butir tentang ketekunan pada kasus sulit.
- Deskripsi angket efikasi di seed menyebut "8 tahapan Rias Wajah Sikatri Korektif".

**Kondisi saat ini.** `prisma/seed.ts`: `ANGKET_LITERASI_DIGITAL` (baris 731) dan `ANGKET_EFIKASI_DIRI` (baris 770), serta deskripsi tes di sekitar baris 1400 sampai 1416. Tipe `PernyataanAngket` memiliki `id`, `pernyataan`, `dimensi` di `lib/konten-types.ts`. Skala jawaban diperiksa 1 sampai 5 di `lib/penilaian.ts`.

**Yang dikerjakan.** Ganti kedua angket tepat dengan teks berikut (tanpa mengubah kata). Pertahankan id `ld-1` sampai `ld-6` dan `ed-1` sampai `ed-6`.

Angket literasi digital:

| id | dimensi | pernyataan |
|---|---|---|
| ld-1 | Operasional perangkat | Saya mampu mengoperasikan aplikasi pada ponsel, seperti membuka aplikasi, mengisi formulir, dan memakai kamera, tanpa banyak bantuan. |
| ld-2 | Pencarian informasi | Saya dapat mencari materi atau tutorial rias wajah di internet dengan kata kunci yang tepat. |
| ld-3 | Evaluasi informasi | Saya dapat menilai apakah informasi atau tutorial rias di internet dapat dipercaya. |
| ld-4 | Kemandirian belajar digital | Saya terbiasa belajar secara mandiri memakai modul atau video digital dan mengulangnya bila belum paham. |
| ld-5 | Keamanan dan etika digital | Saya menjaga privasi data pribadi dan foto wajah, serta meminta izin model sebelum memotret atau merekam wajahnya. |
| ld-6 | Pemecahan masalah digital | Saya dapat mengatasi kendala teknis dasar, seperti pengaturan pencahayaan kamera, izin akses kamera, atau koneksi internet yang terputus. |

Angket efikasi diri:

| id | dimensi | pernyataan |
|---|---|---|
| ed-1 | Keyakinan analisis kulit | Saya yakin mampu mengenali kelainan kulit wajah klien, seperti jerawat, bekas jerawat, flek, dark circle, dan smile line. |
| ed-2 | Keyakinan color correcting | Saya yakin mampu memilih korektor hijau atau oranye yang sesuai dengan kelainan kulit dan warna kulit klien. |
| ed-3 | Keyakinan teknik foundation | Saya yakin mampu meratakan foundation tanpa menggeser korektor yang sudah dipakai. |
| ed-4 | Keyakinan shading dan highlight | Saya yakin mampu menempatkan shading dan highlight pada wajah klien dengan seimbang. |
| ed-5 | Ketekunan pada kasus sulit | Saya tetap yakin dapat menyelesaikan riasan sikatri meskipun kondisi kulit klien sulit atau hasil awal belum sempurna. |
| ed-6 | Kepercayaan diri saat dinilai | Saya tetap percaya diri merias sesuai prosedur meskipun dinilai oleh instruktur atau penguji. |

Perubahan lain:

1. Deskripsi angket literasi: "Skala Likert 1 sampai 5 untuk mengukur kemampuan digital peserta dalam belajar. Diisi sebelum memakai aplikasi." Deskripsi angket efikasi: "Skala Likert 1 sampai 5 untuk mengukur tingkat keyakinan peserta menyelesaikan tugas rias wajah sikatri. Diisi sebelum memakai aplikasi." Hapus kata "8 tahapan" dari kedua deskripsi.
2. Label pilihan jawaban skala 1 sampai 5 di antarmuka: 1 sangat tidak setuju, 2 tidak setuju, 3 ragu-ragu, 4 setuju, 5 sangat setuju. Periksa label yang ada dan samakan.
3. Gunakan jalur penerapan ke database seperti pada SIK-19 (butir 3). Jangan mengubah angket angkatan yang sudah memiliki jawaban.
4. Perbarui data demo yang terkait (`likertLD` dan `likertED`, jumlah elemen tetap 6).
5. Uji unit: tepat 6 butir untuk masing-masing angket, id seperti di atas, tidak ada butir yang memuat kata "AR Studio", "Studio AR", "Split-Screen", "Galeri", "modul Sikatri", atau "Sikatri AR Lab".

**Diterima jika.** Isi angket di antarmuka peserta sama persis dengan dua tabel di atas, pengisian tetap menghasilkan skor yang diterima API, dan uji yang ditambahkan lulus.

**Catatan.** Angket ini akan divalidasi dua ahli kecantikan sebelum dipakai. Revisi dari ahli dikerjakan sebagai tiket baru.

---

## SIK-21 · Hapus fallback titik sintetis pada auto-scan

**Prioritas** P0 · **Dependensi** —

**Latar belakang.** Pada `components/ar/skinScanner.ts`, fungsi `buatHasilAutoScanSintetis()` (baris sekitar 239) mengembalikan empat titik tetap (misalnya "Flek / Area Gelap Dahi Atas" dan "Jerawat Kemerahan Pipi Kiri") dengan nilai `kepercayaan` 0,85 sampai 0,94. Fungsi ini dipanggil bila video belum siap, landmark kurang, kanvas gagal, atau video terlalu seragam (sekitar baris 325, 330, 346, 387, 401). Akibatnya, pada wajah yang sebenarnya bersih atau pada pencahayaan buruk, peserta bisa melihat titik palsu seolah-olah hasil deteksi. Penelitian tidak boleh memuat hasil deteksi yang tidak berasal dari piksel nyata, dan skor `kepercayaan` hanyalah heuristik, bukan akurasi.

**Yang dikerjakan.**

1. Baca fungsi `jalankanAutoScan` (atau fungsi yang memanggil fallback), tipe `HasilAutoScanKulit`, dan pemakainya di `components/ar/ArStudio.tsx`.
2. Ganti seluruh pemanggilan `buatHasilAutoScanSintetis()` dengan hasil kosong: nol titik ditambah satu kode alasan dari himpunan `VIDEO_BELUM_SIAP`, `LANDMARK_KURANG`, `KANVAS_GAGAL`, `VARIASI_RENDAH`, `PIKSEL_KULIT_KURANG`. Tentukan pemetaan alasan dengan membaca kondisi di tiap titik pemanggilan.
3. Antarmuka menampilkan pesan Indonesia ketika hasil kosong dan membiarkan peserta menambah titik manual. Contoh pesan: "Deteksi otomatis belum menemukan titik yang jelas. Coba cahaya yang lebih merata atau tambahkan titik secara manual." Untuk alasan `VIDEO_BELUM_SIAP` pesannya boleh berbeda ("Kamera belum siap, tunggu sebentar lalu coba lagi.").
4. Hapus fungsi sintetis dari jalur produksi. Bila uji headless atau Playwright memerlukan titik tetap, pindahkan data tersebut ke fixture uji, atau aktifkan lewat flag build khusus uji yang tidak mungkin aktif pada build produksi dan tidak bisa dinyalakan peserta lewat URL atau penyimpanan lokal.
5. Periksa apakah nilai `kepercayaan` tampil ke peserta. Bila tampil sebagai persen, ubah label menjadi "perkiraan deteksi" atau sembunyikan, dan jangan memakai kata "akurasi".
6. Pastikan titik manual tetap dapat ditambah, digeser, dan dihapus seperti sebelumnya.

**Diterima jika.**

- Uji unit: pada video seragam (semua piksel hampir sama), pada piksel kulit kurang dari ambang, pada landmark kurang, dan pada kegagalan kanvas, hasil auto-scan berisi nol titik dengan alasan yang benar.
- Tidak ada jalur kode produksi yang membuat titik dengan `sumber: "auto"` tanpa berasal dari analisis piksel. Cari dengan pencarian teks `sumber: "auto"`.
- Uji Playwright yang sebelumnya memakai kamera sintetis tetap lulus lewat fixture uji, dan build produksi tidak memuat fixture itu.
- Pesan untuk hasil kosong tampil dan titik manual dapat ditambah.

---

## SIK-22 · Kunci modul, Studio AR, dan praktik sampai angket dan pretest selesai

**Prioritas** P0 · **Dependensi** SIK-20

**Latar belakang.** Penelitian mengharuskan pengukuran awal (angket literasi, angket efikasi, dan pretest Form A) selesai sebelum peserta memakai aplikasi. Saat ini aplikasi hanya menyarankan (`app/(peserta)/panduan/page.tsx` baris 82 dan `app/(peserta)/tes/TesClient.tsx` baris 507: "Kerjakan Pretest dan angket sebelum mempelajari materi"). Pencarian di repo tidak menemukan pembatasan di server atau di halaman. Agen harus memastikan sendiri. Bila peserta bisa membuka modul atau Studio AR sebelum pengukuran awal selesai, skor efikasi dan literasi tidak lagi mewakili kondisi sebelum pemakaian, dan log durasi akan memuat pemakaian sebelum pretest.

**Aturan akses.**

- Selalu boleh: Masuk, Persetujuan, Beranda, Tes (angket dan pretest), Panduan, Tentang.
- Boleh hanya bila angket literasi, angket efikasi, dan pretest sudah selesai (`status_tes.selesaiAt` tidak kosong untuk ketiga jenis): Materi (daftar dan detail), Studio AR, Praktik. Galeri foto lokal tetap boleh dibuka.
- Setelah syarat terpenuhi, akses terbuka sepanjang pelatihan, termasuk di luar jam kelas. Jangan menambahkan pembatasan jam.
- Posttest tidak menutup akses. Jendela pencatatan durasi untuk penelitian ditentukan di SIK-25.

**Yang dikerjakan.**

1. Buat fungsi tunggal di sisi server (misalnya di `lib/`) yang memberi tahu apakah pengukuran awal selesai untuk seorang peserta. Gunakan fungsi ini di semua tempat berikut.
2. Penegakan di server: API `app/api/ar/sesi`, `app/api/progres/materi`, `app/api/progres/langkah`, dan rute halaman Materi, AR, dan Praktik menolak peserta yang belum memenuhi syarat. API mengembalikan 403 dengan kode `PENGUKURAN_AWAL_BELUM_SELESAI` dan pesan Indonesia. Halaman mengalihkan ke Beranda atau menampilkan kartu terkunci.
3. Antarmuka: Beranda dan navigasi menampilkan Materi, Studio AR, dan Praktik dalam keadaan terkunci dengan keterangan yang menyebut apa yang belum selesai (misalnya "Selesaikan angket literasi, angket efikasi, dan pretest dulu"). Tombol tidak boleh memberi kesan error.
4. Pastikan log aplikasi tidak menerima sesi atau event AR dari peserta yang terkunci, dan klien offline atau antrean lokal (`lib/antrian-log.ts`) tidak mengirim data ke akun yang terkunci.
5. Instruktur tetap dapat melihat semua halaman peserta dalam mode rapor tanpa terkena penguncian.
6. Perbarui teks Panduan agar mengatakan bahwa modul terkunci sampai pengukuran awal selesai.

**Diterima jika.**

- Uji integrasi: peserta tanpa pretest menerima 403 dari API AR dan progres, dan dialihkan dari rute halaman. Setelah ketiga instrumen selesai, akses terbuka.
- Playwright: alur Masuk, Persetujuan, angket literasi, angket efikasi, pretest, lalu Materi dan Studio AR berjalan. Sebelum langkah itu selesai, tautan terkunci.
- Tidak ada baris `sesi_ar` yang tercipta untuk peserta yang belum menyelesaikan pretest.
- Peserta demo dan instruktur tidak terdampak.

**Keputusan yang sudah ditetapkan.** Urutan pada sesi pretest adalah angket (kedua angket, urutan di antara keduanya bebas), lalu tes pengetahuan. Aplikasi tidak perlu memaksa urutan antar-angket. Pastikan hanya bahwa ketiga instrumen selesai sebelum penguncian dibuka.

---

## SIK-23 · Ganti kode unit SKKNI menjadi S.96KEC01.081.2

**Prioritas** P1 · **Dependensi** —

**Latar belakang.** Kode unit di aplikasi adalah `S.96KEC01.032.2`. Kode yang benar menurut SKKNI (Kepmenaker 180 Tahun 2021) untuk unit Merias Wajah Sikatri adalah `S.96KEC01.081.2`. Tangkapan layar aplikasi akan dipakai pada tesis.

**Lokasi yang ditemukan (periksa ulang dengan pencarian teks `032.2`).**

- `prisma/seed.ts` baris 28 (`ANGKATAN_KODE_UNIT`)
- `prisma/schema.prisma` baris 66 (nilai default `kodeUnit` pada model `Angkatan`)
- `app/(peserta)/masuk/page.tsx` baris 103
- `app/(peserta)/beranda/BerandaClient.tsx` baris 73
- `app/(peserta)/materi/MateriClient.tsx` baris 112
- `app/instruktur/RingkasanClient.tsx` baris 359
- `app/api/instruktur/peserta/route.ts` baris 17 (nilai default zod)

**Yang dikerjakan.**

1. Ganti semua kemunculan menjadi `S.96KEC01.081.2`. Sebaiknya jadikan satu konstanta bersama agar tidak tersebar.
2. Migrasi Prisma untuk mengubah default kolom `kode_unit`, dan skrip pembaruan data yang mengubah angkatan yang sudah ada dari `032.2` menjadi `081.2`. Skrip hanya mengubah kolom itu.
3. `judulUnit` default saat ini "Rias Wajah Sikatri (Korektif Kelainan Kulit Wajah)". Proposal memakai nama unit "Merias Wajah Sikatri". Jangan mengubah judul tanpa konfirmasi pemilik. Cantumkan pertanyaan ini di deskripsi permintaan penggabungan.

**Diterima jika.** Pencarian teks `032.2` di seluruh repo (kecuali riwayat migrasi) tidak menemukan apa pun, dan halaman Masuk, Beranda, Materi, Ringkasan instruktur menampilkan kode baru.

---

## SIK-24 · Angkatan uji coba dan ekspor jawaban per butir

**Prioritas** P1 · **Dependensi** SIK-19, SIK-20

**Latar belakang.** Peneliti akan mengujicobakan angket dan tes pada peserta angkatan 2026 (bukan subjek penelitian) untuk menghitung tingkat kesukaran dan daya beda soal, KR-20, dan reliabilitas angket, serta menguji keterbacaan. Angkatan uji coba tidak boleh bercampur dengan data penelitian. Saat ini hanya ada pemisahan demo dan penelitian (SIK-02).

**Yang dikerjakan.**

1. Tambahkan penanda jenis angkatan: `PENELITIAN`, `UJI_COBA`, `DEMO` (atau cara setara yang selaras dengan mekanisme demo di SIK-02). Instruktur memilih jenis saat membuat angkatan. Angkatan lama bernilai `PENELITIAN`, dan angkatan demo bernilai `DEMO` sesuai perilaku sekarang. Migrasi tidak boleh merusak data.
2. Ekspor penelitian (`app/instruktur/ekspor/route.ts`) hanya memuat angkatan `PENELITIAN` secara bawaan, dan kolom `jenis_angkatan` ditambahkan.
3. Buat ekspor baru "jawaban per butir" untuk satu angkatan (berlaku untuk `UJI_COBA` dan `PENELITIAN`): satu baris per peserta per butir untuk setiap tes dan angket, dengan kolom `kode_peserta`, `jenis_instrumen`, `id_butir`, `kompetensi_atau_dimensi`, `jawaban` (indeks atau nilai 1 sampai 5), `benar` (0 atau 1 untuk pilihan ganda, kosong untuk angket), `instrumen_id`. Butir diambil dari `soalJson` instrumen yang dipakai peserta (`instrumenId`), bukan dari bank saat ini.
4. Tanpa nama peserta, tanpa foto, tanpa kontak.
5. Perbarui `docs/CSV-REKAP-SIKATRI.md`.

**Diterima jika.** Angkatan uji coba tidak muncul di CSV penelitian, ekspor per butir dapat dibuka di spreadsheet dan dapat dipakai menghitung proporsi benar per soal, dan uji integrasi (PostgreSQL) mencakup ketiga jenis angkatan.

---

## SIK-25 · Perluas CSV penelitian

**Prioritas** P1 · **Dependensi** SIK-20, SIK-22

**Latar belakang.** CSV sekarang (`app/instruktur/ekspor/route.ts`, header di sekitar baris 31 sampai 52) memuat `total_detik_ar`, `jumlah_sesi_ar`, `materi_dibuka`, `total_materi`, `nilai_pretest`, `nilai_posttest`, `skor_literasi_digital`, `skor_efikasi_diri`, `nilai_praktik`, dan lainnya. Skor angket dalam persen (`jumlahSkor / (butir × 5) × 100`) tidak cukup untuk analisis. Proposal membutuhkan nilai mentah per butir, rata-rata per butir pada skala 1 sampai 5, serta durasi yang dibatasi pada jendela pemakaian.

**Definisi jendela penelitian.** Awal jendela adalah `selesaiAt` pretest peserta. Akhir jendela adalah `dibukaAt` posttest peserta, atau waktu ekspor bila posttest belum dibuka. Sesi AR dihitung ke jendela bila `mulaiAt` jatuh di dalamnya (sesi yang melewati batas dipotong pada akhir jendela).

**Kolom baru yang diminta (nama boleh disesuaikan konvensi CSV yang ada, dokumentasikan).**

- `ld_1` sampai `ld_6` dan `ed_1` sampai `ed_6`: nilai mentah 1 sampai 5.
- `rata_literasi_digital` dan `rata_efikasi_diri`: rata-rata per butir (2 desimal).
- `benar_pretest`, `benar_posttest` (jumlah jawaban benar), serta `pre_benar_<kompetensi>` dan `post_benar_<kompetensi>` untuk lima kompetensi (masing-masing 0 sampai 4), dihitung dari `jawabanJson` terhadap `soalJson` instrumen peserta.
- `jendela_mulai`, `jendela_akhir`.
- `detik_ar_jendela` (utama, indikator X2 setelah dibagi 60 menjadi menit), `jumlah_sesi_ar_jendela`, `persen_modul_dibuka` (`materi_dibuka / total_materi × 100`).
- `detik_ar_aktif_jendela`: durasi aktif sebagai analisis sensitivitas. Hitung dari jarak antar-event berurutan di satu sesi, dengan setiap jarak dipotong maksimum 120 detik. Tujuannya mencegah durasi membengkak karena tab dibiarkan terbuka. Dokumentasikan aturan ini di `docs/CSV-REKAP-SIKATRI.md`.
- `jumlah_wajah_hilang_jendela`: banyak event `WAJAH_HILANG` dalam jendela.
- `detik_ar_dalam_kelas` dan `detik_ar_luar_kelas`: pembagian durasi menurut jadwal kelas. Butuh jadwal kelas per angkatan. Tambahkan bidang JSON `jadwalKelas` pada `Angkatan` berisi daftar jendela `{hari: 0..6, mulai: "HH:mm", selesai: "HH:mm"}` dalam zona waktu Asia/Jakarta, dapat diedit instruktur dari halaman angkatan. Bila `jadwalKelas` kosong, kedua kolom dibiarkan kosong. Sesi yang melewati batas jadwal dipecah menurut waktu event bila memungkinkan, atau dimasukkan ke kategori tempat sesi dimulai (pilih salah satu, dokumentasikan).

**Yang tidak diubah.** Kolom lama tetap ada (kompatibilitas). Nama peserta tidak boleh masuk. Angkatan demo dan uji coba tetap dikecualikan.

**Diterima jika.** Uji integrasi dengan data sintetis membuktikan nilai kolom baru benar pada kasus: sesi sebelum pretest (seharusnya tidak ada karena SIK-22, tetapi uji dengan data lama), sesi yang melewati akhir jendela, tab dibiarkan terbuka (jarak antar-event 30 menit), dan peserta tanpa posttest. `docs/CSV-REKAP-SIKATRI.md` memuat definisi setiap kolom.

---

## SIK-26 · Pisahkan nilai praktik aplikasi dari nilai unjuk kerja penelitian

**Prioritas** P1 · **Dependensi** —

**Latar belakang.** Keputusan pemilik D di backlog menyatakan instruktur menilai praktik di aplikasi memakai rubrik enam indikator (`lib/rubrik-praktik.ts`, versi `sikatri-praktik-v1`, skala 0 sampai 3, nilai = jumlah × 100 / 18). Nilai unjuk kerja penelitian (Y1) berbeda: rubrik 13 aspek KUK SKKNI, skala 1 sampai 4, dinilai langsung oleh dua penilai eksternal pada pretest dan posttest, dan dicatat di luar aplikasi. Nilai praktik aplikasi tidak boleh dikira sebagai Y1.

**Yang dikerjakan (tanpa mengubah rubrik enam indikator).**

1. Beri label yang jelas di antarmuka instruktur dan peserta: nilai praktik aplikasi adalah "umpan balik latihan", bukan nilai penelitian.
2. Pada CSV, ubah nama kolom `nilai_praktik` dan `versi_rubrik_praktik` menjadi `nilai_praktik_aplikasi` dan `versi_rubrik_praktik_aplikasi`, atau tambahkan keterangan pada `docs/CSV-REKAP-SIKATRI.md`. Pilih salah satu dan jaga konsistensi.
3. Perbarui dokumen yang menyebut nilai praktik sebagai hasil penelitian.
4. Tuliskan di deskripsi permintaan penggabungan bahwa pemilik perlu memutuskan apakah nilai praktik aplikasi tetap dikumpulkan selama penelitian atau dimatikan agar tidak membingungkan.

**Diterima jika.** Tidak ada teks atau kolom CSV yang menyiratkan bahwa nilai praktik aplikasi adalah nilai unjuk kerja penelitian, dan fitur rubrik enam indikator tetap berfungsi.

**Di luar lingkup.** Membuat rubrik 13 aspek dan penilaian dua penilai di dalam aplikasi. Penilaian itu dilakukan di luar aplikasi pada lembar penilaian terpisah.

---

## SIK-27 · Catat koreksi manual pada auto-scan (event baru)

**Prioritas** P2 · **Dependensi** SIK-21

**Latar belakang.** Proposal akan melaporkan bagaimana peserta mengoreksi hasil deteksi otomatis. Saat ini `TipeEventAR` (`prisma/schema.prisma` baris 35) hanya berisi `MULAI`, `GANTI_SIKATRI`, `GANTI_JANGKAR`, `ATUR_SLIDER`, `AMBIL_FOTO`, `WAJAH_HILANG`, `SELESAI`. Koreksi titik tidak tercatat.

**Yang dikerjakan.**

1. Tambahkan nilai enum `TAMBAH_TITIK_MANUAL`, `GESER_TITIK`, `HAPUS_TITIK`, `SCAN_ULANG` lewat migrasi Prisma yang aman (penambahan nilai enum tidak boleh menghapus data lama).
2. Kirim event dari `components/ar/ArStudio.tsx` melalui antrean log yang sudah ada (`lib/antrian-log.ts`). Isi `data` hanya berupa angka atau enum (misalnya `{"sumber":"auto"}` atau `{"sumber":"manual"}` untuk titik yang dihapus atau digeser). Jangan mengirim foto, koordinat wajah, atau data yang dapat mengidentifikasi orang.
3. Tambahkan kolom CSV hitungan per jenis event dalam jendela penelitian (`jumlah_hapus_titik`, `jumlah_geser_titik`, `jumlah_tambah_titik_manual`, `jumlah_scan_ulang`). Selaraskan dengan SIK-25.
4. Perbarui skema validasi zod untuk event di rute `app/api/ar/sesi`.

**Diterima jika.** Menambah, menggeser, menghapus titik, dan menekan Scan Ulang menghasilkan event yang masuk ke `event_ar`, klien lama (tanpa tipe baru) tetap diterima, dan CSV menghitungnya dengan benar.

---

## SIK-28 · Perbarui teks persetujuan dan panduan agar sesuai penelitian

**Prioritas** P2 · **Dependensi** SIK-22, SIK-25

**Latar belakang.** Peserta penelitian berhak mengetahui apa yang dicatat. Redaksi persetujuan di SIK-05 masih menunggu pengesahan. Teks harus mencerminkan perilaku yang sebenarnya.

**Yang dikerjakan.** Periksa dan, bila perlu, ubah teks pada `app/(peserta)/persetujuan/PersetujuanClient.tsx`, Panduan, dan Tentang agar menyatakan dengan jelas dan sederhana:

- Video wajah diproses di ponsel dan tidak dikirim ke server. Foto hasil AR hanya tersimpan di ponsel peserta.
- Server mencatat lama pemakaian, jumlah sesi, jumlah foto (angka), jenis perangkat secara ringkas, dan jenis tindakan di Studio AR (misalnya ganti sikatri atau ambil foto).
- Data penelitian memakai kode peserta tanpa nama.
- Peserta boleh mengundurkan diri tanpa memengaruhi penilaian pelatihan. Kontak permintaan penghapusan tetap sesuai pengaturan yang ada.
- Modul dan Studio AR terbuka setelah angket dan pretest selesai.

Naikkan nomor versi persetujuan bila redaksi berubah, agar riwayat versi (SIK-05) tetap benar. Jangan menambahkan klaim yang tidak sesuai dengan kode.

**Diterima jika.** Setiap kalimat teks persetujuan dapat ditelusuri ke perilaku kode, dan versi persetujuan baru mewajibkan peserta aktif menyetujui ulang sesuai mekanisme yang sudah ada.

---

## SIK-29 · Penukaran urutan Form A dan Form B per peserta (butuh keputusan pemilik)

**Prioritas** P3 · **Dependensi** SIK-19

**Latar belakang.** Pada desain saat ini Form A selalu pretest dan Form B selalu posttest, sehingga perbedaan tingkat kesukaran form tidak dapat dipisahkan dari perubahan akibat pelatihan. Penukaran (separuh peserta A lalu B, separuh B lalu A) akan melemahkan masalah itu. Ini hanya dikerjakan bila pemilik menyetujui. Bila tidak, tutup tiket ini tanpa perubahan.

**Yang dikerjakan jika disetujui.**

1. Pada `instrumen_tes_angkatan` tidak ada dukungan dua form untuk satu jenis tes. Rancang cara termudah dan paling aman, misalnya menyimpan dua bank (A dan B) dan memilih bank menurut kode peserta atau urutan pendaftaran (ganjil atau genap), dengan pilihan tersimpan pada peserta.
2. `status_tes` harus mencatat form yang dikerjakan (`form: "A" | "B"`) dan CSV memuat kolom `form_pretest` dan `form_posttest`.
3. Skor tidak berubah (20 soal, 5 poin, 0 sampai 100).

**Diterima jika.** Peserta dengan pengaturan "ganjil" mengerjakan Form A di pretest dan Form B di posttest, peserta "genap" kebalikannya, dan CSV mencatat form yang dikerjakan.

---

## 2. Urutan pengerjaan yang disarankan

1. SIK-21, SIK-19, SIK-20, SIK-23 (bisa paralel, tidak saling bergantung).
2. SIK-22 (setelah SIK-20).
3. SIK-24 dan SIK-25 (setelah soal dan angket baru siap), SIK-26.
4. SIK-27, SIK-28.
5. SIK-29 hanya bila diputuskan.

Angket dan soal harus sudah dipublikasikan sebelum angkatan uji coba dibuka. Angket dan soal yang sudah dipakai peserta tidak boleh diubah.

## 3. Di luar lingkup (jangan dikerjakan)

- Membuat angket persepsi dan efikasi akhir di aplikasi (keduanya memakai Google Form).
- Rubrik unjuk kerja 13 aspek dan penilaian dua penilai di aplikasi.
- Mengubah teks soal dan angket selain yang tertulis di tiket ini. Hasil validasi ahli dikerjakan sebagai tiket baru.
- Mengubah rumus skor tes (nilai = benar ÷ total × 100).
- Penyimpanan foto atau video wajah di server.

## 4. Definition of done untuk setiap tiket

- Typecheck, lint, dan semua uji yang ada lulus. Uji baru yang diminta tiket ditambahkan dan lulus.
- Tidak ada perubahan pada data angkatan yang sudah memiliki hasil, kecuali yang diminta eksplisit (SIK-23 butir 2).
- Dokumen di `docs/` yang terkait diperbarui.
- Deskripsi permintaan penggabungan menyebut tiket, apa yang berubah, bagaimana diuji, dan semua pertanyaan terbuka untuk pemilik.

---

## Lampiran A. Bank soal lengkap (salin ke `prisma/seed.ts`, lihat SIK-19)

Draf ini akan divalidasi dua ahli kecantikan. Soal nomor k di Form A berpasangan dengan soal nomor k di Form B. Posisi kunci disebar lima soal per indeks 0 sampai 3 pada setiap form.

```ts
/**
 * Bank soal tes pengetahuan Sikatri AR Lab: 20 soal Form A (pretest) dan 20 soal Form B (posttest).
 *
 * Cara memakai (untuk pengembang):
 * 1. Di prisma/seed.ts, ganti isi const SOAL_PRETEST (sekarang 8 soal) dengan SOAL_PRETEST di bawah,
 *    dan SOAL_POSTTEST dengan SOAL_POSTTEST di bawah. Format sama dengan SoalPilihanGanda di lib/konten-types.ts.
 * 2. Data demo di seed.ts yang memakai preSalahIds / postSalahIds ("pre-1" sampai "pre-8", "post-1" sampai "post-8")
 *    tetap valid, tetapi daftar 8 soal lama tidak lagi sama. Periksa ulang atau perbarui data demo itu.
 * 3. Soal nomor k di Form A berpasangan dengan soal nomor k di Form B (kompetensi, indikator, tingkat kognitif sama).
 * 4. Posisi kunci sengaja disebar: lima soal untuk masing-masing indeks 0, 1, 2, 3 pada setiap form. Jangan diacak ulang
 *    tanpa memeriksa pasangan dan penyebaran kunci.
 * 5. Skor: satu soal benar 5 poin (20 x 5 = 100). Jawaban salah atau kosong bernilai 0. Pastikan perhitungan skor
 *    di aplikasi tidak memakai jumlah soal tetap (sebelumnya 8).
 * 6. Soal ini DRAF untuk validasi dua ahli kecantikan. Jangan dipakai pada peserta penelitian sebelum divalidasi dan diujicobakan.
 */
import type { SoalPilihanGanda } from "../lib/konten-types";

// FORM A (PRETEST)

export const SOAL_PRETEST: SoalPilihanGanda[] = [
  {
    id: "pre-1",
    pertanyaan:
      "Noda merah meradang pada pipi dan dagu klien termasuk kelainan kulit yang disebut...",
    opsi: [
      "Flek hiperpigmentasi kecokelatan",
      "Bayangan smile line di sisi hidung",
      "Jerawat kemerahan (eritema)",
      "Dark circle di kelopak bawah",
    ],
    kunciIndex: 2,
    pembahasan:
      "Noda merah meradang adalah jerawat kemerahan dan membutuhkan penetral warna hijau.",
    kompetensi: "Analisis Kulit & Primer",
  },
  {
    id: "pre-2",
    pertanyaan:
      "Urutan persiapan yang benar sebelum korektor warna dipakai adalah...",
    opsi: [
      "Identifikasi kelainan kulit, pembersihan, pelembap, lalu primer tipis",
      "Primer tipis, pembersihan wajah, identifikasi kelainan kulit, lalu pelembap",
      "Pelembap, foundation, identifikasi kelainan kulit, lalu primer tipis",
      "Pembersihan wajah, shading, pelembap, lalu bedak tabur",
    ],
    kunciIndex: 0,
    pembahasan:
      "Tahap 0 (identifikasi dan pembersihan) dan Tahap 1 (primer tipis) menyiapkan permukaan kulit agar korektor menempel optimal.",
    kompetensi: "Analisis Kulit & Primer",
  },
  {
    id: "pre-3",
    pertanyaan:
      "Klien memiliki jerawat meradang di kedua pipi. Cara membersihkan wajah yang tepat adalah...",
    opsi: [
      "Toner beralkohol tinggi yang diusapkan berulang pada jerawat",
      "Scrub berbutir kasar agar jerawat cepat terangkat dan mengering",
      "Sabun batang pekat dengan air hangat dan gosokan kuat",
      "Micellar water lembut dan kapas bersih, satu kali usap per sisi",
    ],
    kunciIndex: 3,
    pembahasan:
      "Produk beralkohol tinggi dan gosokan kuat dapat mengelupas kulit yang meradang. Micellar water lembut dengan satu kali usap lebih aman.",
    kompetensi: "Analisis Kulit & Primer",
  },
  {
    id: "pre-4",
    pertanyaan:
      "Kartu analisis klien mencatat tiga titik merah meradang di pipi kanan, bayangan gelap di bawah mata, dan lipatan di sisi hidung. Kelainan yang perlu ditetralkan dengan korektor hijau adalah...",
    opsi: [
      "Bayangan gelap di bawah mata klien",
      "Tiga titik merah meradang di pipi kanan",
      "Lipatan di sisi hidung kanan",
      "Bayangan gelap bawah mata dan lipatan sisi hidung sekaligus",
    ],
    kunciIndex: 1,
    pembahasan:
      "Hijau berseberangan dengan merah pada roda warna, sehingga hanya noda kemerahan yang memakai korektor hijau.",
    kompetensi: "Analisis Kulit & Primer",
  },
  {
    id: "pre-5",
    pertanyaan:
      "Pada roda warna komplementer, dua warna yang saling berseberangan akan...",
    opsi: [
      "Saling menetralkan sehingga noda warna tampak netral",
      "Saling menebalkan sehingga warna noda makin pekat",
      "Bercampur menjadi satu warna yang lebih terang",
      "Tidak saling memengaruhi sama sekali pada kulit",
    ],
    kunciIndex: 0,
    pembahasan:
      "Warna yang berseberangan pada roda warna saling menetralkan. Prinsip inilah yang dipakai pada korektor.",
    kompetensi: "Color Corrector",
  },
  {
    id: "pre-6",
    pertanyaan:
      "Klien memiliki tiga jerawat meradang di pipi. Korektor dan cara pemakaian yang tepat adalah...",
    opsi: [
      "Korektor hijau tebal yang dioleskan merata ke seluruh pipi",
      "Korektor oranye yang ditotolkan tipis tepat di atas tiap jerawat",
      "Korektor hijau yang ditotolkan tipis tepat di atas tiap jerawat",
      "Korektor ungu yang dioleskan merata ke seluruh area pipi",
    ],
    kunciIndex: 2,
    pembahasan:
      "Korektor hijau hanya ditotolkan tipis di atas titik jerawat atau area kemerahan, bukan ke seluruh pipi.",
    kompetensi: "Color Corrector",
  },
  {
    id: "pre-7",
    pertanyaan:
      "Klien berkulit sensitif akan bekerja di luar ruangan seharian. Sifat kosmetik kamuflase yang harus dipilih adalah...",
    opsi: [
      "Berpartikel kilau tinggi dan beraroma kuat",
      "Tahan air (waterproof) dan hipoalergi",
      "Tahan air tetapi beralkohol tinggi dan beraroma kuat",
      "Sangat ringan dan transparan tanpa daya tahan",
    ],
    kunciIndex: 1,
    pembahasan:
      "SKKNI menetapkan kosmetik kamuflase yang dipilih bersifat waterproof dan hipoalergi sebagai aspek kritis.",
    kompetensi: "Color Corrector",
  },
  {
    id: "pre-8",
    pertanyaan:
      "Setelah foundation diratakan, area jerawat tampak kehijauan. Penyebab paling mungkin dan perbaikannya adalah...",
    opsi: [
      "Foundation terlalu terang, sehingga perlu bedak tabur tebal di area itu",
      "Korektor hijau terlalu tipis, sehingga perlu lapisan hijau tambahan",
      "Primer terlalu tipis, sehingga primer diulang di atas foundation",
      "Korektor hijau terlalu tebal, sehingga ditepuk tipis dan dibaurkan tepinya",
    ],
    kunciIndex: 3,
    pembahasan:
      "Korektor yang terlalu tebal tetap tampak hijau di bawah foundation. Lapisan harus tipis dengan tepi dibaurkan.",
    kompetensi: "Color Corrector",
  },
  {
    id: "pre-9",
    pertanyaan:
      "Fungsi foundation pada Tahap 3 rias wajah sikatri adalah...",
    opsi: [
      "Menggantikan fungsi korektor warna sepenuhnya pada kelainan kulit",
      "Menyatukan warna kulit seluruh wajah agar kelainan tersamar merata",
      "Membentuk bayangan kontur alami pada garis rahang dan pipi",
      "Menggantikan primer sebagai lapisan dasar yang menghaluskan pori",
    ],
    kunciIndex: 1,
    pembahasan:
      "Setelah warna kelainan dinetralkan, foundation menyatukan warna kulit seluruh wajah.",
    kompetensi: "Teknik Foundation",
  },
  {
    id: "pre-10",
    pertanyaan:
      "Shade foundation yang tepat untuk klien adalah yang...",
    opsi: [
      "Menyatu dengan warna garis rahang dan leher",
      "Dua tingkat lebih terang dari leher agar wajah tampak cerah",
      "Sama dengan warna korektor yang dipakai di wajah",
      "Serasi dengan warna busana yang dipakai klien",
    ],
    kunciIndex: 0,
    pembahasan:
      "Shade dipilih agar menyatu dengan garis rahang dan leher sehingga wajah tidak tampak belang.",
    kompetensi: "Teknik Foundation",
  },
  {
    id: "pre-11",
    pertanyaan:
      "Agar lapisan korektor tidak tergeser saat foundation diratakan, teknik yang tepat adalah...",
    opsi: [
      "Menggosok spons searah dengan tekanan kuat ke seluruh wajah",
      "Menyeret kuas datar dari dahi ke dagu berulang kali",
      "Mengoles memakai jari kering secara berulang tanpa spons",
      "Menepuk vertikal (tap atau stippling) memakai spons lembap",
    ],
    kunciIndex: 3,
    pembahasan:
      "Teknik tepuk menjaga lapisan korektor tetap di tempatnya, sedangkan menggosok atau menyeret menghapusnya.",
    kompetensi: "Teknik Foundation",
  },
  {
    id: "pre-12",
    pertanyaan:
      "Setelah foundation diratakan, wajah klien tampak dua tingkat lebih terang daripada leher. Penyebab dan perbaikan yang tepat adalah...",
    opsi: [
      "Korektor hijau kurang di rahang, sehingga korektor hijau ditambah di rahang",
      "Bedak tabur kurang, sehingga wajah ditimpa bedak tebal berulang",
      "Shade terlalu terang, sehingga diganti atau dibaurkan ke rahang dan leher",
      "Primer terlalu tipis, sehingga primer diulang di seluruh wajah",
    ],
    kunciIndex: 2,
    pembahasan:
      "Wajah yang lebih terang daripada leher menandakan shade tidak menyatu. Shade diganti atau dibaurkan ke rahang dan leher.",
    kompetensi: "Teknik Foundation",
  },
  {
    id: "pre-13",
    pertanyaan:
      "Fungsi shading pada rias wajah sikatri adalah...",
    opsi: [
      "Menyamarkan kemerahan pada jerawat aktif di pipi dan dagu",
      "Mengunci riasan krim agar tahan lama sepanjang hari",
      "Mengembalikan bayangan alami agar wajah kembali berdimensi",
      "Mencerahkan area bawah mata dengan warna yang lebih terang",
    ],
    kunciIndex: 2,
    pembahasan:
      "Setelah foundation, wajah cenderung tampak datar. Shading mengembalikan bayangan dimensi alami.",
    kompetensi: "Pemetaan Shading",
  },
  {
    id: "pre-14",
    pertanyaan:
      "Zona shading yang tepat pada wajah adalah...",
    opsi: [
      "Tengah dahi, puncak hidung, segitiga bawah mata, dan ujung dagu",
      "Pinggir dahi, sisi hidung, cekungan pipi, dan garis rahang",
      "Kelopak mata atas, tengah dagu, dan sudut bibir",
      "Seluruh permukaan pipi, dahi, dan leher secara merata",
    ],
    kunciIndex: 1,
    pembahasan:
      "Keempat zona itu menciptakan bayangan alami yang menegaskan struktur wajah.",
    kompetensi: "Pemetaan Shading",
  },
  {
    id: "pre-15",
    pertanyaan:
      "Warna shading yang tepat untuk bayangan alami adalah...",
    opsi: [
      "Cokelat keabuan lembut, sekitar dua tingkat lebih gelap dari kulit",
      "Cokelat kemerahan hangat yang pekat, sekitar tiga tingkat lebih gelap",
      "Hitam pekat, sekitar satu tingkat lebih gelap dari warna kulit",
      "Putih mutiara, sekitar dua tingkat lebih terang dari warna kulit",
    ],
    kunciIndex: 0,
    pembahasan:
      "Shading memakai cokelat keabuan lembut sekitar dua tingkat lebih gelap dari kulit.",
    kompetensi: "Pemetaan Shading",
  },
  {
    id: "pre-16",
    pertanyaan:
      "Setelah shading, garis rahang klien tampak seperti dicoret tegas. Penyebab dan perbaikan yang tepat adalah...",
    opsi: [
      "Shading terlalu terang, sehingga ditambah highlight tebal di rahang",
      "Foundation terlalu tipis, sehingga foundation diulang di rahang",
      "Bedak kurang, sehingga ditambah bedak padat tebal di rahang",
      "Tepi shading belum dibaurkan, sehingga dibaurkan sampai halus",
    ],
    kunciIndex: 3,
    pembahasan:
      "Tepi shading harus dibaurkan sampai tanpa garis tajam (seamless blending).",
    kompetensi: "Pemetaan Shading",
  },
  {
    id: "pre-17",
    pertanyaan:
      "Fungsi highlight pada rias wajah sikatri adalah...",
    opsi: [
      "Menutup bekas jerawat bertekstur secara permanen di pipi",
      "Mengangkat tengah wajah agar segar dan seimbang dengan shading",
      "Mengunci riasan krim agar tahan lama sepanjang hari",
      "Menetralkan noda kemerahan pada jerawat dengan cahaya",
    ],
    kunciIndex: 1,
    pembahasan:
      "Highlight memberi titik cahaya agar wajah segar dan seimbang dengan shading.",
    kompetensi: "Highlight & Bedak",
  },
  {
    id: "pre-18",
    pertanyaan:
      "Titik highlight utama pada wajah adalah...",
    opsi: [
      "Pinggir dahi, sisi batang hidung, dan garis rahang",
      "Kelopak mata atas, tengah dagu, dan sudut bibir",
      "Tengah dahi, tulang hidung, dan segitiga bawah mata",
      "Seluruh pipi dari pelipis sampai garis rahang",
    ],
    kunciIndex: 2,
    pembahasan:
      "Tiga titik cahaya utama adalah tengah dahi, tulang hidung, dan bawah mata. Pinggir dahi dan rahang adalah zona shading.",
    kompetensi: "Highlight & Bedak",
  },
  {
    id: "pre-19",
    pertanyaan:
      "Cara mengaplikasikan bedak tabur matte agar highlight tetap segar adalah...",
    opsi: [
      "Menekan lembut bedak tipis, tanpa menumpuk di area highlight dan garis senyum",
      "Menyapukan bedak tebal ke seluruh wajah termasuk puncak hidung dan bawah mata",
      "Menggosok puff kering dengan kuat di area bawah mata dan hidung",
      "Memercikkan air lalu menaburkan bedak berulang di seluruh wajah",
    ],
    kunciIndex: 0,
    pembahasan:
      "Bedak ditekan lembut dan tipis, dengan menghindari penumpukan di area highlight dan smile line.",
    kompetensi: "Highlight & Bedak",
  },
  {
    id: "pre-20",
    pertanyaan:
      "Setelah riasan dikunci, area bawah mata dan smile line tampak pecah. Klien tadi diberi bedak tabur tebal berulang di area itu. Perbaikan yang tepat adalah...",
    opsi: [
      "Menambah bedak tabur tebal supaya garis halus tertutup rata",
      "Menambah korektor tebal di atas bedak yang sudah menumpuk",
      "Menggosok area itu dengan spons kering sampai bedak merata",
      "Mengurangi bedak dengan puff bersih lalu menekan bedak tipis",
    ],
    kunciIndex: 3,
    pembahasan:
      "Bedak yang menumpuk di garis halus menyebabkan creasing. Kelebihan bedak dikurangi dan dilanjutkan dengan lapisan tipis.",
    kompetensi: "Highlight & Bedak",
  },
];

// FORM B (POSTTEST)

export const SOAL_POSTTEST: SoalPilihanGanda[] = [
  {
    id: "post-1",
    pertanyaan:
      "Bayangan gelap kebiruan di bawah mata klien termasuk kelainan kulit yang disebut...",
    opsi: [
      "Jerawat kemerahan aktif",
      "Bekas jerawat bertekstur",
      "Flek hiperpigmentasi pada tulang pipi",
      "Dark circle (lingkar hitam)",
    ],
    kunciIndex: 3,
    pembahasan:
      "Bayangan gelap kebiruan di bawah mata adalah dark circle dan dinetralkan dengan korektor peach atau oranye.",
    kompetensi: "Analisis Kulit & Primer",
  },
  {
    id: "post-2",
    pertanyaan:
      "Wajah klien baru selesai dibersihkan dan pelembap baru dioleskan. Hal yang harus dilakukan sebelum primer adalah...",
    opsi: [
      "Langsung mengoleskan korektor hijau",
      "Menunggu 2 sampai 3 menit sampai pelembap meresap",
      "Menaburkan bedak tabur tebal di seluruh wajah",
      "Menambah lapisan pelembap kedua sampai terasa lengket",
    ],
    kunciIndex: 1,
    pembahasan:
      "Pelembap perlu 2 sampai 3 menit untuk meresap sebelum masuk ke Tahap 1 primer.",
    kompetensi: "Analisis Kulit & Primer",
  },
  {
    id: "post-3",
    pertanyaan:
      "Klien berkulit berminyak dan masih ada sisa sebum di zona T. Langkah persiapan yang tepat adalah...",
    opsi: [
      "Membersihkan dengan micellar water lembut, lalu pelembap tipis",
      "Melewati pembersihan agar sebum menjadi lapisan dasar korektor yang kuat",
      "Memakai pelembap krim tebal di seluruh wajah termasuk area zona T",
      "Menutup minyak hanya dengan bedak tabur tebal berulang kali",
    ],
    kunciIndex: 0,
    pembahasan:
      "Sisa sebum membuat korektor dan foundation mudah bergeser, sehingga wajah dibersihkan dahulu lalu dilembapkan tipis.",
    kompetensi: "Analisis Kulit & Primer",
  },
  {
    id: "post-4",
    pertanyaan:
      "Kartu analisis klien mencatat bercak kecokelatan di tulang pipi atas, titik merah di dagu, dan lipatan sisi hidung. Kelainan yang perlu ditetralkan dengan korektor oranye atau peach adalah...",
    opsi: [
      "Titik merah di dagu bagian kiri",
      "Lipatan di sisi hidung kanan",
      "Bercak kecokelatan di tulang pipi atas",
      "Titik merah di dagu dan lipatan sisi hidung sekaligus",
    ],
    kunciIndex: 2,
    pembahasan:
      "Flek kecokelatan dinetralkan dengan korektor oranye atau peach, sedangkan noda merah memakai hijau.",
    kompetensi: "Analisis Kulit & Primer",
  },
  {
    id: "post-5",
    pertanyaan:
      "Korektor hijau efektif meredam kemerahan jerawat karena hijau...",
    opsi: [
      "Berada bersebelahan dengan merah pada roda warna",
      "Memiliki warna yang sama dengan warna kulit asli klien",
      "Lebih terang daripada merah pada roda warna",
      "Berada tepat berseberangan dengan merah di roda warna",
    ],
    kunciIndex: 3,
    pembahasan:
      "Hijau berseberangan dengan merah sehingga menetralkan kemerahan.",
    kompetensi: "Color Corrector",
  },
  {
    id: "post-6",
    pertanyaan:
      "Klien berkulit sawo matang memiliki dark circle. Korektor dan cara pemakaian yang tepat adalah...",
    opsi: [
      "Korektor hijau lembut, dioleskan tipis seperti bulan sabit di bawah mata",
      "Korektor oranye lembut, dioleskan tipis seperti bulan sabit di bawah mata",
      "Foundation tiga tingkat lebih terang yang dioleskan tebal di bawah mata",
      "Bedak tabur putih tebal yang ditumpuk berulang di bawah mata",
    ],
    kunciIndex: 1,
    pembahasan:
      "Korektor oranye hangat dipakai untuk kulit sawo matang dan dioleskan tipis mengikuti cekungan dark circle.",
    kompetensi: "Color Corrector",
  },
  {
    id: "post-7",
    pertanyaan:
      "Klien mudah berkeringat dan kulitnya mudah iritasi. Kosmetik kamuflase yang paling sesuai adalah produk yang berlabel...",
    opsi: [
      "Tahan air (waterproof) dan hipoalergi",
      "Berparfum kuat dengan pewangi tambahan",
      "Berkilau tinggi dengan partikel shimmer",
      "Tanpa keterangan bahan pada kemasan",
    ],
    kunciIndex: 0,
    pembahasan:
      "Kosmetik kamuflase harus waterproof dan hipoalergi sesuai SKKNI.",
    kompetensi: "Color Corrector",
  },
  {
    id: "post-8",
    pertanyaan:
      "Korektor oranye di bawah mata tampak kejinggaan dan menumpuk di garis halus setelah foundation diratakan. Penyebab paling mungkin dan perbaikannya adalah...",
    opsi: [
      "Foundation terlalu terang untuk leher, sehingga shade diganti",
      "Primer diaplikasikan setelah foundation, sehingga primer diulang lagi",
      "Korektor terlalu tebal, sehingga ditepuk tipis dan dibaurkan tepinya",
      "Bedak tabur belum diaplikasikan, sehingga bedak ditumpuk tebal",
    ],
    kunciIndex: 2,
    pembahasan:
      "Korektor tebal menumpuk di garis halus dan tampak kejinggaan. Lapisan perlu ditipiskan dan tepinya dibaurkan.",
    kompetensi: "Color Corrector",
  },
  {
    id: "post-9",
    pertanyaan:
      "Foundation dipakai setelah korektor, bukan sebelumnya, karena...",
    opsi: [
      "Korektor lebih dulu menetralkan noda, lalu foundation menyatukan warna",
      "Foundation harus dibuat lebih gelap daripada korektor yang dipakai",
      "Korektor hanya dapat bekerja jika berada di atas foundation",
      "Foundation membuat korektor tidak perlu lagi dibaurkan pada tepinya",
    ],
    kunciIndex: 0,
    pembahasan:
      "Urutannya korektor lebih dulu menetralkan noda, lalu foundation menyatukan warna kulit.",
    kompetensi: "Teknik Foundation",
  },
  {
    id: "post-10",
    pertanyaan:
      "Tempat menguji shade foundation pada klien yang paling tepat adalah...",
    opsi: [
      "Punggung tangan milik penata rias yang bekerja",
      "Kelopak mata klien yang tipis",
      "Area jerawat yang sedang meradang",
      "Garis rahang yang berbatasan dengan leher",
    ],
    kunciIndex: 3,
    pembahasan:
      "Garis rahang dan leher menunjukkan apakah shade menyatu tanpa batas yang terlihat.",
    kompetensi: "Teknik Foundation",
  },
  {
    id: "post-11",
    pertanyaan:
      "Peserta meratakan foundation dengan menggosok spons dan korektor hijau ikut terhapus. Teknik yang seharusnya dipakai adalah...",
    opsi: [
      "Menggosok lebih kuat dengan spons kering di seluruh wajah klien",
      "Menyapu dengan kuas kabuki bolak-balik berulang kali",
      "Menepuk vertikal (tap atau stippling) memakai spons lembap",
      "Mengoles lebih banyak foundation sampai lapisan tebal",
    ],
    kunciIndex: 2,
    pembahasan:
      "Teknik tepuk menyatukan warna tanpa menggeser lapisan korektor.",
    kompetensi: "Teknik Foundation",
  },
  {
    id: "post-12",
    pertanyaan:
      "Setelah foundation diratakan, garis batas foundation tampak tegas di rahang. Perbaikan yang tepat adalah...",
    opsi: [
      "Menambah shading gelap di rahang untuk menutup batas",
      "Membaurkan foundation tipis ke arah garis rahang dan leher",
      "Menambah highlight tebal di sepanjang garis rahang klien",
      "Menghapus seluruh foundation lalu mengulang dari awal",
    ],
    kunciIndex: 1,
    pembahasan:
      "Foundation dibaurkan tipis ke arah rahang dan leher agar tidak belang.",
    kompetensi: "Teknik Foundation",
  },
  {
    id: "post-13",
    pertanyaan:
      "Setelah foundation, wajah tampak datar karena...",
    opsi: [
      "Korektor hijau menghapus struktur tulang wajah klien secara permanen",
      "Foundation menyamakan warna sehingga bayangan alami wajah ikut tertutup",
      "Primer membuat kulit menjadi lebih tebal dan tampak datar",
      "Bedak tabur membuat wajah menjadi lebih tinggi dan rata",
    ],
    kunciIndex: 1,
    pembahasan:
      "Foundation menyamakan warna kulit sehingga bayangan alami hilang. Shading mengembalikannya.",
    kompetensi: "Pemetaan Shading",
  },
  {
    id: "post-14",
    pertanyaan:
      "Untuk mempertegas struktur hidung, shading diaplikasikan pada...",
    opsi: [
      "Sisi kanan dan kiri batang hidung secara tipis dan sejajar",
      "Puncak tulang hidung sampai ujung hidung secara tebal dan lebar",
      "Bagian bawah hidung sampai ke garis bibir atas",
      "Ujung hidung saja dengan lapisan yang cukup tebal",
    ],
    kunciIndex: 0,
    pembahasan:
      "Shading hidung ditempatkan di sisi kanan dan kiri batang hidung. Puncak hidung adalah area highlight.",
    kompetensi: "Pemetaan Shading",
  },
  {
    id: "post-15",
    pertanyaan:
      "Rona shading yang disarankan untuk bayangan alami adalah...",
    opsi: [
      "Cokelat berdasar kemerahan hangat yang agak pekat",
      "Cokelat berdasar oranye terang",
      "Merah muda berdasar hangat pekat",
      "Cokelat berdasar netral-dingin (taupe)",
    ],
    kunciIndex: 3,
    pembahasan:
      "Shading memakai cokelat berdasar netral-dingin. Cokelat kemerahan atau oranye perlu dihindari.",
    kompetensi: "Pemetaan Shading",
  },
  {
    id: "post-16",
    pertanyaan:
      "Shading di pipi kanan tampak jauh lebih gelap dan tegas dibanding pipi kiri. Perbaikan yang tepat adalah...",
    opsi: [
      "Menambah highlight tebal di pipi kanan agar terlihat seimbang",
      "Menutup pipi kanan dengan bedak tabur tebal berulang kali sampai rata",
      "Mengurangi dan membaurkan shading pipi kanan sampai sama dengan kiri",
      "Menghapus seluruh shading dan tidak mengulangnya sama sekali",
    ],
    kunciIndex: 2,
    pembahasan:
      "Keseimbangan kiri dan kanan dicapai dengan mengurangi dan membaurkan sisi yang terlalu pekat.",
    kompetensi: "Pemetaan Shading",
  },
  {
    id: "post-17",
    pertanyaan:
      "Highlight memakai warna yang...",
    opsi: [
      "Satu sampai dua tingkat lebih terang dari warna kulit",
      "Dua tingkat lebih gelap dari warna kulit klien yang dirias",
      "Hijau lembut yang berfungsi menetralkan kemerahan",
      "Ungu pastel yang berfungsi menetralkan kekuningan",
    ],
    kunciIndex: 0,
    pembahasan:
      "Highlight memakai concealer atau highlighter satu sampai dua tingkat lebih terang.",
    kompetensi: "Highlight & Bedak",
  },
  {
    id: "post-18",
    pertanyaan:
      "Klien memiliki bekas jerawat bertekstur di pipi. Penempatan highlighter berkilau yang tepat adalah...",
    opsi: [
      "Mengoleskan shimmer tebal di atas bekas jerawat agar pori dan bopeng tersamar",
      "Tidak memakai shimmer di bekas jerawat, tetapi di dahi, hidung, dan bawah mata",
      "Memakai shimmer merata di seluruh pipi dan area bekas jerawat",
      "Menaruh shimmer sepanjang garis rahang sampai ke leher",
    ],
    kunciIndex: 1,
    pembahasan:
      "Shimmer di atas bekas jerawat bertekstur justru menonjolkan tekstur dan pori.",
    kompetensi: "Highlight & Bedak",
  },
  {
    id: "post-19",
    pertanyaan:
      "Teknik yang tepat untuk mengunci riasan dengan bedak tabur matte adalah...",
    opsi: [
      "Menyapu cepat bolak-balik dengan kuas kasar",
      "Menyemprotkan bedak dari jarak dekat",
      "Mengusap dengan tisu kering",
      "Press and roll dengan puff bersih",
    ],
    kunciIndex: 3,
    pembahasan:
      "Bedak dikunci dengan teknik tekan lembut (press and roll) memakai puff bersih.",
    kompetensi: "Highlight & Bedak",
  },
  {
    id: "post-20",
    pertanyaan:
      "Setelah bedak, riasan klien tampak cakey dan highlight tampak redup. Penyebab dan perbaikannya adalah...",
    opsi: [
      "Highlight terlalu terang, sehingga ditutup lagi dengan bedak tebal di dahi",
      "Foundation terlalu tipis, sehingga foundation diulang tebal di atas bedak",
      "Bedak menumpuk di highlight, sehingga kelebihannya diangkat dengan puff bersih",
      "Shading terlalu pekat, sehingga seluruh shading dihapus dari wajah klien",
    ],
    kunciIndex: 2,
    pembahasan:
      "Bedak yang menumpuk meredam kilau highlight dan membuat riasan cakey.",
    kompetensi: "Highlight & Bedak",
  },
];

```
