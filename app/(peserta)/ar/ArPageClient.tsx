"use client";

import React, { useEffect } from "react";
import ArStudio, { type SikatriItem } from "@/components/ar/ArStudio";
import { tandaiArLokal } from "@/lib/progres-lokal";

export function ArPageClient({
  initialSikatri,
}: {
  initialSikatri: SikatriItem[];
}) {
  useEffect(() => {
    // Tandai langkah AR sudah dicoba untuk ringkasan progres lokal di Beranda
    tandaiArLokal();
  }, []);

  return <ArStudio initialSikatri={initialSikatri} />;
}
