import { z } from "zod";

const teks = (maks: number) => z.string().trim().min(1, "Wajib diisi.").max(maks);
const teksOpsional = (maks: number) => z.string().trim().max(maks);
const daftarTeks = (maks: number) => z.preprocess(
  (isi) => Array.isArray(isi) ? isi.filter((baris) => typeof baris !== "string" || baris.trim()) : isi,
  z.array(teks(maks)).max(30),
);
const jalurGambar = /^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\.(?:png|jpe?g|webp|avif)$/i;

export function urlContohDiizinkan(url: string) {
  if (url.startsWith("/materi/")) return jalurGambar.test(url.slice("/materi/".length));
  try {
    const aset = new URL(url);
    const storage = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
    const awalan = "/storage/v1/object/public/sikatri/";
    return aset.protocol === "https:" && aset.origin === storage.origin &&
      !aset.username && !aset.password && !aset.search && !aset.hash &&
      aset.pathname.startsWith(awalan) && jalurGambar.test(aset.pathname.slice(awalan.length));
  } catch {
    return false;
  }
}

const tipeSoal = z.object({
  id: z.string().trim().regex(/^[a-zA-Z0-9_-]{1,80}$/, "Kode soal tidak valid."),
  opsi: z.array(teks(500)).min(2, "Isi minimal dua pilihan jawaban.").max(8),
  kunciIndex: z.number().int().nonnegative(),
  pembahasan: teksOpsional(2000),
});

function cekPilihan(soal: z.infer<typeof tipeSoal>, ctx: z.RefinementCtx) {
  if (soal.kunciIndex >= soal.opsi.length) {
    ctx.addIssue({ code: "custom", path: ["kunciIndex"], message: "Pilih satu kunci dari daftar jawaban." });
  }
  if (new Set(soal.opsi.map((opsi) => opsi.toLowerCase())).size !== soal.opsi.length) {
    ctx.addIssue({ code: "custom", path: ["opsi"], message: "Setiap pilihan harus berbeda." });
  }
}

function kodeUnik(soal: { id: string }[], ctx: z.RefinementCtx) {
  const kode = new Set<string>();
  soal.forEach(({ id }, indeks) => {
    if (kode.has(id)) ctx.addIssue({ code: "custom", path: [indeks, "id"], message: "Kode soal sudah dipakai." });
    kode.add(id);
  });
}

const kuis = tipeSoal.extend({ tanya: teks(1000) }).superRefine(cekPilihan);
const pertanyaanTes = tipeSoal.extend({
  pertanyaan: teks(1000), kompetensi: teks(200),
}).superRefine(cekPilihan);
const pernyataan = z.object({
  id: tipeSoal.shape.id, pernyataan: teks(1000), dimensi: teks(200),
});

export const materiEditorSchema = z.object({
  judul: teks(200),
  ringkasan: teksOpsional(1000),
  estimasiMenit: z.number().int().min(1).max(180),
  aktif: z.boolean(),
  kontenJson: z.object({
    subjudul: teksOpsional(1000),
    tujuanPembelajaran: daftarTeks(300),
    bagian: z.array(z.object({
      judul: teks(200),
      uraian: teks(6000),
      poinPenting: daftarTeks(500),
      anatomiTarget: teksOpsional(500),
      alatBahan: daftarTeks(200),
      tipsKlinis: teksOpsional(1500),
      sikatriSlug: z.string().trim().regex(/^[a-z0-9-]{1,64}$/).optional(),
      contohGambar: z.object({
        url: z.string().trim().max(500).refine(urlContohDiizinkan, "Pilih gambar materi atau gambar dari Storage Sikatri."),
        alt: teks(200),
      }).optional(),
    })).min(1, "Isi minimal satu bagian materi.").max(30),
    kuisCepat: z.array(kuis).max(40).superRefine(kodeUnik),
  }),
});

const dataTes = z.object({
  judul: teks(200),
  deskripsi: teksOpsional(1000),
  durasiMenit: z.number().int().min(1).max(180),
  aktif: z.boolean(),
});

export const tesPilihanSchema = dataTes.extend({
  soalJson: z.array(pertanyaanTes).min(1, "Isi minimal satu soal.").max(150).superRefine(kodeUnik),
});

export const angketSchema = dataTes.extend({
  soalJson: z.array(pernyataan).min(1, "Isi minimal satu pernyataan.").max(150).superRefine(kodeUnik),
});

export type MateriEditor = z.infer<typeof materiEditorSchema>;
export type TesPilihanEditor = z.infer<typeof tesPilihanSchema>;
export type AngketEditor = z.infer<typeof angketSchema>;
