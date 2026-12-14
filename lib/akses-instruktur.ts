import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export function angkatanInstruktur(instrukturId: string): Prisma.AngkatanWhereInput {
  return {
    OR: [{ instrukturId }, { pengajar: { some: { instrukturId } } }],
  };
}

export function angkatanPenelitianInstruktur(instrukturId: string): Prisma.AngkatanWhereInput {
  return { ...angkatanInstruktur(instrukturId), demo: false, jenisAngkatan: "PENELITIAN" };
}

export function pesertaPenelitianInstruktur(instrukturId: string): Prisma.PesertaWhereInput {
  return {
    angkatan: angkatanPenelitianInstruktur(instrukturId),
    kodePeserta: { not: "DEMO-01" },
  };
}

export function rekapInstruktur<T>(
  instrukturId: string,
  filter: { angkatanId?: string; angkatan?: string } = {},
) {
  const kelas = filter.angkatanId
    ? Prisma.sql`AND a.id = ${filter.angkatanId}`
    : filter.angkatan
      ? Prisma.sql`AND a.nama = ${filter.angkatan}`
      : Prisma.empty;
  return prisma.$queryRaw<T[]>(Prisma.sql`
    SELECT r.*, p.angkatan_id
    FROM rekap_peserta r
    JOIN peserta p ON p.kode_peserta = r.kode_peserta
    JOIN angkatan a ON a.id = p.angkatan_id
    WHERE NOT a.demo AND a.jenis_angkatan = 'PENELITIAN' AND p.kode_peserta <> 'DEMO-01'
      AND (a.instruktur_id = ${instrukturId} OR EXISTS (
        SELECT 1 FROM pengajar_angkatan pa
        WHERE pa.angkatan_id = a.id AND pa.instruktur_id = ${instrukturId}
      ))
      ${kelas}
    ORDER BY r.kode_peserta ASC
  `);
}
