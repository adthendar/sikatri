import { rutePesertaPribadi } from "@/lib/cakupan-peserta";
import { defaultCache } from "@serwist/next/worker";
import type { PrecacheEntry, RuntimeCaching, SerwistGlobalConfig } from "serwist";
import {
  CacheFirst,
  ExpirationPlugin,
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
      url.pathname === "/api/konten" ||
      rutePesertaPribadi(url.pathname) ||
      url.pathname === "/instruktur" ||
      url.pathname.startsWith("/instruktur/"),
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

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      await caches.delete("sikatri-konten-api");
      for (const cacheName of await caches.keys()) {
        const cache = await caches.open(cacheName);
        for (const request of await cache.keys()) {
          const url = new URL(request.url);
          if (
            url.origin === self.location.origin &&
            (url.pathname === "/instruktur" ||
              url.pathname.startsWith("/instruktur/") ||
              rutePesertaPribadi(url.pathname))
          ) {
            await cache.delete(request);
          }
        }
      }
    })()
  );
});
