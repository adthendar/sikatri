import { z } from "zod";

const jam = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

export const jadwalSchema = z.array(z.object({
  hari: z.number().int().min(0).max(6),
  mulai: jam,
  selesai: jam,
}).refine(({ mulai, selesai }) => mulai < selesai));

export function bacaJadwal(value: unknown) {
  return jadwalSchema.safeParse(value).data ?? [];
}

export function dalamKelas(mulaiAt: Date, jadwal: z.infer<typeof jadwalSchema>) {
  const wib = new Date(mulaiAt.getTime() + 7 * 3600_000);
  const jam = wib.toISOString().slice(11, 16);
  return jadwal.some(({ hari, mulai, selesai }) =>
    hari === wib.getUTCDay() && mulai <= jam && jam < selesai);
}
