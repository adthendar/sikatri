"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Menu, X, LogOut, Download } from "lucide-react";

interface InstrukturShellProps {
  namaInstruktur: string;
  children: React.ReactNode;
}

export function InstrukturShell({
  namaInstruktur,
  children,
}: InstrukturShellProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [keluarLoading, setKeluarLoading] = useState(false);

  const tabAktif = searchParams.get("tab") ?? "materi";

  const navItems = [
    {
      label: "Ringkasan",
      href: "/instruktur",
      active: pathname === "/instruktur",
    },
    {
      label: "Peserta",
      href: "/instruktur/peserta",
      active: pathname === "/instruktur/peserta",
    },
    {
      label: "Materi dan Tautan",
      href: "/instruktur/konten?tab=materi",
      active: pathname === "/instruktur/konten" && tabAktif === "materi",
    },
    {
      label: "Jenis Sikatri",
      href: "/instruktur/konten?tab=sikatri",
      active: pathname === "/instruktur/konten" && tabAktif === "sikatri",
    },
    {
      label: "Langkah Praktik",
      href: "/instruktur/konten?tab=langkah",
      active: pathname === "/instruktur/konten" && tabAktif === "langkah",
    },
  ];

  const handleKeluar = async () => {
    setKeluarLoading(true);
    try {
      await fetch("/api/instruktur/auth", { method: "DELETE" });
    } catch {
      // Tetap arahkan ke halaman masuk
    } finally {
      setKeluarLoading(false);
      router.push("/masuk");
      router.refresh();
    }
  };

  const renderNavLinks = (onItemClick?: () => void) => (
    <nav aria-label="Menu dashboard instruktur" className="space-y-1">
      {navItems.map((item) => (
        <Link
          key={item.label}
          href={item.href}
          onClick={onItemClick}
          className={[
            "flex min-h-[44px] items-center rounded-[12px] px-3.5 py-2.5 text-sm transition-colors",
            item.active
              ? "bg-utama-muda font-bold text-utama"
              : "font-medium text-teks hover:bg-latar",
          ].join(" ")}
        >
          {item.label}
        </Link>
      ))}
      <a
        href="/instruktur/ekspor"
        onClick={onItemClick}
        className="flex min-h-[44px] items-center justify-between rounded-[12px] px-3.5 py-2.5 text-sm font-medium text-teks hover:bg-latar transition-colors"
      >
        <span>Ekspor Data</span>
        <Download className="h-4 w-4 text-teks-redup" aria-hidden="true" />
      </a>
    </nav>
  );

  return (
    <div className="min-h-dvh bg-latar text-teks flex flex-col md:flex-row">
      {/* Header Mobile */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-garis bg-permukaan px-4 md:hidden print:hidden">
        <Link
          href="/instruktur"
          className="font-judul text-xl font-bold text-utama"
        >
          Sikatri AR Lab
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen((prev) => !prev)}
          aria-label={drawerOpen ? "Tutup menu" : "Buka menu"}
          className="flex h-11 w-11 items-center justify-center rounded-full text-teks hover:bg-utama-muda/50 cursor-pointer"
        >
          {drawerOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </header>

      {/* Drawer Mobile */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 md:hidden print:hidden">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-64 flex-col justify-between bg-permukaan p-5 shadow-xl">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <span className="font-judul text-xl font-bold text-utama">
                  Sikatri AR Lab
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Tutup menu"
                  className="flex h-10 w-10 items-center justify-center rounded-full text-teks hover:bg-latar cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {renderNavLinks(() => setDrawerOpen(false))}
            </div>

            <div className="border-t border-garis pt-4 space-y-2">
              <p className="text-xs text-teks-redup truncate">
                Instruktur: {namaInstruktur}
              </p>
              <button
                type="button"
                onClick={handleKeluar}
                disabled={keluarLoading}
                className="flex min-h-[44px] w-full items-center gap-2 rounded-[12px] px-3 text-sm font-medium text-bahaya hover:bg-bahaya/10 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>{keluarLoading ? "Keluar..." : "Keluar"}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Sidebar Desktop sesuai Mockup 08 */}
      <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:justify-between border-r border-garis bg-permukaan p-5 sticky top-0 h-dvh print:hidden">
        <div className="space-y-6">
          <Link
            href="/instruktur"
            className="block px-2 font-judul text-2xl font-bold text-utama"
          >
            Sikatri AR Lab
          </Link>
          {renderNavLinks()}
        </div>

        <div className="border-t border-garis pt-4 space-y-2">
          <p className="px-2 text-xs text-teks-redup truncate" title={namaInstruktur}>
            Instruktur: {namaInstruktur}
          </p>
          <button
            type="button"
            onClick={handleKeluar}
            disabled={keluarLoading}
            className="flex min-h-[44px] w-full items-center gap-2 rounded-[12px] px-3 text-sm font-medium text-bahaya hover:bg-bahaya/10 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>{keluarLoading ? "Keluar..." : "Keluar"}</span>
          </button>
        </div>
      </aside>

      {/* Konten Utama */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
