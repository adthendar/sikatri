"use client";

import React, { useEffect } from "react";
import { usePathname } from "next/navigation";
import { CakupanPeserta } from "@/components/ui/CakupanPeserta";
import { BottomNav } from "@/components/ui/BottomNav";
import { OfflineBanner } from "@/components/ui/OfflineBanner";
import { useToast } from "@/components/ui/Toast";
import { daftarSinkronisasiOtomatis } from "@/lib/antrian-log";

const HIDE_BOTTOM_NAV_PREFIXES = ["/masuk", "/persetujuan", "/ar"];

export function PesertaShell({ children, pesertaId }: { children: React.ReactNode; pesertaId: string | null }) {
  const pathname = usePathname();
  const { showToast } = useToast();

  // Sinkronkan antrean progres & log AR offline otomatis saat aplikasi dibuka atau kembali online (FR-06)
  useEffect(() => {
    if (!pesertaId) return;
    return daftarSinkronisasiOtomatis(pesertaId, (jumlah) => {
      showToast(
        `${jumlah} catatan progres tersinkron ke server`,
        "success"
      );
    });
  }, [pesertaId, showToast]);

  // Sembunyikan bottom nav pada halaman layar penuh (masuk, persetujuan, AR, dan detail embed materi)
  const isMateriDetail =
    pathname.startsWith("/materi/") && pathname !== "/materi";
  const hideBottomNav =
    isMateriDetail ||
    HIDE_BOTTOM_NAV_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );

  return (
    <div className="min-h-dvh w-full bg-latar text-teks flex flex-col">
      <OfflineBanner />
      <div
        className={[
          "flex-1 w-full",
          hideBottomNav ? "" : "pb-24 md:pb-10",
        ].join(" ")}
      >
        <CakupanPeserta.Provider value={pesertaId}>{children}</CakupanPeserta.Provider>
      </div>
      {!hideBottomNav && <BottomNav />}
    </div>
  );
}
