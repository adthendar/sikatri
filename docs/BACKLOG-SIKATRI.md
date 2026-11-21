# Backlog pengerjaan Sikatri AR Lab

Dasar backlog adalah [FSD aktif](FSD_Sikatri_AR_Lab.md), audit kode, pemeriksaan delapan mockup, dan render halaman masuk. Typecheck dan lint lulus saat audit. Performa kamera fisik, alur setelah login dan penerimaan instruktur perlu dibuktikan saat pengerjaan. Progres implementasi dan syarat penerimaan yang masih terbuka tercatat per tiket.

P0 harus ditutup sebelum pengambilan data penelitian. P1 menyangkut pengalaman belajar dan operasional kelas. Nomor dependensi menunjukkan urutan penyelesaian. Penulisan skenario uji dan persiapan aset dapat dimulai lebih awal.

## Keputusan yang disetujui pemilik

- A. Instruktur hanya mengelola angkatan yang ditugaskan kepadanya. Dua instruktur dapat mengajar angkatan yang sama jika keduanya ditugaskan.
- B. Rapor internal menampilkan nama peserta kepada instruktur kelasnya. CSV penelitian memakai kode peserta dan tidak memuat nama peserta. Halaman persetujuan menjelaskan perbedaan penggunaan identitas tersebut.
- C. Pretest dan posttest masing-masing memiliki satu pengiriman final per peserta. Kuis belajar boleh diulang. Koreksi administratif oleh instruktur mencatat alasan dan mempertahankan hasil awal.
- D. Instruktur menilai praktik pada model langsung di Sikatri melalui rubrik singkat per peserta dan menyimpan catatan perbaikan. Rapor menampilkan nilai praktik berdampingan dengan nilai teori.

## Progres implementasi

- SIK-01. FSD, README, Panduan, Tentang, bantuan kamera, modul, dan tes mengikuti alur rias korektif di Sikatri. Rute peserta aktif tidak menawarkan Genially, Effect House atau formulir eksternal. Modul kosong atau warisan tanpa isi dapat dibuka untuk melihat status Sedang disiapkan. Uji HTTP dan PostgreSQL membuktikan modul tersebut tidak dapat diselesaikan lewat halaman atau API.
- SIK-02 sedang dikerjakan. Seed standar menyiapkan instruktur dan konten awal. Mode demo opt-in memakai database terpisah dan angkatannya dikecualikan dari rekap serta CSV penelitian. Seed khusus konten mempertahankan akun, hasil, serta judul dan status materi yang sudah diubah. Mode demo menolak database berisi angkatan sebelum menyiapkan akun instruktur. PostgreSQL membuktikan galat saat menambah peserta demo membatalkan seluruh data angkatan contoh. Dua proses bersamaan menghasilkan satu angkatan demo berisi 17 akun. Pengajar dapat menambah peserta susulan ke angkatan yang dipilih. Uji browser membuktikan kode unik saat pengajar menambah secara bersamaan, progres peserta baru kosong, versi soal mengikuti angkatan, dan hasil lama terjaga. Uji terpisah pada kelas warisan memastikan kode lama tanpa nomor dilewati saat menentukan awalan. Nomor akun baru mengikuti nomor terbesar yang sudah terpakai pada awalan itu. Audit baca-saja mengenali kelas dengan pola seed lama. Konfirmasi dan penanganan kelas warisan pada lingkungan penelitian masih terbuka.
- SIK-03. Halaman dan API instruktur membatasi data ke angkatan yang dimiliki atau ditugaskan. Pemilik mengelola pengajar tambahan dari menu Peserta. Uji PostgreSQL mencakup dua pengajar dan dua kelas bernama sama, pemberian dan pencabutan akses, serta filter rekap. Uji browser dengan dua instruktur dan Auth tiruan membuktikan pembatasan ekspor, penolakan reset akun luar, penugasan dan pencabutan, serta Batal mempertahankan rekap kelas yang dipilih. Uji konfirmasi menghapus hasil belajar hanya pada kelas yang dipilih, termasuk riwayat koreksi. Kode akun, persetujuan, instrumen, dan CSV kelas lain tetap tersedia.
- SIK-04 sedang dikerjakan. Respons API konten dengan progres dan halaman instruktur dikeluarkan dari cache PWA. Galeri, pengaturan, dan antrean lokal dipisahkan per peserta. API menolak pengiriman ketika akun pada permintaan berbeda dari sesi aktif. Uji unit memastikan antrean akun A tetap tersedia setelah ditolak saat sesi B aktif. Uji IndexedDB di Edge memastikan hapus semua foto B tidak menghapus foto A. Pembukaan dan penutupan sesi AR menggunakan satu ID saat dikirim ulang. Uji HTTP dengan PostgreSQL sementara membuktikan permintaan materi, checklist, dan event AR yang dikirim ulang tidak mengubah hitungan atau membatalkan status terbaru. Edge emulasi HP membuktikan dua akun bergantian, foto terisolasi, langkah offline kembali ke akun A, dan migrasi cache privat lama. Uji dua tab menolak permintaan keluar dari tab lama sesudah akun lain masuk. Saat offline, peserta menerima pesan gagal dan dapat mencoba kembali setelah koneksi pulih.

- SIK-05 sedang dikerjakan. Persetujuan aktif mencatat versi dan waktu tindakan peserta, menyimpan riwayat lama, dan membatasi penerimaan aktivitas. Pengujian HTTP membuktikan versi lama ditolak pada AR, materi, checklist dan tes, serta dua persetujuan serentak hanya menghasilkan satu bukti. Edge 390 px membuktikan peserta dapat keluar tanpa menyetujui, masuk kembali, lalu menyetujui dan mencapai Beranda. Gladi pergantian versi memakai image yang sama pada dua server lokal. Edge membuktikan sesi lama diarahkan ke persetujuan baru dan membaca konfigurasi server. PostgreSQL mempertahankan bukti dan waktu kedua versi. Redaksi, masa simpan dan kontak resmi masih perlu disahkan penanggung jawab.
- SIK-06 sedang dikerjakan. Halaman Tes dan API konten hanya mengirim data soal yang diperlukan untuk menjawab. Server memvalidasi kelengkapan dan menyimpan satu hasil final untuk pretest dan posttest. Uji unit penyaringan dan penilaian lulus. Instrumen kini disalin per angkatan, pengiriman memeriksa versi dan analitik membaca versi yang tersimpan pada hasil. Hasil sebelumnya tanpa versi tetap tampil sebagai nilai. Uji integrasi PostgreSQL juga memastikan nilai lama, termasuk 0 tanpa waktu selesai, tetap utuh saat peserta mengirim ulang. Uji integrasi PostgreSQL terisolasi membuktikan perubahan bank soal tidak mengubah salinan angkatan lama dan dua kiriman bersamaan menghasilkan satu hasil final. RLS aktif dan akses baca anon serta authenticated ditolak pada tabel versi soal. Koreksi administratif tersedia pada rapor. Uji PostgreSQL memastikan nilai awal, jawaban, pengajar dan alasan tersimpan, satu dari dua koreksi serentak ditolak, serta CSV memakai nilai terbaru. Playwright memastikan peserta dapat membuka Lihat Nilai sejak halaman dimuat meski API konten tidak tersedia. Tombol mengulang tes hilang setelah pengiriman final dan hasil tetap sama ketika permintaan dikirim ulang. Koreksi 50 ke 60 muncul di riwayat serta CSV. Uji Edge memastikan pretest offline menampilkan status menunggu di layar tes dan daftar tes, lalu menampilkan nilai otomatis setelah server mencatat satu hasil final. Waktu pembahasan masih menunggu keputusan instruktur.
- SIK-07. Beranda dan rapor membedakan modul tersedia, dibuka, dan diselesaikan. Modul kosong tidak ikut target progres. Playwright mencocokkan modul, sesi AR, checklist, pretest, posttest, serta rubrik dengan rekap dan CSV, termasuk kondisi kamera ditolak dan sinkronisasi offline. Uji HTTP menolak penyelesaian dan skor kuis modul kosong, termasuk skor nol, serta membuktikan pengiriman ulang tidak menambah progres. Edge memastikan Materi dan Tes mencerminkan penghapusan log saat dimuat ulang pada browser yang sama. Uji unit mencocokkan data server dengan perubahan yang masih ada di antrean peserta.

- SIK-08. Beranda menampilkan satu tindakan berikutnya berdasarkan progres dan tautan Galeri di bagian atas. Masuk membedakan instruksi peserta dan instruktur. Uji Edge memeriksa pretest, perubahan tombol menjadi Lanjutkan materi, dan akses Galeri. Uji HTTP dengan dua angkatan memastikan HTML awal Beranda mengambil judul unit dari sesi peserta. Observasi peserta sasaran tanpa arahan masih terbuka.
- SIK-09. Palet studio diterapkan pada halaman peserta dan PWA. Fokus AR dan navigasi terlihat. Menu mobile bisa ditutup dengan Escape dan fokus kembali ke tombol. Uji reflow mencakup delapan rute peserta di 360, 390, 768, dan 1280 px, serta teks Beranda 200%. Tujuh pasangan teks utama mencapai setidaknya 4,5:1 dan batas kontrol mencapai 3:1. Edge pada 360 dan 390 px membuktikan ukuran sasaran sentuh 44 piksel pada navigasi bawah dan tautan belajar serta satu elemen fokus per tautan. Pemilih tahap dan tombol Ambil Foto diperiksa pada 360 px. Uji perangkat fisik masuk pilot.

- SIK-10 sedang dikerjakan. Bab Korektor memiliki latihan memilih zona dan warna, umpan balik berbeda untuk area dan warna, perbandingan ilustrasi luas totolan, serta tautan ke AR Tahap 2 dan langkah praktik. Edge 360 dan 390 px membuktikan kedua kasus, penanda 3/8 dengan kamera sintetis, kembali ke bab dan membuka langkah praktik. Gambar contoh studio bawaan tersimpan sebagai tiga JPEG di public/materi. Tautan bacaan pihak ketiga berfungsi sebagai bacaan tambahan. Audit C2PA mendata ketiga contoh sebagai aset dengan klaim pembuatan dan penyuntingan memakai AI. Hash dan tanda tangan cocok, sedangkan rantai sertifikat belum tepercaya terhadap daftar yang diperiksa. Akun pembuat, sumber referensi, dan izin penggunaan di kelas masih perlu dikonfirmasi. Regresi Playwright memeriksa umpan balik salah zona dan salah warna, perbandingan luas totolan, serta posisi layar saat peserta kembali dari kamera ke latihan atau langkah praktik. Validasi teknik dan izin aset oleh instruktur masih terbuka.
- SIK-11 sedang dikerjakan. Tiga bab bawaan memiliki panduan tahap 0 sampai 7 beserta zona, teknik, hasil yang diamati, dan tugas praktik pada model. Tahap 7 punya perbandingan pipi, rahang, dan tulang hidung pada foto. Edge 360 dan 390 px membuktikan panduan di ketiga bab, tiga pilihan perbandingan, penanda AR 8/8, serta tombol kembali ke bagian materi dan langkah praktik yang sama. Playwright memeriksa tiga petunjuk perbandingan dan posisi layar saat kembali dari tahap 7 di Studio AR. Tinjauan instruktur dan observasi praktik pada model menunggu pilot.
- SIK-12 sedang dikerjakan. Kedelapan teks instruksi di Studio AR cocok dengan tabel FSD. Instruksi tahap dapat membungkus di layar kecil, kontrol penempatan titik berada di bawah kamera, dan panel bawah dibatasi agar pratinjau tetap terlihat. Auto-Scan opsional. Ketukan mengikuti gambar kamera setelah pemotongan layar. Foto Galeri memakai bingkai pratinjau yang sama. Uji renderer memeriksa potongan pada kedua sumbu dan arah cermin. Playwright memeriksa PNG yang disimpan pada lebar 360 dan 390 piksel. Mode simulasi diberi label dan foto simulasi ditandai di Galeri. Uji Edge 360 dan 390 px dengan stream sintetis membuktikan urutan 0 sampai 7 kembali ke 0, instruksi terbaca, tahap terakhir menyimpan foto lokal, penempatan titik berhenti saat pelacakan hilang, dan petunjuk hilang setelah pelacakan pulih. Kenaturalan lapisan, ketepatan posisi pada wajah nyata, izin kamera dan performa perangkat fisik masih perlu diperiksa. Contoh kondisi kulit tahap 0 mengikuti wajah kamera dan masih terlihat pada primer. Korektor membedakan bekas jerawat gelap dari kemerahan dan tetap menampilkan contoh bawaan saat titik manual ditambah. Sisi kanan memakai hasil tahap 6 yang sama dan pembagi mengikuti tengah wajah. Build, tiga uji renderer, dan sepuluh skenario browser lulus. Bedak melindungi zona highlight pada Canvas 2D dan WebGL. Empat uji renderer dan uji piksel dengan mode cermin aktif maupun nonaktif lulus. Uji Edge juga memastikan MediaPipe lokal mendeteksi wajah dari foto contoh, kehilangan pelacakan pada bingkai kosong, dan mendeteksi kembali tanpa mode simulasi wajah.
- SIK-13. Kelola Konten kini membuka editor bagian modul, foto contoh dari aset Sikatri, kuis, tes pilihan ganda, dan angket. Draf disimpan terpisah dan penerbitan mencatat riwayat versi. PostgreSQL terisolasi membuktikan penolakan soal tidak valid, konflik revisi, satu penerbitan saat dikirim serentak, dan penggunaan instrumen lama oleh angkatan sebelumnya. Edge 390 px dengan Auth tiruan membuktikan akses API peserta ditolak, draf bertahan setelah muat ulang, gambar terlihat dalam pratinjau, dan perubahan tampil pada modul peserta sesudah terbit. Uji browser juga membuktikan soal dapat disunting, dipratinjau dan diterbitkan tanpa mengganti instrumen pada API peserta angkatan sebelumnya. Uji Playwright juga membuktikan modul tambahan yang terbit memakai contoh dari instruktur di daftar dan detail. Contoh studio dan pratinjau hasil tiga bab bawaan tetap sesuai topiknya. Basis data perlu diperbarui sebelum uji di lingkungan rilis.
- SIK-14 sedang dikerjakan. Rapor instruktur punya rubrik praktik enam indikator dan catatan perbaikan. Praktik peserta menampilkan hasilnya setelah disimpan. PostgreSQL sementara membuktikan skor nol berbeda dari belum dinilai, pengajar luar ditolak, revisi tercatat dan nilai teori tetap. Formulir diuji di Edge 390 px dengan respons fixture. Skala 0 sampai 3 berbobot sama merupakan rubrik awal yang perlu disahkan instruktur. Formulir rubrik kini juga diuji pada rapor nyata di paket standalone dengan PostgreSQL dan Auth tiruan. Uji dua pengajar membuktikan konflik revisi mempertahankan isian sementara, menampilkan hasil terbaru, dan mencatat revisi berikutnya hanya setelah pengajar menyimpan.
- SIK-15 sedang dikerjakan. Rekap dan CSV sudah dicocokkan dengan data uji. Ringkasan membuka angkatan aktif, membedakan nilai 0 dari hasil kosong, menampilkan peserta yang masih perlu dinilai praktik, dan mencantumkan versi instrumen serta dasar penilaian teori. Perubahan rata-rata kelas dan per kompetensi memakai pasangan pretest dan posttest dari peserta yang sama. Peta menampilkan jumlah pasangan, memakai satuan poin persentase, serta menandai kompetensi tanpa jawaban posttest sebagai Belum dinilai. Uji PostgreSQL dan Edge membuktikan dua nilai dari peserta berbeda tidak menghasilkan peningkatan kelas dan unduhan CSV mengikuti angkatan yang dipilih. Ambang ketuntasan masih perlu disahkan instruktur. Kamus kolom tersedia di [CSV-REKAP-SIKATRI.md](CSV-REKAP-SIKATRI.md).

- SIK-16. Build Docker standalone, lint, typecheck, 13 uji unit, 9 skenario integrasi PostgreSQL, audit SQL demo lama, dan 21 skenario Playwright lulus di lingkungan terisolasi. Regresi menahan respons pembukaan AR sampai peserta kembali ke Beranda. Aplikasi tetap mencatat tepat satu sesi selesai. Laporan dan langkah pengulangan tersedia di [TESTING.md](../TESTING.md). Hasil kamera dan performa perangkat fisik masuk SIK-17.
- SIK-17. Petunjuk dan lembar pilot tiga kelas HP tersedia di [TESTING.md](../TESTING.md). Studio AR menampilkan rata-rata FPS pada layar HP. Uji browser 360 px dan PostgreSQL membuktikan sesi dengan sampel menyimpan FPS terukur dan sesi yang ditutup sebelum ada sampel menyimpan nilai kosong. Lighthouse Mobile pada Beranda lokal mencatat Performance 97 dan Accessibility 100. Panduan membedakan waktu buka Beranda pada 4G dari durasi login serta memeriksa pemasangan PWA langsung di HP. Edge pada profil uji kini mengenali manifest dan tidak melaporkan kesalahan pemasangan. Skenario Playwright membuka Beranda saat offline dan memuat ulang setelah koneksi pulih. Pilot kelas, kamera fisik, dan pengukuran 4G masih terbuka.
- SIK-18. Prosedur rilis, backup, pemulihan, penutupan kelas dan penghapusan tersedia di [DOCKER_DEPLOY.md](../DOCKER_DEPLOY.md). Pemulihan ulang mencocokkan 34 peserta dan 7 hasil tes final serta sidik data. Image Node.js 22 dibangun tanpa kredensial database dan berjalan dengan pengguna non-root di Compose. Proxy HTTPS lokal lulus pengujian redirect, login dan keluar, kamera virtual, PWA, rapor akses dan ekspor. Paket terbaru menjalankan 15 skenario Playwright. Gladi pemulihan terbaru mencocokkan sidik 20 tabel dan view rekap, lalu membuktikan login instruktur dan peserta, rapor, CSV, serta pembatasan pengajar melalui HTTPS lokal dari database hasil pulih. Uji transaksi tunggal memastikan kegagalan tidak menyisakan pemulihan sebagian. Skrip pembaruan dari commit 05967c6 menerapkan skema dan RLS dalam satu transaksi. Uji PostgreSQL mempertahankan seluruh kolom lama pada kelas, peserta, jawaban, nilai, log AR, progres dan view rekap. Galat uji membatalkan seluruh pembaruan. Penerimaan di lingkungan penelitian, sertifikat publik dan pilot HP masih terbuka.

## Lingkup serah terima

Serah terima mencakup build yang berjalan lokal, kode di Git, dan Docker Compose untuk VPS. Domain dan penerapan VPS dilakukan pemilik saat infrastrukturnya siap. Penghapusan data dilakukan manual oleh instruktur. Pilot awal terjadwal memakai Android kelas menengah dan iPhone 16. Bukti pilot dicatat saat perangkat tersedia.

## Status penerimaan per tiket

Bukti teknis berasal dari [laporan pengujian](../TESTING.md). Penerimaan kelas dicatat menggunakan perangkat dan lingkungan yang akan dipakai untuk penelitian.

| Tiket | Status | Bukti atau syarat yang masih terbuka |
|---|---|---|
| SIK-01 | Terverifikasi lokal | Acuan, panduan, dan modul kosong sudah diperiksa. |
| SIK-02 | Menunggu tinjauan data rilis | Penanggung jawab mengonfirmasi status kelas dari seed lama jika laporan audit menemukan kandidat. |
| SIK-03 | Terverifikasi lokal | Cakupan akses, penugasan, pembatalan, dan konfirmasi hapus log sudah diuji. |
| SIK-04 | Menunggu pilot HP | Ulangi uji dua akun pada satu HP fisik dan cocokkan foto lokal serta hasil sinkronisasi. |
| SIK-05 | Menunggu persetujuan | Sahkan redaksi, masa simpan, dan kontak permintaan penghapusan. |
| SIK-06 | Menunggu keputusan instruktur | Sepakati waktu pembahasan dan periksa penyajian hasil sesuai keputusan itu. |
| SIK-07 | Terverifikasi lokal | Beranda, rapor dan CSV sudah dicocokkan dengan aktivitas dan hasil uji. |
| SIK-08 | Menunggu pilot peserta | Amati peserta menemukan aksi berikutnya dan Galeri tanpa arahan. |
| SIK-09 | Terverifikasi lokal | Kontras, fokus, sasaran sentuh, dan tata letak sudah diperiksa. Pengamatan pada HP dicatat di SIK-17. |
| SIK-10 | Menunggu validasi materi | Sahkan teknik Korektor serta konfirmasi asal dan izin gambar. Metadata tiga contoh sudah diperiksa. |
| SIK-11 | Menunggu validasi materi dan pilot | Tinjau materi delapan tahap dan amati praktik peserta pada model. |
| SIK-12 | Menunggu pilot HP | Nilai posisi produk, pembauran, kenaturalan dan pembagian hasil pada wajah asli. |
| SIK-13 | Terverifikasi lokal | Editor, draf, penerbitan dan versi instrumen sudah diuji. Uji URL rilis dicatat di SIK-18. |
| SIK-14 | Menunggu pengesahan rubrik | Sahkan indikator dan skala, lalu gunakan rubrik pada contoh praktik. |
| SIK-15 | Menunggu pengesahan ketuntasan | Konfirmasi ambang yang dipakai pada rapor. |
| SIK-16 | Terverifikasi lokal | Bukti build dan pengujian paket tercatat untuk lingkungan uji. |
| SIK-17 | Menunggu pilot | Jalankan tiga kelas HP dan catat FPS, waktu buka Beranda pada 4G, instalasi PWA, dan temuan peserta. |
| SIK-18 | Menunggu rilis | Cocokkan skema tujuan, HTTPS publik, Auth dan Storage, lalu catat keputusan kesiapan sebelum kelas penelitian. |

## Urutan mulai

Mulai paralel pada 01, 02, 04, persiapan materi 10 dan skenario uji 16. Gunakan keputusan A–D sebagai acuan implementasi dan pengujian. Uji satu bab Korektor sebelum memperluas ke semua tahap.

## SIK-01 · Selaraskan acuan produk dan panduan kelas

**Prioritas** P0 · **Dependensi** —

FSD aktif sudah menetapkan rias korektif. Selaraskan README, Panduan, Tentang, bantuan di layar, dan petunjuk deploy dengan alur belajar bawaan.

**Diterima jika** Peserta dapat mengikuti petunjuk dari Masuk sampai Tes di Sikatri. Semua istilah, gambar dan contoh pada alur aktif mengacu pada rias korektif delapan tahap. Periksa tautan lama dan perilaku modul kosong.

## SIK-02 · Pisahkan demo dan angkatan penelitian

**Prioritas** P0 · **Dependensi** —

Pisahkan inisialisasi kelas asli dari pengisian profil, kredensial, persetujuan dan nilai contoh. Periksa panduan Docker dan perintah seed.

**Diterima jika** Pada database uji, pembuatan kelas menghasilkan akun unik dan progres kosong. Menjalankan ulang proses tidak mengubah persetujuan, kode akses, atau nilai asli. Rekap dan CSV penelitian mengecualikan akun demo.

Peserta susulan dapat ditambahkan oleh pengajar yang berhak ke angkatan yang sama. Kode baru tampil sekali. Peserta baru mengikuti persetujuan dan instrumen angkatannya. Uji dua pengiriman bersamaan dan pastikan hasil peserta lama terjaga.

## SIK-03 · Batasi akses instruktur dan lindungi penghapusan

**Prioritas** P0 · **Dependensi** —

Terapkan kebijakan akses yang disahkan pada halaman, analitik, ekspor, detail peserta, reset kode, dan hapus log. Jelaskan bahwa hapus log turut menghapus jawaban dan nilai.

**Diterima jika** Uji dua instruktur dan dua angkatan. Tiap instruktur hanya bisa mengakses dan mengubah angkatan yang ditugaskan. Uji juga satu angkatan bersama yang dapat dikelola oleh kedua pengajarnya. Sebelum menghapus, instruktur melihat angkatan dan jenis data terdampak. Pembatalan mempertahankan seluruh data. Keputusan A.

## SIK-04 · Isolasi foto, jawaban dan antrean per peserta

**Prioritas** P0 · **Dependensi** —

Tinjau IndexedDB, localStorage, logout, antrean AR, dan cache service worker. Tentukan penanganan data lama yang belum memiliki pemilik.

**Diterima jika** Pada satu HP uji, A mengambil foto dan bekerja offline, kemudian B masuk. B tidak melihat data A. Saat online, aktivitas A tidak tercatat atas nama B. Pengiriman ulang tidak menggandakan progres atau sesi. Foto tetap lokal.

## SIK-05 · Sesuaikan persetujuan dengan data sebenarnya

**Prioritas** P0 · **Dependensi** 02, 03

Jelaskan data identitas, jawaban, nilai, aktivitas dan foto lokal dengan bahasa peserta. Jelaskan penggunaan nama pada rapor internal dan kode pada CSV penelitian. Tetapkan masa simpan dan kontak permintaan penghapusan bersama penanggung jawab.

**Diterima jika** Instruktur menyetujui redaksi. Server merekam versi dan waktu persetujuan nyata. Sesi yang belum menyetujui tidak dapat mencatat aktivitas penelitian. Informasi di layar cocok dengan data yang disimpan dan diekspor. Keputusan B.

## SIK-06 · Jaga keutuhan tes dan angket

**Prioritas** P0 · **Dependensi** —

Simpan versi instrumen dan jawaban tiap pengiriman yang sah. Periksa data yang dikirim dari halaman Tes maupun API konten. Terapkan satu pengiriman final per pretest dan posttest. Pisahkan kuis belajar yang boleh diulang. Sepakati waktu membuka pembahasan.

**Diterima jika** Kunci tidak terkirim sebelum waktu pembahasan yang disepakati. Server memeriksa semua butir wajib dan rentang jawaban. Kiriman ganda tidak mengubah hasil final. Koreksi administratif menyimpan alasan dan hasil awal dapat ditelusuri. Rapor lama tetap sama ketika soal baru diterbitkan. Keputusan C.

## SIK-07 · Samakan arti progres di seluruh aplikasi

**Prioritas** P1 · **Dependensi** 06

Bedakan membuka materi, menyelesaikan materi, membuka kamera, menjalani latihan, menyelesaikan praktik dan mengirim tes. Gunakan bukti kejadian yang sama di Beranda, rapor dan ekspor.

**Diterima jika** Membuka tes lalu kembali tidak menandainya selesai. Menolak kamera tidak menyelesaikan latihan. Praktik dan posttest memiliki status terpisah. Uji putus koneksi, sinkron ulang dan data lama. Keputusan D untuk ketuntasan praktik.

## SIK-08 · Rancang dan uji alur mobile peserta

**Prioritas** P1 · **Dependensi** 01, 07

Prototipe Masuk, Beranda, Materi, AR dan Praktik untuk peserta sasaran. Utamakan aksi belajar berikutnya, contoh hasil dan kamera. Pertahankan ruang untuk petunjuk privasi.

**Diterima jika** Pada 360 dan 390 px, contoh isian terbaca, jalur instruktur jelas, dan satu aksi utama sesuai progres. Uji peserta baru dan peserta yang kembali. Catat apakah mereka menemukan tahap berikut dan foto hasil tanpa arahan.

## SIK-09 · Terapkan tema dan navigasi yang dapat diakses

**Prioritas** P1 · **Dependensi** 08

Gunakan arah visual studio rias yang disetujui. Atur tipografi, warna status, ukuran kontrol, fokus dan tata letak. Sertakan Masuk, Beranda, Galeri, Panduan, Tentang dan halaman offline.

**Diterima jika** Teks biasa mencapai rasio 4,5 terhadap 1. Kontrol sentuh mengikuti target FSD 44 × 44 px. Status dapat dikenali lewat teks. Periksa keyboard, pembesaran teks, mobile dan desktop serta pesan gagal dan kosong.

## SIK-10 · Bangun satu bab percontohan Korektor

**Prioritas** P1 · **Dependensi** 01

Siapkan naskah dan contoh visual bersama instruktur. Alurnya mengamati wajah, menentukan area dan produk, melihat teknik membaurkan, mencoba tahap 2 di kamera, lalu memeriksa hasil pada model.

**Diterima jika** Contoh kemerahan dan area gelap memiliki umpan balik khusus. Peserta dapat melihat koreksi tepat dan berlebihan, membuka tahap yang sesuai, dan kembali ke bab. Instruktur memvalidasi teknik, aset dan izin penggunaannya.

## SIK-11 · Lengkapi materi dan praktik tahap 0 sampai 7

**Prioritas** P1 · **Dependensi** 10

Terapkan pola bab percontohan ke tiga bab bawaan. Tiap tahap punya tujuan, zona, teknik, hasil yang diamati dan tugas praktik. Beri tahap 7 latihan membandingkan hasil di zona yang sama.

**Diterima jika** Instruktur meninjau matriks delapan tahap. Semua materi, contoh dan kuis dapat dipakai dari Sikatri. Peserta dapat berpindah ke tahap AR yang relevan dan kembali. Pada model, peserta dapat menjelaskan pilihan produk dan mengecek pembauran.

## SIK-12 · Periksa dan sempurnakan simulasi kamera

**Prioritas** P1 · **Dependensi** 01, 08

Bandingkan implementasi dengan tabel delapan tahap di FSD. Tinjau akumulasi lapisan, zona anatomi, simulasi awal, mode tap manual, hasil foto, dan perilaku saat pelacakan gagal.

**Diterima jika** Ketuk pada mode biasa mengurutkan 0–7 lalu kembali ke 0. Instruksi dan nomor selalu sesuai. Kiri tahap 0 dan kanan hasil tahap 6 pada wajah yang sama. Kontrol lanjutan tidak menutupi zona yang dipelajari. Mode simulasi ditandai jelas. Instruktur menilai kenaturalan di perangkat fisik.

## SIK-13 · Sediakan editor materi dan instrumen untuk instruktur

**Prioritas** P1 · **Dependensi** 06, 10

Lengkapi Kelola Konten dengan editor bagian modul, aset, latihan dan soal, validasi isian, pratinjau peserta serta penerbitan versi.

**Diterima jika** Instruktur dapat mengubah satu contoh, mempratinjau, lalu menerbitkannya tanpa menyunting kode. Draf tidak langsung tampil ke peserta. Penerbitan versi baru mempertahankan interpretasi hasil angkatan sebelumnya.

## SIK-14 · Tentukan bukti praktik pada model

**Prioritas** P1 · **Dependensi** 01

Instruktur membuka peserta dari kelas yang ditugaskan, mengisi rubrik praktik pada model, lalu menyimpan nilai dan catatan perbaikan. Sepakati indikator dan skala rubrik bersama instruktur.

**Diterima jika** Instruktur menilai satu contoh praktik dengan rubrik yang disahkan dan dapat membuka kembali nilai serta catatan perbaikannya. Checklist mandiri, skor teori dan hasil observasi dapat dibedakan di rekap. Keputusan D.

## SIK-15 · Rekonsiliasi dashboard, rapor dan ekspor

**Prioritas** P1 · **Dependensi** 02, 03, 06, 07, 14

Tampilkan kelas aktif, peserta yang butuh tindak lanjut, dasar perhitungan dan hasil yang belum tersedia. Buat kamus kolom CSV dan konfirmasi ambang ketuntasan dengan instruktur.

**Diterima jika** Cocokkan jawaban, skor, progres, jumlah peserta dan filter kelas dengan data uji yang dihitung manual. Nilai kosong berbeda dari nol. Rapor instruktur kelas menampilkan nama serta nilai praktik dan teori berdampingan. CSV penelitian mengidentifikasi peserta hanya dengan kode. Rapor menjelaskan dasar rekomendasi dan versi instrumen.

## SIK-16 · Buktikan alur satu angkatan di lingkungan uji

**Prioritas** P0 · **Dependensi** 02–07, 15

Buat data uji terisolasi untuk login, persetujuan, materi, tes, AR, praktik, rapor dan CSV. Perbarui skenario Playwright dan laporan pengujian yang masih menggambarkan alur lama.

**Diterima jika** Simpan hasil build, lint, typecheck, E2E dan pengecekan data per versi rilis. Sertakan tes dua akun satu HP, dua instruktur, offline, pengiriman ganda serta pengecekan payload privasi. Catat pengujian yang dilewati.

## SIK-17 · Pilot kelas dan uji perangkat

**Prioritas** P1 · **Dependensi** 09, 11–13, 16

Instruktur dan peserta sasaran mencoba alur lengkap dengan kamera asli. Uji minimal tiga kelas HP sesuai FSD, cahaya ruang kelas, gerak kepala, izin ditolak dan koneksi terputus.

**Diterima jika** Catat model HP, browser, waktu muat, FPS, ketepatan zona, keterbacaan instruksi dan keberhasilan tugas. Bandingkan dengan target FSD. Catat persetujuan instruktur atas hasil rias dan temuan peserta beserta tindak lanjutnya.

## SIK-18 · Siapkan prosedur rilis dan pemulihan data kelas

**Prioritas** P0 · **Dependensi** 02, 03, 05, 16, 17

Susun langkah membuat angkatan bersih, memeriksa konten aktif, mencadangkan data, memulihkan cadangan, menutup kelas dan menangani penghapusan.

**Diterima jika** Operator mempraktikkan pemulihan di lingkungan uji dan mencocokkan jumlah peserta serta hasil tes. Penanggung jawab kelas memeriksa daftar kesiapan dan mencatat keputusan sebelum pengambilan data penelitian.
