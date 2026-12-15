import { test, expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { HEADER_PESERTA } from "../lib/cakupan-peserta";
import { INSTRUKTUR_UJI, NAMA_PESERTA_UJI, SANDI_INSTRUKTUR_UJI } from "./e2e-fixture";

type Akses = { kodePeserta: string; kodeAkses: string };
type Kelas = { angkatan: { id: string; nama: string }; pesertaBaru: Akses[] };
type Konten = {
  materi: { id: string }[];
  langkah: { id: string }[];
  tautanTes: { id: string; jenis: string; form: "A" | "B" | null }[];
  progres: {
    materi: { materiId: string; selesai: boolean }[];
    langkah: { langkahId: string }[];
    tes: { jenis: string; nilai: number | null; selesaiAt: string | null }[];
  };
};

async function masuk(page: Page, pengguna: string, sandi: string, tujuan: RegExp) {
  await page.goto("/masuk");
  await page.locator("#identifier").fill(pengguna);
  await page.locator("#current-password").fill(sandi);
  await page.getByRole("button", { name: /^Masuk/ }).click();
  await page.waitForURL(tujuan);
}

async function masukInstruktur(page: Page, urutan: 0 | 1 = 0) {
  await masuk(page, INSTRUKTUR_UJI[urutan].email, SANDI_INSTRUKTUR_UJI, /\/instruktur$/);
}

async function masukPeserta(page: Page, akun: Akses, setujui = true) {
  await masuk(page, akun.kodePeserta, akun.kodeAkses, /\/(persetujuan|beranda)$/);
  if (setujui && page.url().endsWith("/persetujuan")) {
    await page.getByRole("checkbox", { name: /Saya sudah membaca/ }).check();
    await page.getByRole("button", { name: "Saya Setuju dan Lanjutkan" }).click();
    await page.waitForURL(/\/beranda$/);
  }
}

function namaKelas() {
  const kode = "UJI-" + randomUUID().slice(0, 8).toUpperCase();
  return { nama: "Angkatan " + kode, kode };
}

async function buatKelas(
  page: Page,
  jumlahPeserta = 2,
  pengaturan: { tanggalMulai?: string; tanggalSelesai?: string; kodeUnit?: string; judulUnit?: string } = {},
): Promise<Kelas> {
  const { nama, kode } = namaKelas();
  const hasil = await page.request.post("/api/instruktur/peserta", {
    data: { action: "buat_angkatan", nama, jumlahPeserta, prefixKode: kode, ...pengaturan },
  });
  expect(hasil.status()).toBe(201);
  return hasil.json();
}

async function idPeserta(instruktur: Page, idKelas: string, kode: string): Promise<string> {
  const hasil = await instruktur.request.get("/api/instruktur/peserta?angkatanId=" + idKelas);
  expect(hasil.ok()).toBeTruthy();
  const { pesertaList } = await hasil.json();
  const baris = pesertaList.find((p: { kodePeserta: string }) => p.kodePeserta === kode);
  expect(baris).toBeDefined();
  return baris.id;
}

async function konten(page: Page, id: string): Promise<Konten> {
  const hasil = await page.request.get("/api/konten", { headers: { [HEADER_PESERTA]: id } });
  expect(hasil.ok()).toBeTruthy();
  const data = await hasil.json();
  expect(JSON.stringify(data.tautanTes)).not.toMatch(/kunciIndex|pembahasan/);
  return data;
}

async function lengkapiPengukuran(page: Page, hanyaAngket = false) {
  const sesi = (await page.context().cookies()).find(({ name }) => name === "sal_sesi");
  const { pesertaId } = JSON.parse(Buffer.from(sesi!.value.split(".")[1], "base64url").toString());
  const { tautanTes } = await konten(page, pesertaId);
  const isian: Record<string, Record<string, number>> = {
    ANGKET_LITERASI_DIGITAL: { literasi: 4 },
    ANGKET_EFIKASI_DIRI: { efikasi: 4 },
  };
  if (!hanyaAngket) {
    isian.PRETEST = tautanTes.find(t => t.jenis === "PRETEST")?.form === "B"
      ? { aplikasi: 0 } : { warna: 0, zona: 0 };
  }
  for (const [jenis, jawaban] of Object.entries(isian)) {
    const instrumenId = tautanTes.find((tes) => tes.jenis === jenis)?.id;
    const hasil = await page.request.post("/api/progres/tes", {
      headers: { [HEADER_PESERTA]: pesertaId },
      data: { jenis, instrumenId, jawaban },
    });
    expect(hasil.ok(), await hasil.text()).toBeTruthy();
  }
}

async function kameraSintetis(page: Page) {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const sumber = document.createElement("canvas");
      sumber.width = 640;
      sumber.height = 480;
      const ctx = sumber.getContext("2d");
      if (!ctx) throw new Error("Kanvas uji tidak tersedia.");
      ctx.fillStyle = "#ba947b";
      ctx.fillRect(0, 0, 640, 480);
      const stream = sumber.captureStream(24);
      const [track] = stream.getVideoTracks();
      Object.defineProperty(track, "label", { value: "synthetic-camera-test" });
      const timer = setInterval(() => {
        if (track.readyState === "ended") return clearInterval(timer);
        ctx.fillRect(0, 0, 640, 480);
        (track as CanvasCaptureMediaStreamTrack).requestFrame();
      }, 40);
      return stream;
    };
  });
}

async function bukaAr(page: Page) {
  await page.goto("/ar");
  await page.getByRole("button", { name: "Buka Kamera" }).click();
  await expect(page.getByText("Mode simulasi wajah")).toBeVisible();
  await expect(page.getByTestId("ar-overlay-canvas")).toHaveAttribute("data-wajah-terdeteksi", "true");
}

async function keluar(page: Page) {
  await page.goto("/beranda");
  await page.getByRole("button", { name: "Buka menu" }).click();
  await page.getByRole("button", { name: "Keluar", exact: true }).click();
  await page.waitForURL(/\/masuk$/);
}

function barisCsv(csv: string, kode: string) {
  const [header, ...baris] = csv.trimStart().split(/\r?\n/).filter(Boolean);
  const peserta = baris.find((row) => row.startsWith(kode + ","));
  expect(peserta).toBeDefined();
  return Object.fromEntries(header.split(",").map((kolom, i) => [kolom, peserta?.split(",")[i]]));
}

const tanpaWaktuEkspor = (csv: string, kode: string) => {
  const data = barisCsv(csv, kode);
  delete data.jendela_akhir;
  return data;
};

test("kelas dari pembuatan akun sampai rapor, rubrik dan CSV penelitian", async ({ page, browser, baseURL }) => {
  const pengajar = await browser.newPage({ baseURL });
  await masukInstruktur(pengajar);
  const cookieInstruktur = (await pengajar.context().cookies()).filter(({ name }) => name === "sal_instruktur");
  expect(cookieInstruktur.length).toBeGreaterThan(0);
  for (const cookie of cookieInstruktur) {
    expect(cookie).toMatchObject({ secure: process.env.COOKIE_SECURE !== "false", httpOnly: true, sameSite: "Lax" });
  }
  await pengajar.goto("/instruktur/peserta");
  await pengajar.getByRole("button", { name: "Buat Angkatan Baru" }).click();
  const { nama, kode } = namaKelas();
  await pengajar.getByPlaceholder(/^Contoh: Rias Wajah Angkatan/).fill(nama);
  await pengajar.getByPlaceholder("JBR-TK").fill(kode);
  await pengajar.getByRole("spinbutton").fill("2");
  const dibuat = pengajar.waitForResponse((res) => res.url().endsWith("/api/instruktur/peserta") && res.request().method() === "POST");
  await pengajar.getByRole("button", { name: "Buat Angkatan dan Kode" }).click();
  const response = await dibuat;
  expect(response.status()).toBe(201);
  const { angkatan, pesertaBaru }: Kelas = await response.json();
  const [akun, belumDinilai] = pesertaBaru;
  expect(new Set(pesertaBaru.map(({ kodePeserta }) => kodePeserta)).size).toBe(2);
  expect(akun.kodeAkses).toHaveLength(6);
  await expect(pengajar.getByRole("heading", { name: "Kartu Akses: " + nama })).toBeVisible();
  const id = await idPeserta(pengajar, angkatan.id, akun.kodePeserta);
  const headers = { [HEADER_PESERTA]: id };

  await masukPeserta(page, akun, false);
  await expect(page).toHaveURL(/\/persetujuan$/);
  expect((await page.request.post("/api/progres/tes", { headers, data: { jenis: "PRETEST" } })).status()).toBe(403);
  await page.getByRole("checkbox", { name: /Saya sudah membaca/ }).check();
  await page.getByRole("button", { name: "Saya Setuju dan Lanjutkan" }).click();
  await page.waitForURL(/\/beranda$/);
  expect((await konten(page, id)).progres.tes).toHaveLength(0);
  await expect(page.locator('a[href="/materi"], a[href="/ar"], a[href="/praktik"]')).toHaveCount(0);
  await page.goto("/ar");
  await expect(page).toHaveURL(/\/beranda$/);
  for (const judul of ["Literasi Uji", "Efikasi Uji"]) {
    await page.goto("/tes");
    await page.getByText(judul, { exact: true }).locator("xpath=../../..").getByRole("button", { name: "Kerjakan Sekarang" }).click();
    await page.getByText("4", { exact: true }).first().click();
    const simpan = page.waitForResponse((r) => r.url().endsWith("/api/progres/tes") && r.request().postDataJSON()?.jawaban);
    await page.getByRole("button", { name: "Simpan Jawaban Angket" }).click();
    expect((await simpan).ok()).toBeTruthy();
  }
  expect((await konten(page, id)).materi).toEqual([]);
  expect((await page.request.patch("/api/auth/profil", { headers, data: { namaPanggilan: NAMA_PESERTA_UJI } })).ok()).toBeTruthy();

  await page.goto("/tes");
  await page.getByRole("button", { name: "Kerjakan Sekarang" }).first().click();
  await page.getByText("Hijau", { exact: true }).click();
  await page.getByText("Tengah dahi", { exact: true }).click();
  const pretest = page.waitForResponse((res) => res.url().endsWith("/api/progres/tes") && res.request().postDataJSON()?.jawaban);
  await page.getByRole("button", { name: "Kirim Jawaban dan Lihat Nilai" }).click();
  const preFinal = (await (await pretest).json()).status;
  expect(preFinal.nilai).toBe(50);
  const testId = (await konten(page, id)).tautanTes.find(({ jenis }) => jenis === "PRETEST")?.id;
  const ulang = await page.request.post("/api/progres/tes", { headers, data: {
    jenis: "PRETEST", instrumenId: testId, jawaban: { warna: 0, zona: 0 },
  } });
  expect((await ulang.json()).status).toEqual(preFinal);

  await expect(page.getByRole("button", { name: "Kerjakan Ulang" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Kirim Jawaban dan Lihat Nilai" })).toHaveCount(0);
  await page.route("**/api/konten", (route) => route.abort());
  await page.goto("/tes");
  await page.getByRole("button", { name: "Lihat Nilai", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Nilai: 50 / 100" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Kerjakan Ulang" })).toHaveCount(0);
  await page.unroute("**/api/konten");

  await page.goto("/materi");
  await page.locator('a[href^="/materi/"]').first().click();
  await expect(page.getByRole("heading", { name: "Uji Pemahaman Modul" })).toBeVisible();
  const kuis = page.locator("fieldset").filter({ has: page.getByRole("radio") });
  for (const soal of await kuis.all()) await soal.getByRole("radio").first().check();
  await page.getByRole("button", { name: "Periksa Jawaban dan Selesaikan Modul" }).click();
  await expect.poll(async () => (await konten(page, id)).progres.materi.filter(({ selesai }) => selesai).length).toBe(1);

  await kameraSintetis(page);
  const kirimanAr: string[] = [];
  page.on("request", (r) => {
    if (r.postData()) kirimanAr.push(r.postData()!);
  });
  await bukaAr(page);
  await page.getByTestId("btn-auto-scan-kulit").click();
  await expect(page.getByText(/Deteksi otomatis belum menemukan/)).toBeVisible();
  await page.getByTestId("btn-scan-ulang-kulit").click();
  await page.getByRole("button", { name: "Tandai titik" }).click();
  await page.getByTestId("ar-camera-viewport").tap();
  await page.getByLabel("Geser titik").selectOption({ index: 1 });
  const kamera = page.getByTestId("ar-camera-viewport");
  const bidang = await kamera.boundingBox();
  expect(bidang?.height).toBeGreaterThan(44);
  await kamera.tap({ position: { x: bidang!.width * 0.4, y: bidang!.height * 0.45 } });
  await page.getByRole("button", { name: "Hapus titik (1)" }).click();
  await page.getByRole("button", { name: "Tandai titik", pressed: true }).click();
  for (let nomor = 1; nomor <= 8; nomor++) {
    await expect(page.getByTestId("nomor-tahap-sikatri")).toHaveText(nomor + "/8");
    await page.getByTestId("ar-camera-viewport").tap();
  }
  await expect(page.getByTestId("nomor-tahap-sikatri")).toHaveText("1/8");
  await page.getByRole("button", { name: /Ambil Foto/ }).first().click();
  await expect(page.getByText("Foto tersimpan di Galeri")).toBeVisible();
  const arSelesai = page.waitForResponse((res) => res.url().endsWith("/api/ar/sesi") &&
    res.request().method() === "PATCH" && res.request().postDataJSON()?.durasiDetik !== undefined);
  await page.getByRole("button", { name: "Kembali", exact: true }).click();
  expect((await arSelesai).ok()).toBeTruthy();
  for (const tipe of ["SCAN_ULANG", "TAMBAH_TITIK_MANUAL", "GESER_TITIK", "HAPUS_TITIK"]) {
    expect(kirimanAr.join(" ")).toContain(tipe);
  }
  expect(kirimanAr.join(" ")).not.toMatch(/data:image|imageBase64|"landmarks?"|"videoBlob"/i);

  await page.goto("/praktik");
  const langkah = page.getByRole("checkbox", { name: "Sudah saya lakukan" });
  await expect(langkah).toHaveCount(8);
  for (const label of await page.getByText("Sudah saya lakukan", { exact: true }).all()) await label.click();
  await expect.poll(async () => (await konten(page, id)).progres.langkah.length).toBe(8);
  await page.goto("/tes");
  await page.getByRole("button", { name: "Mulai Posttest" }).click();
  await page.getByText("Tipis merata", { exact: true }).click();
  await page.getByRole("button", { name: "Kirim Jawaban dan Lihat Nilai" }).click();
  await expect.poll(async () => (await konten(page, id)).progres.tes.find(({ jenis }) => jenis === "POSTTEST")?.nilai).toBe(100);

  await pengajar.goto("/instruktur?angkatanId=" + angkatan.id);
  const baris = pengajar.getByRole("row").filter({ hasText: akun.kodePeserta });
  await expect(baris.getByText("Menunggu umpan balik latihan")).toBeVisible();
  await pengajar.getByRole("button", { name: "Menunggu Umpan Balik Latihan" }).click();
  await expect(baris).toBeVisible();
  await expect(pengajar.getByRole("row").filter({ hasText: belumDinilai.kodePeserta })).toHaveCount(0);
  await pengajar.getByRole("button", { name: "Semua", exact: true }).click();
  await baris.getByRole("button", { name: "Rapor" }).click();
  const rapor = pengajar.getByRole("dialog");
  await expect(rapor.getByText(NAMA_PESERTA_UJI, { exact: true })).toBeVisible();
  const instrumenRapor = rapor.getByRole("list", { name: "Versi instrumen" });
  await expect(instrumenRapor.getByRole("listitem")).toHaveCount(2);
  await expect(instrumenRapor.getByText("ID instrumen " + preFinal.instrumenId)).toBeVisible();
  await expect(rapor.getByText(/Koreksi administratif memperbarui nilai akhir/)).toBeVisible();
  const rubrik = rapor.getByRole("region", { name: "Umpan balik latihan praktik" });
  await rubrik.getByText("Isi rubrik praktik", { exact: true }).click();
  const skor = rubrik.locator("select");
  await expect(skor).toHaveCount(6);
  for (const indikator of await skor.all()) await indikator.selectOption("0");
  await rubrik.getByLabel("Catatan perbaikan").fill("Baurkan tepi korektor.");
  await rubrik.getByRole("button", { name: "Simpan nilai praktik" }).click();
  await expect(rubrik.getByRole("paragraph").filter({ hasText: /^Baurkan tepi korektor\.$/ })).toBeVisible();
  const ekspor = await pengajar.request.get("/instruktur/ekspor?angkatanId=" + angkatan.id);
  expect(ekspor.ok()).toBeTruthy();
  const csv = await ekspor.text();
  expect(csv).not.toContain(NAMA_PESERTA_UJI);
  expect(csv).not.toContain(akun.kodeAkses);
  expect(barisCsv(csv, akun.kodePeserta)).toMatchObject({
    materi_dibuka: "1", jumlah_sesi_ar: "1", total_foto_ar: "1", langkah_selesai: "8",
    nilai_pretest: "50", nilai_posttest: "100", nilai_praktik: "0", versi_rubrik_praktik: "sikatri-praktik-v1",
  });
  expect(barisCsv(csv, belumDinilai.kodePeserta)).toMatchObject({ nilai_pretest: "", nilai_praktik: "" });

  const koreksi = rapor.getByRole("region", { name: "Koreksi nilai tes" });
  await koreksi.getByLabel("Tes yang dikoreksi").selectOption("PRETEST");
  await koreksi.getByLabel("Nilai pengganti").fill("60");
  await koreksi.getByLabel("Alasan koreksi").fill("Koreksi administrasi fixture.");
  await koreksi.getByRole("button", { name: "Simpan koreksi" }).click();
  await koreksi.getByText("Riwayat koreksi", { exact: true }).click();
  await expect(koreksi.getByText("Pretest dari 50 ke 60", { exact: true })).toBeVisible();
  expect(barisCsv(await (await pengajar.request.get("/instruktur/ekspor?angkatanId=" + angkatan.id)).text(),
    akun.kodePeserta).nilai_pretest).toBe("60");

  await pengajar.goto("/instruktur/peserta");
  await pengajar.locator("#filterAngkatan").selectOption(angkatan.id);
  const sebelumBatal = await (await pengajar.request.get("/instruktur/ekspor?angkatanId=" + angkatan.id)).text();
  await pengajar.getByRole("button", { name: "Reset Angkatan" }).click();
  const dialogHapus = pengajar.getByRole("dialog", { name: "Konfirmasi reset angkatan" });
  await expect(dialogHapus.getByText(nama, { exact: true })).toBeVisible();
  await expect(dialogHapus.getByText(/jawaban dan nilai tes/)).toBeVisible();
  await dialogHapus.getByRole("button", { name: "Batal" }).click();
  const sesudahBatal = await (await pengajar.request.get("/instruktur/ekspor?angkatanId=" + angkatan.id)).text();
  for (const { kodePeserta } of pesertaBaru) {
    expect(tanpaWaktuEkspor(sesudahBatal, kodePeserta)).toEqual(tanpaWaktuEkspor(sebelumBatal, kodePeserta));
  }
  await pengajar.close();
});

test("dua instruktur hanya melihat kelas sendiri sampai diberi penugasan", async ({ page, browser, baseURL }) => {
  const pengajar = await browser.newPage({ baseURL });
  await masukInstruktur(page);
  await masukInstruktur(pengajar, 1);
  const a = await buatKelas(page, 1);
  const b = await buatKelas(pengajar, 1);
  const ekspor = async (p: Page, kelas: Kelas) => (await p.request.get("/instruktur/ekspor?angkatanId=" + kelas.angkatan.id)).text();
  expect(await ekspor(page, b)).not.toContain(b.pesertaBaru[0].kodePeserta);
  expect(await ekspor(pengajar, a)).not.toContain(a.pesertaBaru[0].kodePeserta);
  expect(await ekspor(pengajar, b)).toContain(b.pesertaBaru[0].kodePeserta);
  const pesertaId = await idPeserta(page, a.angkatan.id, a.pesertaBaru[0].kodePeserta);
  const reset = await pengajar.request.post("/api/instruktur/peserta", { data: { action: "reset_kode", pesertaId } });
  expect(reset.status()).toBe(404);
  for (const ditugaskan of [true, false]) {
    const hasil = await page.request.post("/api/instruktur/peserta", { data: {
      action: "atur_pengajar", angkatanId: a.angkatan.id, email: INSTRUKTUR_UJI[1].email, ditugaskan,
    } });
    expect(hasil.ok()).toBeTruthy();
    expect((await ekspor(pengajar, a)).includes(a.pesertaBaru[0].kodePeserta)).toBe(ditugaskan);
  }
  await pengajar.close();
});

test("hapus log angkatan hanya menghapus hasil belajar kelas terpilih", async ({ page, browser, baseURL }) => {
  const pemilik = await browser.newPage({ baseURL });
  const pengajarLain = await browser.newPage({ baseURL });
  const pesertaLain = await browser.newPage({ baseURL });
  await masukInstruktur(pemilik);
  await masukInstruktur(pengajarLain, 1);
  const kelas = await buatKelas(pemilik, 1);
  const kelasLain = await buatKelas(pengajarLain, 1);
  const [akun] = kelas.pesertaBaru;
  const [akunLain] = kelasLain.pesertaBaru;
  const pesertaId = await idPeserta(pemilik, kelas.angkatan.id, akun.kodePeserta);
  const pesertaLainId = await idPeserta(pengajarLain, kelasLain.angkatan.id, akunLain.kodePeserta);

  await masukPeserta(page, akun);
  await masukPeserta(pesertaLain, akunLain);
  const kirimPretest = async (halaman: Page, id: string) => {
    const data = await konten(halaman, id);
    const instrumenId = data.tautanTes.find(({ jenis }) => jenis === "PRETEST")?.id;
    expect(instrumenId).toBeDefined();
    const hasil = await halaman.request.post("/api/progres/tes", {
      headers: { [HEADER_PESERTA]: id },
      data: { jenis: "PRETEST", selesai: true, instrumenId,
        jawaban: data.tautanTes.find(t => t.jenis === "PRETEST")?.form === "B" ? { aplikasi: 0 } : { warna: 0, zona: 0 } },
    });
    expect(hasil.ok()).toBeTruthy();
    expect((await hasil.json()).status.nilai).toBe(100);
    await lengkapiPengukuran(halaman, true);
    return konten(halaman, id);
  };
  const { materi, langkah, tautanTes } = await kirimPretest(page, pesertaId);
  await kirimPretest(pesertaLain, pesertaLainId);
  const headers = { [HEADER_PESERTA]: pesertaId };
  expect((await page.request.post("/api/progres/materi", { headers, data: { materiId: materi[0].id } })).ok()).toBeTruthy();
  expect((await page.request.post("/api/progres/langkah", { headers, data: { langkahId: langkah[0].id } })).ok()).toBeTruthy();
  expect((await page.request.post("/api/ar/sesi", {
    headers, data: { action: "mulai", idLokal: randomUUID() },
  })).ok()).toBeTruthy();
  expect((await pemilik.request.post("/api/instruktur/praktik", { data: {
    pesertaId, revisi: 0, indikator: { persiapan: 1, pemetaan: 1, korektor: 1, foundation: 1, dimensi: 1, evaluasi: 1 },
    catatan: "Catatan praktik kelas uji.",
  } })).status()).toBe(201);
  expect((await pemilik.request.post("/api/instruktur/nilai", { data: {
    pesertaId, jenis: "PRETEST", revisi: 0, nilai: 75, alasan: "Koreksi kelas uji.",
  } })).ok()).toBeTruthy();
  const ekspor = async (p: Page, id: string) => (await p.request.get("/instruktur/ekspor?angkatanId=" + id)).text();
  const sebelum = await ekspor(pemilik, kelas.angkatan.id);
  const csvLain = await ekspor(pengajarLain, kelasLain.angkatan.id);
  expect(barisCsv(sebelum, akun.kodePeserta)).toMatchObject({
    nilai_pretest: "75", nilai_praktik: "33", jumlah_sesi_ar: "1", langkah_selesai: "1",
  });
  expect(barisCsv(csvLain, akunLain.kodePeserta).nilai_pretest).toBe("100");

  await page.goto("/materi");
  await expect(page.getByText("Sudah dibuka", { exact: true })).toBeVisible();
  await page.goto("/tes");
  await expect(page.getByRole("button", { name: "Lihat Nilai", exact: true })).toBeVisible();


  const ditolak = await pengajarLain.request.delete("/api/instruktur/peserta", {
    data: { action: "hapus_log_angkatan", angkatanId: kelas.angkatan.id },
  });
  expect(ditolak.status()).toBe(404);
  // Tanpa posttest, waktu ekspor selalu menjadi akhir jendela.
  expect(tanpaWaktuEkspor(await ekspor(pemilik, kelas.angkatan.id), akun.kodePeserta))
    .toEqual(tanpaWaktuEkspor(sebelum, akun.kodePeserta));

  await pemilik.goto("/instruktur/peserta");
  await pemilik.locator("#filterAngkatan").selectOption(kelas.angkatan.id);
  await pemilik.getByRole("button", { name: "Reset Angkatan" }).click();
  const dialog = pemilik.getByRole("dialog", { name: "Konfirmasi reset angkatan" });
  await expect(dialog.getByText(kelas.angkatan.nama, { exact: true })).toBeVisible();
  const dihapus = pemilik.waitForResponse((res) =>
    new URL(res.url()).pathname === "/api/instruktur/peserta" && res.request().method() === "DELETE");
  await dialog.getByRole("button", { name: "Ya, Reset Angkatan" }).click();
  const respons = await dihapus;
  expect(respons.ok()).toBeTruthy();
  expect(await respons.json()).toMatchObject({
    angkatan: kelas.angkatan.nama,
    deleted: { eventAR: 1, sesiAR: 1, progresMateri: 1, progresLangkah: 1, statusTes: 3, penilaianPraktik: 1 },
  });
  await expect(dialog).toHaveCount(0);

  expect(barisCsv(await ekspor(pemilik, kelas.angkatan.id), akun.kodePeserta)).toMatchObject({
    nilai_pretest: "", nilai_praktik: "", jumlah_sesi_ar: "0", langkah_selesai: "0",
  });
  expect(tanpaWaktuEkspor(await ekspor(pengajarLain, kelasLain.angkatan.id), akunLain.kodePeserta))
    .toEqual(tanpaWaktuEkspor(csvLain, akunLain.kodePeserta));

  await page.goto("/materi");
  await expect(page.getByText("Sudah dibuka", { exact: true })).toHaveCount(0);
  await page.goto("/tes");
  await expect(page.getByText("Sudah dibuka", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Lihat Nilai", exact: true })).toHaveCount(0);


  const masukUlang = await browser.newPage({ baseURL });
  await masukPeserta(masukUlang, akun, false);
  await expect(masukUlang).toHaveURL(/\/beranda$/);
  const sesudah = await konten(masukUlang, pesertaId);
  expect(sesudah.progres).toMatchObject({ materi: [], langkah: [], tes: [] });
  expect(sesudah.tautanTes).toEqual(tautanTes);
  await masukUlang.close();
  await pesertaLain.close();
  await pengajarLain.close();
  await pemilik.close();
});

test("pengajar dapat meninjau revisi rubrik dan memulihkan isian setelah konflik", async ({ page, browser, baseURL }) => {
  const pengajar = await browser.newPage({ baseURL });
  await masukInstruktur(page);
  await masukInstruktur(pengajar, 1);
  const kelas = await buatKelas(page, 1);
  const [akun] = kelas.pesertaBaru;
  const pesertaId = await idPeserta(page, kelas.angkatan.id, akun.kodePeserta);
  const penugasan = await page.request.post("/api/instruktur/peserta", { data: {
    action: "atur_pengajar", angkatanId: kelas.angkatan.id, email: INSTRUKTUR_UJI[1].email, ditugaskan: true,
  } });
  expect(penugasan.ok()).toBeTruthy();
  await pengajar.goto("/instruktur?angkatanId=" + kelas.angkatan.id);
  await pengajar.getByRole("row").filter({ hasText: akun.kodePeserta }).getByRole("button", { name: "Rapor" }).click();
  const rubrik = pengajar.getByRole("region", { name: "Umpan balik latihan praktik" });
  await rubrik.getByText("Isi rubrik praktik", { exact: true }).click();
  const indikator = rubrik.locator("select");
  await expect(indikator).toHaveCount(6);
  for (const pilih of await indikator.all()) await pilih.selectOption("2");
  const catatan = rubrik.getByLabel("Catatan perbaikan");
  await catatan.fill("Isian pengajar tentang pembauran.");

  const nilaiPemilik = await page.request.post("/api/instruktur/praktik", { data: {
    pesertaId, revisi: 0, indikator: { persiapan: 1, pemetaan: 1, korektor: 1, foundation: 1, dimensi: 1, evaluasi: 1 },
    catatan: "Catatan terbaru dari pemilik kelas.",
  } });
  expect(nilaiPemilik.status()).toBe(201);

  const simpan = rubrik.getByRole("button", { name: "Simpan nilai praktik" });
  await simpan.click();
  await expect(rubrik.getByRole("alert")).toContainText("Nilai praktik telah berubah");
  await rubrik.getByRole("button", { name: "Muat ulang penilaian" }).click();
  await expect(rubrik.getByText("Nilai praktik 33/100", { exact: true })).toBeVisible();
  await rubrik.getByText("Perbarui penilaian", { exact: true }).click();
  await expect(catatan).toHaveValue("Catatan terbaru dari pemilik kelas.");

  await rubrik.getByRole("button", { name: "Pulihkan isian saya" }).click();
  await expect(catatan).toHaveValue("Isian pengajar tentang pembauran.");
  for (const pilih of await indikator.all()) await expect(pilih).toHaveValue("2");
  const sebelumSimpan = await page.request.get("/api/instruktur/praktik?pesertaId=" + pesertaId);
  expect((await sebelumSimpan.json()).penilaian).toMatchObject({
    revisi: 1, nilai: 33, instruktur: { nama: INSTRUKTUR_UJI[0].nama },
  });
  await simpan.click();
  await expect(rubrik.getByText("Nilai praktik 67/100", { exact: true })).toBeVisible();
  const sesudahSimpan = await page.request.get("/api/instruktur/praktik?pesertaId=" + pesertaId);
  expect((await sesudahSimpan.json()).penilaian).toMatchObject({
    revisi: 2, nilai: 67, catatan: "Isian pengajar tentang pembauran.",
    instruktur: { nama: INSTRUKTUR_UJI[1].nama },
  });
  await pengajar.close();
});

test("peserta susulan masuk ke angkatan yang sama tanpa mengubah hasil lama", async ({ page, browser, baseURL }) => {
  const pemilik = await browser.newPage({ baseURL });
  const pengajar = await browser.newPage({ baseURL });
  const pesertaLama = await browser.newPage({ baseURL });
  await masukInstruktur(pemilik);
  await masukInstruktur(pengajar, 1);
  const kelas = await buatKelas(pemilik, 1);
  const [akunLama] = kelas.pesertaBaru;
  const tambah = { action: "tambah_peserta", angkatanId: kelas.angkatan.id, jumlahPeserta: 1 };
  const buatAkun = (p: Page) => p.request.post("/api/instruktur/peserta", { data: tambah });
  expect((await buatAkun(pengajar)).status()).toBe(404);

  const idLama = await idPeserta(pemilik, kelas.angkatan.id, akunLama.kodePeserta);
  await masukPeserta(pesertaLama, akunLama);
  const instrumen = (await konten(pesertaLama, idLama)).tautanTes;
  const pretest = instrumen.find(({ jenis }) => jenis === "PRETEST");
  const hasilLama = await pesertaLama.request.post("/api/progres/tes", {
    headers: { [HEADER_PESERTA]: idLama },
    data: { jenis: "PRETEST", instrumenId: pretest?.id, jawaban: { warna: 0, zona: 0 } },
  });
  expect(hasilLama.ok()).toBeTruthy();
  const progresAwal = (await konten(pesertaLama, idLama)).progres.tes;

  await pemilik.goto("/instruktur/peserta");
  await pemilik.getByLabel("Angkatan:").selectOption(kelas.angkatan.id);
  await pemilik.getByRole("button", { name: "Tambah Peserta", exact: true }).click();
  await expect(pemilik.getByLabel("Jumlah peserta baru")).toHaveValue("1");
  const hasilTambah = pemilik.waitForResponse((res) =>
    res.request().method() === "POST" && res.url().endsWith("/api/instruktur/peserta"));
  await pemilik.getByRole("button", { name: "Buat Kode Peserta" }).click();
  const respon = await hasilTambah;
  expect(respon.status()).toBe(201);
  expect(respon.headers()["cache-control"]).toBe("no-store");
  const hasil: Kelas = await respon.json();
  expect(hasil.angkatan.id).toBe(kelas.angkatan.id);
  const [akunSusulan] = hasil.pesertaBaru;
  expect(akunSusulan.kodePeserta).toBe(akunLama.kodePeserta.replace(/-01$/, "-02"));
  await expect(pemilik.getByRole("heading", { name: "Kartu Akses: " + kelas.angkatan.nama })).toBeFocused();
  await expect(pemilik.getByRole("row", { name: new RegExp(akunSusulan.kodePeserta) })).toBeVisible();

  await masukPeserta(page, akunSusulan, false);
  await expect(page).toHaveURL(/\/persetujuan$/);
  await page.getByRole("checkbox", { name: /Saya sudah membaca/ }).check();
  await page.getByRole("button", { name: "Saya Setuju dan Lanjutkan" }).click();
  await page.waitForURL(/\/beranda$/);
  const idSusulan = await idPeserta(pemilik, kelas.angkatan.id, akunSusulan.kodePeserta);
  const kontenSusulan = await konten(page, idSusulan);
  for (const tes of instrumen) {
    const fase = tes.jenis === "PRETEST" ? "POSTTEST" : tes.jenis === "POSTTEST" ? "PRETEST" : tes.jenis;
    expect(kontenSusulan.tautanTes.find(t => t.jenis === fase)).toMatchObject({ id: tes.id, form: tes.form });
  }
  expect(kontenSusulan.progres.tes).toEqual([]);
  expect(kontenSusulan.progres.materi).toEqual([]);
  expect(kontenSusulan.progres.langkah).toEqual([]);
  expect((await konten(pesertaLama, idLama)).progres.tes).toEqual(progresAwal);

  const penugasan = await pemilik.request.post("/api/instruktur/peserta", { data: {
    action: "atur_pengajar", angkatanId: kelas.angkatan.id, email: INSTRUKTUR_UJI[1].email, ditugaskan: true,
  } });
  expect(penugasan.ok()).toBeTruthy();
  const serentak = await Promise.all([buatAkun(pemilik), buatAkun(pengajar)]);
  expect(serentak.map((res) => res.status())).toEqual([201, 201]);
  const akunSerentak = await Promise.all(serentak.map(async (res) => (await res.json() as Kelas).pesertaBaru[0]));
  expect(new Set(akunSerentak.map(({ kodePeserta }) => kodePeserta)).size).toBe(2);
  const csv = await (await pemilik.request.get("/instruktur/ekspor?angkatanId=" + kelas.angkatan.id)).text();
  for (const akun of [akunLama, akunSusulan, ...akunSerentak]) expect(csv).toContain(akun.kodePeserta);
  expect(csv).not.toContain(akunSusulan.kodeAkses);
  await Promise.all([pemilik.close(), pengajar.close(), pesertaLama.close()]);
});

test("nama peserta muncul di daftar instruktur setelah disimpan dari Beranda", async ({ page, browser, baseURL }) => {
  const pengajar = await browser.newPage({ baseURL });
  await masukInstruktur(pengajar);
  const { angkatan, pesertaBaru: [akun] } = await buatKelas(pengajar, 1);
  await pengajar.goto("/instruktur/peserta");
  await pengajar.getByLabel("Angkatan:").selectOption(angkatan.id);
  await masukPeserta(page, akun);
  await page.getByRole("button", { name: "Ubah nama panggilan" }).click();
  await page.getByRole("textbox", { name: "Nama panggilan" }).fill("Rani Uji");
  await page.getByRole("button", { name: "Simpan nama" }).click();
  await expect(page.getByText("Halo, Rani Uji", { exact: true })).toBeVisible();

  await pengajar.getByRole("button", { name: "Muat Ulang Daftar" }).click();
  const baris = pengajar.getByRole("row").filter({ hasText: akun.kodePeserta });
  await expect(baris.getByText("Rani Uji", { exact: true })).toBeVisible();
  const perangkatLain = await browser.newPage({ baseURL });
  await masukPeserta(perangkatLain, akun);
  await expect(perangkatLain.getByText("Halo, Rani Uji", { exact: true })).toBeVisible();
  await Promise.all([pengajar.close(), perangkatLain.close()]);
});

test("reset siswa hanya menghapus progres akun terpilih tanpa mengganti kode", async ({ page, browser, baseURL }) => {
  const pengajar = await browser.newPage({ baseURL });
  const pengajarLuar = await browser.newPage({ baseURL });
  const teman = await browser.newPage({ baseURL });
  await masukInstruktur(pengajar);
  await masukInstruktur(pengajarLuar, 1);
  const { angkatan, pesertaBaru: [akun, akunTeman] } = await buatKelas(pengajar, 2);
  const id = await idPeserta(pengajar, angkatan.id, akun.kodePeserta);
  const idTeman = await idPeserta(pengajar, angkatan.id, akunTeman.kodePeserta);
  const headers = { [HEADER_PESERTA]: id };
  await masukPeserta(page, akun);
  await masukPeserta(teman, akunTeman);
  expect((await page.request.patch("/api/auth/profil", { headers, data: { namaPanggilan: "Siswa Uji" } })).ok()).toBeTruthy();
  for (const [tab, pesertaId] of [[page, id], [teman, idTeman]] as const) {
    const { tautanTes } = await konten(tab, pesertaId);
    const instrumenId = tautanTes.find(({ jenis }) => jenis === "PRETEST")?.id;
    const hasil = await tab.request.post("/api/progres/tes", {
      headers: { [HEADER_PESERTA]: pesertaId },
      data: { jenis: "PRETEST", selesai: true, instrumenId,
        jawaban: tautanTes.find(t => t.jenis === "PRETEST")?.form === "B" ? { aplikasi: 0 } : { warna: 0, zona: 0 } },
    });
    expect(hasil.ok()).toBeTruthy();
  }
  const luar = await pengajarLuar.request.delete("/api/instruktur/peserta", {
    data: { action: "hapus_log_peserta", pesertaId: id },
  });
  expect(luar.status()).toBe(404);

  await pengajar.goto("/instruktur/peserta");
  await pengajar.getByLabel("Angkatan:").selectOption(angkatan.id);
  const baris = pengajar.getByRole("row").filter({ hasText: akun.kodePeserta });
  await baris.getByRole("button", { name: "Reset Siswa" }).click();
  const dialog = pengajar.getByRole("dialog", { name: "Konfirmasi reset siswa" });
  await expect(dialog.getByText("Siswa Uji", { exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "Batal" }).click();
  expect((await konten(page, id)).progres.tes).toHaveLength(1);

  await baris.getByRole("button", { name: "Reset Siswa" }).click();
  const hasilReset = pengajar.waitForResponse((res) =>
    new URL(res.url()).pathname === "/api/instruktur/peserta" && res.request().method() === "DELETE");
  await dialog.getByRole("button", { name: "Ya, Reset Siswa" }).click();
  const respons = await hasilReset;
  expect(respons.ok()).toBeTruthy();
  expect(await respons.json()).toMatchObject({ peserta: "Siswa Uji", deleted: { statusTes: 1 } });
  await expect(pengajar.getByText("Reset selesai untuk Siswa Uji. 1 catatan belajar dihapus.")).toBeVisible();
  expect((await konten(page, id)).progres.tes).toEqual([]);
  expect((await konten(teman, idTeman)).progres.tes[0]?.nilai).toBe(100);

  const masukUlang = await browser.newPage({ baseURL });
  await masukPeserta(masukUlang, akun, false);
  await expect(masukUlang).toHaveURL(/\/beranda$/);
  await expect(masukUlang.getByText("Halo, Siswa Uji", { exact: true })).toBeVisible();
  await Promise.all([pengajar.close(), pengajarLuar.close(), teman.close(), masukUlang.close()]);
});

test("reset kode instruktur menampilkan kode pengganti yang berlaku untuk login", async ({ page, browser, baseURL }) => {
  const pengajar = await browser.newPage({ baseURL });
  await masukInstruktur(pengajar);
  const { angkatan, pesertaBaru: [akun] } = await buatKelas(pengajar, 1);
  await pengajar.goto("/instruktur/peserta");
  await pengajar.getByLabel("Angkatan:").selectOption(angkatan.id);
  const baris = pengajar.getByRole("row").filter({ hasText: akun.kodePeserta });
  const direset = pengajar.waitForResponse((res) =>
    new URL(res.url()).pathname === "/api/instruktur/peserta" && res.request().method() === "POST");
  await baris.getByRole("button", { name: "Reset Kode" }).click();
  const response = await direset;
  expect(response.status()).toBe(200);
  const { kodeAkses } = await response.json();
  expect(kodeAkses).toHaveLength(6);
  expect(kodeAkses).not.toBe(akun.kodeAkses);
  const dialog = pengajar.getByRole("dialog", { name: "Kode akses baru peserta" });
  await expect(dialog.getByText(kodeAkses, { exact: true })).toBeVisible();

  const lama = await page.request.post("/api/auth/masuk", { data: akun });
  expect(lama.status()).toBe(401);
  await masukPeserta(page, { ...akun, kodeAkses });
  await expect(page).toHaveURL(/\/beranda$/);
  await pengajar.close();
});

test("latihan korektor dan perbandingan hasil terhubung ke tahap AR dan praktik", async ({ page, browser, baseURL }) => {
  const pengajar = await browser.newPage({ baseURL });
  await masukInstruktur(pengajar);
  const kelas = await buatKelas(pengajar, 1);
  const [akun] = kelas.pesertaBaru;
  const pesertaId = await idPeserta(pengajar, kelas.angkatan.id, akun.kodePeserta);
  await pengajar.close();

  await kameraSintetis(page);
  await masukPeserta(page, akun);
  await lengkapiPengukuran(page);
  const { materi: [, babKorektor, babAkhir] } = await konten(page, pesertaId);
  await page.goto("/materi/" + babKorektor.id);
  const latihan = page.getByRole("region", { name: "Latihan memilih korektor" });
  await expect(latihan.getByRole("img", { name: /Wajah model sebelum rias/ })).toBeVisible();
  const pipi = latihan.getByRole("button", { name: "Pipi di sisi kiri gambar" });
  const bawahMata = latihan.getByRole("button", { name: "Bawah mata di sisi kanan gambar" });
  const cek = latihan.getByRole("button", { name: "Cek pilihan" });

  await bawahMata.click();
  await latihan.getByRole("radio", { name: "Hijau" }).check();
  await cek.click();
  await expect(latihan.getByRole("status")).toContainText("Cek kembali area pada foto");
  await pipi.click();
  await latihan.getByRole("radio", { name: "Peach" }).check();
  await cek.click();
  await expect(latihan.getByRole("status")).toContainText("Area tepat");
  await latihan.getByRole("radio", { name: "Hijau" }).check();
  await cek.click();
  await latihan.getByRole("button", { name: "Coba area berikutnya" }).click();

  await bawahMata.click();
  await latihan.getByRole("radio", { name: "Peach" }).check();
  await cek.click();
  await expect(latihan.getByRole("status")).toContainText("Gunakan sedikit peach atau oranye");
  await latihan.getByRole("button", { name: "Lihat teknik membaurkan" }).click();
  await latihan.getByRole("button", { name: "Terlalu melebar" }).click();
  await expect(latihan.getByRole("status")).toContainText("Hijau yang melebar");
  await latihan.getByRole("button", { name: "Tepat di titik merah" }).click();
  await expect(latihan.getByRole("status")).toContainText("Totolkan tipis");

  await latihan.getByRole("link", { name: "Coba di wajahku" }).click();
  await page.getByRole("button", { name: "Buka Kamera" }).click();
  await expect(page.getByTestId("nomor-tahap-sikatri")).toHaveText("3/8");
  await page.getByTestId("ar-camera-viewport").tap();
  await expect(page.getByTestId("nomor-tahap-sikatri")).toHaveText("4/8");
  await page.getByRole("button", { name: "Kembali", exact: true }).click();
  await expect(page).toHaveURL(/#latihan-korektor$/);
  await expect(latihan.getByRole("heading", { name: "Latihan memilih korektor" })).toBeInViewport();
  await latihan.getByRole("link", { name: "Lanjut praktik pada model" }).click();
  await expect(page).toHaveURL(/\/praktik#langkah-3$/);
  const langkah = page.locator("#langkah-3");
  await expect(langkah.getByRole("heading")).toBeInViewport();
  await langkah.getByRole("link", { name: "Lihat di AR" }).click();
  await page.getByRole("button", { name: "Buka Kamera" }).click();
  await expect(page.getByTestId("nomor-tahap-sikatri")).toHaveText("3/8");
  await page.getByRole("button", { name: "Kembali", exact: true }).click();
  await expect(page).toHaveURL(/\/praktik#langkah-3$/);
  await expect(langkah.getByRole("heading")).toBeInViewport();

  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/materi/" + babAkhir.id);
  const perbandingan = page.locator("#tahap-7");
  for (const zona of ["Rahang", "Tulang hidung", "Pipi"]) {
    await perbandingan.getByRole("radio", { name: zona, exact: true }).check();
    await perbandingan.getByRole("button", { name: "Lihat petunjuk" }).click();
    await expect(perbandingan.getByRole("status")).not.toBeEmpty();
  }
  await perbandingan.getByRole("link", { name: "Coba Tahap 7 di AR" }).click();
  await page.getByRole("button", { name: "Buka Kamera" }).click();
  await expect(page.getByTestId("nomor-tahap-sikatri")).toHaveText("8/8");
  await page.getByRole("button", { name: "Kembali", exact: true }).click();
  await expect(page).toHaveURL(/#tahap-7$/);
  await expect(perbandingan.getByRole("heading", { name: /Tahap 7/ })).toBeInViewport();
});

test("MediaPipe mendeteksi wajah dari bingkai kamera tanpa mode simulasi", async ({ page, browser, baseURL }) => {
  const pengajar = await browser.newPage({ baseURL });
  await masukInstruktur(pengajar);
  const { pesertaBaru: [akun] } = await buatKelas(pengajar, 1);
  await pengajar.close();

  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const foto = new Image();
      foto.src = "/materi/before-after-bab1-primer.jpg";
      await foto.decode();
      const sumber = document.createElement("canvas");
      sumber.width = 640;
      sumber.height = 480;
      const ctx = sumber.getContext("2d");
      if (!ctx) throw new Error("Kanvas uji tidak tersedia.");

      let tampilkanWajah = true;
      window.addEventListener("sikatri-uji-bingkai-kosong", () => { tampilkanWajah = false; });
      window.addEventListener("sikatri-uji-bingkai-wajah", () => { tampilkanWajah = true; });
      const gambar = () => {
        ctx.fillStyle = "#666";
        ctx.fillRect(0, 0, sumber.width, sumber.height);
        if (tampilkanWajah) {
          const lebarPotongan = foto.naturalWidth / 2;
          const lebarTujuan = sumber.height * lebarPotongan / foto.naturalHeight;
          ctx.drawImage(foto, 0, 0, lebarPotongan, foto.naturalHeight,
            (sumber.width - lebarTujuan) / 2, 0, lebarTujuan, sumber.height);
        }
      };
      gambar();
      const stream = sumber.captureStream(24);
      const [track] = stream.getVideoTracks();
      Object.defineProperty(track, "label", { value: "bingkai-uji-wajah" });
      const timer = setInterval(() => {
        if (track.readyState === "ended") return clearInterval(timer);
        gambar();
        (track as CanvasCaptureMediaStreamTrack).requestFrame();
      }, 42);
      return stream;
    };
  });
  await masukPeserta(page, akun);
  await lengkapiPengukuran(page);
  await page.goto("/ar");
  const muatModel = page.waitForResponse((res) =>
    new URL(res.url()).pathname === "/models/face_landmarker.task" && res.ok(),
  );
  const muatWasm = page.waitForResponse((res) =>
    new URL(res.url()).pathname.startsWith("/models/wasm/") &&
    res.url().endsWith(".wasm") && res.ok(),
  );
  await page.getByRole("button", { name: "Buka Kamera" }).click();
  await Promise.all([muatModel, muatWasm]);
  const overlay = page.getByTestId("ar-overlay-canvas");
  await expect(overlay).toHaveAttribute("data-wajah-terdeteksi", "true");
  await expect(page.getByText("Mode simulasi wajah")).toHaveCount(0);

  await page.evaluate(() => window.dispatchEvent(new Event("sikatri-uji-bingkai-kosong")));
  await expect(overlay).toHaveAttribute("data-wajah-terdeteksi", "false");
  await page.evaluate(() => window.dispatchEvent(new Event("sikatri-uji-bingkai-wajah")));
  await expect(overlay).toHaveAttribute("data-wajah-terdeteksi", "true");
  await expect(page.getByText("Mode simulasi wajah")).toHaveCount(0);
});

test("foto AR mengikuti bingkai pratinjau HP pada kedua mode cermin", async ({ page, browser, baseURL }) => {
  const pengajar = await browser.newPage({ baseURL });
  await masukInstruktur(pengajar);
  const kelas = await buatKelas(pengajar, 1);
  await masukPeserta(page, kelas.pesertaBaru[0]);
  await lengkapiPengukuran(page);
  await kameraSintetis(page);
  for (const cermin of [true, false]) {
    await page.setViewportSize({ width: cermin ? 360 : 390, height: 800 });
    await bukaAr(page);
    const tombolCermin = page.getByRole("button", { name: "Cermin", exact: true });
    if ((await tombolCermin.getAttribute("aria-pressed")) !== String(cermin)) await tombolCermin.click();
    await expect(tombolCermin).toHaveAttribute("aria-pressed", String(cermin));
    const bingkai = await page.getByTestId("ar-camera-viewport").boundingBox();
    expect(bingkai).toBeTruthy();

    await page.getByRole("button", { name: "Ambil Foto" }).click();
    await expect(page.getByText("Foto tersimpan di Galeri")).toBeVisible();
    await page.getByRole("button", { name: "Kembali", exact: true }).click();
    await page.waitForURL(/\/beranda$/);
    await page.goto("/galeri");
    const foto = page.locator('img[src^="data:image/"]').first();
    await expect(foto).toBeVisible();
    const rasio = await foto.evaluate(async (el) => {
      const img = el as HTMLImageElement;
      await img.decode();
      return img.naturalWidth / img.naturalHeight;
    });
    expect(rasio).toBeCloseTo(bingkai!.width / bingkai!.height, 2);
  }
  await pengajar.close();
});

test("satu perangkat memisahkan foto dan antrean dua akun saat koneksi putus", async ({ page, context, browser, baseURL }) => {
  const pengajar = await browser.newPage({ baseURL });
  await masukInstruktur(pengajar);
  const kelas = await buatKelas(pengajar);
  const [akunA, akunB] = kelas.pesertaBaru;
  const idA = await idPeserta(pengajar, kelas.angkatan.id, akunA.kodePeserta);
  const idB = await idPeserta(pengajar, kelas.angkatan.id, akunB.kodePeserta);
  await masukPeserta(page, akunA);
  await lengkapiPengukuran(page);
  await kameraSintetis(page);
  await bukaAr(page);
  await page.getByRole("button", { name: /Ambil Foto/ }).first().click();
  await expect(page.getByText("Foto tersimpan di Galeri")).toBeVisible();
  await page.getByRole("button", { name: "Kembali", exact: true }).click();
  await page.waitForURL(/\/beranda$/);
  await page.goto("/galeri");
  await expect(page.locator('img[src^="data:image/"]')).toHaveCount(1);
  await page.goto("/praktik");
  const langkah = page.getByRole("checkbox", { name: "Sudah saya lakukan" }).first();
  await expect(langkah).toBeVisible();

  await context.setOffline(true);
  await page.getByText("Sudah saya lakukan", { exact: true }).first().click();
  await expect(langkah).toBeChecked();
  await page.close();
  await context.setOffline(false);
  expect((await context.request.post("/api/auth/keluar", { headers: { [HEADER_PESERTA]: idA } })).ok()).toBeTruthy();

  const perangkat = await context.newPage();
  const checklist = perangkat.getByRole("checkbox", { name: "Sudah saya lakukan" }).first();
  await masukPeserta(perangkat, akunB);
  await lengkapiPengukuran(perangkat);
  await perangkat.goto("/galeri");
  await expect(perangkat.locator('img[src^="data:image/"]')).toHaveCount(0);
  await perangkat.goto("/praktik");
  await expect(checklist).not.toBeChecked();
  expect((await konten(perangkat, idB)).progres.langkah).toHaveLength(0);

  const salahAkun = await perangkat.request.post("/api/progres/langkah", {
    headers: { [HEADER_PESERTA]: idA },
    data: { langkahId: (await konten(perangkat, idB)).langkah[0].id, selesai: true },
  });
  expect(salahAkun.status()).toBe(409);
  await keluar(perangkat);
  await masukPeserta(perangkat, akunA);
  await expect.poll(async () => (await konten(perangkat, idA)).progres.langkah.length).toBe(1);
  await perangkat.goto("/praktik");
  await expect(checklist).toBeChecked();
  await perangkat.goto("/galeri");
  await expect(perangkat.locator('img[src^="data:image/"]')).toHaveCount(1);
  await pengajar.close();
});

test("pretest offline menunggu sinkronisasi lalu menampilkan nilai final", async ({ page, context, browser, baseURL }) => {
  const pengajar = await browser.newPage({ baseURL });
  await masukInstruktur(pengajar);
  const kelas = await buatKelas(pengajar, 1);
  const akun = kelas.pesertaBaru[0];
  const pesertaId = await idPeserta(pengajar, kelas.angkatan.id, akun.kodePeserta);
  await masukPeserta(page, akun);
  await page.goto("/tes");
  await page.getByRole("button", { name: "Kerjakan Sekarang" }).first().click();
  await page.getByText("Hijau", { exact: true }).click();
  await page.getByText("Tengah dahi", { exact: true }).click();
  await context.setOffline(true);
  try {
    await page.getByRole("button", { name: "Kirim Jawaban dan Lihat Nilai" }).click();
    await expect(page.getByRole("heading", { name: "Menunggu sinkronisasi" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Kirim Jawaban dan Lihat Nilai" })).toHaveCount(0);
    await page.getByRole("button", { name: "Kembali ke Daftar Evaluasi" }).click();
    await page.getByRole("button", { name: "Lihat status pengiriman" }).click();
    await expect(page.getByRole("heading", { name: "Menunggu sinkronisasi" })).toBeVisible();
  } finally {
    await context.setOffline(false);
  }
  await expect(page.getByRole("heading", { name: "Nilai: 50 / 100" })).toBeVisible();
  const hasil = (await konten(page, pesertaId)).progres.tes.filter(({ jenis }) => jenis === "PRETEST");
  expect(hasil).toHaveLength(1);
  expect(hasil[0].nilai).toBe(50);
  await pengajar.close();
});

test("keluar hanya mengakhiri sesi peserta yang ditampilkan dan bisa dicoba ulang", async ({ page, context, browser, baseURL }) => {
  const pengajar = await browser.newPage({ baseURL });
  await masukInstruktur(pengajar);
  const kelas = await buatKelas(pengajar);
  const [akunA, akunB] = kelas.pesertaBaru;
  const idB = await idPeserta(pengajar, kelas.angkatan.id, akunB.kodePeserta);

  await masukPeserta(page, akunA, false);
  const tabLama = await context.newPage();
  await tabLama.goto("/persetujuan");
  await expect(tabLama.getByRole("heading", { name: "Persetujuan peserta" })).toBeVisible();
  await page.getByRole("button", { name: "Keluar", exact: true }).click();
  await expect(page).toHaveURL(/\/masuk$/);
  await masukPeserta(page, akunB);

  const keluarLama = tabLama.waitForResponse((res) => res.url().endsWith("/api/auth/keluar"));
  await tabLama.getByRole("button", { name: "Keluar", exact: true }).click();
  expect((await keluarLama).status()).toBe(409);
  await expect(tabLama.getByRole("alert").filter({ hasText: "Akun peserta telah berganti" })).toBeVisible();
  expect((await page.request.get("/api/auth/profil", { headers: { [HEADER_PESERTA]: idB } })).ok()).toBeTruthy();

  await page.getByRole("button", { name: "Buka menu" }).click();
  await context.setOffline(true);
  try {
    await page.getByRole("button", { name: "Keluar", exact: true }).click();
    await expect(page.getByText("Gagal keluar. Periksa koneksi lalu coba lagi.")).toBeVisible();
    await expect(page).toHaveURL(/\/beranda$/);
  } finally {
    await context.setOffline(false);
  }

  await page.getByRole("button", { name: "Keluar", exact: true }).click();
  await expect(page).toHaveURL(/\/masuk$/);
  expect((await page.request.get("/api/auth/profil", { headers: { [HEADER_PESERTA]: idB } })).status()).toBe(401);
  await Promise.all([pengajar.close(), tabLama.close()]);
});

test("manifest PWA terbaca dan halaman awal pulih setelah koneksi kembali", async ({ page, context }) => {
  await page.goto("/masuk");
  await expect(page.locator('head link[rel="manifest"]')).toHaveAttribute("href", "/manifest.webmanifest");
  const cdp = await context.newCDPSession(page);
  const { url, errors, manifest } = await cdp.send("Page.getAppManifest");
  expect(new URL(url).pathname).toBe("/manifest.webmanifest");
  expect(errors).toEqual([]);
  expect(new URL(manifest.startUrl ?? "", url).pathname).toBe("/beranda");
  expect(manifest.display).toBe("kStandalone");
  await cdp.detach();

  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === "activated");
  await context.setOffline(true);
  try {
    await page.goto("/beranda", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Tidak ada koneksi internet" })).toBeVisible();
    await expect(page).toHaveURL(/\/beranda$/);
  } finally {
    await context.setOffline(false);
  }
  await page.getByRole("button", { name: "Coba Muat Ulang" }).click();
  await expect(page).toHaveURL(/\/masuk$/);
});

test("kamera ditolak dan service worker produksi aktif", async ({ page, browser, baseURL, context }) => {
  const pengajar = await browser.newPage({ baseURL });
  await masukInstruktur(pengajar);
  const kelas = await buatKelas(pengajar, 1);
  await masukPeserta(page, kelas.pesertaBaru[0]);
  await lengkapiPengukuran(page);
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => { throw new DOMException("Ditolak", "NotAllowedError"); };
  });
  await page.goto("/ar");
  await page.getByRole("button", { name: "Buka Kamera" }).click();
  await expect(page.getByText(/Izin kamera ditolak/).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Coba Lagi" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  const manifest = await page.request.get("/manifest.webmanifest");
  expect(manifest.ok()).toBeTruthy();
  expect((await manifest.json()).display).toBe("standalone");
  const id = await idPeserta(pengajar, kelas.angkatan.id, kelas.pesertaBaru[0].kodePeserta);
  const csv = await (await pengajar.request.get("/instruktur/ekspor?angkatanId=" + kelas.angkatan.id)).text();
  expect(barisCsv(csv, kelas.pesertaBaru[0].kodePeserta).jumlah_sesi_ar).toBe("0");
  expect((await konten(page, id)).progres.tes).toHaveLength(3);

  await context.setOffline(true);
  await page.goto("/galeri", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "Tidak ada koneksi internet" })).toBeVisible();
  await context.setOffline(false);
  await pengajar.close();
});

test("akun uji terkunci setelah lima kode salah dan menolak kode benar sementara", async ({ page }) => {
  await masukInstruktur(page);
  const kelas = await buatKelas(page, 1);
  const [akun] = kelas.pesertaBaru;
  const gagal = async (password: string) => page.request.post("/api/auth/masuk", {
    data: { identifier: akun.kodePeserta, password },
  });
  for (let jumlah = 0; jumlah < 4; jumlah++) {
    expect((await gagal("111111")).status()).toBe(401);
  }
  expect((await gagal("111111")).status()).toBe(429);
  expect((await gagal(akun.kodeAkses)).status()).toBe(429);
});

test("aktivasi service worker menghapus respons lama untuk halaman pribadi", async ({ page }) => {
  const ruteUji = "**/fixture-cache-sikatri";
  await page.route(ruteUji, (route) => route.fulfill({ contentType: "text/html", body: "<title>Fixture cache Sikatri</title>" }));
  await page.goto("/fixture-cache-sikatri");
  await page.evaluate(async () => {
    const konten = await caches.open("sikatri-konten-api");
    const halaman = await caches.open("fixture-halaman-versi-lama");
    await Promise.all([
      konten.put("/api/konten", new Response("konten lama fiktif")),
      halaman.put("/tes", new Response("halaman lama peserta fiktif")),
      halaman.put("/instruktur", new Response("halaman lama instruktur fiktif")),
      halaman.put("/materi/before-after-bab1-primer.jpg", new Response("aset uji")),
    ]);
  });
  await page.unroute(ruteUji);
  await page.goto("/masuk");
  await expect.poll(() => page.evaluate(async () => {
    const halaman = await caches.open("fixture-halaman-versi-lama");
    return {
      cacheApi: (await caches.keys()).includes("sikatri-konten-api"),
      pribadiPeserta: Boolean(await halaman.match("/tes")),
      pribadiInstruktur: Boolean(await halaman.match("/instruktur")),
      aset: Boolean(await halaman.match("/materi/before-after-bab1-primer.jpg")),
    };
  })).toEqual({ cacheApi: false, pribadiPeserta: false, pribadiInstruktur: false, aset: true });
});

test("modul tambahan memakai contoh yang dipilih instruktur", async ({ page, browser, baseURL }) => {
  const pengajar = await browser.newPage({ baseURL });
  await masukInstruktur(pengajar);
  const judul = "Persiapan kuas " + randomUUID().slice(0, 8);
  const modul = await pengajar.request.post("/api/instruktur/konten", {
    data: { tipe: "materi", judul },
  });
  expect(modul.status()).toBe(201);
  const { item } = await modul.json();
  const target = { jenis: "MATERI", targetId: item.id };
  const draf = await pengajar.request.post("/api/instruktur/konten/editor", {
    data: {
      ...target, aksi: "simpan", revisi: null,
      isi: {
        judul, aktif: true, ringkasan: "", estimasiMenit: 10,
        kontenJson: {
          subjudul: "", tujuanPembelajaran: ["Kenali kuas yang bersih"], kuisCepat: [],
          bagian: [{
            judul: "Persiapan alat", uraian: "Periksa kuas sebelum praktik.", anatomiTarget: "",
            poinPenting: [], alatBahan: [], tipsKlinis: "",
            contohGambar: { url: "/materi/before-after-bab1-primer.jpg", alt: "Contoh pilihan instruktur" },
          }],
        },
      },
    },
  });
  expect(draf.ok()).toBeTruthy();
  const { revisi } = await draf.json();
  const terbit = await pengajar.request.post("/api/instruktur/konten/editor", {
    data: { ...target, aksi: "terbit", revisi },
  });
  expect(terbit.ok()).toBeTruthy();

  const kelas = await buatKelas(pengajar, 1);
  await masukPeserta(page, kelas.pesertaBaru[0]);
  await lengkapiPengukuran(page);
  await page.goto("/materi");
  await page.getByRole("button", { name: "Pratinjau Modul " + item.urutan, exact: true }).click();
  await expect(page.getByRole("heading", { name: judul, exact: true })).toBeVisible();
  await expect(page.locator('img[src="/materi/before-after-bab3-final.jpg"]')).toHaveCount(0);
  await expect(page.getByRole("img", { name: "Contoh pilihan instruktur" })).toBeVisible();
  await page.getByRole("link", { name: judul, exact: true }).click();
  const gambar = page.getByRole("img", { name: "Contoh pilihan instruktur" });
  await expect(gambar).toBeVisible();
  await expect.poll(() => gambar.evaluate((el) => el instanceof HTMLImageElement ? el.naturalWidth : 0)).toBeGreaterThan(0);
  await expect(page.getByRole("heading", { name: "Lihat hasil jadi di wajahmu" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Tandai Modul Selesai" })).toBeVisible();
  await pengajar.close();
});

test("alur mobile mengarahkan peserta dari pretest ke materi dan galeri", async ({ page, browser, baseURL }) => {
  const pengajar = await browser.newPage({ baseURL });
  await masukInstruktur(pengajar);
  const kelas = await buatKelas(pengajar, 1, { kodeUnit: "UNIT-A", judulUnit: "Unit Rias Peserta" });
  await buatKelas(pengajar, 1, { kodeUnit: "UNIT-B", judulUnit: "Unit Rias Kelas Lain" });
  const [akun] = kelas.pesertaBaru;
  await page.goto("/masuk");
  const viewport = await page.locator('meta[name="viewport"]').getAttribute("content");
  expect(viewport).not.toMatch(/user-scalable=no|maximum-scale=1(?:,|$)/);
  await page.keyboard.press("Tab");
  const identifier = page.locator("#identifier");
  await expect(identifier).toBeFocused();
  expect(await identifier.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("solid");
  await identifier.fill(INSTRUKTUR_UJI[0].email);
  await expect(page.getByRole("button", { name: "Masuk Dashboard Instruktur" })).toBeVisible();
  await masukPeserta(page, akun);

  const responsBeranda = await page.request.get("/beranda");
  expect(responsBeranda.ok()).toBeTruthy();
  const htmlBeranda = await responsBeranda.text();
  expect(htmlBeranda).toContain("Unit Rias Peserta");
  expect(htmlBeranda).not.toContain("Unit Rias Kelas Lain");

  const langkah = page.getByRole("region", { name: "Langkah berikutnya" });
  const pretest = langkah.getByRole("link", { name: "Buka Tes" });
  await expect(pretest).toBeVisible();
  const ukuran = await pretest.boundingBox();
  expect(ukuran?.height).toBeGreaterThanOrEqual(44);
  expect(ukuran?.width).toBeGreaterThanOrEqual(44);
  await pretest.click();
  await expect(page).toHaveURL(/\/tes$/);

  const pesertaId = await idPeserta(pengajar, kelas.angkatan.id, akun.kodePeserta);
  await lengkapiPengukuran(page, true);
  const instrumen = (await konten(page, pesertaId)).tautanTes.find(({ jenis }) => jenis === "PRETEST");
  expect(instrumen).toBeDefined();
  expect((await page.request.post("/api/progres/tes", {
    headers: { [HEADER_PESERTA]: pesertaId },
    data: { jenis: "PRETEST", instrumenId: instrumen?.id, jawaban: { warna: 0, zona: 0 } },
  })).ok()).toBeTruthy();
  await page.goto("/beranda");
  await expect(langkah.getByRole("link", { name: "Lanjutkan materi" })).toBeVisible();
  const menu = page.getByRole("button", { name: "Buka menu" });
  await menu.click();
  await expect(page.getByRole("link", { name: "Tentang", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expect(menu).toBeFocused();
  const galeri = page.getByRole("region", { name: "Galeri hasil" });
  await galeri.getByRole("link", { name: "Buka Galeri" }).click();
  await expect(page.getByText("Galeri masih kosong")).toBeVisible();
  await expect(page.getByRole("link", { name: "Buka AR Studio", exact: true })).toBeVisible();

  const rute = ["/beranda", "/materi", "/praktik", "/tes", "/galeri", "/panduan", "/tentang", "/ar"];
  for (const lebar of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width: lebar, height: 800 });
    for (const url of rute) {
      await page.goto(url);
      await expect(page.locator("main:visible").first()).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        "Overflow pada " + url + " pada lebar " + lebar + " px").toBeTruthy();
    }
  }
  await page.goto("/beranda");
  const desktop = page.getByRole("navigation", { name: "Navigasi desktop" });
  for (const label of ["Panduan", "Tentang"]) {
    await expect(desktop.getByRole("link", { name: label, exact: true })).toBeInViewport();
  }
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/beranda");
  await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
  await expect(langkah.getByRole("link", { name: "Lanjutkan materi" })).toBeVisible();
  await expect(galeri.getByRole("link", { name: "Buka Galeri" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
  await pengajar.close();
});

test("tautan belajar punya satu fokus dan sasaran sentuh 44 piksel", async ({ page, browser, baseURL }) => {
  const pengajar = await browser.newPage({ baseURL });
  await masukInstruktur(pengajar);
  const kelas = await buatKelas(pengajar, 1);
  await masukPeserta(page, kelas.pesertaBaru[0]);
  await lengkapiPengukuran(page);

  async function periksaUkuran(tautan: ReturnType<Page["getByRole"]>) {
    const ukuran = await tautan.boundingBox();
    expect(ukuran?.width).toBeGreaterThanOrEqual(44);
    expect(ukuran?.height).toBeGreaterThanOrEqual(44);
    await expect(tautan.locator("button, input, a[href]")).toHaveCount(0);
  }

  for (const lebar of [360, 390]) {
    await page.setViewportSize({ width: lebar, height: 800 });
    await page.goto("/materi");
    await periksaUkuran(page.getByRole("link", { name: /^Pelajari / }).first());
    const nav = page.getByRole("navigation", { name: "Navigasi utama" });
    for (const tautan of await nav.getByRole("link").all()) await periksaUkuran(tautan);
    const bukaModul = page.getByRole("link", { name: "Buka Modul Interaktif", exact: true });
    await periksaUkuran(bukaModul);
    await bukaModul.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/materi\/[^/]+$/);

    const kembali = page.getByRole("link", { name: "Kembali ke Daftar Modul", exact: true });
    await periksaUkuran(kembali);
    await kembali.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/materi$/);

    await page.goto("/beranda");
    const evaluasi = page.getByRole("link", { name: "Buka Halaman Evaluasi", exact: true });
    await periksaUkuran(evaluasi);
    await evaluasi.tap();
    await expect(page).toHaveURL(/\/tes$/);
  }

  await pengajar.close();
});

test("warna tema punya kontras terbaca dan fokus Studio AR terlihat", async ({ page, browser, baseURL }) => {
  const pengajar = await browser.newPage({ baseURL });
  await masukInstruktur(pengajar);
  const kelas = await buatKelas(pengajar, 1);
  await masukPeserta(page, kelas.pesertaBaru[0]);
  await lengkapiPengukuran(page);
  await page.reload();
  const pasangan = [
    ["utama", "permukaan"], ["utama", "utama-muda"], ["teks", "latar"], ["teks-redup", "latar"],
    ["sukses", "sukses-muda"], ["peringatan", "peringatan-muda"], ["bahaya", "permukaan"],
  ];
  const rasio = await page.evaluate((pairs) => {
    const gaya = getComputedStyle(document.documentElement);
    const luminansi = (nama: string) => {
      const nilai = gaya.getPropertyValue("--warna-" + nama).trim().slice(1);
      const hex = nilai.length === 3 ? Array.from(nilai, (angka) => angka.repeat(2)).join("") : nilai;
      const srgb = [hex.slice(0, 2), hex.slice(2, 4), hex.slice(4, 6)].map((x) => parseInt(x, 16) / 255);
      return srgb.map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
        .reduce((total, v, i) => total + v * [0.2126, 0.7152, 0.0722][i], 0);
    };
    return pairs.map(([depan, latar]) => {
      const a = luminansi(depan);
      const b = luminansi(latar);
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    });
  }, [...pasangan, ["batas-kontrol", "latar"]]);
  for (const [indeks, nilai] of rasio.entries()) {
    expect(nilai, pasangan[indeks]?.join(" / ") ?? "Batas kontrol").toBeGreaterThanOrEqual(indeks === pasangan.length ? 3 : 4.5);
  }
  await page.keyboard.press("Tab");
  const ar = page.getByRole("navigation", { name: "Navigasi utama" }).getByRole("link", { name: "AR", exact: true });
  await ar.focus();
  await expect(ar).toBeFocused();
  expect(await ar.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("solid");
  await kameraSintetis(page);
  await bukaAr(page);
  const fps = page.getByTestId("fps-rata-sesi");
  await expect(fps).toBeVisible();
  await expect(fps).toHaveText(/Kelancaran kamera: [0-9]+(?:[.,][0-9]+)? FPS/);
  await expect(fps).toBeInViewport();
  const maju = page.getByRole("button", { name: "Tahap berikutnya" });
  await page.keyboard.press("Tab");
  await maju.focus();
  await expect(maju).toBeFocused();
  expect(await maju.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("solid");
  const panel = page.getByRole("region", { name: "Kontrol AR Studio" });
  const pilihanTahap = panel.getByRole("button", { name: /Tahap 0: Kelainan Kulit/ });
  const ambilFoto = panel.getByRole("button", { name: "Ambil Foto" });
  for (const kontrol of [maju, pilihanTahap, ambilFoto]) {
    const ukuran = await kontrol.boundingBox();
    expect(ukuran?.width).toBeGreaterThanOrEqual(44);
    expect(ukuran?.height).toBeGreaterThanOrEqual(44);
  }
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("nomor-tahap-sikatri")).toHaveText("2/8");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
  const penutupan = page.waitForResponse((res) =>
    new URL(res.url()).pathname === "/api/ar/sesi" && res.request().method() === "PATCH");
  await page.locator(".ar-studio header").getByRole("button", { name: "Kembali" }).click();
  const hasil = await penutupan;
  expect(hasil.ok()).toBeTruthy();
  expect(hasil.request().postDataJSON().rataFps).toBeGreaterThan(0);

  await page.goto("/ar");
  await page.evaluate(() => {
    const requestFrame = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) => requestFrame((waktu) => {
      if (!document.querySelector('[data-testid="ar-overlay-canvas"]')) callback(waktu);
    });
  });
  const pembukaanSingkat = page.waitForResponse((res) =>
    new URL(res.url()).pathname === "/api/ar/sesi" && res.request().method() === "POST");
  await page.getByRole("button", { name: "Buka Kamera" }).click();
  expect((await pembukaanSingkat).ok()).toBeTruthy();
  await expect(fps).toHaveText("Mengukur kelancaran kamera");
  const penutupanSingkat = page.waitForResponse((res) =>
    new URL(res.url()).pathname === "/api/ar/sesi" && res.request().method() === "PATCH");
  await page.locator(".ar-studio header").getByRole("button", { name: "Kembali" }).click();
  const hasilSingkat = await penutupanSingkat;
  expect(hasilSingkat.ok()).toBeTruthy();
  expect(hasilSingkat.request().postDataJSON().rataFps).toBeNull();
  await pengajar.close();
});

test("sesi AR langsung tercatat ketika peserta kembali sebelum respons pembukaan", async ({ page, browser, baseURL }) => {
  const pengajar = await browser.newPage({ baseURL });
  await masukInstruktur(pengajar);
  const kelas = await buatKelas(pengajar, 1);
  const [akun] = kelas.pesertaBaru;
  const id = await idPeserta(pengajar, kelas.angkatan.id, akun.kodePeserta);
  await masukPeserta(page, akun);
  await lengkapiPengukuran(page);
  await kameraSintetis(page);

  let lepas = () => {};
  const tahan = new Promise<void>((resolve) => { lepas = resolve; });
  let pembukaanTercatat = false;
  await page.route("**/api/ar/sesi", async (route) => {
    if (route.request().method() !== "POST" || route.request().postDataJSON()?.action !== "mulai") {
      await route.continue();
      return;
    }
    const respons = await route.fetch();
    expect(respons.ok()).toBeTruthy();
    pembukaanTercatat = true;
    await tahan;
    await route.fulfill({ response: respons });
  });

  try {
    await bukaAr(page);
    await expect.poll(() => pembukaanTercatat).toBe(true);
    await page.locator(".ar-studio header").getByRole("button", { name: "Kembali" }).click();
    await page.waitForURL(/\/beranda$/);
  } finally {
    lepas();
  }

  await expect.poll(async () => {
    const respons = await page.request.get("/api/konten", { headers: { [HEADER_PESERTA]: id } });
    expect(respons.ok()).toBeTruthy();
    const { progres } = await respons.json();
    return [progres.jumlahSesiAR, progres.jumlahSesiARSelesai];
  }).toEqual([1, 1]);
  await pengajar.close();
});

test("ringkasan membuka jadwal aktif dan ekspor mengikuti angkatan yang dipilih", async ({ page, browser, baseURL }) => {
  await masukInstruktur(page);
  const relatif = (hari: number) => new Date(Date.now() + hari * 86_400_000).toISOString().slice(0, 10);
  const aktif = await buatKelas(page, 2, { tanggalMulai: relatif(-3), tanggalSelesai: relatif(3) });
  const lama = await buatKelas(page, 1, { tanggalMulai: relatif(-14), tanggalSelesai: relatif(-7) });

  async function kirimTes(indeks: number, jenis: "PRETEST" | "POSTTEST", jawaban: Record<string, number>) {
    const siswa = await browser.newPage({ baseURL });
    const akun = aktif.pesertaBaru[indeks];
    await masukPeserta(siswa, akun);
    const id = await idPeserta(page, aktif.angkatan.id, akun.kodePeserta);
    const daftar = await konten(siswa, id);
    const instrumen = daftar.tautanTes.find((item) => item.jenis === jenis);
    expect(instrumen).toBeDefined();
    const hasil = await siswa.request.post("/api/progres/tes", {
      headers: { [HEADER_PESERTA]: id },
      data: { jenis, jawaban, instrumenId: instrumen?.id },
    });
    expect(hasil.ok()).toBeTruthy();
    await siswa.close();
  }

  async function analitikAktif() {
    const respons = await page.request.get("/api/instruktur/analitik?angkatanId=" + aktif.angkatan.id);
    expect(respons.ok()).toBeTruthy();
    return respons.json();
  }

  await kirimTes(0, "PRETEST", { warna: 0, zona: 0 });
  await kirimTes(1, "POSTTEST", { warna: 0, zona: 0 });
  const awal = await analitikAktif();
  expect(awal.ringkasanKelas).toMatchObject({
    totalPeserta: 2, pesertaSelesaiPosttest: 1, rataPretest: 100, rataPosttest: 100, rataGain: null,
  });
  expect(awal.kompetensiDiagnostik).toEqual(expect.arrayContaining([
    expect.objectContaining({ kompetensi: "Korektor", pretestAkurasi: 100, posttestAkurasi: 100, deltaGain: null, jumlahPasangan: 0 }),
  ]));

  await kirimTes(0, "POSTTEST", { aplikasi: 1 });
  const akhir = await analitikAktif();
  expect(akhir.ringkasanKelas).toMatchObject({
    pesertaSelesaiPosttest: 2, rataPosttest: 50, rataGain: -100,
  });
  // Akurasi kompetensi dihitung per butir. Dengan Form A/B (SIK-29) peserta kedua menjawab
  // posttest Form A (2 butir Korektor benar) dan peserta pertama Form B (1 butir salah): 2/3 = 67%.
  expect(akhir.kompetensiDiagnostik).toEqual(expect.arrayContaining([
    expect.objectContaining({ kompetensi: "Korektor", pretestAkurasi: 100, posttestAkurasi: 67, deltaGain: -100, jumlahPasangan: 1 }),
  ]));

  await page.goto("/instruktur");
  const filter = page.getByRole("combobox", { name: "Filter angkatan" });
  await expect(filter).toHaveValue(aktif.angkatan.id);
  await expect(filter.getByRole("option", { name: new RegExp(aktif.angkatan.nama + ".*Aktif") })).toHaveCount(1);
  await expect(filter.getByRole("option", { name: new RegExp(lama.angkatan.nama + ".*Jadwal selesai") })).toHaveCount(1);
  await expect(page.getByRole("row").filter({ hasText: aktif.pesertaBaru[0].kodePeserta })).toBeVisible();
  await expect(page.getByText("-100 poin persentase", { exact: true })).toBeVisible();
  await expect(page.getByText("1 siswa dengan pasangan jawaban", { exact: true })).toBeVisible();

  await filter.selectOption(lama.angkatan.id);
  await expect(page.getByRole("row").filter({ hasText: aktif.pesertaBaru[0].kodePeserta })).toHaveCount(0);
  await expect(page.getByRole("row").filter({ hasText: lama.pesertaBaru[0].kodePeserta })).toBeVisible();
  const respons = await page.request.get("/api/instruktur/analitik?angkatanId=" + lama.angkatan.id);
  expect(respons.ok()).toBeTruthy();
  const { ringkasanKelas: dataLama } = await respons.json();
  expect(dataLama).toMatchObject({ totalPeserta: 1, pesertaSelesaiPosttest: 0, rataGain: null });
  await expect(page.getByText(/Belum ada hasil posttest atau checklist praktik lengkap/)).toBeVisible();
  await expect(page.getByText("Belum dinilai", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Tuntas", { exact: true }).and(page.locator("span"))).toHaveCount(0);

  const link = page.getByRole("link", { name: "Unduh CSV", exact: true });
  await expect(link).toHaveAttribute("href", "/instruktur/ekspor?angkatanId=" + lama.angkatan.id);
  const unduh = page.waitForEvent("download");
  await link.click();
  expect((await unduh).suggestedFilename()).toMatch(/\.csv$/);
});
