"use client";

import React from "react";
import Image from "next/image";
import { ExternalLink, BookMarked } from "lucide-react";
import type { MateriStudioVisual } from "./materiVisuals";

interface BeforeAfterStudioCardProps {
  visual: MateriStudioVisual;
  compact?: boolean;
}

export function BeforeAfterStudioCard({
  visual,
  compact = false,
}: BeforeAfterStudioCardProps) {
  return (
    <figure className="overflow-hidden rounded-xl border border-garis bg-permukaan">
      <div className="relative aspect-video w-full overflow-hidden bg-[#241B1E]">
        <Image
          src={visual.imageSrc}
          alt={visual.alt}
          fill
          unoptimized
          sizes={compact ? "(max-width: 1024px) 100vw, 560px" : "(max-width: 1024px) 100vw, 840px"}
          className="object-cover"
          priority={!compact}
        />

        {/* Garis pembatas vertikal di tengah */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-white/60"
        />

        {/* Label sudut SEBELUM & SESUDAH */}
        <span className="pointer-events-none absolute left-3 top-3 rounded-md bg-[#2B2024]/85 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
          SEBELUM
        </span>
        <span className="pointer-events-none absolute right-3 top-3 rounded-md bg-utama/95 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
          SESUDAH
        </span>

        {/* Tag tahap di kiri bawah */}
        {!compact && (
          <span className="pointer-events-none absolute bottom-3 left-3 rounded-md bg-[#2B2024]/75 px-2.5 py-1 text-[11px] font-semibold text-white">
            {visual.stageTag}
          </span>
        )}
      </div>

      <figcaption className="flex flex-col gap-2 border-t border-garis/80 bg-latar/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs sm:text-sm font-medium text-teks leading-snug">
          {visual.caption}
        </p>

        <a
          href={visual.referenceUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={visual.referenceLabel}
          className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-teks-redup hover:text-utama transition-colors"
        >
          <BookMarked className="h-3.5 w-3.5 text-aksen" aria-hidden="true" />
          <span>Referensi: {visual.referenceSource}</span>
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
      </figcaption>
    </figure>
  );
}
