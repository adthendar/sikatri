"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Camera,
  CameraOff,
  ShieldCheck,
  SplitSquareHorizontal,
  ScanFace,
  Eye,
  FlipHorizontal2,
} from "lucide-react";
import {
  type KodeWarnaFoundation,
  type TitikLandmark,
  type TitikJerawatKustom,
  DAFTAR_WARNA_FOUNDATION,
} from "@/components/ar/anchors";
import { useCamera } from "@/components/ar/useCamera";
import { useFaceLandmarker } from "@/components/ar/useFaceLandmarker";
import {
  buatStateSmoothingAwal,
  resetStateSmoothing,
  gambarOverlaySikatri,
} from "@/components/ar/drawOverlay";
import {
  pindaiKelainanKulitWajah,
  type HasilAutoScanKulit,
} from "@/components/ar/skinScanner";

export type BeautyFilterPreset =
  | "primer"
  | "korektor-foundation"
  | "full-beauty";

export interface BeautyFilterPreviewProps {
  preset: BeautyFilterPreset;
  judulBab?: string;
  className?: string;
}

interface MetaPreset {
  kategori: string;
  judul: string;
  subjudul: string;
  fiturUtama: string[];
}

const META_PRESET: Record<BeautyFilterPreset, MetaPreset> = {
  primer: {
    kategori: "Pratinjau Hasil Jadi Bab 1",
    judul: "Penghalus Pori WebGL dan Primer",
    subjudul:
      "Lihat hasil akhir aplikasi primer penghalus pori secara langsung di kamera perangkat tanpa garis panduan latihan.",
    fiturUtama: [
      "Penghalusan pori bilateral WebGL",
      "Pemindaian kelainan kulit dahi atas dan pipi",
      "Lapisan dasar primer merata",
    ],
  },
  "korektor-foundation": {
    kategori: "Pratinjau Hasil Jadi Bab 2",
    judul: "Korektor Warna dan Foundation Merata",
    subjudul:
      "Korektor hijau dan oranye menyamarkan jerawat serta bekas jerawat di bawah lapisan foundation kuning langsat yang rata.",
    fiturUtama: [
      "Netralisasi kemerahan dan bekas jerawat otomatis",
      "Perataan warna kulit WebGL",
      "Tiga pilihan rona foundation kulit Indonesia",
    ],
  },
  "full-beauty": {
    kategori: "Pratinjau Hasil Jadi Bab 3",
    judul: "Rias Wajah Sikatri Lengkap",
    subjudul:
      "Tampilan akhir rias wajah sikatri: kulit halus, kontur terkalibrasi, highlight tulang hidung, dan penguncian bedak matte.",
    fiturUtama: [
      "Kontur pelipis, batang hidung lurus, dan cekungan pipi",
      "Highlight champagne dan hasil akhir bedak matte",
      "Pembanding layar terbagi Sebelum dan Sesudah",
    ],
  },
};

export function BeautyFilterPreview({
  preset,
  judulBab,
  className = "",
}: BeautyFilterPreviewProps) {
  const meta = META_PRESET[preset] ?? META_PRESET["full-beauty"];

  const [warnaFoundation, setWarnaFoundation] =
    useState<KodeWarnaFoundation>("natural");
  const [intensitasPersen, setIntensitasPersen] = useState<number>(88);
  const [modeSplit, setModeSplit] = useState<boolean>(
    preset === "full-beauty"
  );
  const [posisiSplitPersen, setPosisiSplitPersen] = useState<number>(50);
  const [cermin, setCermin] = useState<boolean>(true);
  const [tahanAsli, setTahanAsli] = useState<boolean>(false);
  const [wajahTerdeteksi, setWajahTerdeteksi] = useState<boolean>(false);
  const [hasilScan, setHasilScan] = useState<HasilAutoScanKulit | null>(null);
  const [titikAuto, setTitikAuto] = useState<TitikJerawatKustom[]>([]);

  const {
    videoRef,
    statusKamera,
    pesanGalat,
    isFakeCamera,
    bukaKamera,
    tutupKamera,
  } = useCamera();

  const {
    statusModel,
    persenMemuat,
    teksStatusMemuat,
    modeSintetis,
    muatModel,
    deteksiWajah,
  } = useFaceLandmarker();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const smoothingRef = useRef(buatStateSmoothingAwal());
  const landmarksRef = useRef<TitikLandmark[] | null>(null);
  const sudahAutoScanAwalRef = useRef<boolean>(false);

  const stateRenderRef = useRef({
    preset,
    warnaFoundation,
    intensitasPersen,
    modeSplit,
    posisiSplitPersen,
    cermin,
    tahanAsli,
    titikAuto,
  });

  useEffect(() => {
    stateRenderRef.current = {
      preset,
      warnaFoundation,
      intensitasPersen,
      modeSplit,
      posisiSplitPersen,
      cermin,
      tahanAsli,
      titikAuto,
    };
  }, [
    preset,
    warnaFoundation,
    intensitasPersen,
    modeSplit,
    posisiSplitPersen,
    cermin,
    tahanAsli,
    titikAuto,
  ]);

  const jalankanScanKulit = useCallback(() => {
    const lm = landmarksRef.current;
    if (!lm || lm.length < 455) return;
    const hasil = pindaiKelainanKulitWajah({
      video: videoRef.current,
      landmarks: lm,
      cermin: stateRenderRef.current.cermin,
    });
    setHasilScan(hasil);
    setTitikAuto(hasil.titik);
  }, [videoRef]);

  const handleAktifkanFilter = async () => {
    sudahAutoScanAwalRef.current = false;
    const [, ok] = await Promise.all([muatModel(), bukaKamera()]);
    if (ok) {
      resetStateSmoothing(smoothingRef.current);
    }
  };

  const handleMatikanFilter = () => {
    tutupKamera();
    setWajahTerdeteksi(false);
    resetStateSmoothing(smoothingRef.current);
  };

  useEffect(() => {
    if (statusKamera !== "aktif" || statusModel !== "siap") {
      return;
    }

    let berjalan = true;

    const loop = (now: number) => {
      if (!berjalan) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (video && canvas) {
        const targetW = video.videoWidth > 0 ? video.videoWidth : 640;
        const targetH = video.videoHeight > 0 ? video.videoHeight : 480;

        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }

        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          const landmarks = deteksiWajah(video, now, isFakeCamera);
          if (landmarks && landmarks.length >= 455) {
            landmarksRef.current = landmarks;
            setWajahTerdeteksi((prev) => (prev ? prev : true));

            if (!sudahAutoScanAwalRef.current) {
              sudahAutoScanAwalRef.current = true;
              const scanAwal = pindaiKelainanKulitWajah({
                video,
                landmarks,
                cermin: stateRenderRef.current.cermin,
              });
              setHasilScan(scanAwal);
              setTitikAuto(scanAwal.titik);
            }

            const s = stateRenderRef.current;
            gambarOverlaySikatri({
              ctx,
              lebarCanvas: canvas.width,
              tinggiCanvas: canvas.height,
              landmarks,
              video,
              gambarSikatri: null,
              pengaturan: {
                jangkar: "HIDUNG",
                tahap:
                  s.preset === "primer"
                    ? 1
                    : s.preset === "korektor-foundation"
                      ? 3
                      : 6,
                warnaFoundation: s.warnaFoundation,
                posisiSplitPersen: s.posisiSplitPersen,
                titikJerawatKustom: s.titikAuto,
                tahanWajahAsli: s.tahanAsli,
                ukuranPersen: 28,
                rotasiDerajat: 0,
                transparansiPersen: s.intensitasPersen,
                kehalusanWebglPersen: s.intensitasPersen,
                geserXPersen: 0,
                geserYPersen: 0,
                cermin: s.cermin,
              },
              smoothing: smoothingRef.current,
              alphaSmoothing: 0.52,
              debug: false,
              tampilkanTitikJangkarHalus: false,
              tampilkanPanduanWajah: false,
              tampilkanMeshWajah: false,
              tampilkanSiluetSintetis: isFakeCamera || modeSintetis,
              presetBeautyMateri: s.preset,
              modeSplitBeautyMateri: s.modeSplit,
            });
          } else {
            setWajahTerdeteksi((prev) => (prev ? false : prev));
          }
        }
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      berjalan = false;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [
    statusKamera,
    statusModel,
    videoRef,
    deteksiWajah,
    isFakeCamera,
    modeSintetis,
  ]);

  const sedangMemuat =
    statusKamera === "meminta" || statusModel === "memuat";

  return (
    <section
      data-testid="beauty-filter-preview"
      data-preset={preset}
      className={[
        "overflow-hidden rounded-xl border border-[#E4D6DA] bg-[#17131B] text-[#F5EFF1]",
        className,
      ].join(" ")}
    >
      {/* Header Studio */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#1E1923] px-4 py-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-white/65">
            <span className="font-semibold text-rose-300">{meta.kategori}</span>
            {judulBab && (
              <>
                <span aria-hidden="true">/</span>
                <span className="truncate">{judulBab}</span>
              </>
            )}
          </div>
          <h3 className="mt-0.5 font-judul text-base sm:text-lg font-bold text-white">
            {meta.judul}
          </h3>
        </div>

        {statusKamera === "aktif" && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={jalankanScanKulit}
              title="Pindai ulang kelainan kulit wajah"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
            >
              <ScanFace className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Scan Ulang</span>
            </button>
            <button
              type="button"
              onClick={() => setCermin((p) => !p)}
              aria-label="Cermin kamera"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white hover:bg-white/15 cursor-pointer"
            >
              <FlipHorizontal2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleMatikanFilter}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-rose-700 px-2.5 text-xs font-semibold text-white hover:bg-rose-600 cursor-pointer"
            >
              <CameraOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tutup</span>
            </button>
          </div>
        )}
      </div>

      {/* Konten Utama: Idle Card vs Live Camera Beauty Filter */}
      {statusKamera !== "aktif" ? (
        <div className="p-4 sm:p-5 space-y-4">
          <p className="text-xs sm:text-sm leading-relaxed text-white/80">
            {meta.subjudul}
          </p>

          <ul className="flex flex-wrap gap-2 text-xs text-white/85">
            {meta.fiturUtama.map((fitur) => (
              <li
                key={fitur}
                className="rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1"
              >
                {fitur}
              </li>
            ))}
          </ul>

          {sedangMemuat && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
              <div className="flex items-center justify-between font-semibold">
                <span>{teksStatusMemuat}</span>
                <span>{persenMemuat}%</span>
              </div>
            </div>
          )}

          {pesanGalat && (
            <div
              role="alert"
              className="rounded-lg border border-amber-500/40 bg-amber-500/15 p-3 text-xs text-amber-200"
            >
              {pesanGalat}
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2 text-xs text-emerald-300/90">
              <ShieldCheck
                className="h-4 w-4 shrink-0 text-emerald-400"
                aria-hidden="true"
              />
              <span>
                Kamera diproses 100% di HP ini, tidak dikirim ke server
              </span>
            </div>

            <button
              type="button"
              disabled={sedangMemuat}
              onClick={handleAktifkanFilter}
              data-testid="btn-buka-beauty-filter"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#B4536A] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#9E4459] active:scale-[0.99] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>Coba Filter Hasil Jadi (Kamera Live)</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3 p-3 sm:p-4">
          {/* Viewport Kamera Live 4:3 */}
          <div className="relative aspect-[4/3] w-full max-h-[380px] overflow-hidden rounded-xl border border-white/15 bg-[#110E14]">
            <video
              ref={videoRef}
              width={640}
              height={480}
              playsInline
              muted
              autoPlay
              className={[
                "absolute inset-0 h-full w-full object-cover",
                cermin ? "-scale-x-100" : "",
              ].join(" ")}
            />
            <canvas
              ref={canvasRef}
              width={640}
              height={480}
              data-testid="beauty-filter-canvas"
              data-preset={preset}
              data-wajah={wajahTerdeteksi ? "true" : "false"}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            />

            {/* Status Deteksi Wajah & Auto-Scan */}
            <div className="absolute top-2.5 left-2.5 right-2.5 z-10 flex flex-wrap items-center justify-between gap-1.5 pointer-events-none">
              <span
                className={[
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold border",
                  wajahTerdeteksi
                    ? "bg-emerald-950/90 border-emerald-400/40 text-emerald-200"
                    : "bg-amber-950/90 border-amber-400/40 text-amber-200",
                ].join(" ")}
              >
                <span
                  className={[
                    "h-2 w-2 rounded-full",
                    wajahTerdeteksi ? "bg-emerald-400" : "bg-amber-400",
                  ].join(" ")}
                />
                <span>
                  {wajahTerdeteksi
                    ? "Beauty WebGL Aktif"
                    : "Arahkan wajah ke kamera..."}
                </span>
              </span>

              {hasilScan && (
                <span className="inline-flex items-center gap-1.5 rounded-md bg-[#18151E]/90 border border-white/15 px-2.5 py-1 text-[11px] font-medium text-white/90">
                  <ScanFace
                    className="h-3.5 w-3.5 text-rose-300"
                    aria-hidden="true"
                  />
                  <span>
                    {hasilScan.titik.length
                      ? `Auto-Scan: ${hasilScan.jumlahKemerahan} merah, ${hasilScan.jumlahGelap} area gelap`
                      : "Belum ada titik yang jelas. Coba cahaya lebih merata atau tambahkan titik manual di Studio AR."}
                  </span>
                </span>
              )}
            </div>

            {/* Kontrol Bawah Viewport: Tahan Wajah Asli & Toggle Split Sebelum/Sesudah */}
            <div className="absolute bottom-2.5 left-2.5 right-2.5 z-10 flex flex-wrap items-center justify-between gap-1.5">
              <button
                type="button"
                onPointerDown={() => setTahanAsli(true)}
                onPointerUp={() => setTahanAsli(false)}
                onPointerLeave={() => setTahanAsli(false)}
                onPointerCancel={() => setTahanAsli(false)}
                className={[
                  "inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                  tahanAsli
                    ? "bg-rose-600 text-white"
                    : "bg-[#18151E]/90 border border-white/15 text-white/90 hover:bg-[#18151E]",
                ].join(" ")}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tahanAsli ? "Wajah Asli" : "Tahan: Asli"}</span>
              </button>

              <button
                type="button"
                onClick={() => setModeSplit((p) => !p)}
                aria-pressed={modeSplit}
                className={[
                  "inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                  modeSplit
                    ? "bg-violet-700 text-white border border-violet-300/50"
                    : "bg-[#18151E]/90 border border-white/15 text-white/90 hover:bg-[#18151E]",
                ].join(" ")}
              >
                <SplitSquareHorizontal
                  className="h-3.5 w-3.5"
                  aria-hidden="true"
                />
                <span>
                  {modeSplit ? "Split Sebelum/Sesudah: ON" : "Bandingkan Split"}
                </span>
              </button>
            </div>
          </div>

          {/* Kontrol Rona Foundation, Slider Split, dan Intensitas */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-lg border border-white/10 bg-white/[0.03] p-3">
            {preset !== "primer" && (
              <div>
                <p className="text-[11px] font-bold tracking-wider uppercase text-white/70">
                  Rona Foundation
                </p>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {DAFTAR_WARNA_FOUNDATION.map((w) => {
                    const aktif = warnaFoundation === w.kode;
                    return (
                      <button
                        key={w.kode}
                        type="button"
                        onClick={() => setWarnaFoundation(w.kode)}
                        aria-pressed={aktif}
                        className={[
                          "flex min-h-[36px] items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer",
                          aktif
                            ? "border-2 border-rose-400 bg-rose-500/20 text-white"
                            : "border border-white/10 bg-white/[0.04] text-white/75 hover:bg-white/[0.08]",
                        ].join(" ")}
                      >
                        <span
                          className="h-3 w-3 shrink-0 rounded-full border border-white/40"
                          style={{ backgroundColor: w.hex }}
                        />
                        <span className="truncate">
                          {w.nama.split(" ")[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-2">
              {modeSplit && (
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-violet-200">
                    <label htmlFor={`split-slider-${preset}`}>
                      Garis Belah Sebelum / Sesudah
                    </label>
                    <span className="font-mono tabular-nums">
                      {posisiSplitPersen}%
                    </span>
                  </div>
                  <input
                    id={`split-slider-${preset}`}
                    type="range"
                    min={15}
                    max={85}
                    step={1}
                    value={posisiSplitPersen}
                    onChange={(e) =>
                      setPosisiSplitPersen(Number(e.target.value))
                    }
                    aria-label="Garis Belah Sebelum Sesudah"
                    className="sikatri-slider mt-1 w-full"
                  />
                </div>
              )}

              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-white/85">
                  <label htmlFor={`intensity-slider-${preset}`}>
                    Intensitas Halus & Riasan
                  </label>
                  <span className="font-mono tabular-nums">
                    {intensitasPersen}%
                  </span>
                </div>
                <input
                  id={`intensity-slider-${preset}`}
                  type="range"
                  min={35}
                  max={100}
                  step={1}
                  value={intensitasPersen}
                  onChange={(e) =>
                    setIntensitasPersen(Number(e.target.value))
                  }
                  aria-label="Intensitas Filter Beauty"
                  className="sikatri-slider mt-1 w-full"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-white/60 px-1">
            <span className="inline-flex items-center gap-1.5 text-emerald-300/90">
              <ShieldCheck
                className="h-3.5 w-3.5 text-emerald-400"
                aria-hidden="true"
              />
              <span>
                Kamera diproses 100% di HP ini, tidak dikirim ke server
              </span>
            </span>
            <span>WebGL Bilateral Engine</span>
          </div>
        </div>
      )}
    </section>
  );
}

export default BeautyFilterPreview;
