import type { JenisTes, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { angkatanInstruktur, pesertaPenelitianInstruktur } from "./akses-instruktur";
import { bacaJadwal, dalamKelas } from "./jadwal-kelas";
import { soalPilihanSchema, pernyataanSchema, tesSatuPengiriman } from "./penilaian";

const kompetensi = {
  analisis_kulit_primer: "Analisis Kulit & Primer",
  color_corrector: "Color Corrector",
  teknik_foundation: "Teknik Foundation",
  pemetaan_shading: "Pemetaan Shading",
  highlight_bedak: "Highlight & Bedak",
};
const kategori = {
  WAJAH_HILANG: "jumlah_wajah_hilang_jendela",
  HAPUS_TITIK: "jumlah_hapus_titik",
  GESER_TITIK: "jumlah_geser_titik",
  TAMBAH_TITIK_MANUAL: "jumlah_tambah_titik_manual",
  SCAN_ULANG: "jumlah_scan_ulang",
};
const tes = {
  jenis: true, form: true, selesaiAt: true, dibukaAt: true, jawabanJson: true,
  instrumen: { select: { id: true, soalJson: true } },
} satisfies Prisma.StatusTesSelect;
type Tes = Prisma.StatusTesGetPayload<{ select: typeof tes }>;

export function jawabanButir(t: Tes) {
  const jawab = t.jawabanJson;
  if (!t.instrumen || !jawab || typeof jawab !== "object" || Array.isArray(jawab)) return [];
  const schema = tesSatuPengiriman(t.jenis) ? soalPilihanSchema : pernyataanSchema;
  const soal = schema.array().safeParse(t.instrumen.soalJson).data ?? [];
  const id = t.instrumen.id;
  return soal.map(s => {
    const nilai = jawab[s.id];
    const jawaban = typeof nilai === "number" ? nilai : null;
    return {
      jenis_instrumen: t.jenis,
      id_butir: s.id,
      kompetensi_atau_dimensi: "kompetensi" in s ? s.kompetensi : s.dimensi,
      jawaban,
      benar: "kunciIndex" in s && jawaban !== null ? Number(jawaban === s.kunciIndex) : null,
      instrumen_id: id,
    };
  });
}

export async function eksporButir(instrukturId: string, angkatanId: string) {
  const kelas = await prisma.angkatan.findFirst({
    where: { id: angkatanId, ...angkatanInstruktur(instrukturId), demo: false,
      jenisAngkatan: { in: ["PENELITIAN", "UJI_COBA"] } },
    select: {
      peserta: {
        orderBy: { kodePeserta: "asc" },
        select: { kodePeserta: true, statusTes: { select: tes, orderBy: { jenis: "asc" } } },
      },
    },
  });
  return kelas?.peserta.flatMap(p => p.statusTes.flatMap(jawabanButir)
    .map(b => ({ kode_peserta: p.kodePeserta, ...b })));
}

const instrumen = {
  ld: "ANGKET_LITERASI_DIGITAL", ed: "ANGKET_EFIKASI_DIRI",
  pre: "PRETEST", post: "POSTTEST",
} satisfies Record<string, JenisTes>;
const kolomAngket = { ld: "rata_literasi_digital", ed: "rata_efikasi_diri" };
const nomor = [1, 2, 3, 4, 5, 6];
export const kolomTambahan = [
  "jenis_angkatan", "form_pretest", "form_posttest",
  ...["ld", "ed"].flatMap(k => nomor.map(i => k + "_" + i)),
  ...Object.values(kolomAngket),
  "benar_pretest", "benar_posttest",
  ...["pre", "post"].flatMap(k => Object.keys(kompetensi).map(c => k + "_benar_" + c)),
  "jendela_mulai", "jendela_akhir", "detik_ar_jendela", "jumlah_sesi_ar_jendela",
  "persen_modul_dibuka", "detik_ar_aktif_jendela", ...Object.values(kategori),
  "detik_ar_dalam_kelas", "detik_ar_luar_kelas",
];

const dataRekap = {
  kodePeserta: true,
  angkatan: { select: { jenisAngkatan: true, jadwalKelas: true } },
  statusTes: { select: tes },
  sesiAR: { select: {
    mulaiAt: true, durasiDetik: true,
    event: { select: { waktu: true, tipe: true }, orderBy: { waktu: "asc" } },
  } },
} satisfies Prisma.PesertaSelect;

export async function dataTambahan(instrukturId: string, kode: string[], waktu: Date) {
  const peserta = await prisma.peserta.findMany({
    where: { AND: [pesertaPenelitianInstruktur(instrukturId), { kodePeserta: { in: kode } }] },
    select: dataRekap,
  });
  return new Map(peserta.map(p => [p.kodePeserta, hitungTambahan(p, waktu)]));
}

export function hitungTambahan(p: Prisma.PesertaGetPayload<{ select: typeof dataRekap }>, waktu: Date) {
  const hasil: Record<string, string | number | null> = { jenis_angkatan: p.angkatan.jenisAngkatan };
  const status = (k: keyof typeof instrumen) => p.statusTes.find(t => t.jenis === instrumen[k]);
  for (const k of ["ld", "ed", "pre", "post"] as const) {
    const t = status(k);
    if (!t) continue;
    const butir = jawabanButir(t);
    if (!butir.length || butir.some(b => b.jawaban === null)) continue;
    if (k === "ld" || k === "ed") {
      for (const i of nomor) {
        hasil[k + "_" + i] = butir.find(b => b.id_butir === k + "-" + i)?.jawaban ?? null;
      }
      hasil[kolomAngket[k]] = (butir.reduce((n, b) => n + Number(b.jawaban), 0) / butir.length).toFixed(2);
    } else {
      hasil["benar_" + k + "test"] = butir.filter(b => b.benar).length;
      for (const [slug, nama] of Object.entries(kompetensi)) {
        const subset = butir.filter(b => b.kompetensi_atau_dimensi === nama);
        if (subset.length) hasil[k + "_benar_" + slug] = subset.filter(b => b.benar).length;
      }
    }
  }

  hasil.form_pretest = status("pre")?.form ?? null;
  hasil.form_posttest = status("post")?.form ?? null;
  const awal = status("pre")?.selesaiAt;
  const akhir = status("post")?.dibukaAt ?? waktu;
  if (!awal || akhir < awal) return hasil;
  const jadwal = bacaJadwal(p.angkatan.jadwalKelas);
  const sesi = p.sesiAR.filter(s => awal <= s.mulaiAt && s.mulaiAt < akhir);
  let total = 0, aktifMs = 0, kelas = 0;
  const hitungan = new Map<string, number>();
  for (const s of sesi) {
    const detik = Math.min(s.durasiDetik, Math.floor((+akhir - +s.mulaiAt) / 1000));
    total += detik;
    if (dalamKelas(s.mulaiAt, jadwal)) kelas += detik;
    let lalu: Date | undefined;
    for (const e of s.event) {
      // Toleransi 60 detik untuk selisih jam perangkat terhadap server.
      if (+e.waktu < +s.mulaiAt - 60000) continue;
      if (lalu) aktifMs += Math.max(0, Math.min(120000, Math.min(+e.waktu, +akhir) - +lalu));
      if (e.waktu >= akhir) break;
      hitungan.set(e.tipe, (hitungan.get(e.tipe) ?? 0) + 1);
      lalu = e.waktu;
    }
  }
  for (const [tipe, nama] of Object.entries(kategori)) hasil[nama] = hitungan.get(tipe) ?? 0;
  hasil.jendela_mulai = awal.toISOString();
  hasil.jendela_akhir = akhir.toISOString();
  hasil.detik_ar_jendela = total;
  hasil.jumlah_sesi_ar_jendela = sesi.length;
  hasil.detik_ar_aktif_jendela = Math.floor(aktifMs / 1000);
  hasil.detik_ar_dalam_kelas = jadwal.length ? kelas : null;
  hasil.detik_ar_luar_kelas = jadwal.length ? total - kelas : null;
  return hasil;
}
