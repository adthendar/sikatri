import { z } from "zod";
import type { KontenMateriJson } from "./konten-types";

const teks = z.string();
const daftarTeks = z.array(teks).catch([]);
const bagianMateri = z.object({
  judul: teks.trim().min(1),
  uraian: teks.trim().min(1),
  poinPenting: daftarTeks,
  anatomiTarget: teks.catch(""),
  alatBahan: daftarTeks,
  tipsKlinis: teks.catch(""),
  sikatriSlug: teks.optional().catch(undefined),
  contohGambar: z.object({ url: teks, alt: teks }).optional().catch(undefined),
});
const kuisMateri = z.object({
  id: teks.catch(""),
  tanya: teks.trim().min(1),
  opsi: z.array(teks.trim().min(1)).min(2),
  kunciIndex: z.number().int().nonnegative(),
  pembahasan: teks.catch(""),
}).refine(({ opsi, kunciIndex }) => kunciIndex < opsi.length);
const wadahMateri = z.object({
  subjudul: teks.catch(""),
  tujuanPembelajaran: daftarTeks,
  bagian: z.array(z.unknown()).catch([]),
  kuisCepat: z.array(z.unknown()).catch([]),
});

export function bacaKontenMateri(json: unknown): KontenMateriJson | null {
  const hasil = wadahMateri.safeParse(json);
  if (!hasil.success) return null;

  const bagian = hasil.data.bagian.flatMap((item) => {
    const parsed = bagianMateri.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
  const kuisCepat = hasil.data.kuisCepat.flatMap((item) => {
    const parsed = kuisMateri.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
  if (bagian.length === 0 && kuisCepat.length === 0) return null;

  return { ...hasil.data, bagian, kuisCepat };
}
