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

import { kepalaPermintaanPeserta, kunciPenyimpananPeserta } from "@/lib/cakupan-peserta";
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
  idLokal: string;
  sesiId?: string | null;
  mulaiAt?: string;
  durasiDetik: number;
  rataFps: number | null;
  jumlahFoto: number;
  perangkat?: string;
  sikatriIdAwal?: string | null;
  jangkarAwal?: string | null;
  events?: Array<Record<string, unknown>>;
}

const sedangSinkron = new Set<string>();

/** 4xx selain 401, 403, 409 dan 429 tidak akan berhasil bila diulang, sehingga item dibuang. */
function galatPermanen(status: number): boolean {
  return status >= 400 && status < 500 && ![401, 403, 409, 429].includes(status);
}

function bacaJsonArray<T>(pesertaId: string, key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(kunciPenyimpananPeserta(pesertaId, key));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function tulisJsonArray<T>(pesertaId: string, key: string, items: T[]): void {
  if (typeof window === "undefined") return;
  try {
    if (items.length === 0) {
      window.localStorage.removeItem(kunciPenyimpananPeserta(pesertaId, key));
    } else {
      window.localStorage.setItem(kunciPenyimpananPeserta(pesertaId, key), JSON.stringify(items.slice(-50)));
    }
  } catch {
    // Abaikan jika penyimpanan lokal penuh
  }
}

/**
 * Mengirim log ke server atau menaruhnya di antrean lokal bila sedang offline / gagal jaringan.
 */
export async function kirimAtauAntreLog(
  pesertaId: string,
  url: string,
  method: "POST" | "PATCH" | "PUT",
  body: Record<string, unknown>
): Promise<boolean> {
  if (typeof window === "undefined") return false;

  const antrekan = () => {
    const daftar = bacaJsonArray<ItemLogUmum>(pesertaId, KEY_ANTRIAN_UMUM);
    daftar.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      url,
      method,
      body,
      createdAt: new Date().toISOString(),
    });
    tulisJsonArray(pesertaId, KEY_ANTRIAN_UMUM, daftar);
  };

  if (!navigator.onLine) {
    antrekan();
    return false;
  }

  try {
    const res = await fetch(url, {
      method,
      headers: kepalaPermintaanPeserta(pesertaId, { "Content-Type": "application/json" }),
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

async function sinkronkanAntrianArPadaKey(pesertaId: string, key: string): Promise<number> {
  const daftar = bacaJsonArray<ItemSesiArOffline>(pesertaId, key);
  if (daftar.length === 0) return 0;

  const sisa: ItemSesiArOffline[] = [];
  let terkirim = 0;

  for (const item of daftar) {
    try {
      let targetSesiId = item.sesiId ?? null;
      if (!targetSesiId) {
        const resMulai = await fetch("/api/ar/sesi", {
          method: "POST",
          headers: kepalaPermintaanPeserta(pesertaId, { "Content-Type": "application/json" }),
          body: JSON.stringify({
            action: "mulai",
            idLokal: item.idLokal,
            mulaiAt: item.mulaiAt,
            perangkat: item.perangkat ?? "Browser",
            sikatriId: item.sikatriIdAwal ?? null,
            jangkar: item.jangkarAwal ?? null,
          }),
        });
        if (resMulai.ok) {
          const jsonMulai = (await resMulai.json()) as { sesiId?: string };
          targetSesiId = jsonMulai.sesiId ?? null;
        } else if (!galatPermanen(resMulai.status)) {
          // Sesi login habis, akun terkunci atau server sibuk: coba lagi nanti
          sisa.push(item);
          continue;
        } else {
          continue;
        }
      }

      if (targetSesiId) {
        const resSelesai = await fetch("/api/ar/sesi", {
          method: "PATCH",
          headers: kepalaPermintaanPeserta(pesertaId, { "Content-Type": "application/json" }),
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
        } else if (!galatPermanen(resSelesai.status)) {
          sisa.push({ ...item, sesiId: targetSesiId });
        }
      } else {
        sisa.push(item);
      }
    } catch {
      sisa.push(item);
    }
  }

  const sudahDiperiksa = new Set(daftar.map(({ idLokal }) => idLokal));
  const tambahan = bacaJsonArray<ItemSesiArOffline>(pesertaId, key)
    .filter(({ idLokal }) => !sudahDiperiksa.has(idLokal));
  tulisJsonArray(pesertaId, key, [...sisa, ...tambahan]);
  return terkirim;
}

async function sinkronkanAntrianUmum(pesertaId: string): Promise<number> {
  const daftar = bacaJsonArray<ItemLogUmum>(pesertaId, KEY_ANTRIAN_UMUM);
  if (daftar.length === 0) return 0;

  const sisa: ItemLogUmum[] = [];
  let terkirim = 0;

  for (const item of daftar) {
    try {
      const res = await fetch(item.url, {
        method: item.method,
        headers: kepalaPermintaanPeserta(pesertaId, { "Content-Type": "application/json" }),
        body: JSON.stringify(item.body),
      });
      if (res.ok) {
        terkirim += 1;
      } else if (!galatPermanen(res.status)) {
        sisa.push(item);
      }
    } catch {
      sisa.push(item);
    }
  }

  const sudahDiperiksa = new Set(daftar.map(({ id }) => id));
  const tambahan = bacaJsonArray<ItemLogUmum>(pesertaId, KEY_ANTRIAN_UMUM)
    .filter(({ id }) => !sudahDiperiksa.has(id));
  tulisJsonArray(pesertaId, KEY_ANTRIAN_UMUM, [...sisa, ...tambahan]);
  return terkirim;
}

/**
 * Menghitung jumlah total item log/progres yang masih menunggu sinkronisasi offline.
 */
export function hitungTotalAntrianOffline(pesertaId: string): number {
  if (typeof window === "undefined") return 0;
  return (
    bacaJsonArray(pesertaId, KEY_ANTRIAN_PROGRES).length +
    bacaJsonArray(pesertaId, KEY_ANTRIAN_AR_UTAMA).length +
    bacaJsonArray(pesertaId, KEY_ANTRIAN_AR_ALIAS).length +
    bacaJsonArray(pesertaId, KEY_ANTRIAN_UMUM).length
  );
}

/**
 * Mengirim semua antrean offline (progres materi/langkah/tes, sesi AR, dan log umum).
 * Aman dipanggil berulang kali karena dilindungi kunci `sedangSinkron`.
 */
export async function sinkronkanSemuaAntrianOffline(pesertaId: string): Promise<number> {
  if (typeof window === "undefined" || !navigator.onLine || sedangSinkron.has(pesertaId)) {
    return 0;
  }

  sedangSinkron.add(pesertaId);
  try {
    if (!hitungTotalAntrianOffline(pesertaId)) return 0;
    const akses = await fetch("/api/progres/materi", {
      headers: kepalaPermintaanPeserta(pesertaId), cache: "no-store",
    }).catch(() => null);
    if (!akses?.ok) return await sinkronkanAntrianProgres(pesertaId, true);
    const [jmlProgres, jmlArUtama, jmlArAlias, jmlUmum] = await Promise.all([
      sinkronkanAntrianProgres(pesertaId),
      sinkronkanAntrianArPadaKey(pesertaId, KEY_ANTRIAN_AR_UTAMA),
      sinkronkanAntrianArPadaKey(pesertaId, KEY_ANTRIAN_AR_ALIAS),
      sinkronkanAntrianUmum(pesertaId),
    ]);
    return jmlProgres + jmlArUtama + jmlArAlias + jmlUmum;
  } finally {
    sedangSinkron.delete(pesertaId);
  }
}

/**
 * Mendaftarkan sinkronisasi otomatis saat mount dan saat browser kembali online.
 * Mengembalikan fungsi cleanup untuk dipakai di `useEffect`.
 */
export function daftarSinkronisasiOtomatis(
  pesertaId: string,
  onTerkirim?: (jumlah: number) => void
): () => void {
  if (typeof window === "undefined") return () => {};

  let aktif = true;
  const jalankan = async () => {
    const sinkronkan = () => sinkronkanSemuaAntrianOffline(pesertaId);
    const jumlah = navigator.locks
      ? await navigator.locks.request(kunciPenyimpananPeserta(pesertaId, "sinkron"), sinkronkan)
      : await sinkronkan();
    if (aktif && jumlah > 0 && onTerkirim) {
      onTerkirim(jumlah);
    }
  };

  void jalankan();
  window.addEventListener("online", jalankan);

  return () => {
    aktif = false;
    window.removeEventListener("online", jalankan);
  };
}
