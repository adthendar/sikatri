"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { MODE_UJI } from "@/lib/mode-uji";

export type StatusKamera =
  | "idle"
  | "meminta"
  | "aktif"
  | "ditolak"
  | "tidak_didukung"
  | "galat";

export interface UseCameraResult {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  statusKamera: StatusKamera;
  pesanGalat: string | null;
  resolusiRendah: boolean;
  isFakeCamera: boolean;
  bukaKamera: (pakaiResolusiRendah?: boolean) => Promise<boolean>;
  tutupKamera: () => void;
  turunkanResolusi: () => Promise<void>;
}

/**
 * Hook pengelolaan kamera depan (FR-31) dan penurunan resolusi otomatis (FR-42).
 * Data video hanya diproses di memori browser dan tidak pernah dikirim ke server.
 */
export function useCamera(): UseCameraResult {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [statusKamera, setStatusKamera] = useState<StatusKamera>("idle");
  const [pesanGalat, setPesanGalat] = useState<string | null>(null);
  const [resolusiRendah, setResolusiRendah] = useState(false);
  const [isFakeCamera, setIsFakeCamera] = useState(false);

  const hentikanStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Abaikan bila track sudah berhenti
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const tutupKamera = useCallback(() => {
    hentikanStream();
    setStatusKamera("idle");
    setPesanGalat(null);
  }, [hentikanStream]);

  const bukaKamera = useCallback(
    async (pakaiResolusiRendah = false): Promise<boolean> => {
      if (
        typeof window === "undefined" ||
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== "function"
      ) {
        setStatusKamera("tidak_didukung");
        setPesanGalat("Buka aplikasi ini di Google Chrome terbaru");
        return false;
      }

      setStatusKamera("meminta");
      setPesanGalat(null);
      hentikanStream();

      const targetWidth = pakaiResolusiRendah ? 320 : 640;
      const targetHeight = pakaiResolusiRendah ? 240 : 480;

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
            width: { ideal: targetWidth },
            height: { ideal: targetHeight },
          },
          audio: false,
        });

        streamRef.current = stream;
        setResolusiRendah(pakaiResolusiRendah);

        const videoTrack = stream.getVideoTracks()[0];
        const labelTrack = videoTrack?.label ?? "";
        setIsFakeCamera(MODE_UJI && /fake|mock|synthetic/i.test(labelTrack));

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.setAttribute("playsinline", "true");
          videoRef.current.muted = true;
          try {
            await videoRef.current.play();
          } catch {
            // Autoplay dapat tertunda sebentar hingga metadata siap
          }
        }

        setStatusKamera("aktif");
        return true;
      } catch (err: unknown) {
        const namaErr =
          err instanceof DOMException || err instanceof Error ? err.name : "";
        const pesanErr =
          err instanceof Error ? err.message.toLowerCase() : "";

        if (
          namaErr === "NotAllowedError" ||
          namaErr === "PermissionDeniedError" ||
          namaErr === "SecurityError" ||
          pesanErr.includes("permission") ||
          pesanErr.includes("denied")
        ) {
          setStatusKamera("ditolak");
          setPesanGalat(
            "Izin kamera ditolak. Ketuk ikon gembok di bilah alamat Google Chrome lalu izinkan akses kamera."
          );
        } else if (
          namaErr === "NotFoundError" ||
          namaErr === "DevicesNotFoundError"
        ) {
          setStatusKamera("galat");
          setPesanGalat(
            "Kamera depan tidak ditemukan pada perangkat ini. Pastikan kamera tidak sedang dipakai aplikasi lain."
          );
        } else {
          setStatusKamera("galat");
          setPesanGalat(
            "Gagal membuka kamera depan. Pastikan perangkat mendukung kamera dan buka di Google Chrome terbaru."
          );
        }
        return false;
      }
    },
    [hentikanStream]
  );

  // FR-42: Turunkan resolusi deteksi otomatis bila FPS rata-rata di bawah 10 selama 5 detik
  const turunkanResolusi = useCallback(async () => {
    if (resolusiRendah) return;
    setResolusiRendah(true);

    const stream = streamRef.current;
    const videoTrack = stream?.getVideoTracks()[0];
    if (videoTrack && typeof videoTrack.applyConstraints === "function") {
      try {
        await videoTrack.applyConstraints({
          width: { ideal: 320 },
          height: { ideal: 240 },
        });
        return;
      } catch {
        // Jika applyConstraints tidak didukung di browser HP tertentu, tetap aktifkan flag resolusiRendah
      }
    }
  }, [resolusiRendah]);

  // Pastikan stream kamera terpasang ke elemen video saat ref siap
  useEffect(() => {
    if (
      statusKamera === "aktif" &&
      streamRef.current &&
      videoRef.current &&
      videoRef.current.srcObject !== streamRef.current
    ) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [statusKamera]);

  // Bersihkan kamera saat komponen dilepas
  useEffect(() => {
    return () => {
      hentikanStream();
    };
  }, [hentikanStream]);

  return {
    videoRef,
    statusKamera,
    pesanGalat,
    resolusiRendah,
    isFakeCamera,
    bukaKamera,
    tutupKamera,
    turunkanResolusi,
  };
}
