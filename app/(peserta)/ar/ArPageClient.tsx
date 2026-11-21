"use client";

import ArStudio, { type SikatriItem } from "@/components/ar/ArStudio";

export function ArPageClient({
  initialSikatri,
}: {
  initialSikatri: SikatriItem[];
}) {
  return <ArStudio initialSikatri={initialSikatri} />;
}
