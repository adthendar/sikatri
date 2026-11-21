"use client";

import { useState, useEffect, useCallback } from "react";

const KEY_PROGRES = "sal_progres_lokal";
const KEY_NAMA_PANGGILAN = "sal_nama_panggilan";
const KEY_ANTRIAN = "sal_antrian_progres";

export interface ProgresLokal {
  materiIds: string[];
  langkahIds: string[];
  tesJenis: string[];
  sudahCobaAr: boolean;
}

interface AntrianItem {
  id: string;
  url: string;
  body: Record<string, unknown>;
  createdAt: string;
}

const DEFAULT_PROGRES: ProgresLokal = {
  materiIds: [],
  langkahIds: [],
  tesJenis: [],
  sudahCobaAr: false,
};

export function bacaProgresLokal(): ProgresLokal {
  if (typeof window === "undefined") return DEFAULT_PROGRES;
  try {
    const raw = window.localStorage.getItem(KEY_PROGRES);
    if (!raw) return DEFAULT_PROGRES;
    const parsed = JSON.parse(raw) as Partial<ProgresLokal>;
    return {
      materiIds: Array.isArray(parsed.materiIds) ? parsed.materiIds : [],
      langkahIds: Array.isArray(parsed.langkahIds) ? parsed.langkahIds : [],
      tesJenis: Array.isArray(parsed.tesJenis) ? parsed.tesJenis : [],
      sudahCobaAr: Boolean(parsed.sudahCobaAr),
    };
  } catch {
    return DEFAULT_PROGRES;
  }
}

export function simpanProgresLokal(progres: ProgresLokal): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY_PROGRES, JSON.stringify(progres));
  } catch {
    // Abaikan jika penyimpanan penuh
  }
}

export function gabungProgresLokal(server: Partial<ProgresLokal>): ProgresLokal {
  const lokal = bacaProgresLokal();
  const gabungan: ProgresLokal = {
    materiIds: Array.from(
      new Set([...lokal.materiIds, ...(server.materiIds ?? [])])
    ),
    langkahIds:
      server.langkahIds !== undefined
        ? Array.from(new Set(server.langkahIds))
        : lokal.langkahIds,
    tesJenis: Array.from(
      new Set([...lokal.tesJenis, ...(server.tesJenis ?? [])])
    ),
    sudahCobaAr: lokal.sudahCobaAr || Boolean(server.sudahCobaAr),
  };
  simpanProgresLokal(gabungan);
  return gabungan;
}

export function tandaiMateriLokal(materiId: string): ProgresLokal {
  const current = bacaProgresLokal();
  if (!current.materiIds.includes(materiId)) {
    const updated: ProgresLokal = {
      ...current,
      materiIds: [...current.materiIds, materiId],
    };
    simpanProgresLokal(updated);
    return updated;
  }
  return current;
}

export function toggleLangkahLokal(
  langkahId: string,
  selesai: boolean
): ProgresLokal {
  const current = bacaProgresLokal();
  const setLangkah = new Set(current.langkahIds);
  if (selesai) {
    setLangkah.add(langkahId);
  } else {
    setLangkah.delete(langkahId);
  }
  const updated: ProgresLokal = {
    ...current,
    langkahIds: Array.from(setLangkah),
  };
  simpanProgresLokal(updated);
  return updated;
}

export function tandaiTesLokal(jenis: string): ProgresLokal {
  const current = bacaProgresLokal();
  if (!current.tesJenis.includes(jenis)) {
    const updated: ProgresLokal = {
      ...current,
      tesJenis: [...current.tesJenis, jenis],
    };
    simpanProgresLokal(updated);
    return updated;
  }
  return current;
}

export function tandaiArLokal(): ProgresLokal {
  const current = bacaProgresLokal();
  if (!current.sudahCobaAr) {
    const updated: ProgresLokal = { ...current, sudahCobaAr: true };
    simpanProgresLokal(updated);
    return updated;
  }
  return current;
}

/**
 * Nama panggilan disimpan lokal di perangkat (FR-12) untuk sapaan di Beranda.
 */
export function bacaNamaPanggilan(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(KEY_NAMA_PANGGILAN) ?? "";
  } catch {
    return "";
  }
}

export function simpanNamaPanggilan(nama: string): void {
  if (typeof window === "undefined") return;
  try {
    const bersih = nama.trim().slice(0, 40);
    if (bersih) {
      window.localStorage.setItem(KEY_NAMA_PANGGILAN, bersih);
    } else {
      window.localStorage.removeItem(KEY_NAMA_PANGGILAN);
    }
  } catch {
    // Abaikan error storage
  }
}

function bacaAntrian(): AntrianItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY_ANTRIAN);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AntrianItem[]) : [];
  } catch {
    return [];
  }
}

function simpanAntrian(items: AntrianItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY_ANTRIAN, JSON.stringify(items));
  } catch {
    // Abaikan error storage
  }
}

/**
 * Mengirim progres ke API. Jika sedang offline atau gagal jaringan,
 * aksi dimasukkan ke antrean lokal untuk dikirim otomatis saat online (FR-06).
 */
export async function kirimAtauAntreProgres(
  url: string,
  body: Record<string, unknown>
): Promise<boolean> {
  if (typeof window === "undefined") return false;

  if (!navigator.onLine) {
    const antrian = bacaAntrian();
    antrian.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      url,
      body,
      createdAt: new Date().toISOString(),
    });
    simpanAntrian(antrian);
    return false;
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return true;
  } catch {
    const antrian = bacaAntrian();
    antrian.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      url,
      body,
      createdAt: new Date().toISOString(),
    });
    simpanAntrian(antrian);
    return false;
  }
}

/**
 * Mengirim seluruh antrean progres tertunda saat koneksi kembali aktif.
 */
export async function sinkronkanAntrianProgres(): Promise<number> {
  if (typeof window === "undefined" || !navigator.onLine) return 0;
  const antrian = bacaAntrian();
  if (antrian.length === 0) return 0;

  const sisa: AntrianItem[] = [];
  let terkirim = 0;

  for (const item of antrian) {
    try {
      const res = await fetch(item.url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item.body),
      });
      if (res.ok) {
        terkirim += 1;
      } else {
        sisa.push(item);
      }
    } catch {
      sisa.push(item);
    }
  }

  simpanAntrian(sisa);
  return terkirim;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

/**
 * Hook untuk menangani tombol "Pasang di HP" (FR-07) melalui beforeinstallprompt.
 */
export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [terpasang, setTerpasang] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Cek apakah sudah berjalan sebagai PWA standalone
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setTerpasang(true);
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setTerpasang(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const pasangAplikasi = useCallback(async (): Promise<
    "accepted" | "dismissed" | "unavailable"
  > => {
    if (!deferredPrompt) return "unavailable";
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setTerpasang(true);
      setDeferredPrompt(null);
    }
    return choice.outcome;
  }, [deferredPrompt]);

  return {
    bisaDipasang: Boolean(deferredPrompt) && !terpasang,
    terpasang,
    pasangAplikasi,
  };
}
