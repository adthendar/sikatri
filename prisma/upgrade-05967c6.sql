-- Tambahan skema dari commit 05967c6 untuk database yang sudah berisi kelas.
-- Jalankan bersama supabase_rls_and_view.sql dalam satu transaksi psql.

-- CreateEnum
CREATE TYPE "JenisKontenEditor" AS ENUM ('MATERI', 'TES');

-- AlterTable
ALTER TABLE "angkatan" ADD COLUMN     "demo" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "peserta" ADD COLUMN     "persetujuan_versi" TEXT;

-- AlterTable
ALTER TABLE "status_tes" ADD COLUMN     "instrumen_id" UUID,
ADD COLUMN     "revisi_nilai" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "event_ar" ADD COLUMN     "id_lokal" UUID;

-- CreateTable
CREATE TABLE "pengajar_angkatan" (
    "angkatan_id" UUID NOT NULL,
    "instruktur_id" UUID NOT NULL,

    CONSTRAINT "pengajar_angkatan_pkey" PRIMARY KEY ("angkatan_id","instruktur_id")
);

-- CreateTable
CREATE TABLE "draf_konten" (
    "jenis" "JenisKontenEditor" NOT NULL,
    "target_id" UUID NOT NULL,
    "revisi" UUID NOT NULL,
    "isi" JSONB NOT NULL,

    CONSTRAINT "draf_konten_pkey" PRIMARY KEY ("jenis","target_id")
);

-- CreateTable
CREATE TABLE "versi_konten" (
    "jenis" "JenisKontenEditor" NOT NULL,
    "target_id" UUID NOT NULL,
    "nomor" INTEGER NOT NULL,
    "isi" JSONB NOT NULL,
    "penerbit_id" UUID,
    "diterbitkan_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "versi_konten_pkey" PRIMARY KEY ("jenis","target_id","nomor")
);

-- CreateTable
CREATE TABLE "instrumen_tes_angkatan" (
    "id" UUID NOT NULL,
    "angkatan_id" UUID NOT NULL,
    "jenis" "JenisTes" NOT NULL,
    "judul" TEXT NOT NULL,
    "deskripsi" TEXT NOT NULL,
    "durasi_menit" INTEGER NOT NULL,
    "url" TEXT NOT NULL,
    "soal_json" JSONB,
    "dibuat_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "instrumen_tes_angkatan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "persetujuan_peserta" (
    "peserta_id" UUID NOT NULL,
    "versi" TEXT NOT NULL,
    "waktu" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "persetujuan_peserta_pkey" PRIMARY KEY ("peserta_id","versi")
);

-- CreateTable
CREATE TABLE "mutasi_progres" (
    "peserta_id" UUID NOT NULL,
    "jenis" TEXT NOT NULL,
    "permintaan_id" TEXT NOT NULL,
    "dibuat_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mutasi_progres_pkey" PRIMARY KEY ("peserta_id","jenis","permintaan_id")
);

-- CreateTable
CREATE TABLE "penilaian_praktik" (
    "peserta_id" UUID NOT NULL,
    "revisi" INTEGER NOT NULL,
    "instruktur_id" UUID NOT NULL,
    "versi_rubrik" TEXT NOT NULL,
    "indikator" JSONB NOT NULL,
    "nilai" INTEGER NOT NULL,
    "catatan" TEXT NOT NULL,
    "dinilai_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "penilaian_praktik_pkey" PRIMARY KEY ("peserta_id","revisi")
);

-- CreateTable
CREATE TABLE "koreksi_nilai_tes" (
    "peserta_id" UUID NOT NULL,
    "jenis" "JenisTes" NOT NULL,
    "revisi" INTEGER NOT NULL,
    "instruktur_id" UUID NOT NULL,
    "nilai_sebelum" DOUBLE PRECISION NOT NULL,
    "nilai_sesudah" DOUBLE PRECISION NOT NULL,
    "alasan" TEXT NOT NULL,
    "dibuat_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "koreksi_nilai_tes_pkey" PRIMARY KEY ("peserta_id","jenis","revisi")
);

-- CreateIndex
CREATE INDEX "pengajar_angkatan_instruktur_id_idx" ON "pengajar_angkatan"("instruktur_id");

-- CreateIndex
CREATE UNIQUE INDEX "instrumen_tes_angkatan_angkatan_id_jenis_key" ON "instrumen_tes_angkatan"("angkatan_id", "jenis");

-- CreateIndex
CREATE INDEX "penilaian_praktik_instruktur_id_idx" ON "penilaian_praktik"("instruktur_id");

-- CreateIndex
CREATE INDEX "koreksi_nilai_tes_instruktur_id_idx" ON "koreksi_nilai_tes"("instruktur_id");

-- CreateIndex
CREATE UNIQUE INDEX "event_ar_sesi_id_id_lokal_key" ON "event_ar"("sesi_id", "id_lokal");

-- AddForeignKey
ALTER TABLE "pengajar_angkatan" ADD CONSTRAINT "pengajar_angkatan_angkatan_id_fkey" FOREIGN KEY ("angkatan_id") REFERENCES "angkatan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pengajar_angkatan" ADD CONSTRAINT "pengajar_angkatan_instruktur_id_fkey" FOREIGN KEY ("instruktur_id") REFERENCES "instruktur"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "instrumen_tes_angkatan" ADD CONSTRAINT "instrumen_tes_angkatan_angkatan_id_fkey" FOREIGN KEY ("angkatan_id") REFERENCES "angkatan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "persetujuan_peserta" ADD CONSTRAINT "persetujuan_peserta_peserta_id_fkey" FOREIGN KEY ("peserta_id") REFERENCES "peserta"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mutasi_progres" ADD CONSTRAINT "mutasi_progres_peserta_id_fkey" FOREIGN KEY ("peserta_id") REFERENCES "peserta"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penilaian_praktik" ADD CONSTRAINT "penilaian_praktik_peserta_id_fkey" FOREIGN KEY ("peserta_id") REFERENCES "peserta"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penilaian_praktik" ADD CONSTRAINT "penilaian_praktik_instruktur_id_fkey" FOREIGN KEY ("instruktur_id") REFERENCES "instruktur"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "status_tes" ADD CONSTRAINT "status_tes_instrumen_id_fkey" FOREIGN KEY ("instrumen_id") REFERENCES "instrumen_tes_angkatan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "koreksi_nilai_tes" ADD CONSTRAINT "koreksi_nilai_tes_peserta_id_jenis_fkey" FOREIGN KEY ("peserta_id", "jenis") REFERENCES "status_tes"("peserta_id", "jenis") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "koreksi_nilai_tes" ADD CONSTRAINT "koreksi_nilai_tes_instruktur_id_fkey" FOREIGN KEY ("instruktur_id") REFERENCES "instruktur"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
