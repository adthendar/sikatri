"use client";

import { createStore, get, set, del, clear, values } from "idb-keyval";

export interface FotoGaleri {
  id: string;
  dataUrl: string;
  sikatriNama: string;
  jangkar: string;
  createdAt: string;
}

function getStore(pesertaId: string) {
  return createStore("sal-galeri-peserta:" + pesertaId, "foto");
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
  pesertaId: string | null,
  input: Omit<FotoGaleri, "id" | "createdAt"> & {
    id?: string;
    createdAt?: string;
  }
): Promise<FotoGaleri> {
  if (!pesertaId) throw new Error("Sesi peserta diperlukan untuk menyimpan foto.");
  const foto: FotoGaleri = {
    id: input.id ?? buatIdFoto(),
    dataUrl: input.dataUrl,
    sikatriNama: input.sikatriNama,
    jangkar: input.jangkar,
    createdAt: input.createdAt ?? new Date().toISOString(),
  };

  await set(foto.id, foto, getStore(pesertaId));
  return foto;
}

/**
 * Mengambil seluruh foto hasil AR dari IndexedDB, diurutkan dari terbaru.
 */
export async function ambilSemuaFotoGaleri(pesertaId: string | null): Promise<FotoGaleri[]> {
  if (!pesertaId || typeof window === "undefined") return [];
  try {
    const daftar = await values<FotoGaleri>(getStore(pesertaId));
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
  pesertaId: string | null,
  id: string
): Promise<FotoGaleri | undefined> {
  if (!pesertaId || typeof window === "undefined") return undefined;
  try {
    return await get<FotoGaleri>(id, getStore(pesertaId));
  } catch {
    return undefined;
  }
}

/**
 * Menghapus satu foto dari galeri lokal.
 */
export async function hapusFotoGaleri(pesertaId: string | null, id: string): Promise<void> {
  if (!pesertaId || typeof window === "undefined") return;
  await del(id, getStore(pesertaId));
}

/**
 * Menghapus seluruh foto dari galeri lokal.
 */
export async function hapusSemuaFotoGaleri(pesertaId: string | null): Promise<void> {
  if (!pesertaId || typeof window === "undefined") return;
  await clear(getStore(pesertaId));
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
