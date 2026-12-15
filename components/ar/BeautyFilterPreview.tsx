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
    judul: "Primer Penghalus Pori",
    subjudul:
      "Lihat hasil akhir aplikasi primer penghalus pori secara langsung di kamera perangkat tanpa garis panduan latihan.",
    fiturUtama: [
      "Pori tampak lebih halus",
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
      "Warna kulit tampak lebih rata",
      "Tiga pilihan rona foundation kulit Indonesia",
    ],
  },
  "full-beauty": {
    kategori: "Pratinjau Hasil Jadi Bab 3",
    judul: "Merias Wajah Sikatri Lengkap",
    subjudul:
      "Tampilan akhir rias wajah sikatri: kulit halus, kontur terkalibrasi, highlight tulang hidung, dan penguncian bedak matte.",
    fiturUtama: [
      "Kontur pelipis, batang hidung lurus, dan cekungan pipi",
      "Highlight champagne dan hasil akhir bedak matte",
      "Pembanding sebelum dan sesudah",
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

  const tombol =
    "inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer";
  const tombolNormal = "border-garis bg-permukaan text-teks hover:border-batas-kontrol";
  const tombolAktif = "border-utama bg-utama text-white";

  return (
    <section
      data-testid="beauty-filter-preview"
      data-preset={preset}
      className={["overflow-hidden rounded-xl border border-garis bg-permukaan text-teks", className].join(" ")}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-garis px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-xs text-teks-redup">
            {meta.kategori}
            {judulBab ? ` · ${judulBab}` : ""}
          </p>
          <h3 className="mt-0.5 font-judul text-base font-bold text-teks sm:text-lg">{meta.judul}</h3>
        </div>

        {statusKamera === "aktif" && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCermin((p) => !p)}
              aria-label="Cermin kamera"
              aria-pressed={cermin}
              className="flex h-11 w-11 items-center justify-center rounded-lg text-teks hover:bg-utama-muda cursor-pointer"
            >
              <FlipHorizontal2 className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleMatikanFilter}
              className={[tombol, tombolNormal].join(" ")}
            >
              <CameraOff className="h-4 w-4" aria-hidden="true" />
              Tutup
            </button>
          </div>
        )}
      </div>

      {statusKamera !== "aktif" ? (
        <div className="space-y-4 p-4 sm:p-5">
          <p className="text-sm leading-relaxed text-teks-redup">{meta.subjudul}</p>

          <ul className="space-y-1.5 text-sm text-teks">
            {meta.fiturUtama.map((fitur) => (
              <li key={fitur} className="flex items-start gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-utama" aria-hidden="true" />
                {fitur}
              </li>
            ))}
          </ul>

          {sedangMemuat && (
            <div role="status" className="rounded-lg border border-garis bg-latar p-3 text-sm">
              <div className="flex items-center justify-between font-semibold text-teks">
                <span>{teksStatusMemuat}</span>
                <span className="tabular-nums text-teks-redup">{persenMemuat}%</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-utama-muda">
                <div className="h-full rounded-full bg-utama transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${Math.max(10, persenMemuat)}%` }} />
              </div>
            </div>
          )}

          {pesanGalat && (
            <div role="alert" className="rounded-lg border border-peringatan/30 bg-peringatan-muda p-3 text-sm text-teks">
              {pesanGalat}
            </div>
          )}

          <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-2 text-xs text-teks-redup">
              <ShieldCheck className="h-4 w-4 shrink-0 text-sukses" aria-hidden="true" />
              Kamera hanya bekerja di HP ini dan tidak dikirim ke server.
            </p>
            <button
              type="button"
              disabled={sedangMemuat}
              onClick={handleAktifkanFilter}
              data-testid="btn-buka-beauty-filter"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-utama px-4 py-2.5 text-sm font-bold text-white hover:bg-utama-gelap disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              Lihat hasil jadi di wajahmu
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3 p-3 sm:p-4">
          <div className="relative aspect-[4/3] max-h-[380px] w-full overflow-hidden rounded-lg bg-teks">
            <video
              ref={videoRef}
              width={640}
              height={480}
              playsInline
              muted
              autoPlay
              className={["absolute inset-0 h-full w-full object-cover", cermin ? "-scale-x-100" : ""].join(" ")}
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
            <p role="status" aria-live="polite" className="sr-only">
              {wajahTerdeteksi ? "Wajah terdeteksi" : "Mencari wajah"}
            </p>
            {!wajahTerdeteksi && (
              <p className="pointer-events-none absolute inset-x-3 bottom-3 rounded-lg bg-peringatan-muda px-3 py-2 text-center text-xs font-semibold text-peringatan">
                Arahkan wajah ke kamera dan cari cahaya terang
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onPointerDown={() => setTahanAsli(true)}
              onPointerUp={() => setTahanAsli(false)}
              onPointerLeave={() => setTahanAsli(false)}
              onPointerCancel={() => setTahanAsli(false)}
              className={[tombol, tahanAsli ? tombolAktif : tombolNormal].join(" ")}
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
              {tahanAsli ? "Wajah asli" : "Tahan: lihat asli"}
            </button>
            <button
              type="button"
              onClick={() => setModeSplit((p) => !p)}
              aria-pressed={modeSplit}
              className={[tombol, modeSplit ? tombolAktif : tombolNormal].join(" ")}
            >
              <SplitSquareHorizontal className="h-4 w-4" aria-hidden="true" />
              Sebelum dan sesudah
            </button>
            <button
              type="button"
              onClick={jalankanScanKulit}
              className={[tombol, tombolNormal].join(" ")}
            >
              <ScanFace className="h-4 w-4" aria-hidden="true" />
              Pindai ulang kulit
            </button>
          </div>

          {hasilScan && (
            <p className="text-xs text-teks-redup">
              {hasilScan.titik.length
                ? `Deteksi otomatis: ${hasilScan.jumlahKemerahan} titik kemerahan, ${hasilScan.jumlahGelap} area gelap.`
                : "Belum ada titik yang jelas. Coba cahaya lebih merata, atau tandai titik sendiri di Studio AR."}
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 border-t border-garis pt-3 sm:grid-cols-2">
            {preset !== "primer" && (
              <fieldset>
                <legend className="text-xs font-semibold text-teks-redup">Warna foundation</legend>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {DAFTAR_WARNA_FOUNDATION.map((w) => {
                    const aktif = warnaFoundation === w.kode;
                    return (
                      <button
                        key={w.kode}
                        type="button"
                        onClick={() => setWarnaFoundation(w.kode)}
                        aria-pressed={aktif}
                        className={[tombol, "justify-center px-2", aktif ? "border-utama bg-utama-muda text-teks" : tombolNormal].join(" ")}
                      >
                        <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-garis" style={{ backgroundColor: w.hex }} aria-hidden="true" />
                        <span className="truncate">{w.nama.split(" ")[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}

            <div className="space-y-2">
              {modeSplit && (
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor={`split-slider-${preset}`} className="font-semibold text-teks-redup">Garis sebelum dan sesudah</label>
                    <span className="tabular-nums text-teks-redup">{posisiSplitPersen}%</span>
                  </div>
                  <input
                    id={`split-slider-${preset}`}
                    type="range"
                    min={15}
                    max={85}
                    step={1}
                    value={posisiSplitPersen}
                    onChange={(e) => setPosisiSplitPersen(Number(e.target.value))}
                    aria-label="Garis Belah Sebelum Sesudah"
                    className="sikatri-slider w-full"
                  />
                </div>
              )}
              <div>
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor={`intensity-slider-${preset}`} className="font-semibold text-teks-redup">Kekuatan riasan</label>
                  <span className="tabular-nums text-teks-redup">{intensitasPersen}%</span>
                </div>
                <input
                  id={`intensity-slider-${preset}`}
                  type="range"
                  min={35}
                  max={100}
                  step={1}
                  value={intensitasPersen}
                  onChange={(e) => setIntensitasPersen(Number(e.target.value))}
                  aria-label="Intensitas Filter Beauty"
                  className="sikatri-slider w-full"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default BeautyFilterPreview;
