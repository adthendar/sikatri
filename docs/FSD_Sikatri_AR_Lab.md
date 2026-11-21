# FSD Sikatri AR Lab

## Acuan pembelajaran yang berlaku

Rias wajah sikatri adalah rias wajah korektif untuk menyamarkan jerawat, bekas jerawat, flek atau pigmentasi, dark circle, dan bayangan smile line. Peserta mempelajari urutan dan letak produk di wajah sendiri sebelum praktik pada model. Seluruh kegiatan digital berlangsung di Sikatri, dari menu Materi, AR Studio, Praktik hingga Tes. Peserta dapat menyelesaikan tiap modul, latihan kamera, kuis, tes dan angket di aplikasi ini.

### Simulasi delapan tahap

Pada latihan lengkap, mulai dari tahap 0. Tampilkan instruksi singkat di atas layar dan nomor 1/8 sampai 8/8. Ketukan pada wajah memajukan satu tahap. Setelah tahap 7, ketukan berikutnya kembali ke tahap 0. Riasan mengikuti gerak wajah, membaur pada tepinya dan mempertahankan tekstur kulit agar tampak natural.

| Posisi | Instruksi di layar | Hasil yang diperiksa instruktur |
|---|---|---|
| 1/8 | Tahap 0: Kenali kelainan kulit | Jerawat kemerahan di pipi dan dagu, bekas jerawat, flek kecokelatan di tulang pipi, dark circle di bawah mata, dan bayangan smile line dari samping hidung ke sudut bibir. |
| 2/8 | Tahap 1: Primer. Ratakan tipis ke seluruh wajah | Lapisan sangat tipis di seluruh wajah, terutama pori dan bekas jerawat. Kelainan kulit tetap terlihat. |
| 3/8 | Tahap 2: Korektor. Hijau untuk kemerahan, oranye untuk area gelap | Hijau tepat pada jerawat dan kemerahan. Oranye atau peach pada dark circle, flek, dan bayangan smile line. |
| 4/8 | Tahap 3: Foundation. Ratakan sampai tersamar | Lapisan sewarna kulit dan semi-transparan meratakan warna wajah serta menyamarkan korektor dan kelainan kulit. |
| 5/8 | Tahap 4: Shading. Dahi, hidung, rahang, pipi | Cokelat keabuan lembut dan transparan di tepi dahi dekat rambut, kedua sisi batang hidung, rahang dan cekungan bawah tulang pipi. |
| 6/8 | Tahap 5: Highlight. Dahi, tulang hidung, bawah mata | Krem terang atau champagne dengan kilau halus di tengah dahi, tulang hidung dan bawah mata. |
| 7/8 | Tahap 6: Bedak. Kunci riasan | Lapisan matte tipis mengurangi kilap sambil menjaga area highlight. |
| 8/8 | Sebelum vs Sesudah | Pembagian vertikal pada wajah yang sama. Sisi kiri tahap 0, sisi kanan hasil tahap 6. |

### Kriteria penerimaan

- Peserta membuka materi, melihat contoh dan mengerjakan latihan pemahaman di Sikatri.
- Peserta dapat mencoba tahap yang sedang dipelajari di kamera, kembali ke materi, lalu mengikuti petunjuk praktik pada model.
- Instruktur memeriksa letak tiap produk, pembauran, urutan ketukan, penanda tahap dan perbandingan akhir pada HP fisik.

## Tujuan dan pengguna

Sikatri AR Lab mendukung pelatihan Tata Kecantikan di UPT BLK Jember dan penelitian tesis S2 Teknologi Pembelajaran Kharisma Hermawati, S.Pd. Peserta belajar dengan kode akses. Instruktur masuk memakai email dan kata sandi untuk mengelola kelas, konten, penilaian dan ekspor. Validator memakai akun uji sesuai perannya. Penanggung jawab penelitian menetapkan instrumen yang sah dan mengesahkan pemakaian aplikasi di kelas.

## Alur dan kebutuhan fungsional

| Kode | Kebutuhan |
|---|---|
| FR-01–03 | Peserta masuk dengan kode peserta dan kode akses 6 karakter. Kode tersimpan sebagai hash. Lima kegagalan berturut-turut mengunci akun selama 10 menit. Persetujuan mencatat versi dan waktu nyata. Peserta dapat keluar sebelum menyetujui. Progres penelitian memerlukan persetujuan versi aktif. |
| FR-04–07 | Navigasi utama memuat Beranda, Materi, AR, Praktik, dan Tes. Galeri, Panduan, Tentang, dan Keluar dapat dijangkau. Konten berasal dari server Next.js. Antrean lokal menyinkronkan tindakan yang didukung saat koneksi pulih. Aplikasi dapat dipasang di HP. |
| FR-10–12 | Beranda menampilkan nama panggilan jika diisi, satu tindakan belajar berikutnya, progres lima langkah, serta pintasan Galeri. Membuka materi, latihan, atau tes berbeda dari menyelesaikannya. |
| FR-20–23 | Tiga bab mencakup tahap 0–7, zona anatomi, contoh visual, teknik pembauran, kuis yang bisa diulang, dan tugas pada model. Latihan Korektor memberi umpan balik khusus untuk area dan warna. Bab kosong berstatus **Sedang disiapkan** dan dikecualikan dari target penyelesaian. Peserta bisa mencoba tahap yang relevan dan kembali ke materi. |
| FR-30–33 | Jelaskan privasi sebelum membuka kamera depan. Tampilkan status pemuatan dan deteksi satu wajah. Simulasi mengikuti posisi, skala dan kemiringan wajah. Jalur utama mengikuti tabel delapan tahap di atas. Beri label yang jelas pada mode simulasi tanpa kamera. |
| FR-34–37 | Ketukan pada pratinjau dalam mode tahap biasa maju satu tahap. **Tahap berikutnya** memberi alternatif untuk keyboard. Mode penempatan manual memilih zona terlihat dan mengatur titik koreksi. Mode cermin aktif secara bawaan dan dapat diubah. |
| FR-38–40 | **Ambil Foto** menyimpan hasil sesuai bingkai pratinjau kamera dan mode cermin aktif ke Galeri lokal. Bila wajah hilang lebih dari satu detik, tampilkan petunjuk arah wajah dan pencahayaan. Penempatan titik berhenti saat pelacakan hilang. **Reset** mengembalikan pengaturan AR. |
| FR-41–43 | Catat pembukaan dan penutupan sesi AR dengan identitas yang sama saat pengiriman ulang. Rekam peristiwa penggunaan, durasi, jumlah foto dan rata-rata FPS ketika ada sampel. Jika rata-rata di bawah 10 FPS selama lima detik, turunkan resolusi dan tampilkan informasi. Mode debug membantu kalibrasi landmark. |
| FR-50–52 | Galeri menampilkan foto akun aktif, menandai foto simulasi serta menyediakan lihat, unduh dan hapus. Hapus semua foto meminta konfirmasi dan berlaku untuk akun aktif pada perangkat. |
| FR-60–62 | Praktik memuat langkah, kotak centang **Sudah saya lakukan**, serta pintasan **Lihat di AR**. Checklist mandiri terpisah dari rubrik observasi instruktur dan hasil posttest. Peserta dapat membuka nilai dan catatan perbaikan setelah tersedia. |
| FR-70–72 | Pretest, Posttest, Angket Literasi Digital, dan Angket Efikasi Diri diisi di Sikatri. Arahan kelas menempatkan pretest dan angket sebelum belajar serta posttest setelah praktik. Server memvalidasi seluruh jawaban. Pretest dan posttest masing-masing memiliki satu hasil final. Versi instrumen kelas bertahan saat soal baru diterbitkan. Waktu membuka pembahasan menunggu keputusan instruktur. |
| FR-80–81 | Panduan mencakup cara penggunaan, pencahayaan, pemulihan izin kamera dan pemasangan aplikasi. Tentang memuat konteks penelitian, lembaga, pengembang dan privasi. |
| FR-90–92 | Instruktur terdaftar dapat membuat angkatan, menambah siswa susulan, dan mereset kode akses di kelas yang berhak dikelolanya. Kode baru ditampilkan sekali dan bisa dicetak. Siswa susulan mulai dengan progres kosong serta mengikuti versi instrumen angkatan. |
| FR-93 | **Kelola Konten** mendukung penyuntingan materi, contoh, kuis dan instrumen. Draf terpisah, dapat dipratinjau, dan penerbitan mencatat versi. Instrumen angkatan lama dipertahankan. |
| FR-94–96 | Ringkasan dan rapor mengikuti filter angkatan dan hak akses. Rapor menampilkan nama, skor teori dan rubrik praktik. Koreksi administratif mencatat alasan, pengajar dan nilai awal. CSV penelitian memakai kode peserta dan mengecualikan kelas demo. Sebelum hapus log, tampilkan angkatan dan data yang terdampak. |
| FR-97 | Pemilik angkatan dapat menugaskan dan mencabut pengajar tambahan. Akses ke kelas bersama diperiksa oleh server pada halaman dan setiap tindakan. |

## Kebutuhan nonfungsional

| Kode | Target |
|---|---|
| NFR-01 | JavaScript halaman peserta di bawah 250 KB gzip di luar model AR. Model AR dimuat saat latihan kamera diperlukan. |
| NFR-02 | Rata-rata AR minimal 15 FPS pada Android dengan RAM 3 GB. Uji dengan kamera asli selama 60 detik pada HP kelas bawah, menengah dan atas. |
| NFR-03 | Beranda tampil dalam waktu kurang dari 3 detik pada 4G. Pada sesi yang sudah masuk, ukur sejak membuka Beranda sampai judul dan tindakan utama terlihat. |
| NFR-04 | Target awal Chrome Android 100 ke atas, dengan Safari iOS 16 ke atas sebagai target tambahan. Catat OS dan versi browser yang diuji saat pilot. |
| NFR-05 | Lingkungan penelitian memakai HTTPS. Cookie sesi memakai Secure, HttpOnly dan SameSite=Lax. |
| NFR-06 | Foto, video dan landmark wajah tetap di perangkat. Data penelitian memakai kode peserta. Progres, foto dan antrean lokal dipisahkan per akun. Hindari analitik pihak ketiga. |
| NFR-07 | Akses database melalui Prisma dari server, validasi masukan, aktifkan RLS dan batasi view rekap. |
| NFR-08 | Kontras teks biasa minimal 4,5:1, sasaran sentuh 44 × 44 px, teks dasar 16 px, dan fokus keyboard terlihat. Uji pada 360 dan 390 px serta saat pembesaran teks 200%. |
| NFR-09 | Sasaran awal biaya operasional nol rupiah untuk satu sampai tiga angkatan. Konfirmasi biaya dan kapasitas sesuai lingkungan rilis. |
| NFR-10 | Gunakan TypeScript strict dan komentar berbahasa Indonesia bila membantu pemeliharaan. Simpan kredensial di lingkungan server. |

## Desain dan data

Tema studio rias ditujukan untuk peserta Gen Z. Prioritaskan contoh visual dan satu tindakan belajar berikutnya. Sediakan keadaan awal, memuat, kosong, gagal, offline, izin ditolak, dan pelacakan pulih. Dalam latihan, tempatkan instruksi dan nomor tahap agar mudah dibaca sambil menjaga zona wajah tetap terlihat. Dasar visual ada di [app/globals.css](../app/globals.css).

Next.js App Router menjalankan halaman dan API. PostgreSQL menyimpan konten, kelas, peserta, persetujuan, progres, sesi AR, instrumen, jawaban, hasil dan rubrik. Supabase Auth menangani login instruktur. MediaPipe, Canvas dan WebGL memproses wajah di perangkat. Foto ada di IndexedDB. Serwist mendukung pemasangan dan penggunaan offline. Lihat [skema Prisma](../prisma/schema.prisma), [aturan RLS dan view rekap](../prisma/supabase_rls_and_view.sql), [kamus CSV](CSV-REKAP-SIKATRI.md), dan [panduan rilis](../DOCKER_DEPLOY.md).

## Pengujian dan penerimaan

| Bagian | Bukti yang diperiksa |
|---|---|
| Peserta dan materi | Masuk, persetujuan versi aktif, navigasi, latihan Korektor, kuis, tautan ke AR, dan status bab kosong. |
| Studio AR | Izin dan pemulihan kamera, pelacakan saat kepala bergerak, urutan 0–7 kembali ke 0, tiap zona produk, perbedaan kilap dan pembauran, serta pembagi sebelum–sesudah. |
| Galeri dan offline | Foto dapat disimpan, dilihat, diunduh, dan dihapus. Foto dan antrean terisolasi untuk dua akun pada satu HP. Sinkronisasi ulang menghasilkan satu catatan. |
| Tes dan praktik | Hasil final bertahan saat kirim ulang dan bank soal berubah. Instruktur menyimpan rubrik dan peserta dapat membuka hasil praktik. |
| Kelas, rapor, dan CSV | Akses dibatasi pada angkatan yang ditugaskan. Siswa susulan mendapat kode unik tanpa mengubah data lama. Rapor dan CSV cocok dengan data uji. |
| Performa dan aksesibilitas | Catat Beranda pada 4G dan FPS kamera asli pada tiga kelas HP. Lighthouse Mobile menargetkan Performance minimal 80 dan Accessibility minimal 90. |
| PWA | Periksa manifest dan Service Worker. Pasang dari browser, buka lewat ikon layar utama, periksa layar offline, dan pastikan sinkron saat koneksi kembali. |
| Privasi dan rilis | Periksa jaringan selama AR, izin data, HTTPS dan cookie, serta kecocokan peserta dan hasil tes setelah pemulihan backup. |

[Laporan pengujian dan panduan pilot](../TESTING.md) memuat langkah serta bukti yang sudah dikumpulkan. [Backlog](BACKLOG-SIKATRI.md) menetapkan urutan kerja, prioritas dan dependensi. Instruktur dan penanggung jawab mengesahkan materi dan izin aset, instrumen dan waktu pembahasan, rubrik dan ambang ketuntasan, serta redaksi persetujuan, masa simpan dan kontak resmi. Catat keputusan penggunaan sebelum pengambilan data penelitian.

Rancangan awal dapat dibuka dengan `git show 05967c6:docs/FSD_Sikatri_AR_Lab.md`.
