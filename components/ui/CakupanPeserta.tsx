"use client";

import { createContext, useContext } from "react";

export const CakupanPeserta = createContext<string | null>(null);

export function usePesertaId() {
  return useContext(CakupanPeserta);
}
