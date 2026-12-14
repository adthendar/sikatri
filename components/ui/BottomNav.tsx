"use client";

import { KunciBelajar, MenuTerkunci, tautanTerkunci } from "@/components/ui/CakupanPeserta";
import { useContext } from "react";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  BookOpen,
  ScanFace,
  ListChecks,
  ClipboardList,
} from "lucide-react";

const navItems = [
  { href: "/beranda", label: "Beranda", icon: Home, isCenter: false },
  { href: "/materi", label: "Materi", icon: BookOpen, isCenter: false },
  { href: "/ar", label: "AR", icon: ScanFace, isCenter: true },
  { href: "/praktik", label: "Praktik", icon: ListChecks, isCenter: false },
  { href: "/tes", label: "Tes", icon: ClipboardList, isCenter: false },
] as const;

export function BottomNav() {
  const kunci = useContext(KunciBelajar);
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-garis bg-permukaan pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="mx-auto grid h-16 max-w-md grid-cols-5 items-center px-2">
        {navItems.map((item) => {
          if (kunci && tautanTerkunci(item.href)) {
            return <MenuTerkunci key={item.href} label={item.label} alasan={kunci} />;
          }
          const isActive =
            pathname === item.href ||
            (item.href !== "/beranda" && pathname.startsWith(`${item.href}/`));
          const Icon = item.icon;

          if (item.isCenter) {
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className="group flex min-w-0 flex-col items-center justify-center -mt-6 rounded-lg"
              >
                <span
                  className={[
                    "flex h-14 w-14 items-center justify-center rounded-full bg-utama text-white shadow-md transition-transform duration-150 group-active:scale-95 ring-4 ring-latar",
                    isActive ? "bg-utama-gelap" : "",
                  ].join(" ")}
                >
                  <Icon aria-hidden="true" className="h-7 w-7" strokeWidth={2} />
                </span>
                <span
                  className={[
                    "mt-0.5 text-[11px] font-semibold leading-tight",
                    isActive ? "text-utama" : "text-teks-redup",
                  ].join(" ")}
                >
                  {item.label}
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={[
                "flex min-h-[48px] min-w-0 flex-col items-center justify-center gap-1 rounded-[12px] transition-colors",
                isActive
                  ? "text-utama font-semibold"
                  : "text-teks-redup hover:text-teks font-medium",
              ].join(" ")}
            >
              <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={isActive ? 2.25 : 1.9} />
              <span className="text-[11px] leading-tight">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
