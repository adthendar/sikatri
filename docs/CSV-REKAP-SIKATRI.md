# Kamus CSV rekap Sikatri

Unduh dari **Ringkasan Angkatan / Unduh CSV**. File mengikuti pilihan angkatan dan akses instruktur. Rekap hanya memuat angkatan penelitian. Angkatan uji coba, demo dan akun DEMO-01 dikecualikan. Data peserta dikenali dengan kode. CSV tidak memuat nama peserta, catatan instruktur, atau foto wajah.

| Kolom | Arti |
|---|---|
| kode_peserta | Kode peserta yang unik. |
| angkatan | Nama angkatan. |
| materi_dibuka | Jumlah modul yang pernah dibuka peserta. |
| total_materi | Jumlah modul aktif. |
| total_buka_materi | Jumlah kejadian pembukaan modul yang tercatat. |
| jumlah_sesi_ar | Jumlah sesi kamera yang tercatat, termasuk sesi yang masih terbuka. |
| total_detik_ar | Jumlah durasi sesi AR yang tercatat dalam detik. |
| total_foto_ar | Jumlah foto yang dicatat sebagai aktivitas AR. Foto tetap di perangkat peserta. |
| variasi_sikatri_dicoba | Jumlah preset berbeda dengan ID yang tercatat pada aktivitas AR. |
| langkah_selesai | Jumlah langkah pada checklist mandiri peserta yang dicentang. |
| total_langkah | Jumlah langkah praktik yang tersedia. |
| pretest_dibuka | Apakah ada catatan pembukaan pretest. |
| posttest_dibuka | Apakah ada catatan pembukaan posttest. |
| last_login_at | Waktu masuk terakhir dalam ISO 8601 UTC. |
| nilai_pretest | Nilai pretest skala 0 sampai 100 yang berlaku, termasuk koreksi administratif. |
| nilai_posttest | Nilai posttest skala 0 sampai 100 yang berlaku, termasuk koreksi administratif. |
| skor_literasi_digital | Indeks angket literasi digital dalam persen terhadap skor maksimum instrumen. |
| skor_efikasi_diri | Indeks angket efikasi diri dalam persen terhadap skor maksimum instrumen. |
| rata_kuis_materi | Rata-rata skor kuis modul yang telah tercatat. |
| nilai_praktik | Umpan balik latihan aplikasi dari observasi terbaru dari instruktur pada skala 0 sampai 100. Versi awal memakai enam indikator berbobot sama, masing-masing berskala 0 sampai 3. |
| versi_rubrik_praktik | Versi rubrik yang digunakan untuk nilai praktik yang diekspor. |
| praktik_dinilai_at | Waktu observasi terakhir disimpan dalam ISO 8601 UTC. |

Nama kolom praktik dipertahankan untuk kompatibilitas. `nilai_praktik`, `versi_rubrik_praktik` dan `praktik_dinilai_at` hanya menjelaskan umpan balik latihan aplikasi. Dua penilai eksternal mencatat unjuk kerja penelitian (Y1) secara terpisah di luar aplikasi dengan rubrik 13 aspek berskala 1 sampai 4.

## Kolom tambahan rekap penelitian

| Kolom | Arti |
|---|---|
| jenis_angkatan | Selalu PENELITIAN. |
| ld_1 hingga ld_6, ed_1 hingga ed_6 | Jawaban mentah 1 sampai 5 menurut ID ld-1 hingga ld-6 (literasi digital) dan ed-1 hingga ed-6 (efikasi diri). |
| rata_literasi_digital, rata_efikasi_diri | Rata-rata skor butir masing-masing angket pada skala 1 sampai 5, dua desimal. |
| benar_pretest, benar_posttest | Jumlah benar dari jawaban asli terhadap kunci dalam salinan instrumen peserta. Koreksi administratif tidak mengubah hitungan ini. |
| pre_benar_*, post_benar_* | Jumlah benar per kompetensi pada pretest dan posttest (0 sampai 4 pada formulir 20 soal). Akhiran kolom adalah analisis_kulit_primer, color_corrector, teknik_foundation, pemetaan_shading, dan highlight_bedak. |
| jendela_mulai, jendela_akhir | Waktu pretest selesai sampai posttest dibuka atau waktu ekspor jika posttest belum dibuka. Format ISO 8601 UTC. |
| detik_ar_jendela | Jumlah durasi tercatat sesi yang mulai dalam jendela, dipotong di akhir jendela. Bagi 60 untuk memperoleh X2 dalam menit. |
| jumlah_sesi_ar_jendela | Banyak sesi yang dimulai sejak awal jendela sampai sebelum akhir, termasuk sesi terbuka yang durasinya belum tersimpan. |
| persen_modul_dibuka | materi_dibuka dibagi total_materi dikali 100. Kosong jika tidak ada materi aktif. |
| detik_ar_aktif_jendela | Analisis sensitivitas. Jumlahkan selang antar-event berurutan dalam tiap sesi terpilih sampai batas akhir jendela. Batasi setiap selang paling lama 120 detik, lalu bulatkan total ke bawah dalam detik. Sesi tanpa pasangan event menyumbang nol. |
| jumlah_wajah_hilang_jendela | Banyak kejadian wajah hilang dalam jendela pada sesi terpilih. |
| jumlah_hapus_titik, jumlah_geser_titik, jumlah_tambah_titik_manual, jumlah_scan_ulang | Banyak kejadian tiap tindakan koreksi dalam jendela pada sesi terpilih. |
| detik_ar_dalam_kelas, detik_ar_luar_kelas | Bagian detik_ar_jendela menurut jam mulai sesi dalam WIB (Asia/Jakarta). Sesi lintas batas tetap mengikuti kategori saat mulai. Jika jadwal kosong, kedua kolom kosong. |

Pilih angkatan di halaman Peserta dan buka **Jadwal kelas mingguan (WIB)** untuk mengatur jam kelas. Jadwal berlaku pada saat ekspor untuk semua sesi angkatan. Hari 0 adalah Minggu dan 6 adalah Sabtu. Jam mulai termasuk, jam selesai dikecualikan. Jika pretest belum selesai atau posttest dibuka sebelum pretest selesai, kolom jendela dan statistik AR terkait kosong.

## Jawaban per butir

Di halaman Peserta, pilih satu angkatan penelitian atau uji coba lalu klik **Unduh jawaban per butir (CSV)**. Setiap baris berisi `kode_peserta`, `jenis_instrumen`, `id_butir`, `kompetensi_atau_dimensi`, `jawaban` (indeks pilihan mulai dari 0 atau skor angket 1 sampai 5), `benar` (1 benar, 0 salah, kosong untuk angket) dan `instrumen_id` (ID salinan yang digunakan). Hasil tanpa salinan atau tanpa jawaban tidak menghasilkan baris. Untuk proporsi benar, kelompokkan menurut instrumen dan ID butir lalu hitung rata-rata kolom `benar`.

## Membaca hasil

Sel kosong pada kolom nilai berarti hasil belum ada. Angka 0 adalah nilai atau jumlah yang tercatat. Kolom pembukaan tes berisi `true` atau `false`. Ringkasan ketuntasan teori di aplikasi memakai hasil tes. Status checklist dan penilaian observasi praktik tampil secara terpisah.

Rapor menampilkan ID salinan angkatan, judul, tanggal salin, dan jumlah butir pada hasil pretest dan posttest yang memiliki instrumen. Nilai lama tanpa salinan tetap bisa dibaca. Rincian per butir menunggu instrumen asal tersedia. Peningkatan rata-rata hanya menghitung peserta yang mempunyai kedua hasil. Rata-rata kuis CSV menghitung skor yang pernah tercatat, sementara ketuntasan materi di rapor menghitung modul yang masih aktif.

## Urutan form tes pengetahuan

Kolom `form_pretest` dan `form_posttest` berisi A atau B sesuai form yang dibuka peserta. Sel kosong berarti belum ada catatan pembukaan. Nomor akhir kode peserta ganjil mendapat A lalu B. Nomor genap mendapat B lalu A. Urutan disimpan pada akun, termasuk peserta susulan. Peserta yang sudah membuka salah satu tes sebelum migrasi mempertahankan urutan A lalu B.

Dalam ekspor per butir, `jenis_instrumen` menunjukkan fase pengerjaan. ID butir `pre-...` berasal dari bank A dan `post-...` dari bank B, terlepas dari fase. Gunakan `instrumen_id` untuk mencocokkan versi soal.
