"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronLeft,
  Menu,
  X,
  Images,
  BookOpenCheck,
  Info,
  LogOut,
} from "lucide-react";

export interface HeaderProps {
  title?: string;
  showBack?: boolean;
  backHref?: string;
  onBack?: () => void;
  showMenu?: boolean;
  rightAction?: React.ReactNode;
}

const DESKTOP_NAV_ITEMS = [
  { href: "/beranda", label: "Beranda" },
  { href: "/materi", label: "Materi" },
  { href: "/ar", label: "AR Studio" },
  { href: "/praktik", label: "Praktik" },
  { href: "/tes", label: "Evaluasi & Tes" },
  { href: "/galeri", label: "Galeri" },
  { href: "/panduan", label: "Panduan" },
] as const;

export function Header({
  title = "Sikatri AR Lab",
  showBack = false,
  backHref,
  onBack,
  showMenu = true,
  rightAction,
}: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [kodePeserta, setKodePeserta] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const cached = window.sessionStorage.getItem("sal_kode_peserta");
    if (cached) {
      setKodePeserta(cached);
      return;
    }
    fetch("/api/auth/profil")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { peserta?: { kodePeserta?: string } } | null) => {
        if (data?.peserta?.kodePeserta) {
          setKodePeserta(data.peserta.kodePeserta);
          window.sessionStorage.setItem(
            "sal_kode_peserta",
            data.peserta.kodePeserta
          );
        }
      })
      .catch(() => {});
  }, []);

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (backHref) {
      router.push(backHref);
    } else {
      router.back();
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/keluar", { method: "POST" });
      if (typeof window !== "undefined") {
        window.sessionStorage.removeItem("sal_kode_peserta");
      }
    } catch {
      // Tetap arahkan ke halaman masuk meski offline
    } finally {
      setMenuOpen(false);
      setLoggingOut(false);
      router.push("/masuk");
      router.refresh();
    }
  };

  const isBrandTitle = !showBack && title === "Sikatri AR Lab";

  return (
    <header className="sticky top-0 z-30 w-full border-b border-garis bg-permukaan">
      {/* Bar Navigasi Desktop Editorial (md+) */}
      <div className="hidden md:flex mx-auto h-16 max-w-6xl items-center justify-between gap-4 px-6">
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/beranda"
            className="flex items-center gap-2.5 group focus-visible:outline-2 focus-visible:outline-utama rounded-lg"
          >
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-utama font-judul text-base font-bold text-white"
            >
              S
            </span>
            <span className="font-judul text-xl font-bold tracking-tight text-teks group-hover:text-utama transition-colors">
              Sikatri AR Lab
            </span>
          </Link>
          <span className="hidden lg:inline-block border-l border-garis pl-3 text-xs font-medium text-teks-redup">
            UPT BLK Jember
          </span>
        </div>

        <nav
          aria-label="Navigasi desktop"
          className="flex items-center gap-1 overflow-x-auto"
        >
          {DESKTOP_NAV_ITEMS.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/beranda" &&
                pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={[
                  "rounded-lg px-3 py-2 text-sm transition-colors whitespace-nowrap",
                  isActive
                    ? "bg-utama-muda/80 font-semibold text-utama"
                    : "font-medium text-teks-redup hover:bg-latar hover:text-teks",
                ].join(" ")}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          {rightAction}
          {kodePeserta && (
            <span className="rounded-md border border-garis bg-latar px-2.5 py-1 font-mono text-xs font-semibold text-teks">
              {kodePeserta}
            </span>
          )}
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-garis bg-permukaan px-3 py-1.5 text-xs font-semibold text-teks-redup hover:border-bahaya/40 hover:bg-bahaya/5 hover:text-bahaya transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{loggingOut ? "Keluar..." : "Keluar"}</span>
          </button>
        </div>
      </div>

      {/* Bar Navigasi Mobile Ringkas (< md) */}
      <div className="flex md:hidden mx-auto h-14 max-w-md items-center justify-between px-4">
        <div className="flex items-center gap-2 min-w-0">
          {showBack && (
            <button
              type="button"
              onClick={handleBack}
              aria-label="Kembali"
              className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full text-teks hover:bg-utama-muda/50 active:scale-95 transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
          )}
          <h1
            className={[
              "truncate font-judul font-bold tracking-tight",
              isBrandTitle ? "text-xl text-utama" : "text-xl text-teks",
            ].join(" ")}
          >
            {title}
          </h1>
        </div>

        <div className="flex items-center gap-1 shrink-0" ref={menuRef}>
          {rightAction}
          {showMenu && !rightAction && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label={menuOpen ? "Tutup menu" : "Buka menu"}
                aria-expanded={menuOpen}
                className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-teks hover:bg-utama-muda/50 active:scale-95 transition-colors cursor-pointer"
              >
                {menuOpen ? (
                  <X className="h-6 w-6" />
                ) : (
                  <Menu className="h-6 w-6" />
                )}
              </button>

              {menuOpen && (
                <nav
                  aria-label="Menu tambahan"
                  className="absolute right-0 mt-2 w-56 rounded-[16px] bg-permukaan p-2 shadow-lg border border-garis z-50"
                >
                  {kodePeserta && (
                    <div className="px-3 py-2 mb-1 rounded-[10px] bg-latar text-xs">
                      <span className="text-teks-redup">Peserta: </span>
                      <strong className="text-teks">{kodePeserta}</strong>
                    </div>
                  )}
                  <Link
                    href="/galeri"
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-[44px] items-center gap-3 rounded-[12px] px-3 py-2 text-sm font-medium text-teks hover:bg-utama-muda/50 transition-colors"
                  >
                    <Images className="h-5 w-5 text-utama" />
                    <span>Galeri Hasil AR</span>
                  </Link>
                  <Link
                    href="/panduan"
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-[44px] items-center gap-3 rounded-[12px] px-3 py-2 text-sm font-medium text-teks hover:bg-utama-muda/50 transition-colors"
                  >
                    <BookOpenCheck className="h-5 w-5 text-utama" />
                    <span>Panduan</span>
                  </Link>
                  <Link
                    href="/tentang"
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-[44px] items-center gap-3 rounded-[12px] px-3 py-2 text-sm font-medium text-teks hover:bg-utama-muda/50 transition-colors"
                  >
                    <Info className="h-5 w-5 text-utama" />
                    <span>Tentang</span>
                  </Link>
                  <hr className="my-1.5 border-garis" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="flex w-full min-h-[44px] items-center gap-3 rounded-[12px] px-3 py-2 text-sm font-medium text-bahaya hover:bg-bahaya/10 transition-colors cursor-pointer"
                  >
                    <LogOut className="h-5 w-5" />
                    <span>{loggingOut ? "Keluar..." : "Keluar"}</span>
                  </button>
                </nav>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
