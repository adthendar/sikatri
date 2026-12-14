import { z } from "zod";
import type { JenisTesEnum } from "./konten-types";

export const soalPilihanSchema = z.object({
  id: z.string().min(1),
  pertanyaan: z.string(),
  kompetensi: z.string(),
  opsi: z.array(z.string()).min(2),
  kunciIndex: z.number().int().nonnegative(),
}).refine((soal) => soal.kunciIndex < soal.opsi.length);

export const pernyataanSchema = z.object({
  id: z.string().min(1),
  pernyataan: z.string(),
  dimensi: z.string(),
});

export function tesSatuPengiriman(jenis: JenisTesEnum) {
  return jenis === "PRETEST" || jenis === "POSTTEST";
}

export function soalUntukPeserta(jenis: JenisTesEnum, data: unknown) {
  if (tesSatuPengiriman(jenis)) {
    const butir = soalPilihanSchema.array().min(1).safeParse(data);
    return butir.success
      ? butir.data.map(({ id, pertanyaan, kompetensi, opsi }) => ({ id, pertanyaan, kompetensi, opsi }))
      : null;
  }

  const butir = pernyataanSchema.array().min(1).safeParse(data);
  return butir.success ? butir.data : null;
}

function jawabanLengkap(daftar: { id: string }[], jawaban: Record<string, number>) {
  const ids = new Set(daftar.map(({ id }) => id));
  return ids.size === daftar.length &&
    Object.keys(jawaban).length === ids.size &&
    daftar.every(({ id }) => Object.hasOwn(jawaban, id) && Number.isInteger(jawaban[id]));
}

export function nilaiInstrumen(jenis: JenisTesEnum, data: unknown, jawaban: Record<string, number>) {
  if (tesSatuPengiriman(jenis)) {
    const butir = soalPilihanSchema.array().min(1).safeParse(data);
    if (!butir.success || !jawabanLengkap(butir.data, jawaban)) return null;
    if (butir.data.some(({ id, opsi }) => jawaban[id] < 0 || jawaban[id] >= opsi.length)) return null;

    const benar = butir.data.filter(({ id, kunciIndex }) => jawaban[id] === kunciIndex).length;
    const totalSoal = butir.data.length;
    return { benar, totalSoal, nilai: Math.round((benar / totalSoal) * 100) };
  }

  const butir = pernyataanSchema.array().min(1).safeParse(data);
  if (!butir.success || !jawabanLengkap(butir.data, jawaban)) return null;
  if (butir.data.some(({ id }) => jawaban[id] < 1 || jawaban[id] > 5)) return null;

  const totalSoal = butir.data.length;
  const jumlahSkor = butir.data.reduce((jumlah, { id }) => jumlah + jawaban[id], 0);
  return { benar: null, totalSoal, nilai: Math.round((jumlahSkor / (totalSoal * 5)) * 100) };
}
