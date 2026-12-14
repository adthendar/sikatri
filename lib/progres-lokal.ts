"use client";

import { useState, useEffect, useCallback } from "react";

import { kepalaPermintaanPeserta, kunciPenyimpananPeserta } from "@/lib/cakupan-peserta";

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

export function bacaProgresLokal(pesertaId: string | null): ProgresLokal {
  if (!pesertaId || typeof window === "undefined") return DEFAULT_PROGRES;
  try {
    const raw = window.localStorage.getItem(kunciPenyimpananPeserta(pesertaId, KEY_PROGRES));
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

export function simpanProgresLokal(pesertaId: string | null, progres: ProgresLokal): void {
  if (!pesertaId || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(kunciPenyimpananPeserta(pesertaId, KEY_PROGRES), JSON.stringify(progres));
  } catch {
    // Abaikan jika penyimpanan penuh
  }
}

export function gabungProgresLokal(pesertaId: string | null, server: Partial<ProgresLokal>): ProgresLokal {
  const lokal = bacaProgresLokal(pesertaId);
  const materi = new Set(server.materiIds ?? lokal.materiIds);
  const langkah = new Set(server.langkahIds ?? lokal.langkahIds);
  const tes = new Set(server.tesJenis ?? lokal.tesJenis);

  for (const { url, body } of bacaAntrian(pesertaId)) {
    if (url === "/api/progres/materi" && typeof body?.materiId === "string") {
      materi.add(body.materiId);
    }
    if (url === "/api/progres/langkah" && typeof body?.langkahId === "string") {
      if (body.selesai === false) langkah.delete(body.langkahId);
      else langkah.add(body.langkahId);
    }
    if (url === "/api/progres/tes" && typeof body?.jenis === "string") {
      tes.add(body.jenis);
    }
  }

  const gabungan: ProgresLokal = {
    materiIds: [...materi],
    langkahIds: [...langkah],
    tesJenis: [...tes],
    sudahCobaAr: server.sudahCobaAr ?? lokal.sudahCobaAr,
  };
  simpanProgresLokal(pesertaId, gabungan);
  return gabungan;
}

export function tandaiMateriLokal(pesertaId: string | null, materiId: string): ProgresLokal {
  const current = bacaProgresLokal(pesertaId);
  if (!current.materiIds.includes(materiId)) {
    const updated: ProgresLokal = {
      ...current,
      materiIds: [...current.materiIds, materiId],
    };
    simpanProgresLokal(pesertaId, updated);
    return updated;
  }
  return current;
}

export function toggleLangkahLokal(pesertaId: string | null, langkahId: string,
  selesai: boolean
): ProgresLokal {
  const current = bacaProgresLokal(pesertaId);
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
  simpanProgresLokal(pesertaId, updated);
  return updated;
}

export function tandaiTesLokal(pesertaId: string | null, jenis: string): ProgresLokal {
  const current = bacaProgresLokal(pesertaId);
  if (!current.tesJenis.includes(jenis)) {
    const updated: ProgresLokal = {
      ...current,
      tesJenis: [...current.tesJenis, jenis],
    };
    simpanProgresLokal(pesertaId, updated);
    return updated;
  }
  return current;
}

export function tandaiArLokal(pesertaId: string | null): ProgresLokal {
  const current = bacaProgresLokal(pesertaId);
  if (!current.sudahCobaAr) {
    const updated: ProgresLokal = { ...current, sudahCobaAr: true };
    simpanProgresLokal(pesertaId, updated);
    return updated;
  }
  return current;
}

/**
 * Nama panggilan disimpan lokal di perangkat (FR-12) untuk sapaan di Beranda.
 */
export function bacaNamaPanggilan(pesertaId: string | null): string {
  if (!pesertaId || typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(kunciPenyimpananPeserta(pesertaId, KEY_NAMA_PANGGILAN)) ?? "";
  } catch {
    return "";
  }
}

export function simpanNamaPanggilan(pesertaId: string | null, nama: string): void {
  if (!pesertaId || typeof window === "undefined") return;
  try {
    const bersih = nama.trim().slice(0, 40);
    if (bersih) {
      window.localStorage.setItem(kunciPenyimpananPeserta(pesertaId, KEY_NAMA_PANGGILAN), bersih);
    } else {
      window.localStorage.removeItem(kunciPenyimpananPeserta(pesertaId, KEY_NAMA_PANGGILAN));
    }
  } catch {
    // Abaikan error storage
  }
}

function bacaAntrian(pesertaId: string | null): AntrianItem[] {
  if (!pesertaId || typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(kunciPenyimpananPeserta(pesertaId, KEY_ANTRIAN));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AntrianItem[]) : [];
  } catch {
    return [];
  }
}

export const EVENT_TES_TERSINKRON = "sikatri:tes-tersinkron";

export interface DetailTesTersinkron {
  pesertaId: string;
  jenis: string[];
}

function jenisKirimanTes(item: AntrianItem) {
  return item.url === "/api/progres/tes" &&
    item.body?.selesai === true &&
    typeof item.body.jenis === "string"
    ? item.body.jenis : null;
}

export function bacaTesMenungguSinkron(pesertaId: string | null): string[] {
  return bacaAntrian(pesertaId).map(jenisKirimanTes).filter((jenis): jenis is string => jenis !== null);
}

function simpanAntrian(pesertaId: string | null, items: AntrianItem[]): void {
  if (!pesertaId || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(kunciPenyimpananPeserta(pesertaId, KEY_ANTRIAN), JSON.stringify(items));
  } catch {
    // Abaikan error storage
  }
}

/**
 * Mengirim progres ke API. Jika sedang offline atau gagal jaringan,
 * aksi dimasukkan ke antrean lokal untuk dikirim otomatis saat online (FR-06).
 */
export async function kirimAtauAntreProgres(pesertaId: string | null, url: string,
  body: Record<string, unknown>
): Promise<boolean> {
  if (!pesertaId || typeof window === "undefined") return false;

  const item: AntrianItem = { id: crypto.randomUUID(), url, body, createdAt: new Date().toISOString() };

  const kirim = async () => {
    if (navigator.onLine && bacaAntrian(pesertaId).length === 0) {
      const res = await kirimItemProgres(pesertaId, item).catch(() => null);
      if (res?.ok) return true;
      if (item.url === "/api/progres/materi" && res?.status === 422) {
        throw new Error("Isi modul sedang disiapkan.");
      }
    }

    simpanAntrian(pesertaId, [...bacaAntrian(pesertaId), item]);
    return false;
  };

  if (!navigator.locks) return kirim();
  return navigator.locks.request(kunciPenyimpananPeserta(pesertaId, "sinkron"), kirim);
}

function kirimItemProgres(pesertaId: string, item: AntrianItem) {
  return fetch(item.url, {
    method: "POST",
    headers: kepalaPermintaanPeserta(pesertaId, {
      "Content-Type": "application/json",
      "X-Sikatri-Permintaan": item.id,
    }),
    body: JSON.stringify(item.body),
  });
}

/**
 * Mengirim seluruh antrean progres tertunda saat koneksi kembali aktif.
 */
export async function sinkronkanAntrianProgres(pesertaId: string | null, hanyaTes = false): Promise<number> {
  if (!pesertaId || typeof window === "undefined" || !navigator.onLine) return 0;
  const antrian = bacaAntrian(pesertaId);
  if (antrian.length === 0) return 0;

  const sisa: AntrianItem[] = [];
  const jenisTersinkron = new Set<string>();
  let terkirim = 0;

  for (const item of antrian) {
    if (hanyaTes && item.url !== "/api/progres/tes") {
      sisa.push(item);
      continue;
    }
    try {
      const res = await kirimItemProgres(pesertaId, item);
      if (res.ok) {
        terkirim += 1;
        const jenis = jenisKirimanTes(item);
        if (jenis) jenisTersinkron.add(jenis);
      } else if (item.url !== "/api/progres/materi" || res.status !== 422) {
        sisa.push(item);
      }
    } catch {
      sisa.push(item);
    }
  }

  const sudahDiperiksa = new Set(antrian.map(({ id }) => id));
  const tambahan = bacaAntrian(pesertaId).filter(({ id }) => !sudahDiperiksa.has(id));
  simpanAntrian(pesertaId, [...sisa, ...tambahan]);
  if (jenisTersinkron.size > 0) {
    window.dispatchEvent(new CustomEvent<DetailTesTersinkron>(EVENT_TES_TERSINKRON, {
      detail: { pesertaId, jenis: [...jenisTersinkron] },
    }));
  }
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
