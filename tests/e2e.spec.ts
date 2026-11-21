import { test, expect, type Page } from "@playwright/test";

const BASE_URL = "http://localhost:3000";

async function loginPeserta(page: Page, kodePeserta: string, kodeAkses: string) {
  await page.goto("/masuk");
  await expect(page.getByText(/AKSES CEPAT UJI COBA/i)).toHaveCount(0);
  await page.locator("#identifier").fill(kodePeserta);
  await page.locator("#current-password").fill(kodeAkses);
  await page.getByRole("button", { name: /Masuk/i }).click();
  await page.waitForURL(/\/(persetujuan|beranda)/);

  if (page.url().includes("/persetujuan")) {
    await page.locator("label").filter({ hasText: "Saya telah membaca penjelasan" }).click();
    await page.getByRole("button", { name: /Saya Setuju dan Lanjutkan/i }).click();
    await page.waitForURL(/\/beranda/);
  }
}

test.describe("Sikatri AR Lab — Verifikasi Black Box, Privasi, PWA & Keamanan", () => {
  test("Uji #1, #2, #18: Login peserta, Persetujuan, Beranda <3s, 360px layout, BottomNav 5 menu", async ({
    page,
  }) => {
    const start = Date.now();
    await loginPeserta(page, "DEMO-01", "password");
    const elapsed = Date.now() - start;
    expect(elapsed).toBeLessThan(10_000);

    // Ukur waktu muat ulang Beranda langsung (< 3 detik sesuai NFR-03 / Uji #1)
    const t0 = Date.now();
    await page.goto("/beranda", { waitUntil: "domcontentloaded" });
    await expect(page.getByText(/S\.96KEC01\.032\.2/)).toBeVisible();
    await expect(page.getByText(/\[KODE DAN JUDUL/)).toHaveCount(0);
    const berandaLoadMs = Date.now() - t0;
    expect(berandaLoadMs).toBeLessThan(3000);

    // Pastikan tidak ada overflow horizontal di layar 360x800
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflow).toBe(false);

    // Uji #2: Ketuk tiap menu BottomNav (Beranda, Materi, AR, Praktik, Tes)
    const nav = page.locator("nav[aria-label='Navigasi utama']");
    await expect(nav).toBeVisible();

    await nav.getByRole("link", { name: /Materi/i }).click();
    await page.waitForURL(/\/materi/);

    await nav.getByRole("link", { name: /Praktik/i }).click();
    await page.waitForURL(/\/praktik/);

    await nav.getByRole("link", { name: /Tes/i }).click();
    await page.waitForURL(/\/tes/);

    await nav.getByRole("link", { name: /AR/i }).click();
    await page.waitForURL(/\/ar/);

    await page.goto("/beranda");
    await expect(page.getByText(/Tahap Belajar|Langkah belajarmu/i).first()).toBeVisible();
  });

  test("Uji #3 & #4: Pembaca Materi Interaktif Bawaan + Uji Pemahaman & Fallback Offline", async ({
    page,
    context,
  }) => {
    await loginPeserta(page, "DEMO-01", "password");
    await page.goto("/materi");
    await expect(page.getByText(/\[JUDUL MATERI/)).toHaveCount(0);
    await expect(page.getByText(/modul dibuka/i)).toBeVisible();

    // Buka modul pertama ke halaman pembaca penuh (/materi/[id])
    await page.locator('a[href^="/materi/"]').first().click();
    await page.waitForURL(/\/materi\/.+/);

    await expect(page.getByText("Tujuan Pembelajaran")).toBeVisible();
    await expect(page.getByText("Uji Pemahaman Modul")).toBeVisible();

    // Verifikasi foto Before/After model & BeautyFilterPreview tampil di /materi/[id]
    const beforeAfterImg = page.locator('img[src*="/materi/before-after-bab"]').first();
    await expect(beforeAfterImg).toBeVisible();
    await expect(page.getByText("SEBELUM", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("SESUDAH", { exact: true }).first()).toBeVisible();
    await expect(page.getByTestId("beauty-filter-preview")).toBeVisible();
    await expect(page.getByTestId("btn-buka-beauty-filter")).toBeVisible();

    // Uji #4: Simulasi offline banner tetap tampil tanpa crash
    await context.setOffline(true);
    await page.evaluate(() => window.dispatchEvent(new Event("offline")));
    await expect(page.getByText(/offline|internet/i).first()).toBeVisible();
    await context.setOffline(false);
  });

  test("Uji #6: Tolak izin kamera menampilkan petunjuk jelas", async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 360, height: 800 },
      permissions: [], // Tidak ada izin kamera
    });
    const page = await context.newPage();

    // Override getUserMedia agar melempar NotAllowedError (simulasi user menolak kamera)
    await page.addInitScript(() => {
      if (navigator.mediaDevices) {
        navigator.mediaDevices.getUserMedia = async () => {
          throw new DOMException("Permission denied", "NotAllowedError");
        };
      }
    });

    await loginPeserta(page, "DEMO-01", "password");
    await page.goto("/ar");
    await expect(page.getByText(/tidak direkam, tidak disimpan/i)).toBeVisible();
    await page.getByRole("button", { name: /Buka Kamera/i }).click();

    await expect(page.getByText(/Izin kamera ditolak|izinkan kamera/i).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /Coba Lagi/i })).toBeVisible();
    await context.close();
  });

  test("Uji #5, #7-#14, #20 & Uji Privasi: AR Studio, kontrol, log sesi, Ambil Foto, Galeri, Hapus", async ({
    page,
  }) => {
    // Pantau seluruh request jaringan selama sesi AR (Uji Privasi 11.3 / NFR-06)
    const suspiciousPayloads: string[] = [];
    let arSessionStarted = false;

    page.on("request", (req) => {
      const url = req.url();
      if (url.includes("/api/ar/sesi") && req.method() === "POST") {
        arSessionStarted = true;
      }
      const postData = req.postData() || "";
      const ct = req.headers()["content-type"] || "";
      if (
        ct.includes("multipart/form-data") ||
        ct.includes("image/") ||
        ct.includes("video/") ||
        postData.includes("data:image/") ||
        postData.includes("data:video/")
      ) {
        suspiciousPayloads.push(`${req.method()} ${url} (${ct})`);
      }
    });

    await loginPeserta(page, "DEMO-01", "password");
    await page.goto("/ar");

    // Layar izin kamera (FR-30)
    await expect(page.getByText("Coba sikatri di wajahmu")).toBeVisible();
    await page.getByRole("button", { name: /Buka Kamera/i }).click();

    // Tunggu video aktif dan kontrol AR 8-Tahap Korektif muncul
    await expect(page.locator("video")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("nomor-tahap-sikatri")).toHaveText("1/8", {
      timeout: 15_000,
    });
    await expect(page.getByTestId("banner-tahap-sikatri")).toContainText(
      /Tahap 0: Kenali kelainan kulit/i
    );

    // Verifikasi badge WebGL HD & tombol Auto-Scan Kulit & Face Guide aktif serta bisa di-toggle
    await expect(page.getByTestId("badge-webgl-hd")).toBeVisible();
    const autoScanBtn = page.getByTestId("btn-auto-scan-kulit");
    await expect(autoScanBtn).toBeVisible();
    const initialAutoScan = await autoScanBtn.getAttribute("aria-pressed");
    await autoScanBtn.click();
    await expect(autoScanBtn).toHaveAttribute(
      "aria-pressed",
      initialAutoScan === "true" ? "false" : "true"
    );
    await autoScanBtn.click();
    await expect(autoScanBtn).toHaveAttribute("aria-pressed", initialAutoScan ?? "true");

    // Verifikasi tombol Face Guide aktif & bisa di-toggle
    const faceGuideBtn = page.locator('button[title*="Face Guide"]');
    await expect(faceGuideBtn).toBeVisible();
    await expect(faceGuideBtn).toHaveAttribute("aria-pressed", "true");
    await faceGuideBtn.click();
    await expect(faceGuideBtn).toHaveAttribute("aria-pressed", "false");
    await faceGuideBtn.click();
    await expect(faceGuideBtn).toHaveAttribute("aria-pressed", "true");

    // Uji Mode Tap Jerawat di Tahap 0
    const tapJerawatBtn = page.getByRole("button", { name: /Tap Jerawat/i });
    await expect(tapJerawatBtn).toBeVisible();
    await tapJerawatBtn.click();
    await expect(tapJerawatBtn).toContainText("Tap Jerawat: ON");
    // Ketuk viewport untuk menambah titik jerawat, lalu matikan Mode Tap
    await page.getByTestId("ar-camera-viewport").click();
    await tapJerawatBtn.click();
    await expect(tapJerawatBtn).toContainText(/^Tap Jerawat$/);

    // Tap-to-Advance dari Tahap 0 (1/8) sampai Tahap 7 (8/8: Sebelum vs Sesudah)
    const viewport = page.getByTestId("ar-camera-viewport");
    for (let i = 2; i <= 8; i++) {
      await viewport.click();
      await expect(page.getByTestId("nomor-tahap-sikatri")).toHaveText(`${i}/8`);
    }
    await expect(page.getByTestId("banner-tahap-sikatri")).toContainText(
      /Sebelum vs Sesudah/i
    );
    await expect(page.getByText(/Garis Belah Sebelum \/ Sesudah/i)).toBeVisible();

    // Slider kontrol tetap tersedia
    const sliders = page.locator('input[type="range"]');
    expect(await sliders.count()).toBeGreaterThanOrEqual(2);

    // Uji #7 & #12: Wajah terdeteksi, lalu simulasikan wajah hilang -> petunjuk muncul > 1 detik
    await expect(page.getByText("Wajah terdeteksi")).toBeVisible();
    await page.evaluate(() => {
      const w = window as unknown as {
        __SIKATRI_FACE_LOST__?: boolean;
        __SIKATRI_SET_FACE_LOST__?: (v: boolean) => void;
      };
      w.__SIKATRI_FACE_LOST__ = true;
      w.__SIKATRI_SET_FACE_LOST__?.(true);
    });
    await expect(page.getByTestId("petunjuk-wajah-hilang")).toBeVisible({
      timeout: 10_000,
    });
    await page.evaluate(() => {
      const w = window as unknown as {
        __SIKATRI_FACE_LOST__?: boolean;
        __SIKATRI_SET_FACE_LOST__?: (v: boolean) => void;
      };
      w.__SIKATRI_FACE_LOST__ = false;
      w.__SIKATRI_SET_FACE_LOST__?.(false);
    });

    // Uji #20: Pastikan POST /api/ar/sesi dipanggil
    expect(arSessionStarted).toBe(true);

    // Uji #13: Ambil Foto -> tersimpan ke IndexedDB -> tampil di Galeri
    await page.getByRole("button", { name: /Ambil Foto/i }).click();
    await page.waitForTimeout(800);

    await page.goto("/galeri");
    await expect(page.getByText(/1 foto/i)).toBeVisible();

    // Uji #14: Buka modal foto lalu Hapus
    await page.locator("button img").first().click();
    await expect(page.getByRole("button", { name: /Unduh/i })).toBeVisible();
    await page.getByRole("button", { name: /^Hapus$/i }).click();
    // Jika ada konfirmasi hapus
    const confirmBtn = page.getByRole("button", { name: /Ya, Hapus/i });
    if (await confirmBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
      await confirmBtn.click();
    }
    await expect(page.getByText(/Belum ada foto/i)).toBeVisible();

    // Uji Privasi 11.3: Pastikan NOL request membawa gambar/video
    expect(suspiciousPayloads).toEqual([]);
  });

  test("Uji #15 & Praktik: Langkah praktik SKKNI dan Evaluasi In-App (Pretest/Angket/Posttest)", async ({
    page,
  }) => {
    await loginPeserta(page, "JBR-TK-01", "password");

    // Cek Langkah Praktik dengan data asli SKKNI
    await page.goto("/praktik");
    await expect(page.getByText(/\[JUDUL LANGKAH/)).toHaveCount(0);
    await expect(page.getByText(/Alat dan Bahan/i).first()).toBeVisible();
    await expect(page.getByText(/Kriteria K3/i).first()).toBeVisible();
    const lihatAr = page.getByRole("link", { name: /Lihat di AR/i }).first();
    await expect(lihatAr).toBeVisible();

    // Cek Evaluasi & Tes bawaan di aplikasi
    await page.goto("/tes");
    await expect(page.getByText(/Pretest/i).first()).toBeVisible();
    await expect(page.getByText(/Angket Literasi Digital/i).first()).toBeVisible();
    await expect(page.getByText(/Angket Efikasi Diri/i).first()).toBeVisible();
    await expect(page.getByText(/Posttest/i).first()).toBeVisible();

    // Buka Pretest langsung di dalam aplikasi (tanpa Google Form)
    await page
      .getByRole("button", { name: /Kerjakan Sekarang|Lihat Hasil|Kerjakan Ulang/i })
      .first()
      .click();
    await expect(page.getByText(/Evaluasi Tercatat|Kirim Jawaban/i).first()).toBeVisible();
    const kerjakanUlang = page.getByRole("button", { name: /Kerjakan Ulang/i });
    if (await kerjakanUlang.isVisible({ timeout: 1000 }).catch(() => false)) {
      await kerjakanUlang.click();
    }
    await expect(
      page.getByRole("button", { name: /Kirim Jawaban dan Lihat Nilai/i })
    ).toBeVisible();
  });

  test("Uji #16 & #17: PWA Manifest, Service Worker & Offline Reload", async ({
    page,
    context,
  }) => {
    // Cek manifest.webmanifest
    const manifestRes = await page.request.get(`${BASE_URL}/manifest.webmanifest`);
    expect(manifestRes.status()).toBe(200);
    const manifest = await manifestRes.json();
    expect(manifest.name).toContain("Sikatri AR Lab");
    expect(manifest.display).toBe("standalone");
    expect(Array.isArray(manifest.icons)).toBe(true);
    expect(manifest.icons.length).toBeGreaterThanOrEqual(2);

    // Cek /sw.js
    const swRes = await page.request.get(`${BASE_URL}/sw.js`);
    expect(swRes.status()).toBe(200);

    await loginPeserta(page, "DEMO-01", "password");
    await page.goto("/beranda");

    // Tunggu SW aktif
    const swRegistered = await page.evaluate(async () => {
      if (!("serviceWorker" in navigator)) return false;
      const reg = await navigator.serviceWorker.ready;
      return Boolean(reg.active);
    });
    expect(swRegistered).toBe(true);

    // Uji #17: Offline reload halaman statis (/panduan & /tentang)
    await page.goto("/panduan");
    await expect(
      page.getByRole("heading", { name: /Panduan/i }).first()
    ).toBeVisible();

    await context.setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(
      page.getByRole("heading", { name: /Panduan/i }).first()
    ).toBeVisible();
    await context.setOffline(false);
  });

  test("Uji #19: Login peserta salah 5 kali mengunci akun 10 menit (HTTP 429)", async ({
    page,
  }) => {
    await page.goto("/masuk");
    for (let i = 1; i <= 5; i++) {
      await page.locator("#identifier").fill("JBR-TK-16");
      await page.locator("#current-password").fill("SALAH1");
      const btn = page.getByRole("button", { name: /Masuk/i });
      await btn.click();
      await expect(btn).toBeEnabled({ timeout: 10_000 });
    }

    // Pastikan pesan terkunci 10 menit tampil di form
    await expect(page.locator("main [role='alert']")).toContainText(
      /terkunci|10 menit|menit/i
    );
  });

  test("Uji #21 & #22: Login terpadu Instruktur (/masuk), Redirect /instruktur/masuk, Rekap Peserta, Ekspor CSV", async ({
    page,
  }) => {
    // Pastikan /instruktur/masuk redirect ke halaman login terpadu /masuk
    await page.goto("/instruktur/masuk");
    await page.waitForURL(/\/masuk/);

    // Pastikan /instruktur tanpa sesi juga redirect ke /masuk
    await page.goto("/instruktur");
    await page.waitForURL(/\/masuk/);

    // Login Instruktur langsung dari /masuk (auto-detect email)
    await page.locator("#identifier").fill("instruktur@sikatri.id");
    await page.locator("#current-password").fill("password");
    await page.getByRole("button", { name: /Masuk/i }).click();
    await page.waitForURL(/\/instruktur$/);

    // Uji #21: Ringkasan Angkatan, Peta 5 Kompetensi, Nama Lengkap Siswa & Rapor Diagnostik
    await expect(page.getByText("Ringkasan Angkatan")).toBeVisible();
    await expect(page.getByText("Peta Penguasaan 5 Kompetensi Kelas")).toBeVisible();
    await expect(page.getByText("Pemetaan Shading").first()).toBeVisible();
    await expect(page.getByText("Color Corrector").first()).toBeVisible();
    await expect(page.getByText("Ayu Lestari").first()).toBeVisible();
    await expect(page.getByText("JBR-TK-01").first()).toBeVisible();
    await expect(page.getByText("DEMO-01").first()).toBeVisible();

    // Cek tombol Lihat Rapor membuka NativeDialog Rapor Siswa dengan Diagnosis Soal Salah
    const raporBtn = page.getByRole("button", { name: /Lihat Rapor|Rapor/i }).first();
    await expect(raporBtn).toBeVisible();
    await raporBtn.click();
    const dialog = page.locator("dialog[open]");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByText(/Diagnosis Soal Salah \(Bukti Kesalahan Siswa\)/i)
    ).toBeVisible();
    await dialog.locator("button").first().click();

    // Pastikan halaman Kelola Peserta & Konten dapat dibuka
    await page.goto("/instruktur/peserta");
    await expect(page).toHaveURL(/\/instruktur\/peserta/);
    await expect(page.getByText("JBR-TK-16")).toBeVisible();

    await page.goto("/instruktur/konten");
    await expect(page).toHaveURL(/\/instruktur\/konten/);
    await expect(
      page.getByRole("heading", { name: /Kelola Konten Pembelajaran/i })
    ).toBeVisible();

    // Uji #22: Ekspor CSV dari view rekap_peserta lewat tombol Unduh CSV
    await page.goto("/instruktur");
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: /Unduh CSV/i }).click(),
    ]);
    expect(download.suggestedFilename()).toContain("rekap_peserta");
    const csvPath = await download.path();
    const fs = await import("node:fs/promises");
    const csvText = await fs.readFile(csvPath!, "utf-8");
    expect(csvText).toContain("kode_peserta");
    expect(csvText).toContain("JBR-TK-01");
    expect(csvText).toContain("DEMO-01");
  });

  test("Uji #23: Keamanan RLS — Supabase REST API dengan anon key ditolak", async ({
    request,
  }) => {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !anonKey) {
      test.skip();
      return;
    }

    for (const table of ["peserta", "instruktur", "rekap_peserta", "sesi_ar"]) {
      const res = await request.get(`${supabaseUrl}/rest/v1/${table}?select=*`, {
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`,
        },
      });
      expect([401, 403]).toContain(res.status());
    }
  });
});
