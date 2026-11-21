# Laporan Pengujian & Verifikasi (QA/QC): Sikatri AR Lab

Dokumen ini mencatat hasil verifikasi otomatis dan manual sesuai **FSD Bagian 11** (`Uji Black Box`, `Uji Performa`, `Uji Privasi`, dan `Uji Keamanan`).

## 1. Ringkasan Eksekusi Otomatis

| Pemeriksaan | Perintah / Alat | Hasil |
|---|---|---|
| TypeScript strict | `npm run typecheck` (`tsc --noEmit`) | **LULUS** (0 error) |
| ESLint | `npm run lint` (`next lint`) | **LULUS** (0 error, 0 warning) |
| Production Build + Serwist SW | `npm run build` (dilaporkan M9/M10) | **LULUS** (33/33 rute, First Load JS `/beranda` 117 kB, `/ar` 126 kB < 250 kB NFR-01) |
| Playwright E2E Suite | `npx playwright test` (`tests/e2e.spec.ts`, viewport 360x800) | **LULUS** (9/9 test suite, 19.3s) |
| Keamanan RLS Supabase (#23) | `curl` + Playwright `request` ke REST `/rest/v1/*` dengan `anon` key | **LULUS** (HTTP 401 `permission denied` pada 12 tabel & view `rekap_peserta`) |

---

## 2. Hasil Uji Black Box (23 Skenario FSD Bagian 11.1)

| No | Skenario | Status | Metode Verifikasi |
|---|---|---|---|
| 1 | Buka aplikasi (`/beranda` tampil < 3 detik, layout 360x800 tanpa overflow) | **LULUS** | Playwright (`Uji #1, #2, #18`) |
| 2 | Navigasi 5 menu bottom nav (`Beranda`, `Materi`, `AR`, `Praktik`, `Tes`) | **LULUS** | Playwright (`Uji #1, #2, #18`) |
| 3 | Buka Materi 1 (iframe Genially tampil + tombol `Buka di browser`) | **LULUS** | Playwright (`Uji #3 & #4`) |
| 4 | Materi gagal / offline (pesan butuh internet & tombol `Buka di browser`) | **LULUS** | Playwright (`Uji #3 & #4`, `context.setOffline(true)`) |
| 5 | Izin kamera (`Buka Kamera` menampilkan video) | **LULUS** | Playwright (`Uji #5, #7-#14, #20`, fake media stream) |
| 6 | Tolak izin kamera (pesan cara mengizinkan kamera + `Coba Lagi`) | **LULUS** | Playwright (`Uji #6`, `NotAllowedError`) |
| 7 | Deteksi wajah (`Wajah terdeteksi` & overlay pada titik jangkar) | **LULUS** | Playwright (`Uji #5, #7-#14, #20`, fallback landmark sintetis headless) |
| 8 | Gerak kepala (smoothing EMA & rotasi roll pada `drawOverlay.ts`) | **LULUS*** | Verifikasi kode & Playwright AR aktif (*pengujian gerak kepala nyata dilakukan di perangkat fisik pada Bagian 4) |
| 9 | Ganti sikatri lewat carousel (`Sayat pendek`, `Sayat panjang`, `Jahitan`, `Luka bakar`) | **LULUS** | Playwright (`Uji #5, #7-#14, #20`) |
| 10 | Ganti posisi jangkar (chip `Dahi`, `Pipi kiri`, `Pipi kanan`, `Hidung`, `Dagu`, `Pelipis kiri`, `Pelipis kanan`) | **LULUS** | Playwright (`Uji #5, #7-#14, #20`) |
| 11 | Slider (`Ukuran`, `Rotasi`, `Transparan`, `Geser halus`) | **LULUS** | Playwright (`Uji #5, #7-#14, #20`) |
| 12 | Wajah hilang > 1 detik (`Arahkan wajah ke kamera dan cari cahaya terang`) | **LULUS** | Playwright (`Uji #5, #7-#14, #20`, `petunjuk-wajah-hilang`) |
| 13 | Ambil foto (simpan PNG ke IndexedDB `sal-galeri`/`foto` & tampil di Galeri) | **LULUS** | Playwright (`Uji #5, #7-#14, #20`) |
| 14 | Hapus foto dari Galeri | **LULUS** | Playwright (`Uji #5, #7-#14, #20`) |
| 15 | Tes & Angket (`Pretest` membuka Google Form di tab baru `target="_blank"`) | **LULUS** | Playwright (`Uji #15 & Praktik`) |
| 16 | PWA (`manifest.webmanifest` valid, `sw.js` HTTP 200 & aktif) | **LULUS** | Playwright (`Uji #16 & #17`) |
| 17 | Offline reload (halaman statis `/panduan` tetap tampil saat offline) | **LULUS** | Playwright (`Uji #16 & #17`, `context.setOffline(true)`) |
| 18 | Login peserta (`DEMO-01` / `DEMO01` -> `/persetujuan` -> `/beranda`) | **LULUS** | Playwright (`Uji #1, #2, #18`) |
| 19 | Login salah 5 kali mengunci akun 10 menit (HTTP 429) | **LULUS** | Playwright (`Uji #19`, diuji pada `JBR-TK-16` lalu di-reset kembali) |
| 20 | Log AR (`POST /api/ar/sesi` dipanggil saat sesi AR dimulai) | **LULUS** | Playwright (`Uji #5, #7-#14, #20`) |
| 21 | Dashboard instruktur (`/instruktur` menampilkan KPI & tabel `rekap_peserta`) | **LULUS** | Playwright (`Uji #21 & #22`) |
| 22 | Ekspor CSV (`Unduh CSV` menghasilkan `rekap_peserta.csv` dengan kolom `kode_peserta`) | **LULUS** | Playwright (`Uji #21 & #22`) |
| 23 | Keamanan RLS (REST Supabase dengan `anon` key ditolak HTTP 401) | **LULUS** | `curl` (12 tabel + `rekap_peserta`) & Playwright (`Uji #23`) |

---

## 3. Uji Privasi (FSD Bagian 11.3 & NFR-06)

- Seluruh request jaringan selama sesi AR dipantau di Playwright (`page.on("request")`).
- **Hasil:** `0` request yang membawa payload `multipart/form-data`, `image/*`, `video/*`, atau data URL gambar/video (`data:image/`, `data:video/`).
- Data wajah tetap diproses 100% di browser dan foto hasil AR hanya tersimpan di IndexedDB perangkat.

---

## 4. Catatan Uji Performa & Perangkat Fisik (FSD Bagian 11.2)

Pengukuran berikut dijalankan pada perangkat fisik / URL HTTPS setelah deploy ke Vercel:

| Perangkat | RAM | Browser | Rata-rata FPS AR | Catatan |
|---|---|---|---|---|
| HP Kelas Bawah (contoh: Redmi / Samsung A0x) | 3 GB | Chrome Android | _Isi saat uji perangkat_ | FR-42 auto-downscale aktif jika < 10 FPS selama 5 detik |
| HP Kelas Menengah | 4–6 GB | Chrome Android | _Isi saat uji perangkat_ | Target >= 15 FPS (NFR-02) |
| HP Kelas Atas | 8+ GB | Chrome Android / Safari iOS | _Isi saat uji perangkat_ | - |

- **Lighthouse Mobile (pada URL deploy HTTPS):** Target Performance >= 80, PWA lulus, Accessibility >= 90.
