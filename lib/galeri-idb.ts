"use client";

import { createStore, get, set, del, clear, values } from "idb-keyval";

export interface FotoGaleri {
  id: string;
  dataUrl: string;
  sikatriNama: string;
  jangkar: string;
  createdAt: string;
}

// Store IndexedDB sesuai FSD Bagian 10: sal-galeri / foto
let galeriStore: ReturnType<typeof createStore> | null = null;

function getStore() {
  if (typeof window === "undefined") {
    throw new Error("IndexedDB hanya tersedia di browser");
  }
  if (!galeriStore) {
    galeriStore = createStore("sal-galeri", "foto");
  }
  return galeriStore;
}

function buatIdFoto(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `foto-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Menyimpan satu foto hasil AR ke IndexedDB lokal perangkat peserta.
 * Foto tidak pernah dikirim ke server (prinsip privasi NFR-06).
 */
export async function simpanFotoGaleri(
  input: Omit<FotoGaleri, "id" | "createdAt"> & {
    id?: string;
    createdAt?: string;
  }
): Promise<FotoGaleri> {
  const foto: FotoGaleri = {
    id: input.id ?? buatIdFoto(),
    dataUrl: input.dataUrl,
    sikatriNama: input.sikatriNama,
    jangkar: input.jangkar,
    createdAt: input.createdAt ?? new Date().toISOString(),
  };

  await set(foto.id, foto, getStore());
  return foto;
}

/**
 * Mengambil seluruh foto hasil AR dari IndexedDB, diurutkan dari terbaru.
 */
export async function ambilSemuaFotoGaleri(): Promise<FotoGaleri[]> {
  if (typeof window === "undefined") return [];
  try {
    const daftar = await values<FotoGaleri>(getStore());
    return daftar.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  } catch {
    return [];
  }
}

/**
 * Mengambil satu foto berdasarkan ID.
 */
export async function ambilFotoGaleri(
  id: string
): Promise<FotoGaleri | undefined> {
  if (typeof window === "undefined") return undefined;
  try {
    return await get<FotoGaleri>(id, getStore());
  } catch {
    return undefined;
  }
}

/**
 * Menghapus satu foto dari galeri lokal.
 */
export async function hapusFotoGaleri(id: string): Promise<void> {
  if (typeof window === "undefined") return;
  await del(id, getStore());
}

/**
 * Menghapus seluruh foto dari galeri lokal.
 */
export async function hapusSemuaFotoGaleri(): Promise<void> {
  if (typeof window === "undefined") return;
  await clear(getStore());
}

/**
 * Mengunduh foto sebagai file PNG ke penyimpanan perangkat peserta.
 */
export function unduhFotoGaleri(foto: FotoGaleri): void {
  if (typeof window === "undefined") return;
  const slugNama = foto.sikatriNama
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const tanggal = new Date(foto.createdAt)
    .toISOString()
    .slice(0, 16)
    .replace(/[:T]/g, "-");

  const link = document.createElement("a");
  link.href = foto.dataUrl;
  link.download = `sikatri-${slugNama || "foto"}-${tanggal}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
