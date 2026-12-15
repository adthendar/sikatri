import { Prisma, type FormTes, type JenisTes } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { soalUntukPeserta, tesSatuPengiriman } from "@/lib/penilaian";

export async function siapkanInstrumenAngkatan(db: Prisma.TransactionClient, angkatanId: string) {
  const [tersimpan, tersedia] = await Promise.all([
    db.instrumenTesAngkatan.findMany({ where: { angkatanId } }),
    db.tautanTes.findMany({ where: { aktif: true } }),
  ]);

  const jenisTersimpan = new Set(tersimpan.map(({ jenis }) => jenis));
  const instrumenBaru = tersedia.filter(({ jenis }) => !jenisTersimpan.has(jenis));
  if (instrumenBaru.length === 0) return tersimpan;

  await db.instrumenTesAngkatan.createMany({
    data: instrumenBaru.map(({ jenis, judul, deskripsi, durasiMenit, url, soalJson }) => ({
      angkatanId,
      jenis,
      judul,
      deskripsi,
      durasiMenit,
      url,
      soalJson: soalJson ?? Prisma.DbNull,
    })),
    skipDuplicates: true,
  });

  return db.instrumenTesAngkatan.findMany({ where: { angkatanId } });
}

// Fase menentukan label dan waktu. ID, isi dan kunci mengikuti bank yang ditugaskan.
export async function instrumenPeserta(angkatanId: string, pesertaId: string) {
  const peserta = await prisma.peserta.findUniqueOrThrow({
    where: { id: pesertaId, angkatanId },
    select: { formPretest: true },
  });
  const daftar = await siapkanInstrumenAngkatan(prisma, angkatanId);
  type FasePeserta = (typeof daftar)[number] & { form: FormTes | null };
  return daftar.flatMap((fase): FasePeserta[] => {
    const { jenis } = fase;
    if (jenis !== "PRETEST" && jenis !== "POSTTEST") return [{ ...fase, form: null }];
    const awal = peserta.formPretest;
    const form: FormTes = jenis === "PRETEST" ? awal : awal === "A" ? "B" : "A";
    const sumber = form === "A" ? "PRETEST" : "POSTTEST";
    const bank = daftar.find(item => item.jenis === sumber);
    // Bank pasangan belum aktif: fase ini ditunda (tidak tampil) agar angket tetap dapat diisi
    // dan peserta tidak mengerjakan form yang salah.
    if (!bank) return [];
    return [{ ...fase, id: bank.id, soalJson: bank.soalJson, form }];
  });
}

export async function daftarTesUntukPeserta(angkatanId: string, pesertaId: string) {
  const instrumen = await instrumenPeserta(angkatanId, pesertaId);
  return instrumen.map(({ id, jenis, form, judul, deskripsi, durasiMenit, soalJson }) => ({
    id,
    form,
    jenis,
    judul,
    deskripsi,
    durasiMenit,
    aktif: true,
    soalJson: soalUntukPeserta(jenis, soalJson),
  }));
}

export async function simpanHasilTes(input: {
  pesertaId: string;
  jenis: JenisTes;
  instrumenId: string;
  form: FormTes | null;
  jawaban: Record<string, number>;
  nilai: { nilai: number; benar: number | null; totalSoal: number };
  waktu: Date;
}) {
  const { pesertaId, jenis, instrumenId, jawaban, nilai, waktu } = input;
  const kunci = { pesertaId, jenis };

  return prisma.$transaction(async (tx) => {
    await tx.statusTes.createMany({ data: { ...kunci, form: input.form, dibukaAt: waktu }, skipDuplicates: true });
    await tx.statusTes.updateMany({
      where: { ...kunci, ...(tesSatuPengiriman(jenis) ? { selesaiAt: null, nilai: null } : {}) },
      data: { ...nilai, form: input.form, selesaiAt: waktu, jawabanJson: jawaban, instrumenId },
    });
    return tx.statusTes.findUniqueOrThrow({ where: { pesertaId_jenis: kunci } });
  });
}
