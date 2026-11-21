"use client";

/**
 * Pengelola antrean log offline terpadu (FR-06 & FSD Bagian 5.1).
 * Menyelaraskan:
 * 1. Antrean progres peserta (`sal_antrian_progres` dari `lib/progres-lokal.ts`)
 * 2. Antrean sesi & event AR (`sal_ar_antrian_offline` dan `sal_ar_antrean_v1`)
 * 3. Antrean log umum (`sal_antrian_log_umum`)
 *
 * Seluruh antrean disimpan di localStorage dan dikirim otomatis saat `window`
 * menerima event `online` maupun saat aplikasi dimuat dalam keadaan online.
 */

import { sinkronkanAntrianProgres } from "@/lib/progres-lokal";

export const KEY_ANTRIAN_PROGRES = "sal_antrian_progres";
export const KEY_ANTRIAN_AR_UTAMA = "sal_ar_antrian_offline";
export const KEY_ANTRIAN_AR_ALIAS = "sal_ar_antrean_v1";
export const KEY_ANTRIAN_UMUM = "sal_antrian_log_umum";

export interface ItemLogUmum {
  id: string;
  url: string;
  method: "POST" | "PATCH" | "PUT";
  body: Record<string, unknown>;
  createdAt: string;
}

interface ItemSesiArOffline {
  idLokal?: string;
  sesiId?: string | null;
  mulaiAt?: string;
  durasiDetik: number;
  rataFps: number;
  jumlahFoto: number;
  perangkat?: string;
  sikatriIdAwal?: string | null;
  jangkarAwal?: string | null;
  events?: Array<Record<string, unknown>>;
}

let sedangSinkron = false;

function bacaJsonArray<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function tulisJsonArray<T>(key: string, items: T[]): void {
  if (typeof window === "undefined") return;
  try {
    if (items.length === 0) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(items.slice(-50)));
    }
  } catch {
    // Abaikan jika penyimpanan lokal penuh
  }
}

/**
 * Mengirim log ke server atau menaruhnya di antrean lokal bila sedang offline / gagal jaringan.
 */
export async function kirimAtauAntreLog(
  url: string,
  method: "POST" | "PATCH" | "PUT",
  body: Record<string, unknown>
): Promise<boolean> {
  if (typeof window === "undefined") return false;

  const antrekan = () => {
    const daftar = bacaJsonArray<ItemLogUmum>(KEY_ANTRIAN_UMUM);
    daftar.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      url,
      method,
      body,
      createdAt: new Date().toISOString(),
    });
    tulisJsonArray(KEY_ANTRIAN_UMUM, daftar);
  };

  if (!navigator.onLine) {
    antrekan();
    return false;
  }

  try {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      // Hanya antrekan ulang bila error jaringan/server sementara (5xx), bukan 4xx permanen
      if (res.status >= 500) {
        antrekan();
      }
      return false;
    }
    return true;
  } catch {
    antrekan();
    return false;
  }
}

async function sinkronkanAntrianArPadaKey(key: string): Promise<number> {
  const daftar = bacaJsonArray<ItemSesiArOffline>(key);
  if (daftar.length === 0) return 0;

  const sisa: ItemSesiArOffline[] = [];
  let terkirim = 0;

  for (const item of daftar) {
    try {
      let targetSesiId = item.sesiId ?? null;
      if (!targetSesiId) {
        const resMulai = await fetch("/api/ar/sesi", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "mulai",
            perangkat: item.perangkat ?? "Browser",
            sikatriId: item.sikatriIdAwal ?? null,
            jangkar: item.jangkarAwal ?? null,
          }),
        });
        if (resMulai.ok) {
          const jsonMulai = (await resMulai.json()) as { sesiId?: string };
          targetSesiId = jsonMulai.sesiId ?? null;
        } else if (resMulai.status === 401 || resMulai.status === 403) {
          // Sesi login habis: biarkan di antrean sampai peserta login lagi
          sisa.push(item);
          continue;
        }
      }

      if (targetSesiId) {
        const resSelesai = await fetch("/api/ar/sesi", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sesiId: targetSesiId,
            durasiDetik: item.durasiDetik,
            rataFps: item.rataFps,
            jumlahFoto: item.jumlahFoto,
            perangkat: item.perangkat ?? "Browser",
            events: item.events ?? [],
          }),
        });
        if (resSelesai.ok) {
          terkirim += 1;
        } else {
          sisa.push({ ...item, sesiId: targetSesiId });
        }
      } else {
        sisa.push(item);
      }
    } catch {
      sisa.push(item);
    }
  }

  tulisJsonArray(key, sisa);
  return terkirim;
}

async function sinkronkanAntrianUmum(): Promise<number> {
  const daftar = bacaJsonArray<ItemLogUmum>(KEY_ANTRIAN_UMUM);
  if (daftar.length === 0) return 0;

  const sisa: ItemLogUmum[] = [];
  let terkirim = 0;

  for (const item of daftar) {
    try {
      const res = await fetch(item.url, {
        method: item.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item.body),
      });
      if (res.ok) {
        terkirim += 1;
      } else if (res.status >= 500 || res.status === 401) {
        sisa.push(item);
      }
    } catch {
      sisa.push(item);
    }
  }

  tulisJsonArray(KEY_ANTRIAN_UMUM, sisa);
  return terkirim;
}

/**
 * Menghitung jumlah total item log/progres yang masih menunggu sinkronisasi offline.
 */
export function hitungTotalAntrianOffline(): number {
  if (typeof window === "undefined") return 0;
  return (
    bacaJsonArray(KEY_ANTRIAN_PROGRES).length +
    bacaJsonArray(KEY_ANTRIAN_AR_UTAMA).length +
    bacaJsonArray(KEY_ANTRIAN_AR_ALIAS).length +
    bacaJsonArray(KEY_ANTRIAN_UMUM).length
  );
}

/**
 * Mengirim semua antrean offline (progres materi/langkah/tes, sesi AR, dan log umum).
 * Aman dipanggil berulang kali karena dilindungi kunci `sedangSinkron`.
 */
export async function sinkronkanSemuaAntrianOffline(): Promise<number> {
  if (typeof window === "undefined" || !navigator.onLine || sedangSinkron) {
    return 0;
  }

  sedangSinkron = true;
  try {
    const [jmlProgres, jmlArUtama, jmlArAlias, jmlUmum] = await Promise.all([
      sinkronkanAntrianProgres(),
      sinkronkanAntrianArPadaKey(KEY_ANTRIAN_AR_UTAMA),
      sinkronkanAntrianArPadaKey(KEY_ANTRIAN_AR_ALIAS),
      sinkronkanAntrianUmum(),
    ]);
    return jmlProgres + jmlArUtama + jmlArAlias + jmlUmum;
  } finally {
    sedangSinkron = false;
  }
}

/**
 * Mendaftarkan sinkronisasi otomatis saat mount dan saat browser kembali online.
 * Mengembalikan fungsi cleanup untuk dipakai di `useEffect`.
 */
export function daftarSinkronisasiOtomatis(
  onTerkirim?: (jumlah: number) => void
): () => void {
  if (typeof window === "undefined") return () => {};

  const jalankan = async () => {
    const jumlah = await sinkronkanSemuaAntrianOffline();
    if (jumlah > 0 && onTerkirim) {
      onTerkirim(jumlah);
    }
  };

  void jalankan();
  window.addEventListener("online", jalankan);

  return () => {
    window.removeEventListener("online", jalankan);
  };
}
