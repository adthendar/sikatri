"use client";

import React from "react";
import Image from "next/image";
import { ExternalLink, BookMarked } from "lucide-react";
import type { MateriStudioVisual } from "./materiVisuals";

interface BeforeAfterStudioCardProps {
  visual: MateriStudioVisual;
  compact?: boolean;
  zona?: { x: number; y: number };
}

export function BeforeAfterStudioCard({
  visual,
  compact = false,
  zona,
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

        {zona && [zona.x, zona.x + 50].map((posisi) => (
          <span key={posisi} aria-hidden="true"
            className="pointer-events-none absolute aspect-square w-[9%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white ring-2 ring-teks"
            style={{ left: posisi + "%", top: zona.y + "%" }} />
        ))}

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

        {!zona && <a
          href={visual.referenceUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={visual.referenceLabel}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md text-xs font-semibold text-teks-redup hover:text-utama transition-colors"
        >
          <BookMarked className="h-3.5 w-3.5 text-aksen" aria-hidden="true" />
          <span>Bacaan tambahan: {visual.referenceSource}</span>
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>}
      </figcaption>
    </figure>
  );
}

export function ContohGambarMateri({ url, alt }: { url: string; alt: string }) {
  return (
    <figure className="overflow-hidden rounded-lg border border-garis">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={alt} className="aspect-video max-h-[420px] w-full bg-latar object-contain" loading="lazy" />
      <figcaption className="p-3 text-sm text-teks">{alt}</figcaption>
    </figure>
  );
}
