"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import { MODE_UJI } from "@/lib/mode-uji";
import {
  type TitikLandmark,
  buatLandmarkWajahSintetis,
} from "@/components/ar/anchors";

export type StatusModelAR = "idle" | "memuat" | "siap" | "galat";

declare global {
  interface Window {
    __SIKATRI_FACE_LOST__?: boolean;
    __SIKATRI_TEST_FACE__?: boolean;
    __SIKATRI_SET_FACE_LOST__?: (hilang: boolean) => void;
  }
}

export interface UseFaceLandmarkerResult {
  statusModel: StatusModelAR;
  persenMemuat: number;
  teksStatusMemuat: string;
  modeSintetis: boolean;
  muatModel: () => Promise<boolean>;
  deteksiWajah: (
    video: HTMLVideoElement,
    waktuMs: number,
    izinkanFallbackSintetis?: boolean
  ) => TitikLandmark[] | null;
}

const MODEL_PATH = "/models/face_landmarker.task";
const WASM_LOCAL_PATH = "/models/wasm";

/**
 * Hook pemuat MediaPipe Face Landmarker (FR-32) dengan:
 * - runningMode: "VIDEO", numFaces: 1
 * - Indikator progres pemuatan model (persentase & teks status)
 * - Fallback delegate GPU -> CPU
 * - Fallback landmark sintetis untuk lingkungan pengujian otomatis (headless browser)
 */
export function useFaceLandmarker(): UseFaceLandmarkerResult {
  const landmarkerRef = useRef<FaceLandmarker | null>(null);
  const sedangMemuatRef = useRef(false);
  const timestampTerakhirRef = useRef<number>(-1);
  const canvasCekGelapRef = useRef<HTMLCanvasElement | null>(null);

  const [statusModel, setStatusModel] = useState<StatusModelAR>("idle");
  const [persenMemuat, setPersenMemuat] = useState<number>(0);
  const [teksStatusMemuat, setTeksStatusMemuat] = useState<string>(
    "Menyiapkan AR... (sekali saja, butuh internet)"
  );
  const [modeSintetis, setModeSintetis] = useState<boolean>(false);

  const muatModel = useCallback(async (): Promise<boolean> => {
    if (landmarkerRef.current) {
      setStatusModel("siap");
      setPersenMemuat(100);
      return true;
    }
    if (sedangMemuatRef.current) {
      return true;
    }

    sedangMemuatRef.current = true;
    setStatusModel("memuat");
    setPersenMemuat(15);
    setTeksStatusMemuat("Menyiapkan AR... (sekali saja, butuh internet)");

    try {
      const visionModule = await import("@mediapipe/tasks-vision");
      const { FilesetResolver, FaceLandmarker: MPFaceLandmarker } = visionModule;

      setPersenMemuat(45);
      setTeksStatusMemuat("Memuat mesin deteksi wajah...");

      const vision = await FilesetResolver.forVisionTasks(WASM_LOCAL_PATH);

      setPersenMemuat(75);
      setTeksStatusMemuat("Memuat model 478 titik wajah...");

      let instance: FaceLandmarker | null = null;
      try {
        instance = await MPFaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: MODEL_PATH,
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numFaces: 1,
          outputFaceBlendshapes: false,
          outputFacialTransformationMatrixes: false,
        });
      } catch {
        // Fallback ke CPU jika WebGL2 / GPU delegate tidak tersedia
        instance = await MPFaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: MODEL_PATH,
            delegate: "CPU",
          },
          runningMode: "VIDEO",
          numFaces: 1,
          outputFaceBlendshapes: false,
          outputFacialTransformationMatrixes: false,
        });
      }

      landmarkerRef.current = instance;
      setPersenMemuat(100);
      setTeksStatusMemuat("AR siap digunakan");
      setStatusModel("siap");
      sedangMemuatRef.current = false;
      return true;
    } catch {
      sedangMemuatRef.current = false;
      // Wajah sintetis hanya untuk build uji headless. Produksi tidak boleh memakai wajah palsu.
      if (MODE_UJI) {
        setModeSintetis(true);
        setPersenMemuat(100);
        setTeksStatusMemuat("AR siap digunakan");
        setStatusModel("siap");
        return true;
      }
      setPersenMemuat(0);
      setTeksStatusMemuat("Mesin deteksi wajah gagal dimuat. Periksa koneksi internet lalu coba lagi.");
      setStatusModel("galat");
      return false;
    }
  }, []);

  /**
   * Memeriksa apakah frame kamera tertutup tangan / gelap total (kecerahan rata-rata sangat rendah).
   */
  const cekFrameGelapAtauTertutup = useCallback(
    (video: HTMLVideoElement): boolean => {
      if (typeof document === "undefined") return false;
      const stream = video.srcObject as MediaStream | null;
      const track = stream?.getVideoTracks()?.[0];
      if (track && (!track.enabled || track.readyState === "ended")) {
        return true;
      }

      if (video.videoWidth === 0 || video.videoHeight === 0) {
        return false;
      }

      try {
        if (!canvasCekGelapRef.current) {
          const c = document.createElement("canvas");
          c.width = 8;
          c.height = 8;
          canvasCekGelapRef.current = c;
        }
        const ctx = canvasCekGelapRef.current.getContext("2d", {
          willReadFrequently: true,
        });
        if (!ctx) return false;

        ctx.drawImage(video, 0, 0, 8, 8);
        const data = ctx.getImageData(0, 0, 8, 8).data;
        let totalLuma = 0;
        const jumlahPiksel = 64;
        for (let i = 0; i < data.length; i += 4) {
          totalLuma +=
            0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        }
        const rataLuma = totalLuma / jumlahPiksel;
        // Jika rata-rata kecerahan < 10 (kamera ditutup rapat atau frame hitam), anggap wajah hilang
        return rataLuma < 10;
      } catch {
        return false;
      }
    },
    []
  );

  const deteksiWajah = useCallback(
    (
      video: HTMLVideoElement,
      waktuMs: number,
      izinkanFallbackSintetis = false
    ): TitikLandmark[] | null => {
      if (typeof window !== "undefined" && window.__SIKATRI_FACE_LOST__) {
        return null;
      }

      if (
        !video ||
        video.readyState < 2 ||
        video.paused ||
        video.ended ||
        cekFrameGelapAtauTertutup(video)
      ) {
        return null;
      }

      // Pastikan timestamp selalu naik monotonik untuk detectForVideo MediaPipe
      let ts = Math.floor(waktuMs);
      if (ts <= timestampTerakhirRef.current) {
        ts = timestampTerakhirRef.current + 1;
      }
      timestampTerakhirRef.current = ts;

      if (landmarkerRef.current) {
        try {
          const hasil = landmarkerRef.current.detectForVideo(video, ts);
          if (hasil?.faceLandmarks && hasil.faceLandmarks.length > 0) {
            return hasil.faceLandmarks[0] as TitikLandmark[];
          }
        } catch {
          // Abaikan galat satu frame dan lanjutkan ke pemeriksaan fallback
        }
      }

      const paksaTestFace =
        MODE_UJI &&
        typeof window !== "undefined" &&
        (window.__SIKATRI_TEST_FACE__ === true ||
          new URLSearchParams(window.location.search).get("testFace") === "1");

      if (MODE_UJI && (modeSintetis || izinkanFallbackSintetis || paksaTestFace)) {
        return buatLandmarkWajahSintetis(ts);
      }

      return null;
    },
    [cekFrameGelapAtauTertutup, modeSintetis]
  );

  // Daftarkan helper window untuk kemudahan pengujian E2E
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.__SIKATRI_SET_FACE_LOST__ = (hilang: boolean) => {
        window.__SIKATRI_FACE_LOST__ = hilang;
      };
    }
    return () => {
      if (landmarkerRef.current) {
        try {
          landmarkerRef.current.close();
        } catch {
          // Abaikan
        }
        landmarkerRef.current = null;
      }
    };
  }, []);

  return {
    statusModel,
    persenMemuat,
    teksStatusMemuat,
    modeSintetis,
    muatModel,
    deteksiWajah,
  };
}
