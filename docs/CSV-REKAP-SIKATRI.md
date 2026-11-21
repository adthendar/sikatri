# Kamus CSV rekap Sikatri

Unduh dari **Ringkasan Angkatan / Unduh CSV**. File mengikuti pilihan angkatan dan akses instruktur. Kelas bertanda demo dan akun DEMO-01 dikecualikan. Data peserta dikenali dengan kode. CSV tidak memuat nama peserta, catatan instruktur, atau foto wajah.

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
| nilai_praktik | Nilai observasi terbaru dari instruktur pada skala 0 sampai 100. Versi awal memakai enam indikator berbobot sama, masing-masing berskala 0 sampai 3. |
| versi_rubrik_praktik | Versi rubrik yang digunakan untuk nilai praktik yang diekspor. |
| praktik_dinilai_at | Waktu observasi terakhir disimpan dalam ISO 8601 UTC. |

Sel kosong pada kolom nilai berarti hasil belum ada. Angka 0 adalah nilai atau jumlah yang tercatat. Kolom pembukaan tes berisi `true` atau `false`. Ringkasan ketuntasan teori di aplikasi memakai hasil tes. Status checklist dan penilaian observasi praktik tampil secara terpisah.

Rapor menampilkan ID salinan angkatan, judul, tanggal salin, dan jumlah butir pada hasil pretest dan posttest yang memiliki instrumen. Nilai lama tanpa salinan tetap bisa dibaca. Rincian per butir menunggu instrumen asal tersedia. Peningkatan rata-rata hanya menghitung peserta yang mempunyai kedua hasil. Rata-rata kuis CSV menghitung skor yang pernah tercatat, sementara ketuntasan materi di rapor menghitung modul yang masih aktif.
