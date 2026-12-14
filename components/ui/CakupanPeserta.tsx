"use client";

import { useToast } from "@/components/ui/Toast";
import { createContext, useContext } from "react";

export const CakupanPeserta = createContext<string | null>(null);

export function usePesertaId() {
  return useContext(CakupanPeserta);
}

export const KunciBelajar = createContext<string | null>(null);

export function tautanTerkunci(href: string) {
  return ["/materi", "/ar", "/praktik"].includes(href);
}

export function MenuTerkunci({ label, alasan }: { label: string; alasan: string }) {
  const { showToast } = useToast();
  return (
    <button type="button" title={alasan} onClick={() => showToast(alasan)}
      className="flex min-h-11 flex-col items-center justify-center px-1 text-xs text-teks-redup">
      {label}<small>Terkunci</small>
      <span className="sr-only">{alasan}</span>
    </button>
  );
}
