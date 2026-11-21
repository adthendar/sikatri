import { defaultCache } from "@serwist/next/worker";
import type { PrecacheEntry, RuntimeCaching, SerwistGlobalConfig } from "serwist";
import {
  CacheFirst,
  ExpirationPlugin,
  NetworkFirst,
  NetworkOnly,
  Serwist,
} from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const sikatriRuntimeCaching: RuntimeCaching[] = [
  // Endpoint autentikasi, mutasi progres, sesi AR, dan dashboard instruktur tidak pernah di-cache
  {
    matcher: ({ url }) =>
      url.pathname.startsWith("/api/auth/") ||
      url.pathname.startsWith("/api/progres/") ||
      url.pathname.startsWith("/api/ar/") ||
      url.pathname.startsWith("/api/instruktur/") ||
      url.pathname.startsWith("/instruktur/ekspor"),
    handler: new NetworkOnly(),
  },
  // Model MediaPipe & WASM di-cache saat pertama kali dipakai di halaman AR (CacheFirst, 30 hari)
  {
    matcher: ({ url }) => url.pathname.startsWith("/models/"),
    handler: new CacheFirst({
      cacheName: "sikatri-ar-models",
      plugins: [
        new ExpirationPlugin({
          maxEntries: 16,
          maxAgeSeconds: 60 * 60 * 24 * 30,
        }),
      ],
    }),
  },
  // Gambar PNG sikatri bawaan & unggahan publik di Supabase Storage (CacheFirst, 30 hari)
  {
    matcher: ({ url }) =>
      url.pathname.startsWith("/sikatri/") ||
      url.pathname.startsWith("/icons/") ||
      (url.hostname.endsWith(".supabase.co") &&
        url.pathname.includes("/storage/v1/object/public/sikatri/")),
    handler: new CacheFirst({
      cacheName: "sikatri-assets",
      plugins: [
        new ExpirationPlugin({
          maxEntries: 64,
          maxAgeSeconds: 60 * 60 * 24 * 30,
        }),
      ],
    }),
  },
  // API baca konten peserta (NetworkFirst dengan fallback cache saat offline)
  {
    matcher: ({ url }) => url.pathname === "/api/konten",
    handler: new NetworkFirst({
      cacheName: "sikatri-konten-api",
      networkTimeoutSeconds: 4,
      plugins: [
        new ExpirationPlugin({
          maxEntries: 8,
          maxAgeSeconds: 60 * 60 * 24 * 7,
        }),
      ],
    }),
  },
  // Strategi bawaan Next.js untuk halaman, RSC, font, CSS, dan bundel JS
  ...defaultCache,
];

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: sikatriRuntimeCaching,
  fallbacks: {
    entries: [
      {
        url: "/~offline",
        matcher({ request }) {
          return request.destination === "document";
        },
      },
    ],
  },
});

serwist.addEventListeners();
