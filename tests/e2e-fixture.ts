import bcrypt from "bcryptjs";

export const SANDI_INSTRUKTUR_UJI = "Sikatri-E2E-lokal";
export const INSTRUKTUR_UJI = [
  { id: "10820b22-de7d-42af-9d06-2d020a2b53f1", email: "pemilik-e2e@example.test", nama: "Pemilik Kelas Uji" },
  { id: "a2527998-8bf9-4c17-825d-ca4d8edf1d25", email: "pengajar-e2e@example.test", nama: "Pengajar Kelas Uji" },
] as const;
export const NAMA_PESERTA_UJI = "Nama Privat Uji Sikatri";

async function siapkanDatabase() {
  const database = new URL(process.env.DATABASE_URL ?? "");
  if (database.protocol !== "mysql:" || database.hostname !== "127.0.0.1" ||
      database.pathname !== "/sikatri_test") {
    throw new Error("Gunakan MySQL sementara di 127.0.0.1 dengan nama sikatri_test.");
  }
  const { prisma } = await import("../lib/prisma");
  try {
    if (await prisma.peserta.count() || await prisma.instruktur.count()) {
      throw new Error("Gunakan database uji baru tanpa akun peserta atau instruktur.");
    }

    const soal = (id: string, pertanyaan: string, opsi: string[]) => ({
      id, pertanyaan, opsi, kunciIndex: 0, pembahasan: "Periksa panduan teknik.", kompetensi: "Korektor",
    });
    const passwordHash = await bcrypt.hash(SANDI_INSTRUKTUR_UJI, 10);
    await prisma.$transaction(async (tx) => {
      await tx.instruktur.createMany({ data: INSTRUKTUR_UJI.map(({ id, ...data }) => ({ authUserId: id, passwordHash, ...data })) });
      const instrumen = [
        { jenis: "PRETEST", judul: "Pretest Uji", soalJson: [
          soal("warna", "Korektor untuk kemerahan?", ["Hijau", "Peach"]),
          soal("zona", "Di mana letak dark circle?", ["Bawah mata", "Tengah dahi"]),
        ] },
        { jenis: "POSTTEST", judul: "Posttest Uji", soalJson: [
          soal("aplikasi", "Bagaimana membaurkan foundation?", ["Tipis merata", "Tebal di satu titik"]),
        ] },
        { jenis: "ANGKET_LITERASI_DIGITAL", judul: "Literasi Uji", soalJson: [
          { id: "literasi", pernyataan: "Saya memahami petunjuk di layar.", dimensi: "Penggunaan" },
        ] },
        { jenis: "ANGKET_EFIKASI_DIRI", judul: "Efikasi Uji", soalJson: [
          { id: "efikasi", pernyataan: "Saya bisa memilih korektor.", dimensi: "Kepercayaan diri" },
        ] },
      ] as const;
      for (const { jenis, judul, soalJson } of instrumen) {
        const data = { judul, soalJson: [...soalJson], aktif: true, url: "" };
        await tx.tautanTes.upsert({ where: { jenis }, create: { jenis, ...data }, update: data });
      }
    });
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1]?.endsWith("e2e-fixture.ts")) {
  const aksi = process.argv[2];
  if (aksi === "seed") siapkanDatabase().catch((error) => { console.error(error); process.exitCode = 1; });
  else {
    console.error("Pilih seed.");
    process.exitCode = 1;
  }
}
