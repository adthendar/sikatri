"use client";

import React from "react";
import Link from "next/link";
import { WifiOff, RefreshCw, Home } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export default function OfflineFallbackPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-4 py-8">
      <Card padding="lg" className="w-full text-center space-y-4">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-peringatan-muda text-peringatan">
          <WifiOff className="h-8 w-8" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h1 className="font-judul text-2xl font-bold text-teks">
            Tidak ada koneksi internet
          </h1>
          <p className="text-sm leading-relaxed text-teks-redup">
            Sambungkan internet, lalu muat ulang untuk melanjutkan. Perubahan yang dibuat pada halaman yang masih terbuka akan disinkronkan saat akunmu kembali online.
          </p>
        </div>
        <div className="flex flex-col gap-2.5 pt-2">
          <Button
            variant="primary"
            fullWidth
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={() => window.location.reload()}
          >
            Coba Muat Ulang
          </Button>
          <Link href="/beranda" className="flex min-h-12 items-center justify-center gap-2 rounded-lg border border-utama bg-permukaan px-4 py-2 font-semibold text-utama hover:bg-utama-muda">
            <Home className="h-4 w-4" aria-hidden="true" /> Kembali ke Beranda
          </Link>
        </div>
      </Card>
    </main>
  );
}
