"use client";

import { KunciBelajar, MenuTerkunci, tautanTerkunci } from "@/components/ui/CakupanPeserta";
import { useContext } from "react";

import { useToast } from "@/components/ui/Toast";
import { usePesertaId } from "@/components/ui/CakupanPeserta";
import { keluarPeserta, kepalaPermintaanPeserta, kunciPenyimpananPeserta } from "@/lib/cakupan-peserta";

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
  { href: "/tes", label: "Tes" },
  { href: "/galeri", label: "Galeri" },
  { href: "/panduan", label: "Panduan" },
  { href: "/tentang", label: "Tentang" },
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
  const { showToast } = useToast();
  const pesertaId = usePesertaId();
  const kunci = useContext(KunciBelajar);
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [kodePeserta, setKodePeserta] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const tombolMenu = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handlePapanKetik(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        tombolMenu.current?.focus();
      }
    }
    if (menuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handlePapanKetik);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handlePapanKetik);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!pesertaId || typeof window === "undefined") return;
    const cacheKey = kunciPenyimpananPeserta(pesertaId, "kode");
    const cached = window.sessionStorage.getItem(cacheKey);
    if (cached) {
      setKodePeserta(cached);
      return;
    }
    fetch("/api/auth/profil", { headers: kepalaPermintaanPeserta(pesertaId) })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { peserta?: { kodePeserta?: string } } | null) => {
        if (data?.peserta?.kodePeserta) {
          setKodePeserta(data.peserta.kodePeserta);
          window.sessionStorage.setItem(
            cacheKey,
            data.peserta.kodePeserta
          );
        }
      })
      .catch(() => {});
  }, [pesertaId]);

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
      await keluarPeserta(pesertaId);
      window.location.replace("/masuk");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Gagal keluar. Periksa koneksi lalu coba lagi.", "error");
      setLoggingOut(false);
    }
  };

  const isBrandTitle = !showBack && title === "Sikatri AR Lab";
  const JudulMobile = isBrandTitle ? "p" : "h1";

  return (
    <header className="sticky top-0 z-30 w-full border-b border-garis bg-permukaan">
      {/* Bar Navigasi Desktop Editorial (md+) */}
      <div className="mx-auto hidden min-h-16 max-w-6xl grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-1 px-6 py-2 md:grid">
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
          <span className="hidden 2xl:inline-block border-l border-garis pl-3 text-xs font-medium text-teks-redup">
            UPT BLK Jember
          </span>
        </div>

        <nav
          aria-label="Navigasi desktop"
          className="col-span-3 row-start-2 flex min-w-0 flex-wrap items-center gap-1 lg:col-span-1 lg:col-start-2 lg:row-start-1"
        >
          {DESKTOP_NAV_ITEMS.map((item) => {
            if (kunci && tautanTerkunci(item.href)) {
              return <MenuTerkunci key={item.href} label={item.label} alasan={kunci} />;
            }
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
                  "inline-flex min-h-11 items-center whitespace-nowrap rounded-lg px-3 py-2 text-sm transition-colors",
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

        <div className="col-start-3 row-start-1 flex items-center gap-2.5">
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
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-garis bg-permukaan px-3 py-1.5 text-xs font-semibold text-teks-redup hover:border-bahaya/40 hover:bg-bahaya/5 hover:text-bahaya transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{loggingOut ? "Keluar..." : "Keluar"}</span>
          </button>
        </div>
      </div>

      {/* Bar Navigasi Mobile Ringkas (< md) */}
      <div className="mx-auto flex min-h-14 max-w-md items-center justify-between gap-2 px-4 py-1 md:hidden">
        <div className="flex items-center gap-2 min-w-0">
          {showBack && (
            <button
              type="button"
              onClick={handleBack}
              aria-label="Kembali"
              className="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-teks hover:bg-utama-muda/50 active:scale-95 transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
          )}
          <JudulMobile
            className={[
              "break-words font-judul font-bold leading-tight tracking-tight",
              isBrandTitle ? "text-xl text-utama" : "text-xl text-teks",
            ].join(" ")}
          >
            {title}
          </JudulMobile>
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
                ref={tombolMenu}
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
