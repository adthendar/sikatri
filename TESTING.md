# Pengujian Sikatri AR Lab

## Verifikasi kesiapan database pada Docker

Pada image standalone, halaman Masuk merespons HTTP 200 saat database uji masih memakai skema awal. Endpoint /api/kesehatan mengembalikan HTTP 503 dan Docker menandai kontainer unhealthy. Setelah skrip pembaruan skema dan SQL aturan akses diterapkan bersama, endpoint mengembalikan HTTP 200 dan kontainer yang sama berubah menjadi healthy. Pemeriksaan juga lulus saat port internal diubah ke 3030. Endpoint memakai respons tanpa cache.

## Verifikasi serah terima Docker

Docker Compose memvalidasi konfigurasi dan membangun image Next.js standalone. Kontainer produksi berjalan sebagai pengguna `nextjs` dan health check berhasil pada halaman Masuk. Lingkungan uji membuka aplikasi di loopback dengan PostgreSQL 16 dan layanan Auth tiruan. ESLint, TypeScript, 13 uji unit dan 21 skenario Playwright lulus. Playwright selesai dalam 3,1 menit. Data uji terpisah dari data kelas. Konfigurasi VPS memakai proyek Supabase milik pemilik dan port loopback untuk reverse proxy HTTPS.

## Verifikasi paket terbaru

Build Docker standalone `sikatri-susulan-check:local` (ID `sha256:c03a35594b86e42dca62deaaf8209dbc43af52d60e9701c740e9665860c68cea`) menghasilkan 36 halaman dan menyajikan manifest sebagai berkas statis. Build memeriksa ESLint dan TypeScript. Edge menjalankan 21 skenario Playwright dalam 1,9 menit dengan Auth tiruan. Skenario pelacakan MediaPipe memakai foto contoh sebagai input kamera. Skenario lain memakai stream sintetis.

| Pemeriksaan | Hasil |
|---|---|
| Uji unit | 13 dari 13 lulus, mencakup penilaian, progres per akun dan renderer AR |
| Integrasi PostgreSQL 16 | 9 dari 9 lulus, mencakup seed, editor, instrumen, penugasan, koreksi, penilaian praktik, persetujuan dan progres |
| Audit SQL demo lama | Kelas berlabel demo, kelas dengan nama sama, pola seed lengkap, pola sebagian, dan campuran kode dikenali. Data contoh tetap berisi 1 angkatan demo dan 20 peserta |
| Playwright | 21 dari 21 lulus, termasuk pemasangan PWA, latihan Korektor, tambah siswa susulan, pretest offline, rubrik, rekap, CSV, dan penghapusan log |

Perintah uji unit dan integrasi ada di bawah prosedur penyiapan angkatan uji. Build ulang setelah perbaikan cache sasaran lulus dua uji unit cakupan peserta dan seluruh skenario browser. Audit npm melaporkan empat paket berstatus high pada rantai Prisma CLI. Keempat paket tersebut tidak terpasang pada image standalone dari pemeriksaan paket sebelumnya. Image memuat Prisma Client untuk akses database. Verifikasi kamera HP, pengesahan instruktur dan penerimaan di URL rilis dicatat setelah pilot dan uji rilis.

## Verifikasi nomor siswa susulan pada kelas lama

Kelas fiktif memiliki akun tertua tanpa nomor, lalu dua kode dengan akhiran 01 dan 05. Kode dengan awalan sama dan akhiran 12 terpakai di kelas lain. Build lama membuat kode baru dengan awalan bawaan. Build baru melewati kode arsip dan memakai awalan bernomor yang paling awal dalam kelas sasaran. Hasil uji menghasilkan kode berakhiran 13 dan 14. Pemeriksaan PostgreSQL mencocokkan kelas kedua akun baru serta memastikan kode lama tetap ada dan peserta baru belum memiliki persetujuan atau hasil tes.

## Verifikasi perubahan versi persetujuan

Dua server lokal memakai image standalone yang sama, satu PostgreSQL uji, dan konfigurasi persetujuan berbeda. Akun fiktif menyetujui versi pertama, kemudian membuka Beranda pada server versi kedua menggunakan sesi lama. Middleware mengarahkan kembali ke halaman persetujuan. Halaman menampilkan versi, masa simpan dan kontak dari konfigurasi server kedua. API menolak progres dengan status 403 dan menolak kiriman teks versi lama dengan status 409.

Setelah peserta menyetujui versi kedua, browser mencapai Beranda dan API kembali menerima progres. PostgreSQL menyimpan satu baris per versi dengan waktu persetujuan masing-masing. Waktu versi kedua lebih baru dan cocok dengan bukti aktif peserta. Isi masa simpan dan kontak di uji ini memakai data fiktif.

## Verifikasi pemasangan dan pembukaan PWA

Pada build sebelumnya, Edge 158 melaporkan manifest tidak ditemukan. Respons manifest valid, tetapi tautannya berada di badan halaman. Paket baru menyajikan manifest statis dan meletakkan tautannya di head HTML awal. Dalam profil Edge uji, pemeriksaan browser melaporkan manifest valid, tujuan awal Beranda, mode mandiri, dan tanpa kesalahan pemasangan. Isi manifest, alamat dan tipe respons tetap sama.

Skenario Playwright membuka Beranda saat offline, memeriksa pesan **Tidak ada koneksi internet**, lalu menekan **Coba Muat Ulang** setelah koneksi pulih. Aplikasi kembali ke halaman Masuk karena profil uji belum punya sesi. Pengetesan dari ikon pada HP fisik tetap masuk pilot.

## Ukuran JavaScript awal halaman peserta

Image `sikatri-pwa-check:local` memenuhi target di bawah 250.000 byte gzip untuk 11 halaman peserta. Pengukuran menjumlahkan ukuran gzip tiap berkas JavaScript unik dari manifest build Next.js, termasuk runtime, polyfill, layout root, layout peserta dan halaman. Model, WASM, CSS, gambar dan unduhan saat kamera dibuka berada di luar angka ini.

| Halaman | JavaScript awal gzip |
|---|---:|
| Masuk | 166.993 byte |
| Persetujuan | 160.482 byte |
| Beranda | 174.791 byte |
| Daftar Materi | 174.601 byte |
| Detail Materi | 202.219 byte |
| Studio AR | 197.225 byte |
| Praktik | 167.840 byte |
| Tes | 169.183 byte |
| Galeri | 166.200 byte |
| Panduan | 161.809 byte |
| Tentang | 161.809 byte |

## Hasil verifikasi lokal 21 November 2026

Paket produksi Next.js standalone dibangun dari workspace berbasis commit `05967c6` dengan perubahan backlog yang sedang dikerjakan. PostgreSQL 16 berisi data fiktif. Dua instruktur memakai Auth tiruan di loopback. Edge pada Windows mengemulasikan 360 × 800 px. Kamera memakai stream sintetis.

| Pemeriksaan | Hasil |
|---|---|
| Build produksi Next.js dan service worker Serwist | Lulus, 37 halaman dihasilkan. First Load JS Beranda 120 kB dan AR 147 kB |
| TypeScript dan ESLint | Lulus |
| Playwright | 6 dari 6 lulus dalam 32,3 detik |
| Izin PostgreSQL | `anon` dan `authenticated` tidak punya izin baca pada rekap, versi instrumen, draf dan versi konten, rubrik, penugasan, dan koreksi nilai |
| Seed konten dan pemulihan cadangan | Sidik seluruh akun dan hasil tes cocok sebelum seed ulang, sesudah seed ulang, dan setelah pemulihan |
| Hitungan pada latihan pemulihan | 25 angkatan, 34 peserta, 15 bukti persetujuan, 7 hasil tes final, 2 rubrik, dan 1 koreksi dari beberapa kali uji lokal |

Playwright membuktikan alur pembuatan akun, persetujuan, pretest, kuis, delapan tahap AR, praktik, posttest, rapor, rubrik, koreksi dan CSV. Skor fiktif terhitung 50 pretest dan 100 posttest. Setelah koreksi, CSV menampilkan 60 dan riwayat menyimpan perubahan 50 ke 60. CSV tetap membedakan nilai praktik 0 dari belum dinilai, serta mengecualikan nama dan kode akses.

Pengujian juga mencakup dua instruktur, pembatalan hapus log, satu browser untuk dua peserta, sinkronisasi langkah yang dibuat offline, foto lokal, migrasi cache lama, penolakan kamera, dan penguncian akun. Pemeriksaan payload ketika mengambil foto tidak menemukan data URL gambar, landmark, atau blob video.

Supabase produksi, akses HTTPS publik, audit di URL rilis, FPS kamera asli, gerak kepala nyata, serta penerimaan instruktur dan peserta menunggu uji rilis dan pilot. Angka build menunjukkan ukuran paket, sementara waktu muat Beranda pada 4G diukur saat pilot. Laporan untuk alur lama tersedia di riwayat Git melalui `git show 05967c6:TESTING.md`.

## Verifikasi tema dan alur peserta

Build standalone dengan pembaruan SIK-08 dan SIK-09 lulus. Delapan skenario Playwright selesai dalam 54,3 detik. Enam skenario kelas, privasi, dan PWA lulus kembali. Dua skenario tambahan membuktikan hal berikut.

- Halaman Masuk mengizinkan zoom dan menunjukkan jalur email instruktur. Fokus keyboard pada kolom pertama terlihat.
- Beranda menampilkan Kerjakan pretest untuk peserta baru dan Lanjutkan materi setelah hasil pretest tersimpan. Tautan Galeri dapat dibuka dari Beranda.
- Beranda, Materi, Praktik, Tes, Galeri, Panduan, Tentang, dan layar izin AR tidak melebar ke samping pada 360, 390, 768, dan 1280 px. Beranda tetap muat dengan ukuran teks dasar 200%. Tautan Panduan dan Tentang terlihat di navigasi desktop.
- Menu mobile bisa ditutup menggunakan Escape. Fokus kembali ke tombol menu. Enter pada Tahap berikutnya di Studio AR memindahkan peserta dari 1/8 ke 2/8. Sasaran tindakan utama dan tombol pindah tahap yang diuji setidaknya 44 piksel.
- Tujuh pasangan token teks mencapai rasio 4,5:1 atau lebih dan batas kontrol mencapai 3:1 atau lebih pada latar aplikasi. Kontras ini dihitung dari nilai yang dirender browser.

Kamera dan sesi instruktur memakai fixture lokal. Uji menemukan tahap berikutnya dan Galeri tanpa arahan oleh peserta sasaran masih menjadi bagian pilot.

## Verifikasi rekap dan ketuntasan

Build standalone dan sembilan skenario Playwright lulus dalam 1,6 menit dengan PostgreSQL terisolasi dan Auth tiruan. Skenario rekap mencocokkan pilihan angkatan aktif dan arsip dengan CSV, memeriksa riwayat versi instrumen, serta membuktikan nilai pretest dan posttest dari peserta berbeda tidak masuk rata-rata peningkatan. Uji unit mencakup batas nilai 75, 79, dan 80, perbedaan nilai nol dan belum dinilai, serta pergantian tanggal di WIB.

## Verifikasi modul kosong dan progres

Build standalone, lint, typecheck, dan sembilan skenario Playwright lulus. Uji HTTP dengan PostgreSQL sementara membuktikan modul tanpa JSON atau berisi bagian kosong dan kuis rusak tidak dapat menerima status selesai atau nilai. Halaman detail menunjukkan pesan persiapan tanpa tombol selesai. API konten membedakan modul tersedia dari modul kosong. Modul berisi tetap dapat diselesaikan dan permintaan ulang untuk materi, checklist, dan sesi AR tidak menggandakan progres.

## Verifikasi peserta susulan dan audit seed lama

Build standalone, lint, typecheck, dan sepuluh skenario Playwright lulus dalam 1,4 menit. Di Edge, instruktur membuka Peserta, memilih angkatan, lalu menambah satu peserta. Kode akses hanya muncul pada kartu akun yang baru dibuat. Peserta susulan menggunakan kode itu untuk masuk, membaca persetujuan dan menerima versi instrumen yang sama dengan peserta lama. Data awal materi, checklist dan tes kosong. Hasil pretest peserta lama tetap sama. Pengajar di luar angkatan ditolak. Dua pengajar yang terdaftar dapat menambah akun bersamaan dengan kode berbeda. CSV angkatan mencakup kode peserta baru tanpa kode akses.

`tests/audit-demo-warisan.integration.sql` menjalankan laporan baca-saja pada PostgreSQL dengan data contoh di tabel sementara. Pengujian mencakup kelas bernama sama, kecocokan semua 17 kode, kecocokan sebagian, kelas dengan kode lain, dan kelas demo yang sudah ditandai. Pada basis data sementara dengan skema dan view aplikasi, penandaan satu kelas yang telah dikonfirmasi mengecualikan kelas tersebut dari filter rekap penelitian. Akun tetap ada dan kelas penelitian dengan nama yang sama tetap tercakup.

## Verifikasi image Docker untuk rilis

Image uji `sikatri-release-check:ready` ber-ID `sha256:c93f07c725d7a4be9c8f2799b773bb4803a60ed98bc1ea6d5a81a768bb7156c2`. Build, lint, dan typecheck lulus tanpa konfigurasi database. Docker Compose melaporkan kontainer sehat dengan Node.js 22.23.5 dan pengguna `nextjs`. Aplikasi terikat pada `127.0.0.1:3107` di host uji. PostgreSQL dan Auth tiruan berada di jaringan Docker terisolasi.

API dalam runner memuat tiga modul dan delapan langkah praktik. HTTP mengirim model deteksi wajah dan dua font WOFF2 dari image. Halaman peserta yang membutuhkan database membacanya saat permintaan masuk. Sepuluh skenario Playwright lulus dalam 1,3 menit di image tersebut, termasuk login instruktur, peserta susulan, kamera sintetis, rapor dan CSV.

Instalasi dari lockfile memakai PostCSS 8.5.33. Audit npm melaporkan empat temuan pada rantai dependensi Prisma CLI. Pemeriksaan paket pada image runner tidak menemukan Prisma CLI, @prisma/config, effect, atau deepmerge-ts. Prisma Client tetap ada dan dipakai saat uji. Supabase produksi, HTTPS publik, dan pilot perangkat asli diperiksa pada tahap penerimaan lingkungan penelitian.

## Verifikasi lapisan AR dan pembagi wajah

`tests/render-ar.unit.ts` merekam operasi kanvas renderer tanpa siluet sintetis. Tiga uji membuktikan contoh jerawat, flek, dark circle dan garis senyum dirender pada tahap 0 dan 1, pewarna bibir hanya dipakai pada pratinjau hasil jadi khusus materi, serta pembagi tahap 7 mengikuti tengah wajah saat wajah berada di luar tengah kamera. Build Docker, lint, typecheck dan sepuluh skenario Playwright lulus dalam 1,4 menit. Pengukuran zona, pembauran dan kilap pada wajah asli masuk pilot.

## Verifikasi bedak dan highlight

Empat uji renderer lulus. Uji baru memastikan lapisan bedak *Canvas 2D* mengecualikan empat area yang membentuk tiga zona highlight, yaitu dahi, tulang hidung, serta bawah kedua mata. Highlight tetap dirender pada tahap 6. Renderer tidak lagi memberi highlight tambahan pada puncak tulang pipi.

Uji piksel terpisah di Edge dengan WebGL memakai stream dan landmark sintetis. Dengan mode cermin aktif maupun nonaktif, RGB sampel pada zona terlindungi tetap (248, 224, 204). Sampel di luar zona berubah menjadi (239, 215, 193) dari warna awal yang sama. Pengukuran ini membuktikan pengaruh shader pada input uji. Kenaturalan, posisi dan kecepatan pada wajah serta HP asli tetap menjadi bagian pilot. Build Docker, lint dan typecheck lulus. Pada rangkaian Playwright terbaru, sembilan dari sepuluh skenario lulus. Satu skenario melewati batas waktu saat menunggu respons penutupan sesi AR. Skenario yang sama lulus dua kali saat dijalankan tersendiri. Hasil perbaikan penutupan sesi tercatat pada verifikasi berikutnya.

## Verifikasi penutupan sesi AR saat respons pembukaan tertunda

Pada image sebelumnya, uji menahan respons pembukaan walau transaksi PostgreSQL sudah tercatat. Setelah peserta kembali ke Beranda dan respons dilepas, API masih menunjukkan satu sesi dibuka dan nol selesai. Perbaikan menyimpan catatan penutupan secara lokal terlebih dahulu. Aplikasi memakai ID sesi dari respons pembukaan yang sama untuk mengirim penutupan. Catatan lokal dibersihkan sesudah server mengakui penutupan. Jika koneksi gagal, catatan tersedia untuk sinkronisasi ulang.

Regresi yang sama sekarang menunjukkan satu sesi dibuka dan satu selesai tanpa perlu menyambungkan kembali jaringan. Build Docker, lint, typecheck, dan sebelas skenario Playwright lulus dalam 57,8 detik pada PostgreSQL terisolasi.

## Verifikasi proxy HTTPS lokal

Caddy 2.11.9 meneruskan permintaan HTTPS ke kontainer Sikatri dalam jaringan Docker terisolasi. Permintaan HTTP dialihkan dengan status 308 dan mempertahankan query string. Node memverifikasi nama host `sikatri.test` dan rantai sertifikat dari CA sementara. Edge menerima hanya sidik kunci publik sertifikat uji untuk sesi browser itu.

Pengujian mencakup login instruktur, pembuatan angkatan, login dan persetujuan peserta, kamera virtual browser pada konteks aman, perpindahan tahap AR, Service Worker aktif, dan CSV berkode tanpa kode akses. Uji awal menemukan cookie instruktur belum memiliki atribut Secure dan HttpOnly. Sesudah diperbaiki, cookie instruktur memiliki Secure, HttpOnly, dan SameSite=Lax. Cookie peserta juga mempunyai Secure dan HttpOnly. Keluar menghapus cookie instruktur dan akses berikutnya ke halaman instruktur dialihkan ke Masuk. Contoh layanan Caddy opsional juga lulus validasi konfigurasi Compose. Image yang sama lulus build, lint, typecheck, dan sebelas skenario Playwright dalam 57,1 detik.

## Verifikasi hasil final pretest dan posttest

Pretest dan posttest yang sudah dikirim menampilkan hasil melalui tombol Lihat Nilai. Status dibaca saat halaman Tes dimuat. Skenario Playwright memblokir API konten dan memastikan peserta tetap bisa membuka nilai pretest. Pengiriman ulang tidak mengubah nilai dan tombol Kerjakan Ulang tidak tampil sesudah pengiriman final. Uji integrasi PostgreSQL membuktikan bahwa kiriman serentak menghasilkan satu hasil final dan nilai lama 0 tanpa waktu selesai tetap utuh. Build Docker, lint, typecheck, dan sebelas skenario Playwright lulus dalam 58,4 detik pada database uji.

## Verifikasi pengiriman pretest saat offline

Di Edge, peserta menjawab dua soal lalu memutus koneksi sebelum mengirim. Halaman tes dan daftar tes menampilkan **Menunggu sinkronisasi**. Tombol **Kirim** hilang selama jawaban berada di antrean. Sesudah koneksi pulih, halaman menampilkan **Nilai: 50 / 100** tanpa dimuat ulang. API konten mengembalikan tepat satu hasil final. Uji unit memastikan penolakan karena sesi akun berbeda mempertahankan antrean, dan peristiwa sinkronisasi membawa ID peserta serta jenis tes setelah server menerima kiriman. Build Docker, lint, typecheck, dua uji unit, dan 17 skenario Playwright lulus. Rangkaian Playwright selesai dalam 1,5 menit.

## Verifikasi Beranda lintas angkatan dan Lighthouse Mobile

Pada paket sebelumnya, HTML awal Beranda peserta kelas A memuat judul unit kelas B yang dibuat terakhir. Perbaikan mengambil unit dari sesi aktif dan menyimpan hanya konten umum dalam cache bersama. Uji HTTP dengan urutan sesi A, B, lalu A membuktikan HTML awal memuat judul unit yang sesuai di setiap permintaan. Regresi Playwright juga gagal pada image sebelumnya dan lulus setelah perbaikan. Build Docker, lint, typecheck dan seluruh 11 skenario Playwright lulus dalam 58,4 detik.

Lighthouse 12.8.2 dijalankan pada Beranda yang sudah masuk, dengan Chrome Headless 157 di Windows, profil Mobile, dan PostgreSQL uji lokal. Build `sikatri-pilot-check:local` menghasilkan Performance 97, Accessibility 100 dan LCP 2,5 detik. URL akhir tetap `/beranda`. Ukur ulang Beranda di 4G pada HP serta URL rilis untuk bukti penerimaan lapangan.

## Verifikasi penerbitan modul tambahan

Skenario Playwright membuat modul melalui akun instruktur, menyimpan draf dengan satu contoh visual, menerbitkannya, lalu masuk sebagai peserta. Image lama gagal karena menampilkan foto hasil akhir Bab 3 di pratinjau modul baru. Image setelah perbaikan menampilkan gambar pilihan instruktur di pratinjau dan pada bagian modul yang bersangkutan, serta mempertahankan tombol penanda selesai. Tahap bawaan dan kartu hasil studio terpetakan ke tiga bab awal. Build Docker, lint, typecheck dan seluruh 12 skenario Playwright lulus dalam 1,1 menit.

## Verifikasi perlindungan angkatan saat seed demo

Pada database uji, skrip sebelumnya menemukan angkatan penelitian fiktif bernama sama dengan rancangan demo. Skrip mengubah kelas tersebut menjadi demo, mengganti kode unit, dan menambahkan 17 akun contoh ke satu akun yang sudah ada. Skrip yang diperbaiki menolak database berisi angkatan sebelum menghubungi Auth atau Storage. Uji mempertahankan kelas, peserta, dan nilai. Uji juga membuktikan seed khusus konten tidak mengubah materi yang telah disunting atau status aktifnya.

Pada database tanpa angkatan, trigger uji menyebabkan pembuatan peserta ketiga gagal. Transaksi membatalkan angkatan, peserta, hasil tes dan sesi AR yang sempat dibuat. Setelah trigger dilepas, dua proses seed berjalan bersamaan dan hanya satu membuat angkatan demo utuh dengan 17 peserta. Kedua uji integrasi lulus di PostgreSQL 16 dengan Auth dan Storage tiruan. Jalankan `node --import tsx --test tests/seed.integration.ts` dari root proyek pada database sementara baru bernama `sikatri_test` di loopback sesudah menerapkan skema Prisma. Uji memakai datanya sendiri.

## Verifikasi sasaran sentuh dan fokus

Pada paket sebelumnya, area ketuk tautan Pelajari setinggi 16 piksel dan pemilih tahap di panel Studio AR setinggi 38 piksel. Keduanya kini mengikuti target lebar dan tinggi minimal 44 piksel. Tautan Buka Modul Interaktif, Kembali ke Daftar Modul dan Buka Halaman Evaluasi dirender sebagai satu tautan dengan tampilan tombol. Nama aksesibel tautan Pelajari memuat judul modul yang dibuka.

Edge pada 360 dan 390 px memeriksa ukuran navigasi bawah dan tautan belajar. Enter membuka modul dan kembali ke daftar, lalu ketukan menuju Tes. Pada 360 px, skenario AR memeriksa ukuran tombol Tahap berikutnya, pemilih tahap, dan Ambil Foto. Build Docker, lint, typecheck, dan 13 skenario Playwright lulus dalam 1,1 menit.

## Verifikasi keluar dari tab lama dan saat offline

Pada browser dengan dua tab, peserta A membuka halaman persetujuan, keluar di tab pertama, lalu peserta B masuk di perangkat yang sama. Image sebelumnya menerima permintaan keluar dari tab lama A dan mengakhiri sesi aktif. Setelah perbaikan, permintaan lama mendapat HTTP 409 dan tab A menampilkan petunjuk memuat ulang. Profil B masih dapat dibuka. Tindakan Keluar saat koneksi putus menunjukkan pesan gagal dan mempertahankan Beranda. Setelah koneksi pulih, peserta dapat mencoba lagi, kembali ke Masuk, dan profil tanpa sesi mendapat HTTP 401.

Build Docker, lint dan typecheck lulus. Tiga belas skenario regresi sebelumnya lulus pada image yang sama. Skenario baru lulus dua kali setelah pemilih pesan persetujuan di Playwright dibedakan dari pengumuman rute bawaan Next.js.

## Verifikasi perubahan per kompetensi

Akurasi tiap batang memakai jawaban yang tercatat pada tes tersebut. Perubahan per kompetensi memakai selisih persentase jawaban benar pada siswa yang memiliki skor pretest dan posttest untuk kompetensi yang sama. Rekap menampilkan perubahan dalam poin persentase dan jumlah siswa yang masuk perhitungan. Kompetensi tanpa jawaban posttest ditandai Belum dinilai. Nilai 0 tetap diperhitungkan.

Pada fixture Korektor, pretest dan posttest masing-masing memiliki akurasi 100%, tetapi dikerjakan dua siswa yang berbeda. API sebelumnya mengembalikan perubahan 0. Setelah diperbaiki, perubahan kosong dan jumlah pasangan 0. Ketika siswa yang sudah punya skor pretest 100% mengisi posttest dengan skor 0, akurasi posttest kelas menjadi 50% dan perubahan berpasangan menjadi -100 poin persentase dari satu siswa. Edge memeriksa angka tersebut dan label Belum dinilai saat instruktur beralih ke kelas tanpa jawaban. Build Docker, lint, typecheck, tiga uji unit diagnostik, dan 14 skenario Playwright lulus.

## Verifikasi pemulihan isian rubrik setelah konflik

Dua pengajar yang ditugaskan pada angkatan yang sama menilai satu peserta. Pemilik menyimpan nilai 33 saat pengajar kedua masih mengisi penilaian. Pengiriman pengajar kedua ditolak karena revisi sudah berubah. Setelah memuat ulang, pengajar melihat nilai dan catatan pemilik terlebih dahulu. Tombol Pulihkan isian saya mengembalikan keenam skor dan catatannya. API tetap menunjukkan revisi pertama sampai pengajar menekan Simpan nilai praktik. Penyimpanan berikutnya mencatat nilai 67 pada revisi kedua atas nama pengajar tersebut. Build Docker, lint, typecheck, uji integrasi PostgreSQL untuk rubrik, dan seluruh 15 skenario Playwright lulus.

## Gladi pemulihan rilis melalui HTTPS lokal

Empat skenario Playwright pada image `sikatri-rubrik-final:local` menyiapkan data fiktif. PostgreSQL 16 memulihkan arsip format custom sebesar 61.966 byte ke database kosong dalam 0,37 detik pada host uji. Jumlah dan sidik baris di 20 tabel serta view rekap cocok sebelum peserta masuk kembali. Pemeriksaan mencakup 4 angkatan, 8 peserta, 4 bukti persetujuan, 16 salinan instrumen, 3 hasil tes final, 3 penilaian praktik, 1 koreksi nilai, dan 2 versi konten. Akses baca anon dan authenticated pada view rekap dan tabel yang diperiksa tetap tertolak.

Kontainer aplikasi dari image yang sama dibuka lewat Caddy HTTPS lokal. Klien memverifikasi hostname dan CA uji. Instruktur dan peserta dapat masuk. Rapor dan CSV kelas sama dengan sumber, termasuk pretest terkoreksi 60, posttest 100, nilai praktik 0 dan catatan perbaikan. Ekspor oleh pengajar yang tidak ditugaskan berisi header saja. Tes, rubrik peserta, serta modul yang diterbitkan kembali tersedia. Auth memakai layanan tiruan, sedangkan gambar contoh berasal dari image uji.

Uji tambahan menjalankan `pg_restore --single-transaction` pada dua database terpisah. Pemulihan normal menghasilkan sidik yang sama. Pada database dengan tabel versi konten yang sengaja dibuat lebih dahulu, benturan membatalkan seluruh perubahan pemulihan dan mempertahankan satu baris awal. URL rilis, Supabase penelitian dan pilot perangkat tetap menunggu uji penerimaan.

## Verifikasi nama peserta dan reset hasil belajar

Siswa menyimpan nama dari Beranda. Instruktur menekan **Muat Ulang Daftar** dan melihat nama tersebut pada baris peserta. Saat siswa masuk dari browser lain, Beranda memuat nama yang sama dari profil server.

Build standalone dan 24 skenario Playwright lulus. Uji **Reset Siswa** pada dua siswa sekelas memastikan pembatalan mempertahankan hasil, pengajar di luar kelas ditolak, dan konfirmasi hanya menghapus hasil tes siswa yang dipilih. Nama, kode masuk, dan persetujuan siswa tetap berlaku. Uji **Reset Angkatan** memeriksa penghapusan log satu kelas, sedangkan uji **Reset Kode** memastikan kode pengganti tampil dan berlaku untuk login baru.

## Verifikasi penghapusan log angkatan

Dua kelas fiktif masing-masing mempunyai satu peserta dengan hasil pretest. Pengajar di luar kelas menerima penolakan saat mencoba menghapus log. CSV kelas sasaran tetap sama. Setelah pemilik memilih kelas di **Instruktur / Peserta** dan menekan **Ya, Hapus Log**, respons mencatat penghapusan satu sesi dan event AR, satu progres materi, satu langkah praktik, satu hasil tes, dan satu nilai rubrik. Pemeriksaan PostgreSQL memastikan riwayat koreksi juga terhapus.

Kedua akun peserta, bukti persetujuan dan empat versi instrumen per kelas tetap tersedia. Peserta pada kelas sasaran masuk kembali dengan kode semula dan langsung mencapai Beranda. CSV kelas lain tetap sama, termasuk nilai pretest 100. Pada browser yang sebelumnya membuka materi dan pretest, label lama dan tombol Lihat Nilai hilang setelah halaman dimuat ulang. Build sebelumnya gagal pada langkah ini karena cache lokal mempertahankan label Sudah dibuka. Uji unit juga memastikan antrean peserta yang aktif tetap menambahkan materi atau tes baru dan menerapkan centang serta batal centang praktik sesuai urutan.

## Verifikasi pembaruan database dari versi awal

PostgreSQL uji dijalankan dengan skema dan view dari commit `05967c6`. Data contoh mencakup satu kelas, satu peserta, persetujuan, progres materi, pretest bernilai 0 tanpa waktu selesai, posttest 100 dengan waktu selesai, dan dua event lama dalam satu sesi AR. Prisma menghentikan pembaruan langsung karena indeks unik baru pada event AR.

Skrip pembaruan dan SQL RLS dijalankan dalam satu transaksi. Kesalahan yang disisipkan di akhir transaksi membatalkan penambahan tabel dan kolom. Saat dijalankan ulang tanpa kesalahan, seluruh nilai kolom lama pada data contoh dan view rekap cocok. Dua event lama tetap tersimpan dengan ID lokal kosong. Prisma melaporkan skema sudah sesuai. Pengujian memberi peran `anon` dan `authenticated` hak bawaan pada tabel baru untuk memeriksa pencabutannya. Seusai pembaruan, RLS aktif pada 20 tabel aplikasi dan kedua peran kehilangan akses ke delapan tabel baru serta view rekap.

## Verifikasi bingkai foto Studio AR

Pada paket sebelumnya, foto lokal mengikuti rasio kamera 4:3 meski pratinjau telah dipotong untuk mengisi area kamera. Renderer kini memakai geometri yang sama untuk memilih area ketukan dan memotong foto. Uji unit memeriksa potongan pada dua arah dan memastikan pembalikan horizontal hanya dilakukan ketika Cermin aktif. Lima uji renderer lulus. Edge pada lebar 360 dan 390 piksel memakai aliran kamera sintetis dan memeriksa rasio PNG hasil simpan terhadap bingkai di Studio AR ketika Cermin aktif dan nonaktif. Build Docker, lint, typecheck, dan 16 skenario Playwright lulus.

## Menyiapkan satu angkatan uji

Gunakan PostgreSQL kosong bernama `sikatri_test` pada loopback dan Auth tiruan. Fixture menolak database lain atau database yang sudah berisi akun. Satu kali penyiapan cukup untuk menjalankan ulang Playwright. Setiap skenario membuat kode angkatan baru. Buat build baru saat berpindah ke database uji lain supaya paket uji memakai cache konten yang sesuai.

Contoh penyiapan dari terminal Bash dengan Docker pada host yang sama dengan Node.js.

```bash
docker run --rm -d --name sikatri-e2e-db -p 127.0.0.1:55439:5432 \
  -e POSTGRES_PASSWORD=sikatri_test_local -e POSTGRES_DB=sikatri_test postgres:16-alpine
docker exec sikatri-e2e-db pg_isready -U postgres -d sikatri_test
export DATABASE_URL=postgresql://postgres:sikatri_test_local@127.0.0.1:55439/sikatri_test
export DIRECT_URL="$DATABASE_URL"
export NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:55441
export NEXT_PUBLIC_SUPABASE_ANON_KEY=local-editor-auth-mock
export SUPABASE_SERVICE_ROLE_KEY=
export SESSION_SECRET=verifikasi-sikatri-editor-lokal-2026

npx prisma db push
docker exec sikatri-e2e-db psql -X -v ON_ERROR_STOP=1 -U postgres -d sikatri_test \
  -c 'CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;'
docker exec -i sikatri-e2e-db psql -X -v ON_ERROR_STOP=1 -U postgres -d sikatri_test \
  < prisma/supabase_rls_and_view.sql
npx prisma db seed -- --content-only
npx tsx tests/e2e-fixture.ts seed
```

Jalankan `npx tsx tests/e2e-fixture.ts auth` di terminal terpisah. Di terminal yang memuat variabel uji di atas, jalankan build dan server lokal.

```bash
npm run build
cp -a public .next/standalone/
cp -a .next/static .next/standalone/.next/
HOSTNAME=127.0.0.1 PORT=3107 node .next/standalone/server.js
```

Dari terminal browser, jalankan `npx playwright test`. Jika Chromium Playwright belum terpasang, gunakan `npx playwright install chromium`. Variabel `SIKATRI_E2E_BROWSER` dapat menunjuk ke executable Edge lokal. Untuk instalasi Docker pada host Windows dengan Node.js di WSL, pastikan PostgreSQL dapat dijangkau dari loopback distro sebelum menjalankan seed. Hentikan server uji, Auth tiruan, dan kontainer ketika pengujian selesai. Trace kegagalan tersedia pada `test-results`.

### Menjalankan uji unit dan integrasi

Jalankan dari root proyek dengan dependensi lokal terpasang. Untuk integrasi HTTP, siapkan server standalone dan PostgreSQL sementara dari prosedur di atas, termasuk RLS dan seed konten. Gunakan URL aplikasi dan database di loopback.

```bash
node --import tsx --test tests/*.unit.ts

SIKATRI_TEST_BASE_URL=http://127.0.0.1:3107 node --import tsx --test --test-concurrency=1 \
  tests/akses-instruktur.integration.ts tests/instrumen.integration.ts \
  tests/koreksi-nilai.integration.ts tests/penilaian-praktik.integration.ts \
  tests/persetujuan.integration.ts tests/progres.integration.ts
```

Untuk menguji seed dan editor, jalankan tesnya masing-masing pada skema kosong karena kedua pengujian membuat data sendiri. Editor memasukkan satu bank soal dan akan berbenturan dengan bank soal dari seed konten.

```bash
for pasangan in seed_qc:seed editor_qc:editor-konten; do
  skema="${pasangan%%:*}"
  tes="${pasangan#*:}"
  url="postgresql://postgres:sikatri_test_local@127.0.0.1:55439/sikatri_test?schema=$skema"
  DATABASE_URL="$url" DIRECT_URL="$url" npx prisma db push &&
    DATABASE_URL="$url" DIRECT_URL="$url" node --import tsx --test "tests/$tes.integration.ts" || exit 1
done
```

Untuk mengulang audit SQL pada kontainer uji, salin fixture dan skrip yang dipanggilnya ke direktori sementara. Fixture menjalankan pemeriksaan pada tabel sementara.

```bash
docker exec sikatri-e2e-db mkdir -p /tmp/audit-sikatri/prisma /tmp/audit-sikatri/tests
docker cp prisma/audit-demo-warisan.sql sikatri-e2e-db:/tmp/audit-sikatri/prisma/
docker cp tests/audit-demo-warisan.integration.sql sikatri-e2e-db:/tmp/audit-sikatri/tests/
docker exec sikatri-e2e-db psql -X -v ON_ERROR_STOP=1 -U postgres -d sikatri_test \
  -f /tmp/audit-sikatri/tests/audit-demo-warisan.integration.sql
```

## Audit asal gambar contoh materi

Ketiga JPEG bawaan menyertakan *Content Credentials*. Manifest aktif mencantumkan `Google C2PA Core Generator Library` dan menandai tindakan pembuatan serta penyuntingan sebagai `trainedAlgorithmicMedia`. Tanda tangan manifest dan hash data lulus pemeriksaan dengan `c2pa-python 0.39.0`. Sertifikat penanda tangan dilaporkan belum tepercaya terhadap daftar C2PA yang diperiksa. Pemeriksaan membaca berkas lokal tanpa mengambil manifest jarak jauh. [Spesifikasi C2PA](https://spec.c2pa.org/specifications/specifications/2.4/specs/ContentCredentials.html) dan [panduan SDK](https://github.com/contentauth/c2pa-python/blob/main/docs/usage.md).

| Aset | Penggunaan di Sikatri |
|---|---|
| [Bab 1 Primer](public/materi/before-after-bab1-primer.jpg) | Contoh kondisi awal dan ilustrasi luas totolan pada latihan Korektor |
| [Bab 2 Korektor](public/materi/before-after-bab2-korektor.jpg) | Contoh hasil setelah foundation pada latihan Korektor |
| [Bab 3 Hasil Akhir](public/materi/before-after-bab3-final.jpg) | Contoh perbandingan tahap 7, visual Masuk dan Beranda |

Penanggung jawab perlu mengonfirmasi layanan atau akun pembuat, sumber gambar referensi, serta izin penggunaan di kelas dan penelitian. Audit ini belum menemukan catatan izin yang dapat dicocokkan dengan ketiga berkas tersebut.

## Verifikasi alur latihan Korektor dan perbandingan hasil

Pada tampilan 360 px, peserta membuka bab Korektor, mencoba zona yang salah, lalu warna yang salah untuk zona yang tepat. Setiap kesalahan menampilkan petunjuk yang sesuai. Peserta menyelesaikan kasus kemerahan dan bawah mata, lalu membandingkan totolan tepat dan terlalu melebar. Tautan **Coba di wajahku** membuka penanda **3/8**. Ketukan berikutnya menampilkan **4/8**. **Kembali** membawa peserta ke latihan yang sama dengan hasil latihan tetap tersedia. Tautan praktik membuka langkah 3. Dari langkah itu, peserta dapat masuk ke AR dan kembali ke langkah yang sama.

Pada tampilan 390 px, peserta membuka petunjuk perbandingan pipi, rahang dan tulang hidung, masuk ke penanda **8/8**, lalu kembali ke bagian perbandingan. Edge memeriksa posisi judul bagian di layar setelah kembali. Kedua alur memakai kamera sintetis.

## Verifikasi pelacakan MediaPipe di Studio AR

Di Edge pada lebar 360 px, Studio AR memuat model wajah dan WASM dari paket aplikasi. Uji memakai satu sisi foto contoh Bab 1 sebagai frame video. Pelacak mendeteksi wajah, melepas pelacakan saat frame diganti bidang abu-abu, dan mendeteksi kembali saat foto dikembalikan. Indikator **Mode simulasi wajah** tidak muncul. Keempat berkas JavaScript dan WASM lokal juga cocok dengan berkas dependensi yang terpasang.

Build ulang Docker dengan skenario ini lulus lint dan typecheck. Uji ini memakai video dari kanvas. Izin kamera, performa HP dan ketepatan lapisan mengikuti kulit saat kepala bergerak diperiksa pada pilot.

## Verifikasi pengukur FPS Studio AR

Build standalone, lint, typecheck, dan sembilan skenario Playwright lulus dengan kamera sintetis. Edge pada 360 px menampilkan rata-rata FPS di toolbar. Menutup sesi sesudah pengukuran mengirim angka positif, sedangkan menutup sesi sebelum ada sampel menampilkan Mengukur FPS dan menyimpan nilai kosong. Pemeriksaan PostgreSQL menemukan empat sesi selesai dengan sampel terukur dan satu sesi selesai tanpa sampel dalam pengujian ini.

## Pilot kelas dengan kamera asli

Untuk pilot awal yang dijadwalkan, jalankan satu sesi pada Android kelas menengah dan satu sesi pada iPhone 16. HP kelas bawah dapat dipakai pada uji tambahan untuk mengukur target Android RAM 3 GB. Catat model, RAM, OS, browser, jenis koneksi, dan kondisi cahaya. Pakai peserta dan perangkat sesuai persetujuan penanggung jawab. Gunakan lembar uji dengan kode peserta pada catatan dan hindari menyalin foto wajah ke laporan.

1. Buka **Masuk** melalui HTTPS, isi kode uji dan setujui penjelasan. Setelah berhasil masuk, matikan Wi-Fi dan pastikan HP memakai 4G. Buka **Beranda** dalam sesi itu, mulai stopwatch saat mengetuk untuk membuka halaman, lalu hentikan saat judul dan tombol tindakan utama terlihat. Catat waktu dan apakah halaman pernah dibuka pada sesi ini. Target FSD kurang dari 3 detik.
2. Minta peserta menemukan modul berikutnya tanpa arahan. Buka **Materi**, kerjakan satu contoh, lalu ketuk **Coba Tahap di AR**.
3. Di **Studio AR**, mulai stopwatch saat mengetuk **Buka Kamera**. Catat waktu ketika muncul **Wajah terdeteksi**. Lanjutkan latihan selama 60 detik dengan tab tetap terbuka di layar. Sebelum menekan **Kembali**, salin angka **Rata-rata ... FPS** di bagian atas Studio AR. Angka itu memakai frame overlay yang dirender selama sesi aktif. Saat masih tampil **Mengukur FPS**, catat belum terukur. Target minimum FSD adalah 15 FPS pada Android dengan RAM 3 GB.
4. Ketuk pratinjau melalui tahap 0 sampai 7 dan kembali ke 0. Putar kepala perlahan. Periksa penempatan pada pipi, bawah mata, hidung, rahang, dan garis senyum. Pada tahap 7, catat apakah sisi kiri dan kanan sesuai dan perubahan lapisan terlihat natural.
5. Setelah sesi pengukuran, ulangi sebagai uji pemulihan. Tutup lensa sesaat lalu arahkan kembali ke wajah. Ulangi dengan izin kamera ditolak melalui pengaturan izin situs browser. Catat petunjuk yang muncul dan apakah peserta dapat pulih sendiri.
6. Ketuk **Ambil Foto**, lalu minta peserta menemukan **Galeri**. Periksa apakah batas foto sesuai dengan pratinjau ketika diambil, lalu ulangi dengan **Cermin** dinonaktifkan. Putuskan koneksi saat halaman **Praktik** sudah terbuka, centang satu langkah, sambungkan kembali, dan konfirmasi hanya satu langkah tersimpan.
7. Minta peserta menjelaskan zona, pilihan produk, dan hasil pembauran pada model. Di **Ringkasan Angkatan**, buka **Rapor** peserta dan pilih **Isi rubrik praktik**. Instruktur juga menilai kecocokan materi serta kenaturalan AR.

Gunakan catatan ini saat menilai hasil di kamera asli.

| Tahap | Yang diperiksa instruktur |
|---|---|
| 0 dan 1 | Jerawat, bekas jerawat, flek, dark circle dan garis senyum terlihat. Primer tampak tipis dan kondisi kulit tetap bisa diamati. |
| 2 dan 3 | Hijau mengenai kemerahan, peach atau oranye mengenai area gelap. Foundation menyamarkan warna korektor dan mempertahankan tekstur wajah. |
| 4 dan 5 | Shading mengikuti pinggir dahi, sisi hidung, rahang, dan bawah tulang pipi. Highlight terlihat di tengah dahi, tulang hidung, dan bawah mata. |
| 6 | Kilap berkurang dan zona highlight tetap terlihat. |
| 7 | Sisi kiri menunjukkan kondisi awal dan sisi kanan sama dengan hasil tahap 6. Geser wajah perlahan dari tengah kamera untuk memeriksa apakah pembagi tetap mengikuti wajah. |

| Perangkat dan kondisi | Beranda pada 4G | Kamera siap | FPS rata-rata | Zona dan kenaturalan | Berhasil menemukan tahap dan foto | Temuan dan tindak lanjut |
|---|---|---|---|---|---|---|
| Android kelas menengah | | | | | | |
| iPhone 16 | | | | | | |

Catat juga apakah **Resolusi hemat aktif agar AR tetap lancar** muncul. Pakai kamera asli dan pilih ulang sesi bila perangkat masuk mode simulasi. Kondisi simulasi dapat diperiksa dalam pengujian browser, sedangkan hasil di tabel ini berasal dari perangkat pilot.

### Lighthouse Mobile dan pemasangan PWA

1. Di Chrome desktop, masuk dengan akun uji, buka **Beranda**, lalu buka **DevTools** dengan **F12**.
2. Buka panel **Lighthouse**. Jika tersembunyi, pilih menu **»**. Pilih **Navigation** dan **Mobile**, centang **Performance** serta **Accessibility**, lalu matikan **Clear storage** supaya sesi masuk tetap aktif. Klik **Analyze page load** atau **Run audit**, sesuai versi Chrome. [Panduan Chrome DevTools](https://developer.chrome.com/docs/devtools/lighthouse/)
3. Periksa bahwa laporan benar-benar menguji **Beranda** dan simpan hasilnya. Catat alamat halaman, versi build, versi browser, skor Performance (target 80) dan Accessibility (target 90). Waktu muat pada 4G tetap diambil dari HP pada langkah pertama pilot.
4. Periksa pemasangan PWA langsung di HP. Dari Chrome Android, buka menu **⋮** lalu pilih **Instal aplikasi** atau **Tambahkan ke layar utama**, sesuai versi browser. Buka dari ikon, periksa tampilan offline, lalu verifikasi bahwa satu langkah praktik tersinkron setelah koneksi kembali. Chrome sudah menghentikan audit PWA di Lighthouse. Manifest dan Service Worker dapat diperiksa di panel **Application**. [Catatan Lighthouse](https://developer.chrome.com/docs/lighthouse/pwa/load-fast-enough-for-pwa) · [Panduan PWA Chrome](https://developer.chrome.com/docs/devtools/progressive-web-apps)

Hasil pilot dan pengesahan instruktur dicatat setelah sesi berlangsung.
