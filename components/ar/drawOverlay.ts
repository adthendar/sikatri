// Engine Render Filter AR Rias Wajah Sikatri (Korektif 8 Tahap: Tahap 0 s.d. Tahap 7 + Live Beauty Filter Materi)
// Menggunakan 478 titik MediaPipe Face Mesh + Full GPU WebGL Bilateral Skin Smoothing + Airbrushed Gaussian Blend Modes
// Sesuai kurikulum Tata Kecantikan UPT BLK Jember (Kharisma Hermawati, S.Pd.)
// dan terkalibrasi dengan standar makeup profesional (MECCA, Maybelline, Bobbi Brown, Charlotte Tilbury, Female Daily, IPSY).

import {
  type JangkarEnum,
  type IndeksTahapSikatri,
  type KodeWarnaFoundation,
  type TitikLandmark,
  type TitikJerawatKustom,
  INDEKS_JANGKAR,
  TITIK_ACUAN_TRANSFORMASI,
  SEMUA_INDEKS_PENTING,
  DAFTAR_JANGKAR,
  DAFTAR_WARNA_FOUNDATION,
  TITIK_JERAWAT_BAWAAN,
  TITIK_FLEK_BAWAAN,
  JALUR_ZONA_WAJAH,
} from "@/components/ar/anchors";
import { renderWebGLBeautySkin } from "@/components/ar/webglBeauty";

export type PresetBeautyMateri =
  | "primer"
  | "korektor-foundation"
  | "full-beauty";

export interface PengaturanOverlayAR {
  jangkar: JangkarEnum;
  tahap?: IndeksTahapSikatri; // 0..7 (Tahap 0 s.d. Tahap 7)
  warnaFoundation?: KodeWarnaFoundation; // "ivory" | "natural" | "sawo"
  posisiSplitPersen?: number; // 15..85 (default 50 untuk Tahap 7 Sebelum vs Sesudah)
  titikJerawatKustom?: TitikJerawatKustom[];
  tahanWajahAsli?: boolean; // Tombol tahan untuk membandingkan wajah sebelum koreksi
  ukuranPersen: number; // 10 sampai 60 (skala ukuran zona / kuas)
  rotasiDerajat: number; // -90 sampai 90 derajat
  transparansiPersen: number; // 30 sampai 100 (intensitas efek makeup)
  kehalusanWebglPersen?: number; // 30 sampai 100 (kekuatan penghalusan kulit GPU WebGL)
  geserXPersen: number; // -20 sampai 20
  geserYPersen: number; // -20 sampai 20
  cermin: boolean; // default true
}

export interface StateSmoothingAR {
  aktif: boolean;
  pusatX: number;
  pusatY: number;
  lebarWajah: number;
  sudutKepala: number;
  landmarksHalus?: TitikLandmark[];
}

export interface OpsiGambarOverlay {
  ctx: CanvasRenderingContext2D;
  lebarCanvas: number;
  tinggiCanvas: number;
  landmarks: TitikLandmark[];
  video?: HTMLVideoElement | null;
  gambarSikatri: HTMLImageElement | null;
  pengaturan: PengaturanOverlayAR;
  smoothing: StateSmoothingAR;
  alphaSmoothing?: number; // default 0.5 sesuai FSD 6.4.2
  debug?: boolean; // FR-43 (?debug=1)
  fpsSaatIni?: number;
  tampilkanTitikJangkarHalus?: boolean;
  tampilkanPanduanWajah?: boolean; // Toggle garis oval putus-putus panduan zona
  tampilkanMeshWajah?: boolean; // Toggle 478 titik mesh wajah
  tampilkanSiluetSintetis?: boolean; // Siluet wajah studio saat kamera sintetis/headless aktif
  presetBeautyMateri?: PresetBeautyMateri | null; // Mode "Hasil Jadi" khusus halaman /materi/[id]
  modeSplitBeautyMateri?: boolean; // Toggle Before/After split pada BeautyFilterPreview
}

// Cache offscreen canvas untuk airbrushed Gaussian blur layers (Shading, Highlight, Korektor)
let offscreenLayerCanvas: HTMLCanvasElement | null = null;
let offscreenScratchCanvas: HTMLCanvasElement | null = null;

function getOffscreenCanvas(
  lebar: number,
  tinggi: number
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === "undefined") return null;
  if (!offscreenLayerCanvas) {
    offscreenLayerCanvas = document.createElement("canvas");
  }
  if (
    offscreenLayerCanvas.width !== lebar ||
    offscreenLayerCanvas.height !== tinggi
  ) {
    offscreenLayerCanvas.width = lebar;
    offscreenLayerCanvas.height = tinggi;
  }
  const ctx = offscreenLayerCanvas.getContext("2d");
  if (!ctx) return null;
  ctx.clearRect(0, 0, lebar, tinggi);
  return { canvas: offscreenLayerCanvas, ctx };
}

function getScratchCanvas(
  lebar: number,
  tinggi: number
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === "undefined") return null;
  if (!offscreenScratchCanvas) {
    offscreenScratchCanvas = document.createElement("canvas");
  }
  if (
    offscreenScratchCanvas.width !== lebar ||
    offscreenScratchCanvas.height !== tinggi
  ) {
    offscreenScratchCanvas.width = lebar;
    offscreenScratchCanvas.height = tinggi;
  }
  const ctx = offscreenScratchCanvas.getContext("2d");
  if (!ctx) return null;
  ctx.clearRect(0, 0, lebar, tinggi);
  return { canvas: offscreenScratchCanvas, ctx };
}

export function buatStateSmoothingAwal(): StateSmoothingAR {
  return {
    aktif: false,
    pusatX: 0,
    pusatY: 0,
    lebarWajah: 0,
    sudutKepala: 0,
    landmarksHalus: undefined,
  };
}

export function resetStateSmoothing(state: StateSmoothingAR): void {
  state.aktif = false;
  state.landmarksHalus = undefined;
}

/**
 * Konversi koordinat landmark ternormalisasi (0..1) ke piksel canvas,
 * memperhitungkan mode cermin (flip horizontal).
 */
export function kePikselCanvas(
  titik: TitikLandmark,
  lebarCanvas: number,
  tinggiCanvas: number,
  cermin: boolean
): { x: number; y: number } {
  const normX = cermin ? 1 - titik.x : titik.x;
  return {
    x: normX * lebarCanvas,
    y: titik.y * tinggiCanvas,
  };
}

function selisihSudutTerbungkus(target: number, saatIni: number): number {
  let delta = target - saatIni;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  return delta;
}

/**
 * Menghaluskan seluruh 478 titik landmark dengan EMA (alpha = 0.5) agar zona makeup tidak bergetar.
 */
function haluskanLandmarks(
  mentah: TitikLandmark[],
  smoothing: StateSmoothingAR,
  alpha: number
): TitikLandmark[] {
  if (
    !smoothing.landmarksHalus ||
    smoothing.landmarksHalus.length !== mentah.length
  ) {
    smoothing.landmarksHalus = mentah.map((p) => ({
      x: p.x,
      y: p.y,
      z: p.z ?? 0,
    }));
    return smoothing.landmarksHalus;
  }

  const hasil = smoothing.landmarksHalus;
  const satuMinAlpha = 1 - alpha;
  for (let i = 0; i < mentah.length; i++) {
    const m = mentah[i];
    const h = hasil[i];
    h.x = alpha * m.x + satuMinAlpha * h.x;
    h.y = alpha * m.y + satuMinAlpha * h.y;
    h.z = alpha * (m.z ?? 0) + satuMinAlpha * (h.z ?? 0);
  }
  return hasil;
}

/**
 * Menggambar poligon atau garis kurva halus melewati serangkaian indeks landmark.
 */
function gambarJalurLandmark(
  ctx: CanvasRenderingContext2D,
  landmarks: TitikLandmark[],
  indeksList: readonly number[],
  lebarCanvas: number,
  tinggiCanvas: number,
  cermin: boolean,
  tutupJalur = false,
  offsetX = 0,
  offsetY = 0
): { x: number; y: number }[] {
  const titikPiksel: { x: number; y: number }[] = [];
  for (const idx of indeksList) {
    const lm = landmarks[idx];
    if (lm) {
      const p = kePikselCanvas(lm, lebarCanvas, tinggiCanvas, cermin);
      titikPiksel.push({ x: p.x + offsetX, y: p.y + offsetY });
    }
  }
  if (titikPiksel.length < 2) return titikPiksel;

  ctx.beginPath();
  ctx.moveTo(titikPiksel[0].x, titikPiksel[0].y);
  for (let i = 1; i < titikPiksel.length; i++) {
    const prev = titikPiksel[i - 1];
    const curr = titikPiksel[i];
    const midX = (prev.x + curr.x) / 2;
    const midY = (prev.y + curr.y) / 2;
    ctx.quadraticCurveTo(prev.x, prev.y, midX, midY);
  }
  const last = titikPiksel[titikPiksel.length - 1];
  ctx.lineTo(last.x, last.y);
  if (tutupJalur) {
    ctx.closePath();
  }
  return titikPiksel;
}

/**
 * Menggambar bercak lingkaran/oval bertepi halus (feathered radial gradient).
 */
function gambarBercakHalus(opsi: {
  ctx: CanvasRenderingContext2D;
  x: number;
  y: number;
  rx: number;
  ry?: number;
  rotasi?: number;
  warnaTengah: string;
  warnaTengah2?: string;
  warnaTepi?: string;
}) {
  const {
    ctx,
    x,
    y,
    rx,
    ry = rx,
    rotasi = 0,
    warnaTengah,
    warnaTengah2,
    warnaTepi = "rgba(0,0,0,0)",
  } = opsi;
  if (rx <= 0.5 || ry <= 0.5) return;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotasi);
  ctx.scale(1, ry / rx);

  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  grad.addColorStop(0, warnaTengah);
  if (warnaTengah2) {
    grad.addColorStop(0.52, warnaTengah2);
  }
  grad.addColorStop(1, warnaTepi);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Memotong area mata, alis, dan bibir pada offscreen canvas serta menerapkan Gaussian blur
 * sebelum di-composite ke canvas utama dengan blend mode profesional (multiply / screen / soft-light).
 */
function kompositLapisanAirbrush(opsi: {
  ctxTarget: CanvasRenderingContext2D;
  offCanvas: HTMLCanvasElement;
  offCtx: CanvasRenderingContext2D;
  landmarks: TitikLandmark[];
  lebarCanvas: number;
  tinggiCanvas: number;
  lebarWajah: number;
  cermin: boolean;
  blurPx: number;
  blendMode: GlobalCompositeOperation;
  alpha: number;
  blendModeKedua?: GlobalCompositeOperation;
  alphaKedua?: number;
}) {
  const {
    ctxTarget,
    offCanvas,
    offCtx,
    landmarks,
    lebarCanvas,
    tinggiCanvas,
    lebarWajah,
    cermin,
    blurPx,
    blendMode,
    alpha,
    blendModeKedua,
    alphaKedua = 0,
  } = opsi;

  // Lubangi area mata, alis, dan bibir pada offCtx agar fitur mata & bibir tetap tajam
  offCtx.save();
  offCtx.globalCompositeOperation = "destination-out";
  for (const jalurCutout of [
    JALUR_ZONA_WAJAH.mataKiri,
    JALUR_ZONA_WAJAH.mataKanan,
    JALUR_ZONA_WAJAH.bibirLuar,
  ]) {
    gambarJalurLandmark(
      offCtx,
      landmarks,
      jalurCutout,
      lebarCanvas,
      tinggiCanvas,
      cermin,
      true
    );
    offCtx.fillStyle = "rgba(0,0,0,0.96)";
    offCtx.fill();
  }
  offCtx.lineWidth = Math.max(4, lebarWajah * 0.048);
  offCtx.lineCap = "round";
  offCtx.strokeStyle = "rgba(0,0,0,0.92)";
  for (const jalurAlis of [
    JALUR_ZONA_WAJAH.alisKiri,
    JALUR_ZONA_WAJAH.alisKanan,
  ]) {
    gambarJalurLandmark(
      offCtx,
      landmarks,
      jalurAlis,
      lebarCanvas,
      tinggiCanvas,
      cermin
    );
    offCtx.stroke();
  }
  offCtx.restore();

  // Terapkan Gaussian blur melalui scratch canvas agar seluruh sapuan menyatu tanpa tepi kasar
  const scratch = getScratchCanvas(lebarCanvas, tinggiCanvas);
  const sumberGambar = scratch ? scratch.canvas : offCanvas;
  if (scratch) {
    scratch.ctx.save();
    if (blurPx > 0.5) {
      try {
        scratch.ctx.filter = `blur(${Math.round(blurPx)}px)`;
      } catch {
        // Fallback tanpa filter
      }
    }
    scratch.ctx.drawImage(offCanvas, 0, 0);
    scratch.ctx.filter = "none";
    scratch.ctx.restore();
  }

  ctxTarget.save();
  ctxTarget.globalCompositeOperation = blendMode;
  ctxTarget.globalAlpha = Math.min(1, Math.max(0, alpha));
  ctxTarget.drawImage(sumberGambar, 0, 0);

  if (blendModeKedua && alphaKedua > 0.01) {
    ctxTarget.globalCompositeOperation = blendModeKedua;
    ctxTarget.globalAlpha = Math.min(1, alphaKedua);
    ctxTarget.drawImage(sumberGambar, 0, 0);
  }
  ctxTarget.restore();
}

/**
 * Menggambar lencana callout (label kotak + garis penunjuk + mata panah)
 */
function gambarCalloutStudio(opsi: {
  ctx: CanvasRenderingContext2D;
  dariX: number;
  dariY: number;
  keX: number;
  keY: number;
  teks: string;
  warnaLatar: string;
  warnaGaris: string;
  warnaTeks: string;
  rataKanan?: boolean;
}) {
  const {
    ctx,
    dariX,
    dariY,
    keX,
    keY,
    teks,
    warnaLatar,
    warnaGaris,
    warnaTeks,
    rataKanan = false,
  } = opsi;

  ctx.save();
  ctx.font = `700 10.5px "Plus Jakarta Sans", system-ui, sans-serif`;
  const lebarTeks = ctx.measureText(teks).width;
  const padX = 8;
  const tinggiBox = 20;
  const lebarBox = lebarTeks + padX * 2;
  const sikuX = rataKanan ? keX + 10 : keX - 10;

  ctx.strokeStyle = warnaGaris;
  ctx.lineWidth = 1.35;
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(dariX, dariY);
  ctx.lineTo(sikuX, keY);
  ctx.lineTo(keX, keY);
  ctx.stroke();

  const sudutPanah = Math.atan2(dariY - keY, dariX - sikuX);
  const ukPanah = 5;
  ctx.fillStyle = warnaGaris;
  ctx.beginPath();
  ctx.moveTo(dariX, dariY);
  ctx.lineTo(
    dariX - ukPanah * Math.cos(sudutPanah - 0.45),
    dariY - ukPanah * Math.sin(sudutPanah - 0.45)
  );
  ctx.lineTo(
    dariX - ukPanah * Math.cos(sudutPanah + 0.45),
    dariY - ukPanah * Math.sin(sudutPanah + 0.45)
  );
  ctx.closePath();
  ctx.fill();

  const boxX = rataKanan ? keX - lebarBox : keX;
  const boxY = keY - tinggiBox / 2;

  ctx.fillStyle = warnaLatar;
  ctx.strokeStyle = warnaGaris;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, lebarBox, tinggiBox, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = warnaTeks;
  ctx.textBaseline = "middle";
  ctx.fillText(teks, boxX + padX, keY + 0.5);
  ctx.restore();
}

/**
 * Menggambar siluet model wajah studio saat kamera sintetis/headless aktif.
 */
function gambarModelWajahSintetis(
  ctx: CanvasRenderingContext2D,
  landmarks: TitikLandmark[],
  lebarCanvas: number,
  tinggiCanvas: number,
  cermin: boolean
) {
  const pPusat = kePikselCanvas(
    landmarks[1],
    lebarCanvas,
    tinggiCanvas,
    cermin
  );
  const pKiri = kePikselCanvas(
    landmarks[234],
    lebarCanvas,
    tinggiCanvas,
    cermin
  );
  const pKanan = kePikselCanvas(
    landmarks[454],
    lebarCanvas,
    tinggiCanvas,
    cermin
  );
  const rWajah = Math.hypot(pKanan.x - pKiri.x, pKanan.y - pKiri.y) * 0.52;

  ctx.save();

  const bgGrad = ctx.createRadialGradient(
    pPusat.x,
    pPusat.y,
    rWajah * 0.2,
    pPusat.x,
    pPusat.y,
    Math.max(lebarCanvas, tinggiCanvas) * 0.75
  );
  bgGrad.addColorStop(0, "rgba(44, 37, 43, 0.94)");
  bgGrad.addColorStop(1, "rgba(18, 16, 20, 0.98)");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, lebarCanvas, tinggiCanvas);

  // Rambut belakang & leher
  ctx.fillStyle = "#1E191D";
  ctx.beginPath();
  ctx.ellipse(
    pPusat.x,
    pPusat.y + rWajah * 0.12,
    rWajah * 1.28,
    rWajah * 1.55,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  ctx.fillStyle = "#CFA188";
  ctx.beginPath();
  ctx.roundRect(
    pPusat.x - rWajah * 0.36,
    pPusat.y + rWajah * 0.85,
    rWajah * 0.72,
    rWajah * 0.65,
    18
  );
  ctx.fill();

  // Oval wajah dengan gradasi kulit kuning langsat hangat
  const skinGrad = ctx.createRadialGradient(
    pPusat.x,
    pPusat.y - rWajah * 0.15,
    rWajah * 0.1,
    pPusat.x,
    pPusat.y,
    rWajah * 1.25
  );
  skinGrad.addColorStop(0, "#F0CDB8");
  skinGrad.addColorStop(0.7, "#E2B49A");
  skinGrad.addColorStop(1, "#C69378");

  ctx.fillStyle = skinGrad;
  ctx.beginPath();
  ctx.ellipse(
    pPusat.x,
    pPusat.y - rWajah * 0.04,
    rWajah * 0.98,
    rWajah * 1.26,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // Alis kiri & kanan
  ctx.strokeStyle = "#3B2822";
  ctx.lineWidth = Math.max(3, rWajah * 0.055);
  ctx.lineCap = "round";
  gambarJalurLandmark(
    ctx,
    landmarks,
    JALUR_ZONA_WAJAH.alisKiri,
    lebarCanvas,
    tinggiCanvas,
    cermin
  );
  ctx.stroke();
  gambarJalurLandmark(
    ctx,
    landmarks,
    JALUR_ZONA_WAJAH.alisKanan,
    lebarCanvas,
    tinggiCanvas,
    cermin
  );
  ctx.stroke();

  // Mata kiri & kanan
  for (const jalurMata of [
    JALUR_ZONA_WAJAH.mataKiri,
    JALUR_ZONA_WAJAH.mataKanan,
  ]) {
    const pts = gambarJalurLandmark(
      ctx,
      landmarks,
      jalurMata,
      lebarCanvas,
      tinggiCanvas,
      cermin,
      true
    );
    ctx.fillStyle = "#FFFDFB";
    ctx.fill();
    ctx.strokeStyle = "#2E1F1C";
    ctx.lineWidth = 2;
    ctx.stroke();

    if (pts.length >= 4) {
      const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
      const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(3.5, rWajah * 0.065), 0, Math.PI * 2);
      ctx.fillStyle = "#3A2620";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(
        cx - 1.5,
        cy - 1.5,
        Math.max(1.2, rWajah * 0.02),
        0,
        Math.PI * 2
      );
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
    }
  }

  // Bibir
  gambarJalurLandmark(
    ctx,
    landmarks,
    JALUR_ZONA_WAJAH.bibirLuar,
    lebarCanvas,
    tinggiCanvas,
    cermin,
    true
  );
  ctx.fillStyle = "rgba(212, 114, 118, 0.74)";
  ctx.fill();
  ctx.strokeStyle = "rgba(163, 72, 78, 0.65)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.restore();
}

// ============================================================================
// KOMPONEN LAPISAN RIAS WAJAH SIKATRI KOREKTIF (FULL WEBGL + AIRBRUSH BLEND)
// ============================================================================

interface KonteksRenderTahap {
  ctx: CanvasRenderingContext2D;
  video: HTMLVideoElement | null;
  lebarCanvas: number;
  tinggiCanvas: number;
  landmarks: TitikLandmark[];
  lebarWajah: number;
  sudutKepala: number;
  cermin: boolean;
  intensitas: number; // 0.3 .. 1.0
  kehalusanWebgl: number; // 0.3 .. 1.0
  faktorSkala: number; // 0.6 .. 1.6 (dari slider Ukuran)
  offsetX: number;
  offsetY: number;
  warnaFoundation: KodeWarnaFoundation;
  titikJerawatKustom: TitikJerawatKustom[];
  tampilkanSiluetSintetis: boolean;
}

/**
 * Lapisan Tahap 0: Identifikasi Kelainan Kulit Wajah
 * - Pada kamera asli: menampilkan tekstur kamera asli + cincin penanda halus pada titik Auto-Scan
 *   serta bercak realistis (multiply/soft-light) hanya pada titik yang sengaja di-tap manual oleh siswa.
 * - Pada siluet sintetis/headless: menampilkan simulasi lengkap kelainan kulit untuk demonstrasi.
 */
function gambarLapisanKelainanKulit(
  k: KonteksRenderTahap,
  opasitasFaktor = 1
) {
  const {
    ctx,
    lebarCanvas,
    tinggiCanvas,
    landmarks,
    lebarWajah,
    sudutKepala,
    cermin,
    intensitas,
    faktorSkala,
    offsetX,
    offsetY,
    titikJerawatKustom,
    tampilkanSiluetSintetis,
  } = k;

  const alpha = Math.min(1, intensitas * opasitasFaktor);
  if (alpha <= 0.02) return;

  ctx.save();
  ctx.globalAlpha = alpha;

  if (tampilkanSiluetSintetis) {
    // 1. Dark Circle (Kantung bawah mata kiri & kanan)
    for (const idxMata of [145, 374]) {
      const lm = landmarks[idxMata];
      if (!lm) continue;
      const p = kePikselCanvas(lm, lebarCanvas, tinggiCanvas, cermin);
      const arah = idxMata === 145 ? 0.14 : -0.14;
      gambarBercakHalus({
        ctx,
        x: p.x + offsetX,
        y: p.y + lebarWajah * 0.044 + offsetY,
        rx: lebarWajah * 0.12 * faktorSkala,
        ry: lebarWajah * 0.048 * faktorSkala,
        rotasi: sudutKepala + (cermin ? -arah : arah),
        warnaTengah: "rgba(92, 54, 76, 0.36)",
        warnaTengah2: "rgba(115, 72, 82, 0.18)",
      });
    }

    // 2. Smile Line Terkalibrasi (dari cuping hidung 98/327 ke sudut bibir 57/287)
    ctx.save();
    ctx.strokeStyle = "rgba(108, 64, 52, 0.28)";
    ctx.lineWidth = Math.max(2, lebarWajah * 0.016);
    ctx.lineCap = "round";
    gambarJalurLandmark(
      ctx,
      landmarks,
      JALUR_ZONA_WAJAH.smileLineKiri,
      lebarCanvas,
      tinggiCanvas,
      cermin,
      false,
      offsetX,
      offsetY
    );
    ctx.stroke();
    gambarJalurLandmark(
      ctx,
      landmarks,
      JALUR_ZONA_WAJAH.smileLineKanan,
      lebarCanvas,
      tinggiCanvas,
      cermin,
      false,
      offsetX,
      offsetY
    );
    ctx.stroke();
    ctx.restore();

    // 3. Flek & jerawat bawaan pada siluet sintetis
    for (const flek of TITIK_FLEK_BAWAAN) {
      const lm = landmarks[flek.indeks];
      if (!lm) continue;
      const p = kePikselCanvas(lm, lebarCanvas, tinggiCanvas, cermin);
      gambarBercakHalus({
        ctx,
        x: p.x + offsetX,
        y: p.y + offsetY,
        rx: lebarWajah * flek.rxFaktor * faktorSkala,
        ry: lebarWajah * flek.ryFaktor * faktorSkala,
        rotasi: sudutKepala + (cermin ? -flek.rotasiRad : flek.rotasiRad),
        warnaTengah: "rgba(124, 74, 46, 0.35)",
        warnaTengah2: "rgba(142, 88, 58, 0.16)",
      });
    }

    for (const j of TITIK_JERAWAT_BAWAAN) {
      const lm = landmarks[j.indeks];
      if (!lm) continue;
      const p = kePikselCanvas(lm, lebarCanvas, tinggiCanvas, cermin);
      const jx = p.x + j.offsetX * lebarWajah + offsetX;
      const jy = p.y + j.offsetY * lebarWajah + offsetY;
      const r = lebarWajah * j.radiusFaktor * faktorSkala;

      gambarBercakHalus({
        ctx,
        x: jx,
        y: jy,
        rx: r,
        warnaTengah: "rgba(186, 52, 66, 0.48)",
        warnaTengah2: "rgba(212, 86, 98, 0.22)",
      });
    }
  }

  // 4. Titik hasil Auto-Scan Kulit & titik yang di-tap manual pengguna
  for (const kustom of titikJerawatKustom) {
    const lm = landmarks[kustom.indeksLandmark] ?? landmarks[50];
    if (!lm) continue;
    const p = kePikselCanvas(lm, lebarCanvas, tinggiCanvas, cermin);
    const kx = p.x + kustom.offsetX * lebarWajah + offsetX;
    const ky = p.y + kustom.offsetY * lebarWajah + offsetY;
    const r = lebarWajah * kustom.ukuranFaktor * faktorSkala;

    // Jika pada kamera asli dan titik berasal dari Auto-Scan ("auto"), kelainan kulit asli sudah ada di video!
    // Tampilkan halo indikator lembut tanpa menutupi kulit asli dengan cat merah/cokelat.
    if (!tampilkanSiluetSintetis && kustom.sumber === "auto") {
      ctx.save();
      ctx.globalCompositeOperation = "soft-light";
      gambarBercakHalus({
        ctx,
        x: kx,
        y: ky,
        rx: r * 1.15,
        warnaTengah:
          kustom.tipe === "gelap"
            ? "rgba(132, 76, 48, 0.25)"
            : "rgba(214, 58, 74, 0.25)",
      });
      ctx.restore();
      continue;
    }

    // Untuk titik manual atau mode sintetis, gambar dengan blend natural
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    if (kustom.tipe === "gelap") {
      gambarBercakHalus({
        ctx,
        x: kx,
        y: ky,
        rx: r * 1.2,
        ry: r * 0.78,
        rotasi: sudutKepala + 0.18,
        warnaTengah: "rgba(136, 86, 62, 0.48)",
        warnaTengah2: "rgba(164, 112, 86, 0.22)",
      });
    } else {
      gambarBercakHalus({
        ctx,
        x: kx,
        y: ky,
        rx: r,
        warnaTengah: "rgba(196, 64, 78, 0.52)",
        warnaTengah2: "rgba(222, 108, 118, 0.24)",
      });
    }
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Lapisan Tahap 1: Primer Penghalus Pori & Tekstur (WebGL GPU Bilateral Pore Blur + Soft-Light Hydrating Veil).
 */
function gambarLapisanPrimer(k: KonteksRenderTahap) {
  const {
    ctx,
    video,
    lebarCanvas,
    tinggiCanvas,
    landmarks,
    lebarWajah,
    cermin,
    intensitas,
    kehalusanWebgl,
    offsetX,
    offsetY,
  } = k;

  // 1. WebGL GPU Bilateral Pore Blur (~0.42) pada area kulit wajah
  renderWebGLBeautySkin({
    ctxTarget: ctx,
    video,
    landmarks,
    lebarCanvas,
    tinggiCanvas,
    cermin,
    uSmoothStrength: 0.44 * kehalusanWebgl,
    uFoundationColor: [248, 234, 226],
    uFoundationAlpha: 0.05 * intensitas,
    uMatteStrength: 0.18,
    uBrighten: 0.03 * intensitas,
  });

  // 2. Kilau lembut primer hydrating dengan blend soft-light (tidak terlihat seperti stiker putih)
  ctx.save();
  ctx.globalCompositeOperation = "soft-light";
  ctx.globalAlpha = intensitas * 0.65;

  for (const idx of [151, 10, 50, 280, 1, 152]) {
    const lm = landmarks[idx];
    if (!lm) continue;
    const p = kePikselCanvas(lm, lebarCanvas, tinggiCanvas, cermin);
    gambarBercakHalus({
      ctx,
      x: p.x + offsetX,
      y: p.y + offsetY,
      rx: lebarWajah * 0.24,
      ry: lebarWajah * 0.18,
      warnaTengah: "rgba(255, 249, 246, 0.35)",
      warnaTengah2: "rgba(252, 238, 234, 0.16)",
    });
  }

  ctx.restore();
}

/**
 * Lapisan Tahap 2: Concealer Color Corrector Airbrushed (Hijau Mint & Oranye Peach)
 * Dirender dengan Gaussian blur dan blend mode soft-light + pastel veil sehingga menyatu dengan pori kulit
 * seperti krim concealer asli, bukan bulatan cat padat.
 */
function gambarLapisanKorektor(
  k: KonteksRenderTahap,
  opasitasFaktor = 1
) {
  const {
    ctx,
    lebarCanvas,
    tinggiCanvas,
    landmarks,
    lebarWajah,
    sudutKepala,
    cermin,
    intensitas,
    faktorSkala,
    offsetX,
    offsetY,
    titikJerawatKustom,
    tampilkanSiluetSintetis,
  } = k;

  const alpha = Math.min(1, intensitas * opasitasFaktor);
  if (alpha <= 0.02) return;

  const off = getOffscreenCanvas(lebarCanvas, tinggiCanvas);
  if (!off) return;
  const oCtx = off.ctx;

  oCtx.save();

  // A. KOREKTOR ORANYE / PEACH pada Dark Circle bawah mata (segitiga lembut bawah mata)
  for (const idxMata of [145, 374]) {
    const lm = landmarks[idxMata];
    if (!lm) continue;
    const p = kePikselCanvas(lm, lebarCanvas, tinggiCanvas, cermin);
    const arah = idxMata === 145 ? 0.14 : -0.14;
    gambarBercakHalus({
      ctx: oCtx,
      x: p.x + offsetX,
      y: p.y + lebarWajah * 0.044 + offsetY,
      rx: lebarWajah * 0.13 * faktorSkala,
      ry: lebarWajah * 0.052 * faktorSkala,
      rotasi: sudutKepala + (cermin ? -arah : arah),
      warnaTengah: "rgba(251, 152, 74, 0.56)",
      warnaTengah2: "rgba(253, 188, 124, 0.28)",
    });
  }

  // B. KOREKTOR ORANYE / PEACH pada Smile Line Terkalibrasi (garis kurva mulus 98->203->206->57 & 327->423->426->287)
  oCtx.save();
  oCtx.strokeStyle = "rgba(251, 152, 74, 0.48)";
  oCtx.lineWidth = Math.max(4, lebarWajah * 0.042 * faktorSkala);
  oCtx.lineCap = "round";
  oCtx.lineJoin = "round";
  gambarJalurLandmark(
    oCtx,
    landmarks,
    JALUR_ZONA_WAJAH.smileLineKiri,
    lebarCanvas,
    tinggiCanvas,
    cermin,
    false,
    offsetX,
    offsetY
  );
  oCtx.stroke();
  gambarJalurLandmark(
    oCtx,
    landmarks,
    JALUR_ZONA_WAJAH.smileLineKanan,
    lebarCanvas,
    tinggiCanvas,
    cermin,
    false,
    offsetX,
    offsetY
  );
  oCtx.stroke();
  oCtx.restore();

  const pakaiBawaanPenuh =
    tampilkanSiluetSintetis || titikJerawatKustom.length === 0;

  if (pakaiBawaanPenuh) {
    // C. KOREKTOR ORANYE / PEACH pada Flek tulang pipi bawaan
    for (const flek of TITIK_FLEK_BAWAAN) {
      const lm = landmarks[flek.indeks];
      if (!lm) continue;
      const p = kePikselCanvas(lm, lebarCanvas, tinggiCanvas, cermin);
      gambarBercakHalus({
        ctx: oCtx,
        x: p.x + offsetX,
        y: p.y + offsetY,
        rx: lebarWajah * (flek.rxFaktor * 1.08) * faktorSkala,
        ry: lebarWajah * (flek.ryFaktor * 1.08) * faktorSkala,
        rotasi: sudutKepala + (cermin ? -flek.rotasiRad : flek.rotasiRad),
        warnaTengah: "rgba(251, 152, 74, 0.50)",
        warnaTengah2: "rgba(253, 188, 124, 0.24)",
      });
    }

    // D. KOREKTOR HIJAU MINT pada titik jerawat & kemerahan bawaan
    for (const j of TITIK_JERAWAT_BAWAAN) {
      const lm = landmarks[j.indeks];
      if (!lm) continue;
      const p = kePikselCanvas(lm, lebarCanvas, tinggiCanvas, cermin);
      const jx = p.x + j.offsetX * lebarWajah + offsetX;
      const jy = p.y + j.offsetY * lebarWajah + offsetY;
      const r = lebarWajah * (j.radiusFaktor * 1.15) * faktorSkala;

      gambarBercakHalus({
        ctx: oCtx,
        x: jx,
        y: jy,
        rx: r,
        warnaTengah: "rgba(118, 232, 186, 0.62)",
        warnaTengah2: "rgba(172, 244, 212, 0.30)",
      });
    }
  }

  // E. KOREKTOR OTOMATIS (Auto-Scan) & MANUAL:
  // - tipe === "gelap" (bekas luka dahi atas / flek gelap) -> Korektor Oranye/Peach
  // - tipe !== "gelap" (jerawat / kemerahan) -> Korektor Hijau Mint
  for (const kustom of titikJerawatKustom) {
    const lm = landmarks[kustom.indeksLandmark] ?? landmarks[50];
    if (!lm) continue;
    const p = kePikselCanvas(lm, lebarCanvas, tinggiCanvas, cermin);
    const kx = p.x + kustom.offsetX * lebarWajah + offsetX;
    const ky = p.y + kustom.offsetY * lebarWajah + offsetY;
    const r = lebarWajah * (kustom.ukuranFaktor * 1.22) * faktorSkala;

    if (kustom.tipe === "gelap") {
      gambarBercakHalus({
        ctx: oCtx,
        x: kx,
        y: ky,
        rx: r * 1.25,
        ry: r * 0.85,
        rotasi: sudutKepala + 0.15,
        warnaTengah: "rgba(251, 152, 74, 0.65)",
        warnaTengah2: "rgba(253, 188, 124, 0.32)",
      });
    } else {
      gambarBercakHalus({
        ctx: oCtx,
        x: kx,
        y: ky,
        rx: r,
        warnaTengah: "rgba(118, 232, 186, 0.68)",
        warnaTengah2: "rgba(172, 244, 212, 0.34)",
      });
    }
  }

  oCtx.restore();

  // Komposit korektor dengan Gaussian blur + kombinasi soft-light & translucent source-over
  const blurKorektor = Math.max(4, Math.min(14, lebarWajah * 0.038));
  kompositLapisanAirbrush({
    ctxTarget: ctx,
    offCanvas: off.canvas,
    offCtx: oCtx,
    landmarks,
    lebarCanvas,
    tinggiCanvas,
    lebarWajah,
    cermin,
    blurPx: blurKorektor,
    blendMode: "soft-light",
    alpha: alpha * 0.75,
    blendModeKedua: "source-over",
    alphaKedua: alpha * 0.52,
  });
}

/**
 * Lapisan Tahap 3: Full GPU WebGL Bilateral Skin Smoothing + Luminance-Preserving Foundation Evening
 * Menghasilkan kulit sehalus filter beauty TikTok/Instagram tanpa menutupi struktur 3D wajah asli dengan cat datar.
 */
function gambarLapisanFoundation(
  k: KonteksRenderTahap,
  opsiTahap?: {
    uSmoothStrength?: number;
    uMatteStrength?: number;
  }
) {
  const {
    ctx,
    video,
    lebarCanvas,
    tinggiCanvas,
    landmarks,
    lebarWajah,
    cermin,
    intensitas,
    kehalusanWebgl,
    warnaFoundation,
    titikJerawatKustom,
  } = k;

  const infoWarna =
    DAFTAR_WARNA_FOUNDATION.find((w) => w.kode === warnaFoundation) ??
    DAFTAR_WARNA_FOUNDATION[1];
  const [r, g, b] = infoWarna.rgb;

  const targetSmooth =
    (opsiTahap?.uSmoothStrength ?? 0.78) * kehalusanWebgl;
  const targetMatte = opsiTahap?.uMatteStrength ?? 0.25;

  // 1. Jalankan GPU WebGL Bilateral Skin Smoothing + Luminance-Preserving Foundation Evening langsung pada video
  renderWebGLBeautySkin({
    ctxTarget: ctx,
    video,
    landmarks,
    lebarCanvas,
    tinggiCanvas,
    cermin,
    uSmoothStrength: targetSmooth,
    uFoundationColor: [r, g, b],
    uFoundationAlpha: 0.36 * intensitas,
    uMatteStrength: targetMatte,
    uBrighten: 0.05 * intensitas,
  });

  // 2. Sapuan airbrush soft-light super tipis untuk menyatukan concealer di bawah mata & titik bekas luka
  const off = getOffscreenCanvas(lebarCanvas, tinggiCanvas);
  if (!off) return;
  const oCtx = off.ctx;

  oCtx.save();
  // Concealing lembut di bawah mata, tengah dahi, dan titik kelainan kulit
  for (const idxArea of [145, 374, 50, 280, 151, 10, 152]) {
    const lm = landmarks[idxArea];
    if (!lm) continue;
    const p = kePikselCanvas(lm, lebarCanvas, tinggiCanvas, cermin);
    gambarBercakHalus({
      ctx: oCtx,
      x: p.x,
      y: p.y,
      rx: lebarWajah * 0.24,
      ry: lebarWajah * 0.17,
      warnaTengah: `rgba(${r}, ${g}, ${b}, 0.24)`,
      warnaTengah2: `rgba(${r}, ${g}, ${b}, 0.10)`,
    });
  }

  for (const kustom of titikJerawatKustom) {
    const lm = landmarks[kustom.indeksLandmark] ?? landmarks[50];
    if (!lm) continue;
    const p = kePikselCanvas(lm, lebarCanvas, tinggiCanvas, cermin);
    const kx = p.x + kustom.offsetX * lebarWajah;
    const ky = p.y + kustom.offsetY * lebarWajah;
    const rad = lebarWajah * (kustom.ukuranFaktor * 1.55);
    gambarBercakHalus({
      ctx: oCtx,
      x: kx,
      y: ky,
      rx: rad,
      ry: rad * 0.9,
      warnaTengah: `rgba(${r}, ${g}, ${b}, 0.36)`,
      warnaTengah2: `rgba(${r}, ${g}, ${b}, 0.16)`,
    });
  }
  oCtx.restore();

  kompositLapisanAirbrush({
    ctxTarget: ctx,
    offCanvas: off.canvas,
    offCtx: oCtx,
    landmarks,
    lebarCanvas,
    tinggiCanvas,
    lebarWajah,
    cermin,
    blurPx: Math.max(6, lebarWajah * 0.05),
    blendMode: "soft-light",
    alpha: intensitas * 0.65,
    blendModeKedua: "source-over",
    alphaKedua: intensitas * 0.22,
  });
}

/**
 * Lapisan Tahap 4: Shading / Kontur Airbrushed (Multiply + Gaussian Blur)
 * Melebur mulus ke dalam kulit WebGL tanpa garis kasar di 4 zona terkalibrasi:
 * 1. Pelipis Kiri (21..109) & Pelipis Kanan (251..338), tengah dahi (10, 151) BEBAS bayangan!
 * 2. Sisi Batang Hidung Kiri (193..51) & Kanan (417..281) lurus vertikal + bawah ujung hidung (2).
 * 3. Cekungan Bawah Tulang Pipi Kiri (127->234->123->187) & Kanan (356->454->352->411) berhenti di garis mata!
 * 4. Garis Rahang Kiri & Kanan.
 */
function gambarLapisanShading(k: KonteksRenderTahap) {
  const {
    ctx,
    lebarCanvas,
    tinggiCanvas,
    landmarks,
    lebarWajah,
    sudutKepala,
    cermin,
    intensitas,
    faktorSkala,
    offsetX,
    offsetY,
  } = k;

  const off = getOffscreenCanvas(lebarCanvas, tinggiCanvas);
  if (!off) return;
  const oCtx = off.ctx;

  oCtx.save();
  oCtx.lineCap = "round";
  oCtx.lineJoin = "round";

  // 1. Shading Pelipis & Garis Rambut Kiri + Kanan (Tengah Dahi 10 & 151 tetap bersih!)
  oCtx.strokeStyle = "rgba(104, 74, 58, 0.44)";
  oCtx.lineWidth = Math.max(8, lebarWajah * 0.095 * faktorSkala);
  for (const jalurDahi of [
    JALUR_ZONA_WAJAH.shadingDahiKiri,
    JALUR_ZONA_WAJAH.shadingDahiKanan,
  ]) {
    gambarJalurLandmark(
      oCtx,
      landmarks,
      jalurDahi,
      lebarCanvas,
      tinggiCanvas,
      cermin,
      false,
      offsetX,
      offsetY
    );
    oCtx.stroke();
  }

  // 2. Shading Sisi Batang Hidung (dua garis lurus vertikal tipis + bayangan bawah ujung hidung 2)
  oCtx.strokeStyle = "rgba(102, 72, 56, 0.48)";
  oCtx.lineWidth = Math.max(3.5, lebarWajah * 0.032 * faktorSkala);
  for (const jalurHidung of [
    JALUR_ZONA_WAJAH.hidungKiri,
    JALUR_ZONA_WAJAH.hidungKanan,
  ]) {
    gambarJalurLandmark(
      oCtx,
      landmarks,
      jalurHidung,
      lebarCanvas,
      tinggiCanvas,
      cermin,
      false,
      offsetX,
      offsetY
    );
    oCtx.stroke();
  }

  // Bayangan V lembut tepat di bawah ujung hidung (landmark 2)
  const lmBawahHidung = landmarks[2];
  if (lmBawahHidung) {
    const pBawah = kePikselCanvas(
      lmBawahHidung,
      lebarCanvas,
      tinggiCanvas,
      cermin
    );
    gambarBercakHalus({
      ctx: oCtx,
      x: pBawah.x + offsetX,
      y: pBawah.y + offsetY,
      rx: lebarWajah * 0.038 * faktorSkala,
      ry: lebarWajah * 0.022 * faktorSkala,
      rotasi: sudutKepala,
      warnaTengah: "rgba(98, 68, 54, 0.42)",
      warnaTengah2: "rgba(114, 80, 64, 0.18)",
    });
  }

  // 3. Shading Cekungan Bawah Tulang Pipi (127->234->123->187 & 356->454->352->411, berhenti di garis tengah mata!)
  oCtx.strokeStyle = "rgba(104, 72, 56, 0.46)";
  oCtx.lineWidth = Math.max(7, lebarWajah * 0.078 * faktorSkala);
  for (const jalurPipi of [
    JALUR_ZONA_WAJAH.shadingPipiKiri,
    JALUR_ZONA_WAJAH.shadingPipiKanan,
  ]) {
    gambarJalurLandmark(
      oCtx,
      landmarks,
      jalurPipi,
      lebarCanvas,
      tinggiCanvas,
      cermin,
      false,
      offsetX,
      offsetY
    );
    oCtx.stroke();
  }

  // 4. Shading Garis Rahang Kiri & Kanan
  oCtx.strokeStyle = "rgba(98, 68, 52, 0.36)";
  oCtx.lineWidth = Math.max(6, lebarWajah * 0.068 * faktorSkala);
  for (const jalurRahang of [
    [234, 93, 132, 58, 172, 136, 150],
    [454, 323, 361, 288, 397, 365, 379],
  ]) {
    gambarJalurLandmark(
      oCtx,
      landmarks,
      jalurRahang,
      lebarCanvas,
      tinggiCanvas,
      cermin,
      false,
      offsetX,
      offsetY
    );
    oCtx.stroke();
  }

  oCtx.restore();

  // Komposit dengan Gaussian blur lebar + blend mode MULTIPLY sehingga menyatu alami dengan rona kulit
  const blurShading = Math.max(8, Math.min(24, lebarWajah * 0.068));
  kompositLapisanAirbrush({
    ctxTarget: ctx,
    offCanvas: off.canvas,
    offCtx: oCtx,
    landmarks,
    lebarCanvas,
    tinggiCanvas,
    lebarWajah,
    cermin,
    blurPx: blurShading,
    blendMode: "multiply",
    alpha: intensitas * 0.72,
    blendModeKedua: "soft-light",
    alphaKedua: intensitas * 0.35,
  });
}

/**
 * Lapisan Tahap 5: Highlight Champagne Luminous Glow (Screen + Soft-Light + Gaussian Blur)
 * 1. Tengah dahi (10, 151, 9), area yang bebas shading.
 * 2. Batang hidung lurus tipis (168 -> 6 -> 197 -> 195 -> 5) berhenti sebelum ujung + titik ujung hidung (4) ("exclamation point").
 * 3. Segitiga terbalik bawah mata (underEyeKiri & underEyeKanan).
 * 4. Puncak atas tulang pipi (116, 117, 118 & 345, 346, 347).
 */
function gambarLapisanHighlight(k: KonteksRenderTahap) {
  const {
    ctx,
    lebarCanvas,
    tinggiCanvas,
    landmarks,
    lebarWajah,
    sudutKepala,
    cermin,
    intensitas,
    faktorSkala,
    offsetX,
    offsetY,
  } = k;

  const off = getOffscreenCanvas(lebarCanvas, tinggiCanvas);
  if (!off) return;
  const oCtx = off.ctx;

  oCtx.save();
  oCtx.lineCap = "round";
  oCtx.lineJoin = "round";

  const warnaHighlightInti = "rgba(255, 249, 232, 0.62)";
  const warnaHighlightTengah = "rgba(255, 242, 214, 0.28)";

  // 1. Highlight Tengah Dahi (151 & 9)
  for (const d of [
    { idx: 151, rx: 0.145, ry: 0.088 },
    { idx: 9, rx: 0.085, ry: 0.055 },
  ]) {
    const lmDahi = landmarks[d.idx];
    if (!lmDahi) continue;
    const pDahi = kePikselCanvas(lmDahi, lebarCanvas, tinggiCanvas, cermin);
    gambarBercakHalus({
      ctx: oCtx,
      x: pDahi.x + offsetX,
      y: pDahi.y + offsetY,
      rx: lebarWajah * d.rx * faktorSkala,
      ry: lebarWajah * d.ry * faktorSkala,
      rotasi: sudutKepala,
      warnaTengah: warnaHighlightInti,
      warnaTengah2: warnaHighlightTengah,
    });
  }

  // 2. Highlight Tulang Hidung Lurus (168 -> 6 -> 197 -> 195 -> 5) + Titik Ujung Hidung (4)
  oCtx.save();
  oCtx.strokeStyle = "rgba(255, 250, 236, 0.68)";
  oCtx.lineWidth = Math.max(2.5, lebarWajah * 0.022 * faktorSkala);
  gambarJalurLandmark(
    oCtx,
    landmarks,
    JALUR_ZONA_WAJAH.tulangHidungHighlight,
    lebarCanvas,
    tinggiCanvas,
    cermin,
    false,
    offsetX,
    offsetY
  );
  oCtx.stroke();
  oCtx.restore();

  // Titik terpisah di ujung hidung (landmark 4 - Charlotte Tilbury "exclamation point")
  const lmUjungHidung = landmarks[JALUR_ZONA_WAJAH.ujungHidungHighlight];
  if (lmUjungHidung) {
    const pUjung = kePikselCanvas(
      lmUjungHidung,
      lebarCanvas,
      tinggiCanvas,
      cermin
    );
    gambarBercakHalus({
      ctx: oCtx,
      x: pUjung.x + offsetX,
      y: pUjung.y + offsetY,
      rx: lebarWajah * 0.028 * faktorSkala,
      ry: lebarWajah * 0.026 * faktorSkala,
      rotasi: sudutKepala,
      warnaTengah: "rgba(255, 252, 240, 0.78)",
      warnaTengah2: "rgba(255, 244, 218, 0.34)",
    });
  }

  // 3. Highlight Segitiga Terbalik Bawah Mata (Under Eye Inverted Triangle Kiri & Kanan)
  for (const jalurUnderEye of [
    JALUR_ZONA_WAJAH.underEyeKiri,
    JALUR_ZONA_WAJAH.underEyeKanan,
  ]) {
    gambarJalurLandmark(
      oCtx,
      landmarks,
      jalurUnderEye,
      lebarCanvas,
      tinggiCanvas,
      cermin,
      true,
      offsetX,
      offsetY
    );
    oCtx.fillStyle = "rgba(255, 247, 226, 0.46)";
    oCtx.fill();
  }

  // 4. Highlight Puncak Tulang Pipi Atas (116->117->118 & 345->346->347)
  oCtx.save();
  oCtx.strokeStyle = "rgba(255, 249, 234, 0.50)";
  oCtx.lineWidth = Math.max(4, lebarWajah * 0.038 * faktorSkala);
  for (const jalurPipiAtas of [
    JALUR_ZONA_WAJAH.tulangPipiHighlightKiri,
    JALUR_ZONA_WAJAH.tulangPipiHighlightKanan,
  ]) {
    gambarJalurLandmark(
      oCtx,
      landmarks,
      jalurPipiAtas,
      lebarCanvas,
      tinggiCanvas,
      cermin,
      false,
      offsetX,
      offsetY
    );
    oCtx.stroke();
  }
  oCtx.restore();

  oCtx.restore();

  // Komposit dengan Gaussian blur + blend mode SCREEN & SOFT-LIGHT sehingga tampak berkilau alami
  const blurHighlight = Math.max(6, Math.min(18, lebarWajah * 0.048));
  kompositLapisanAirbrush({
    ctxTarget: ctx,
    offCanvas: off.canvas,
    offCtx: oCtx,
    landmarks,
    lebarCanvas,
    tinggiCanvas,
    lebarWajah,
    cermin,
    blurPx: blurHighlight,
    blendMode: "screen",
    alpha: intensitas * 0.58,
    blendModeKedua: "soft-light",
    alphaKedua: intensitas * 0.45,
  });
}

/**
 * Lapisan Tahap 6: Bedak Velvet Matte Pengunci Riasan
 * Mengunci foundation dengan efek satin-matte lembut di luar area highlight.
 */
function gambarLapisanBedakMatte(k: KonteksRenderTahap) {
  const {
    ctx,
    lebarCanvas,
    tinggiCanvas,
    landmarks,
    lebarWajah,
    sudutKepala,
    cermin,
    intensitas,
    offsetX,
    offsetY,
    warnaFoundation,
  } = k;

  const infoWarna =
    DAFTAR_WARNA_FOUNDATION.find((w) => w.kode === warnaFoundation) ??
    DAFTAR_WARNA_FOUNDATION[1];
  const [r, g, b] = infoWarna.rgb;

  ctx.save();
  ctx.globalCompositeOperation = "soft-light";
  ctx.globalAlpha = intensitas * 0.55;

  // Bedak tabur + padat matte halus di area luar highlight (pipi bawah, dagu, samping dahi)
  for (const idxBedak of [50, 280, 205, 425, 152, 103, 332]) {
    const lm = landmarks[idxBedak];
    if (!lm) continue;
    const p = kePikselCanvas(lm, lebarCanvas, tinggiCanvas, cermin);
    gambarBercakHalus({
      ctx,
      x: p.x + offsetX,
      y: p.y + offsetY,
      rx: lebarWajah * 0.2,
      ry: lebarWajah * 0.15,
      rotasi: sudutKepala,
      warnaTengah: `rgba(${Math.min(255, r + 14)}, ${Math.min(255, g + 12)}, ${Math.min(255, b + 10)}, 0.32)`,
      warnaTengah2: `rgba(${r}, ${g}, ${b}, 0.12)`,
    });
  }

  ctx.restore();
}

/**
 * Lapisan sentuhan akhir Full-Beauty Look (perona pipi rose-peach lembut & lip tint natural ala TikTok/IG Beauty Filter)
 */
function gambarSentuhanAkhirBeauty(k: KonteksRenderTahap) {
  const {
    ctx,
    lebarCanvas,
    tinggiCanvas,
    landmarks,
    lebarWajah,
    sudutKepala,
    cermin,
    intensitas,
    offsetX,
    offsetY,
  } = k;

  ctx.save();
  ctx.globalCompositeOperation = "soft-light";
  ctx.globalAlpha = intensitas * 0.75;

  // Soft blush di apel pipi atas (di atas garis shading, menyatu dengan highlight tulang pipi)
  for (const b of [
    { idx: 118, rot: 0.25 },
    { idx: 50, rot: 0.2 },
    { idx: 347, rot: -0.25 },
    { idx: 280, rot: -0.2 },
  ]) {
    const lm = landmarks[b.idx];
    if (!lm) continue;
    const p = kePikselCanvas(lm, lebarCanvas, tinggiCanvas, cermin);
    gambarBercakHalus({
      ctx,
      x: p.x + offsetX,
      y: p.y + offsetY,
      rx: lebarWajah * 0.135,
      ry: lebarWajah * 0.082,
      rotasi: sudutKepala + (cermin ? -b.rot : b.rot),
      warnaTengah: "rgba(232, 116, 124, 0.34)",
      warnaTengah2: "rgba(240, 144, 148, 0.14)",
    });
  }

  // Soft rose-nude lip tint halus pada bibir
  gambarJalurLandmark(
    ctx,
    landmarks,
    JALUR_ZONA_WAJAH.bibirLuar,
    lebarCanvas,
    tinggiCanvas,
    cermin,
    true,
    offsetX,
    offsetY
  );
  ctx.fillStyle = "rgba(206, 86, 102, 0.32)";
  ctx.fill();

  ctx.restore();
}

/**
 * Merender komposisi kumulatif Full WebGL Beauty untuk satu tahap tertentu (0 s.d. 6).
 */
function renderSatuTahapSikatri(
  tahap: IndeksTahapSikatri,
  k: KonteksRenderTahap,
  tambahSentuhanBeauty = false
) {
  if (tahap === 0) {
    // Tahap 0: Kamera asli + identifikasi kelainan kulit
    gambarLapisanKelainanKulit(k, 1.0);
    return;
  }

  if (tahap === 1) {
    // Tahap 1: WebGL GPU Bilateral Pore Blur (~0.44) + hydrating primer veil
    if (k.tampilkanSiluetSintetis) {
      gambarLapisanKelainanKulit(k, 0.75);
    }
    gambarLapisanPrimer(k);
    return;
  }

  if (tahap === 2) {
    // Tahap 2: WebGL GPU Pore Blur (~0.45) + airbrushed Mint Green & Peach-Orange Color Corrector
    if (k.tampilkanSiluetSintetis) {
      gambarLapisanKelainanKulit(k, 0.55);
    }
    renderWebGLBeautySkin({
      ctxTarget: k.ctx,
      video: k.video,
      landmarks: k.landmarks,
      lebarCanvas: k.lebarCanvas,
      tinggiCanvas: k.tinggiCanvas,
      cermin: k.cermin,
      uSmoothStrength: 0.46 * k.kehalusanWebgl,
      uFoundationColor: [244, 226, 214],
      uFoundationAlpha: 0.06 * k.intensitas,
      uMatteStrength: 0.2,
      uBrighten: 0.03 * k.intensitas,
    });
    gambarLapisanKorektor(k, 1.0);
    return;
  }

  // Tahap 3, 4, 5, 6: Full GPU WebGL Bilateral Skin Smoothing + Luminance-Preserving Foundation Evening
  const uSmoothStrength =
    tahap === 3 ? 0.78 : tahap === 4 || tahap === 5 ? 0.81 : 0.86;
  const uMatteStrength = tahap >= 6 ? 0.68 : 0.28;

  gambarLapisanFoundation(k, {
    uSmoothStrength,
    uMatteStrength,
  });

  if (tahap >= 4) {
    gambarLapisanShading(k);
  }
  if (tahap >= 5) {
    gambarLapisanHighlight(k);
  }
  if (tahap >= 6) {
    gambarLapisanBedakMatte(k);
    if (tambahSentuhanBeauty) {
      gambarSentuhanAkhirBeauty(k);
    }
  }
}

/**
 * Menggambar garis oval putus-putus & callout panduan secara elegan dan halus (tidak menutupi efek WebGL).
 */
function gambarGarisPanduanTahap(opsi: {
  ctx: CanvasRenderingContext2D;
  lebarCanvas: number;
  tinggiCanvas: number;
  landmarks: TitikLandmark[];
  cermin: boolean;
  tahap: IndeksTahapSikatri;
  jangkarAktif: JangkarEnum;
  lebarWajah: number;
  sudutKepala: number;
}) {
  const {
    ctx,
    lebarCanvas,
    tinggiCanvas,
    landmarks,
    cermin,
    tahap,
    jangkarAktif,
    lebarWajah,
    sudutKepala,
  } = opsi;

  if (tahap === 7) return; // Tahap 7 memiliki garis split vertikal tersendiri

  ctx.save();

  const pDahi = kePikselCanvas(
    landmarks[151],
    lebarCanvas,
    tinggiCanvas,
    cermin
  );
  const pPipiKiri = kePikselCanvas(
    landmarks[50],
    lebarCanvas,
    tinggiCanvas,
    cermin
  );
  const pPipiKanan = kePikselCanvas(
    landmarks[280],
    lebarCanvas,
    tinggiCanvas,
    cermin
  );
  const pMataBawahKiri = kePikselCanvas(
    landmarks[145],
    lebarCanvas,
    tinggiCanvas,
    cermin
  );
  const pMataBawahKanan = kePikselCanvas(
    landmarks[374],
    lebarCanvas,
    tinggiCanvas,
    cermin
  );
  const pDagu = kePikselCanvas(
    landmarks[152],
    lebarCanvas,
    tinggiCanvas,
    cermin
  );

  const offsetCallout = Math.min(lebarCanvas * 0.24, lebarWajah * 0.7);
  const pipiKiriDiKiri = pPipiKiri.x <= pPipiKanan.x;

  // Helper gambar oval putus-putus tipis semi-transparan agar kulit WebGL di bawahnya tetap terlihat jelas
  const gambarOvalPutus = (
    x: number,
    y: number,
    rx: number,
    ry: number,
    rot: number,
    warna: string
  ) => {
    ctx.save();
    ctx.globalAlpha = 0.65;
    ctx.translate(x, y);
    ctx.rotate(sudutKepala + rot);
    ctx.strokeStyle = warna;
    ctx.lineWidth = 1.35;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };

  if (tahap === 0) {
    gambarOvalPutus(
      pPipiKiri.x,
      pPipiKiri.y,
      lebarWajah * 0.14,
      lebarWajah * 0.09,
      0.15,
      "#FB7185"
    );
    gambarOvalPutus(
      pPipiKanan.x,
      pPipiKanan.y,
      lebarWajah * 0.14,
      lebarWajah * 0.09,
      -0.15,
      "#FB7185"
    );
    gambarOvalPutus(
      pMataBawahKiri.x,
      pMataBawahKiri.y + lebarWajah * 0.045,
      lebarWajah * 0.12,
      lebarWajah * 0.048,
      0.12,
      "#F59E0B"
    );
    gambarOvalPutus(
      pMataBawahKanan.x,
      pMataBawahKanan.y + lebarWajah * 0.045,
      lebarWajah * 0.12,
      lebarWajah * 0.048,
      -0.12,
      "#F59E0B"
    );

    ctx.save();
    ctx.globalAlpha = 0.65;
    ctx.strokeStyle = "#F59E0B";
    ctx.lineWidth = 1.35;
    ctx.setLineDash([4, 3]);
    gambarJalurLandmark(
      ctx,
      landmarks,
      JALUR_ZONA_WAJAH.smileLineKiri,
      lebarCanvas,
      tinggiCanvas,
      cermin
    );
    ctx.stroke();
    gambarJalurLandmark(
      ctx,
      landmarks,
      JALUR_ZONA_WAJAH.smileLineKanan,
      lebarCanvas,
      tinggiCanvas,
      cermin
    );
    ctx.stroke();
    ctx.restore();

    gambarCalloutStudio({
      ctx,
      dariX: pPipiKiri.x,
      dariY: pPipiKiri.y,
      keX: pipiKiriDiKiri
        ? Math.max(118, pPipiKiri.x - offsetCallout * 0.55)
        : Math.min(lebarCanvas - 118, pPipiKiri.x + offsetCallout * 0.55),
      keY: pPipiKiri.y + 8,
      teks: "JERAWAT & BEKAS",
      warnaLatar: "rgba(254, 205, 211, 0.92)",
      warnaGaris: "#FB7185",
      warnaTeks: "#881337",
      rataKanan: pipiKiriDiKiri,
    });

    gambarCalloutStudio({
      ctx,
      dariX: pMataBawahKanan.x,
      dariY: pMataBawahKanan.y + lebarWajah * 0.045,
      keX: !pipiKiriDiKiri
        ? Math.max(125, pMataBawahKanan.x - offsetCallout * 0.55)
        : Math.min(lebarCanvas - 125, pMataBawahKanan.x + offsetCallout * 0.55),
      keY: pMataBawahKanan.y - 6,
      teks: "DARK CIRCLE & FLEK",
      warnaLatar: "rgba(254, 243, 199, 0.92)",
      warnaGaris: "#F59E0B",
      warnaTeks: "#78350F",
      rataKanan: !pipiKiriDiKiri,
    });
  } else if (tahap === 1) {
    gambarOvalPutus(
      pDahi.x,
      pDahi.y,
      lebarWajah * 0.22,
      lebarWajah * 0.11,
      0,
      "#38BDF8"
    );
    gambarOvalPutus(
      pPipiKiri.x,
      pPipiKiri.y,
      lebarWajah * 0.16,
      lebarWajah * 0.11,
      0.15,
      "#38BDF8"
    );
    gambarOvalPutus(
      pPipiKanan.x,
      pPipiKanan.y,
      lebarWajah * 0.16,
      lebarWajah * 0.11,
      -0.15,
      "#38BDF8"
    );

    gambarCalloutStudio({
      ctx,
      dariX: pPipiKiri.x,
      dariY: pPipiKiri.y,
      keX: pipiKiriDiKiri
        ? Math.max(122, pPipiKiri.x - offsetCallout * 0.55)
        : Math.min(lebarCanvas - 122, pPipiKiri.x + offsetCallout * 0.55),
      keY: pPipiKiri.y,
      teks: "PRIMER • HALUSKAN PORI",
      warnaLatar: "rgba(224, 242, 254, 0.92)",
      warnaGaris: "#38BDF8",
      warnaTeks: "#0C4A6E",
      rataKanan: pipiKiriDiKiri,
    });
  } else if (tahap === 2) {
    gambarOvalPutus(
      pPipiKiri.x,
      pPipiKiri.y,
      lebarWajah * 0.13,
      lebarWajah * 0.085,
      0.15,
      "#34D399"
    );
    gambarOvalPutus(
      pPipiKanan.x,
      pPipiKanan.y,
      lebarWajah * 0.13,
      lebarWajah * 0.085,
      -0.15,
      "#34D399"
    );
    gambarOvalPutus(
      pMataBawahKiri.x,
      pMataBawahKiri.y + lebarWajah * 0.046,
      lebarWajah * 0.13,
      lebarWajah * 0.052,
      0.12,
      "#FB923C"
    );
    gambarOvalPutus(
      pMataBawahKanan.x,
      pMataBawahKanan.y + lebarWajah * 0.046,
      lebarWajah * 0.13,
      lebarWajah * 0.052,
      -0.12,
      "#FB923C"
    );

    ctx.save();
    ctx.globalAlpha = 0.65;
    ctx.strokeStyle = "#FB923C";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    gambarJalurLandmark(
      ctx,
      landmarks,
      JALUR_ZONA_WAJAH.smileLineKiri,
      lebarCanvas,
      tinggiCanvas,
      cermin
    );
    ctx.stroke();
    gambarJalurLandmark(
      ctx,
      landmarks,
      JALUR_ZONA_WAJAH.smileLineKanan,
      lebarCanvas,
      tinggiCanvas,
      cermin
    );
    ctx.stroke();
    ctx.restore();

    gambarCalloutStudio({
      ctx,
      dariX: pPipiKiri.x,
      dariY: pPipiKiri.y,
      keX: pipiKiriDiKiri
        ? Math.max(128, pPipiKiri.x - offsetCallout * 0.55)
        : Math.min(lebarCanvas - 128, pPipiKiri.x + offsetCallout * 0.55),
      keY: pPipiKiri.y + 12,
      teks: "HIJAU • NETRALKAN MERAH",
      warnaLatar: "rgba(167, 243, 208, 0.92)",
      warnaGaris: "#34D399",
      warnaTeks: "#064E3B",
      rataKanan: pipiKiriDiKiri,
    });

    gambarCalloutStudio({
      ctx,
      dariX: pMataBawahKanan.x,
      dariY: pMataBawahKanan.y + lebarWajah * 0.045,
      keX: !pipiKiriDiKiri
        ? Math.max(128, pMataBawahKanan.x - offsetCallout * 0.55)
        : Math.min(lebarCanvas - 128, pMataBawahKanan.x + offsetCallout * 0.55),
      keY: pMataBawahKanan.y - 8,
      teks: "ORANYE • AREA GELAP",
      warnaLatar: "rgba(255, 237, 213, 0.92)",
      warnaGaris: "#FB923C",
      warnaTeks: "#7C2D12",
      rataKanan: !pipiKiriDiKiri,
    });
  } else if (tahap === 3) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = "rgba(251, 191, 36, 0.85)";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([6, 4]);
    gambarJalurLandmark(
      ctx,
      landmarks,
      JALUR_ZONA_WAJAH.ovalWajah,
      lebarCanvas,
      tinggiCanvas,
      cermin,
      true
    );
    ctx.stroke();
    ctx.restore();

    gambarCalloutStudio({
      ctx,
      dariX: pPipiKanan.x,
      dariY: pPipiKanan.y,
      keX: !pipiKiriDiKiri
        ? Math.max(132, pPipiKanan.x - offsetCallout * 0.52)
        : Math.min(lebarCanvas - 132, pPipiKanan.x + offsetCallout * 0.52),
      keY: pPipiKanan.y,
      teks: "FOUNDATION • WEBGL SMOOTH",
      warnaLatar: "rgba(254, 243, 199, 0.92)",
      warnaGaris: "#FBBF24",
      warnaTeks: "#78350F",
      rataKanan: !pipiKiriDiKiri,
    });
  } else if (tahap === 4) {
    ctx.save();
    ctx.globalAlpha = 0.65;
    ctx.strokeStyle = "rgba(217, 119, 6, 0.9)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    gambarJalurLandmark(
      ctx,
      landmarks,
      JALUR_ZONA_WAJAH.shadingDahiKiri,
      lebarCanvas,
      tinggiCanvas,
      cermin
    );
    ctx.stroke();
    gambarJalurLandmark(
      ctx,
      landmarks,
      JALUR_ZONA_WAJAH.shadingDahiKanan,
      lebarCanvas,
      tinggiCanvas,
      cermin
    );
    ctx.stroke();
    gambarJalurLandmark(
      ctx,
      landmarks,
      JALUR_ZONA_WAJAH.hidungKiri,
      lebarCanvas,
      tinggiCanvas,
      cermin
    );
    ctx.stroke();
    gambarJalurLandmark(
      ctx,
      landmarks,
      JALUR_ZONA_WAJAH.hidungKanan,
      lebarCanvas,
      tinggiCanvas,
      cermin
    );
    ctx.stroke();
    gambarJalurLandmark(
      ctx,
      landmarks,
      JALUR_ZONA_WAJAH.shadingPipiKiri,
      lebarCanvas,
      tinggiCanvas,
      cermin
    );
    ctx.stroke();
    gambarJalurLandmark(
      ctx,
      landmarks,
      JALUR_ZONA_WAJAH.shadingPipiKanan,
      lebarCanvas,
      tinggiCanvas,
      cermin
    );
    ctx.stroke();
    gambarJalurLandmark(
      ctx,
      landmarks,
      JALUR_ZONA_WAJAH.rahangDagu,
      lebarCanvas,
      tinggiCanvas,
      cermin
    );
    ctx.stroke();
    ctx.restore();

    gambarCalloutStudio({
      ctx,
      dariX: pDagu.x,
      dariY: pDagu.y,
      keX: Math.min(lebarCanvas - 135, pDagu.x + offsetCallout * 0.55),
      keY: Math.min(tinggiCanvas - 36, pDagu.y + 10),
      teks: "SHADING • DAHI, HIDUNG, RAHANG, PIPI",
      warnaLatar: "rgba(217, 119, 6, 0.92)",
      warnaGaris: "#F59E0B",
      warnaTeks: "#FFFBEB",
      rataKanan: false,
    });
  } else if (tahap === 5 || tahap === 6) {
    gambarOvalPutus(
      pDahi.x,
      pDahi.y,
      lebarWajah * 0.14,
      lebarWajah * 0.085,
      0,
      "#FEF08A"
    );
    gambarOvalPutus(
      pMataBawahKiri.x,
      pMataBawahKiri.y + lebarWajah * 0.055,
      lebarWajah * 0.115,
      lebarWajah * 0.052,
      0.1,
      "#FEF08A"
    );
    gambarOvalPutus(
      pMataBawahKanan.x,
      pMataBawahKanan.y + lebarWajah * 0.055,
      lebarWajah * 0.115,
      lebarWajah * 0.052,
      -0.1,
      "#FEF08A"
    );

    ctx.save();
    ctx.globalAlpha = 0.65;
    ctx.strokeStyle = "#FEF08A";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    gambarJalurLandmark(
      ctx,
      landmarks,
      JALUR_ZONA_WAJAH.tulangHidungHighlight,
      lebarCanvas,
      tinggiCanvas,
      cermin
    );
    ctx.stroke();

    const lmUjung = landmarks[JALUR_ZONA_WAJAH.ujungHidungHighlight];
    if (lmUjung) {
      const pUjung = kePikselCanvas(lmUjung, lebarCanvas, tinggiCanvas, cermin);
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(
        pUjung.x,
        pUjung.y,
        Math.max(3.2, lebarWajah * 0.02),
        0,
        Math.PI * 2
      );
      ctx.stroke();
    }
    ctx.restore();

    gambarCalloutStudio({
      ctx,
      dariX: pDahi.x + 6,
      dariY: pDahi.y - 4,
      keX: Math.min(lebarCanvas - 130, pDahi.x + offsetCallout * 0.8),
      keY: Math.max(58, pDahi.y - 8),
      teks:
        tahap === 5
          ? "HIGHLIGHT • DAHI & HIDUNG"
          : "KUNCI BEDAK • VELVET MATTE",
      warnaLatar: "rgba(254, 240, 138, 0.92)",
      warnaGaris: "#FACC15",
      warnaTeks: "#422006",
      rataKanan: false,
    });

    gambarCalloutStudio({
      ctx,
      dariX: pMataBawahKiri.x,
      dariY: pMataBawahKiri.y + lebarWajah * 0.055,
      keX: pipiKiriDiKiri
        ? Math.max(125, pMataBawahKiri.x - offsetCallout * 0.55)
        : Math.min(lebarCanvas - 125, pMataBawahKiri.x + offsetCallout * 0.55),
      keY: pMataBawahKiri.y + 18,
      teks: "HIGHLIGHT • BAWAH MATA",
      warnaLatar: "rgba(254, 240, 138, 0.92)",
      warnaGaris: "#FACC15",
      warnaTeks: "#422006",
      rataKanan: pipiKiriDiKiri,
    });
  }

  // Titik penanda 7 jangkar anatomi wajah
  for (const info of DAFTAR_JANGKAR) {
    const lm = landmarks[info.indeks];
    if (!lm) continue;
    const pos = kePikselCanvas(lm, lebarCanvas, tinggiCanvas, cermin);
    const aktif = info.kode === jangkarAktif;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, aktif ? 4.5 : 2.5, 0, Math.PI * 2);
    ctx.fillStyle = aktif ? info.warnaZona : "rgba(255, 255, 255, 0.55)";
    ctx.fill();
    ctx.strokeStyle = "rgba(15, 23, 42, 0.7)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Menggambar garis pembagi vertikal Split-Screen untuk Tahap 7 (Sebelum vs Sesudah) & BeautyFilterPreview.
 */
function gambarPembagiSplitScreen(opsi: {
  ctx: CanvasRenderingContext2D;
  lebarCanvas: number;
  tinggiCanvas: number;
  splitX: number;
  labelKiri?: string;
  labelKanan?: string;
}) {
  const {
    ctx,
    lebarCanvas,
    tinggiCanvas,
    splitX,
    labelKiri = "SEBELUM (Tahap 0)",
    labelKanan = "SESUDAH (WebGL)",
  } = opsi;
  ctx.save();

  // Garis vertikal putih tegas
  ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(splitX, 0);
  ctx.lineTo(splitX, tinggiCanvas);
  ctx.stroke();

  // Handle bulat di tengah garis
  const midY = tinggiCanvas * 0.52;
  ctx.fillStyle = "#18151E";
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(splitX, midY, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 11px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("◀▶", splitX, midY);

  // Label SEBELUM (kiri) & SESUDAH (kanan)
  ctx.font = `700 11px "Plus Jakarta Sans", system-ui, sans-serif`;
  const yLabel = Math.max(16, Math.min(64, tinggiCanvas * 0.12));

  if (splitX > 110) {
    ctx.fillStyle = "rgba(136, 19, 55, 0.88)";
    ctx.strokeStyle = "#FB7185";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(14, yLabel, 118, 24, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#FFE4E6";
    ctx.textAlign = "center";
    ctx.fillText(labelKiri, 73, yLabel + 12.5);
  }

  if (lebarCanvas - splitX > 110) {
    const bx = lebarCanvas - 132;
    ctx.fillStyle = "rgba(6, 78, 59, 0.88)";
    ctx.strokeStyle = "#34D399";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(bx, yLabel, 118, 24, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#D1FAE5";
    ctx.textAlign = "center";
    ctx.fillText(labelKanan, bx + 59, yLabel + 12.5);
  }

  ctx.restore();
}

/**
 * Fungsi utama render overlay Filter AR Rias Wajah Sikatri (Korektif 8 Tahap & Beauty Filter Materi)
 * dengan Full GPU WebGL Bilateral Skin Smoothing, EMA Landmark Smoothing (alpha = 0.5), dan Mode Debug opsional.
 */
export function gambarOverlaySikatri({
  ctx,
  lebarCanvas,
  tinggiCanvas,
  landmarks: landmarksMentah,
  video = null,
  pengaturan,
  smoothing,
  alphaSmoothing = 0.5,
  debug = false,
  fpsSaatIni = 0,
  tampilkanTitikJangkarHalus = false,
  tampilkanPanduanWajah = false,
  tampilkanMeshWajah = false,
  tampilkanSiluetSintetis = false,
  presetBeautyMateri = null,
  modeSplitBeautyMateri = false,
}: OpsiGambarOverlay): void {
  if (!landmarksMentah || landmarksMentah.length < 455) {
    return;
  }

  const {
    jangkar,
    tahap = 2,
    warnaFoundation = "natural",
    posisiSplitPersen = 50,
    titikJerawatKustom = [],
    tahanWajahAsli = false,
    ukuranPersen,
    transparansiPersen,
    kehalusanWebglPersen = 88,
    geserXPersen,
    geserYPersen,
    cermin,
  } = pengaturan;

  // 1. Haluskan seluruh 478 landmark dengan EMA (alpha ~ 0.5)
  const alpha = Math.min(1, Math.max(0.05, alphaSmoothing));
  const landmarks = haluskanLandmarks(landmarksMentah, smoothing, alpha);

  // 2. Gambar siluet wajah studio bila kamera sintetis/headless aktif
  if (tampilkanSiluetSintetis) {
    gambarModelWajahSintetis(
      ctx,
      landmarks,
      lebarCanvas,
      tinggiCanvas,
      cermin
    );
  }

  const indeksJangkar = INDEKS_JANGKAR[jangkar] ?? INDEKS_JANGKAR.PIPI_KIRI;
  const titikJangkar = landmarks[indeksJangkar] ?? landmarks[50];
  const titikLebarKiri =
    landmarks[TITIK_ACUAN_TRANSFORMASI.lebarWajahKiri] ?? landmarks[234];
  const titikLebarKanan =
    landmarks[TITIK_ACUAN_TRANSFORMASI.lebarWajahKanan] ?? landmarks[454];
  const titikMataKiri =
    landmarks[TITIK_ACUAN_TRANSFORMASI.mataLuarKiri] ?? landmarks[33];
  const titikMataKanan =
    landmarks[TITIK_ACUAN_TRANSFORMASI.mataLuarKanan] ?? landmarks[263];

  const pLebarKiri = kePikselCanvas(
    titikLebarKiri,
    lebarCanvas,
    tinggiCanvas,
    cermin
  );
  const pLebarKanan = kePikselCanvas(
    titikLebarKanan,
    lebarCanvas,
    tinggiCanvas,
    cermin
  );
  const lebarWajahMentah = Math.hypot(
    pLebarKanan.x - pLebarKiri.x,
    pLebarKanan.y - pLebarKiri.y
  );

  const dxMata = (titikMataKanan.x - titikMataKiri.x) * lebarCanvas;
  const dyMata = (titikMataKanan.y - titikMataKiri.y) * tinggiCanvas;
  const sudutMentah = Math.atan2(cermin ? -dyMata : dyMata, dxMata);

  const pJangkar = kePikselCanvas(
    titikJangkar,
    lebarCanvas,
    tinggiCanvas,
    cermin
  );

  if (!smoothing.aktif) {
    smoothing.pusatX = pJangkar.x;
    smoothing.pusatY = pJangkar.y;
    smoothing.lebarWajah = lebarWajahMentah;
    smoothing.sudutKepala = sudutMentah;
    smoothing.aktif = true;
  } else {
    smoothing.pusatX = alpha * pJangkar.x + (1 - alpha) * smoothing.pusatX;
    smoothing.pusatY = alpha * pJangkar.y + (1 - alpha) * smoothing.pusatY;
    smoothing.lebarWajah =
      alpha * lebarWajahMentah + (1 - alpha) * smoothing.lebarWajah;
    smoothing.sudutKepala =
      smoothing.sudutKepala +
      alpha * selisihSudutTerbungkus(sudutMentah, smoothing.sudutKepala);
  }

  const lebarWajah = Math.max(24, smoothing.lebarWajah);
  const sudutKepala = smoothing.sudutKepala;

  const gx = (geserXPersen / 100) * lebarWajah;
  const gy = (geserYPersen / 100) * lebarWajah;
  const offsetX = gx * Math.cos(sudutKepala) - gy * Math.sin(sudutKepala);
  const offsetY = gx * Math.sin(sudutKepala) + gy * Math.cos(sudutKepala);

  const pusatAkhirX = smoothing.pusatX + offsetX;
  const pusatAkhirY = smoothing.pusatY + offsetY;

  const intensitas = Math.min(1, Math.max(0.3, transparansiPersen / 100));
  const kehalusanWebgl = Math.min(
    1,
    Math.max(0.3, kehalusanWebglPersen / 100)
  );
  const faktorSkala = Math.min(1.5, Math.max(0.65, ukuranPersen / 28));

  const konteksTahap: KonteksRenderTahap = {
    ctx,
    video,
    lebarCanvas,
    tinggiCanvas,
    landmarks,
    lebarWajah,
    sudutKepala,
    cermin,
    intensitas,
    kehalusanWebgl,
    faktorSkala,
    offsetX,
    offsetY,
    warnaFoundation,
    titikJerawatKustom,
    tampilkanSiluetSintetis,
  };

  // 3. Mode Khusus Embedded Live Beauty Filter di Halaman Materi (/materi/[id])
  if (presetBeautyMateri && !tahanWajahAsli) {
    const tahapTarget: IndeksTahapSikatri =
      presetBeautyMateri === "primer"
        ? 1
        : presetBeautyMateri === "korektor-foundation"
          ? 3
          : 6;
    const pakaiSentuhanAkhir = presetBeautyMateri === "full-beauty";

    if (modeSplitBeautyMateri) {
      const splitRatio = Math.min(0.88, Math.max(0.12, posisiSplitPersen / 100));
      const splitX = Math.round(lebarCanvas * splitRatio);

      if (tampilkanSiluetSintetis) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, splitX, tinggiCanvas);
        ctx.clip();
        renderSatuTahapSikatri(0, konteksTahap, false);
        ctx.restore();
      }

      ctx.save();
      ctx.beginPath();
      ctx.rect(splitX, 0, lebarCanvas - splitX, tinggiCanvas);
      ctx.clip();
      renderSatuTahapSikatri(tahapTarget, konteksTahap, pakaiSentuhanAkhir);
      ctx.restore();

      gambarPembagiSplitScreen({
        ctx,
        lebarCanvas,
        tinggiCanvas,
        splitX,
        labelKiri: "SEBELUM",
        labelKanan: "SESUDAH (FILTER)",
      });
    } else {
      renderSatuTahapSikatri(tahapTarget, konteksTahap, pakaiSentuhanAkhir);
    }
    return;
  }

  // 4. Render 8 Tahapan Rias Wajah Sikatri di AR Studio (/ar) dengan Full WebGL Beauty Pipeline
  if (!tahanWajahAsli) {
    if (tahap === 7) {
      // Tahap 7 (8/8): Split-Screen Vertikal: Kiri Tahap 0 (Sebelum), Kanan Tahap 6 (Full WebGL Beauty Sesudah)
      const splitRatio = Math.min(0.88, Math.max(0.12, posisiSplitPersen / 100));
      const splitX = Math.round(lebarCanvas * splitRatio);

      // Sisi Kiri: Tahap 0 (Sebelum)
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, splitX, tinggiCanvas);
      ctx.clip();
      renderSatuTahapSikatri(0, konteksTahap, false);
      ctx.restore();

      // Sisi Kanan: Tahap 6 (Hasil Akhir Rias Wajah Sikatri + Full WebGL Smooth Skin)
      ctx.save();
      ctx.beginPath();
      ctx.rect(splitX, 0, lebarCanvas - splitX, tinggiCanvas);
      ctx.clip();
      renderSatuTahapSikatri(6, konteksTahap, true);
      ctx.restore();

      gambarPembagiSplitScreen({
        ctx,
        lebarCanvas,
        tinggiCanvas,
        splitX,
      });
    } else {
      renderSatuTahapSikatri(tahap, konteksTahap, tahap === 6);
    }
  }

  // 5. Gambar Garis Oval Putus-Putus Panduan Zona (ketika Face Guide / Garis Panduan aktif)
  if (tampilkanPanduanWajah && !tahanWajahAsli) {
    gambarGarisPanduanTahap({
      ctx,
      lebarCanvas,
      tinggiCanvas,
      landmarks,
      cermin,
      tahap,
      jangkarAktif: jangkar,
      lebarWajah,
      sudutKepala,
    });
  } else if (tampilkanTitikJangkarHalus && !debug && tahap !== 7) {
    ctx.save();
    for (const info of DAFTAR_JANGKAR) {
      const lm = landmarks[info.indeks];
      if (!lm) continue;
      const pos = kePikselCanvas(lm, lebarCanvas, tinggiCanvas, cermin);
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, info.kode === jangkar ? 4 : 2.5, 0, Math.PI * 2);
      ctx.fillStyle =
        info.kode === jangkar
          ? "rgba(255, 255, 255, 0.75)"
          : "rgba(255, 255, 255, 0.35)";
      ctx.fill();
    }
    ctx.restore();
  }

  // 6. Tampilkan 478 titik mesh wajah bila diaktifkan
  if (tampilkanMeshWajah && !debug) {
    ctx.save();
    ctx.fillStyle = "rgba(56, 189, 248, 0.55)";
    for (let i = 0; i < landmarks.length; i++) {
      const p = kePikselCanvas(landmarks[i], lebarCanvas, tinggiCanvas, cermin);
      ctx.fillRect(p.x - 1, p.y - 1, 2.2, 2.2);
    }
    ctx.restore();
  }

  // 7. Mode Debug (FR-43: ?debug=1)
  if (debug) {
    gambarVisualDebug({
      ctx,
      lebarCanvas,
      tinggiCanvas,
      landmarks,
      cermin,
      jangkarAktif: jangkar,
      pusatAkhirX,
      pusatAkhirY,
      lebarWajah,
      sudut: sudutKepala,
      fpsSaatIni,
    });
  }
}

interface OpsiDebug {
  ctx: CanvasRenderingContext2D;
  lebarCanvas: number;
  tinggiCanvas: number;
  landmarks: TitikLandmark[];
  cermin: boolean;
  jangkarAktif: JangkarEnum;
  pusatAkhirX: number;
  pusatAkhirY: number;
  lebarWajah: number;
  sudut: number;
  fpsSaatIni: number;
}

function gambarVisualDebug({
  ctx,
  lebarCanvas,
  tinggiCanvas,
  landmarks,
  cermin,
  jangkarAktif,
  pusatAkhirX,
  pusatAkhirY,
  lebarWajah,
  sudut,
  fpsSaatIni,
}: OpsiDebug): void {
  ctx.save();

  ctx.fillStyle = "rgba(80, 227, 194, 0.5)";
  for (let i = 0; i < landmarks.length; i++) {
    const p = kePikselCanvas(landmarks[i], lebarCanvas, tinggiCanvas, cermin);
    ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
  }

  const p234 = kePikselCanvas(
    landmarks[234],
    lebarCanvas,
    tinggiCanvas,
    cermin
  );
  const p454 = kePikselCanvas(
    landmarks[454],
    lebarCanvas,
    tinggiCanvas,
    cermin
  );
  ctx.strokeStyle = "rgba(255, 215, 0, 0.75)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(p234.x, p234.y);
  ctx.lineTo(p454.x, p454.y);
  ctx.stroke();

  const p33 = kePikselCanvas(landmarks[33], lebarCanvas, tinggiCanvas, cermin);
  const p263 = kePikselCanvas(
    landmarks[263],
    lebarCanvas,
    tinggiCanvas,
    cermin
  );
  ctx.strokeStyle = "rgba(56, 189, 248, 0.85)";
  ctx.beginPath();
  ctx.moveTo(p33.x, p33.y);
  ctx.lineTo(p263.x, p263.y);
  ctx.stroke();
  ctx.setLineDash([]);

  const indeksAktif = INDEKS_JANGKAR[jangkarAktif];
  ctx.font = "bold 11px monospace";
  for (const idx of SEMUA_INDEKS_PENTING) {
    const lm = landmarks[idx];
    if (!lm) continue;
    const p = kePikselCanvas(lm, lebarCanvas, tinggiCanvas, cermin);
    const apakahAktif = idx === indeksAktif;

    ctx.beginPath();
    ctx.arc(p.x, p.y, apakahAktif ? 6 : 4, 0, Math.PI * 2);
    ctx.fillStyle = apakahAktif ? "#B4536A" : "#F59E0B";
    ctx.fill();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "rgba(0,0,0,0.75)";
    ctx.lineWidth = 2.5;
    const label = `#${idx}`;
    ctx.strokeText(label, p.x + 7, p.y + 4);
    ctx.fillText(label, p.x + 7, p.y + 4);
  }

  ctx.strokeStyle = "#22C55E";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pusatAkhirX - 10, pusatAkhirY);
  ctx.lineTo(pusatAkhirX + 10, pusatAkhirY);
  ctx.moveTo(pusatAkhirX, pusatAkhirY - 10);
  ctx.lineTo(pusatAkhirX, pusatAkhirY + 10);
  ctx.stroke();

  const derajatRoll = ((sudut * 180) / Math.PI).toFixed(1);
  ctx.fillStyle = "rgba(15, 23, 42, 0.84)";
  ctx.fillRect(12, 72, 235, 76);
  ctx.fillStyle = "#A7F3D0";
  ctx.font = "11px monospace";
  ctx.fillText(
    `DEBUG MODE (FR-43) | FPS: ${Math.round(fpsSaatIni)}`,
    20,
    90
  );
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText(`Jangkar: ${jangkarAktif} (#${indeksAktif})`, 20, 108);
  ctx.fillText(
    `Lebar: ${Math.round(lebarWajah)}px | Roll: ${derajatRoll} deg`,
    20,
    124
  );
  ctx.fillText(
    `Pusat: (${Math.round(pusatAkhirX)}, ${Math.round(pusatAkhirY)})`,
    20,
    138
  );

  ctx.restore();
}

/**
 * Menggabungkan frame video kamera dan hasil filter AR rias wajah sikatri korektif (termasuk WebGL smoothing)
 * ke satu PNG (Data URL) secara lokal di perangkat peserta tanpa koneksi jaringan (FR-38 & NFR-06).
 */
export function ambilFotoKomposit(opsi: {
  video: HTMLVideoElement | null;
  landmarks: TitikLandmark[] | null;
  gambarSikatri: HTMLImageElement | null;
  pengaturan: PengaturanOverlayAR;
  lebarFallback?: number;
  tinggiFallback?: number;
  tampilkanSiluetSintetis?: boolean;
}): string {
  const {
    video,
    landmarks,
    gambarSikatri,
    pengaturan,
    lebarFallback = 640,
    tinggiFallback = 480,
    tampilkanSiluetSintetis = false,
  } = opsi;

  const lebar =
    video && video.videoWidth > 0 ? video.videoWidth : lebarFallback;
  const tinggi =
    video && video.videoHeight > 0 ? video.videoHeight : tinggiFallback;

  const canvasKomposit = document.createElement("canvas");
  canvasKomposit.width = lebar;
  canvasKomposit.height = tinggi;
  const ctx = canvasKomposit.getContext("2d");
  if (!ctx) {
    return "";
  }

  ctx.fillStyle = "#261F23";
  ctx.fillRect(0, 0, lebar, tinggi);

  if (
    !tampilkanSiluetSintetis &&
    video &&
    video.readyState >= 2 &&
    video.videoWidth > 0
  ) {
    ctx.save();
    if (pengaturan.cermin) {
      ctx.translate(lebar, 0);
      ctx.scale(-1, 1);
    }
    try {
      ctx.drawImage(video, 0, 0, lebar, tinggi);
    } catch {
      // Abaikan jika stream sintetis tidak mendukung drawImage
    }
    ctx.restore();
  }

  if (landmarks && landmarks.length >= 455) {
    const smoothingFoto = buatStateSmoothingAwal();
    gambarOverlaySikatri({
      ctx,
      lebarCanvas: lebar,
      tinggiCanvas: tinggi,
      landmarks,
      video,
      gambarSikatri,
      pengaturan,
      smoothing: smoothingFoto,
      alphaSmoothing: 1,
      debug: false,
      tampilkanTitikJangkarHalus: false,
      tampilkanPanduanWajah: false,
      tampilkanSiluetSintetis,
    });
  }

  return canvasKomposit.toDataURL("image/png");
}
