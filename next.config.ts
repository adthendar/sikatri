import type { NextConfig } from "next";
import withSerwistInit from "@serwist/next";

const revision =
  process.env.VERCEL_GIT_COMMIT_SHA ??
  process.env.NEXT_PUBLIC_APP_REVISION ??
  "sikatri-v1";

const withSerwist = withSerwistInit({
  swSrc: "app/sw.ts",
  swDest: "public/sw.js",
  // Jangan precache seluruh public/ karena public/models/ berisi ~32 MB file MediaPipe WASM & model AR.
  // Model AR di-cache runtime via CacheFirst saat peserta membuka AR Studio (NFR-01 & NFR-03).
  globPublicPatterns: [],
  additionalPrecacheEntries: [
    { url: "/~offline", revision },
    { url: "/manifest.webmanifest", revision },
    { url: "/icons/icon-192.png", revision },
    { url: "/icons/icon-512.png", revision },
    { url: "/icons/icon-maskable-512.png", revision },
    { url: "/sikatri/korektor-hijau.png", revision },
    { url: "/sikatri/korektor-oranye.png", revision },
    { url: "/sikatri/shading-kontur.png", revision },
    { url: "/sikatri/highlight-glow.png", revision },
  ],
  cacheOnNavigation: true,
  reloadOnOnline: false,
  disable: process.env.NODE_ENV === "development",
});

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "alnwngzcaiwomlempimf.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};

export default withSerwist(nextConfig);
