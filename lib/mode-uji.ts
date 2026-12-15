/**
 * Mode uji otomatis (Playwright/headless). Nilainya ditanam saat build lewat
 * NEXT_PUBLIC_SIKATRI_MODE_UJI=1, sehingga build produksi tidak dapat menyalakannya
 * lewat URL, localStorage atau label kamera.
 */
export const MODE_UJI = process.env.NEXT_PUBLIC_SIKATRI_MODE_UJI === "1";
