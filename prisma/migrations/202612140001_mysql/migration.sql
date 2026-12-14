-- CreateTable
CREATE TABLE `instruktur` (
    `id` CHAR(36) NOT NULL,
    `auth_user_id` CHAR(36) NOT NULL,
    `password_hash` VARCHAR(191) NULL,
    `nama` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `instruktur_auth_user_id_key`(`auth_user_id`),
    UNIQUE INDEX `instruktur_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `angkatan` (
    `jenis_angkatan` ENUM('PENELITIAN', 'UJI_COBA', 'DEMO') NOT NULL DEFAULT 'PENELITIAN',
    `jadwal_kelas` JSON NULL,
    `id` CHAR(36) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,
    `kejuruan` VARCHAR(191) NOT NULL DEFAULT 'Tata Kecantikan',
    `lokasi` VARCHAR(191) NOT NULL DEFAULT 'UPT BLK Jember',
    `kode_unit` VARCHAR(191) NOT NULL DEFAULT 'S.96KEC01.081.2',
    `judul_unit` VARCHAR(191) NOT NULL DEFAULT 'Rias Wajah Sikatri (Korektif Kelainan Kulit Wajah)',
    `tanggal_mulai` DATE NULL,
    `tanggal_selesai` DATE NULL,
    `instruktur_id` CHAR(36) NOT NULL,
    `demo` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pengajar_angkatan` (
    `angkatan_id` CHAR(36) NOT NULL,
    `instruktur_id` CHAR(36) NOT NULL,

    INDEX `pengajar_angkatan_instruktur_id_idx`(`instruktur_id`),
    PRIMARY KEY (`angkatan_id`, `instruktur_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `peserta` (
    `id` CHAR(36) NOT NULL,
    `angkatan_id` CHAR(36) NOT NULL,
    `kode_peserta` VARCHAR(191) NOT NULL,
    `kode_akses_hash` VARCHAR(191) NOT NULL,
    `nama_panggilan` VARCHAR(191) NULL,
    `persetujuan_at` DATETIME(3) NULL,
    `persetujuan_versi` VARCHAR(191) NULL,
    `last_login_at` DATETIME(3) NULL,
    `gagal_login` INTEGER NOT NULL DEFAULT 0,
    `terkunci_sampai` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `peserta_kode_peserta_key`(`kode_peserta`),
    INDEX `peserta_angkatan_id_idx`(`angkatan_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `materi` (
    `id` CHAR(36) NOT NULL,
    `urutan` INTEGER NOT NULL,
    `judul` TEXT NOT NULL,
    `ringkasan` VARCHAR(2000) NOT NULL DEFAULT '',
    `estimasi_menit` INTEGER NOT NULL DEFAULT 15,
    `genially_url` VARCHAR(2000) NOT NULL DEFAULT '',
    `konten_json` JSON NULL,
    `aktif` BOOLEAN NOT NULL DEFAULT true,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `jenis_sikatri` (
    `id` CHAR(36) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,
    `gambar_url` TEXT NOT NULL,
    `jangkar_default` ENUM('DAHI', 'PELIPIS_KIRI', 'PELIPIS_KANAN', 'PIPI_KIRI', 'PIPI_KANAN', 'HIDUNG', 'DAGU') NOT NULL DEFAULT 'PIPI_KIRI',
    `skala_default` DOUBLE NOT NULL DEFAULT 0.25,
    `urutan` INTEGER NOT NULL DEFAULT 0,
    `aktif` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `jenis_sikatri_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `langkah_praktik` (
    `id` CHAR(36) NOT NULL,
    `urutan` INTEGER NOT NULL,
    `judul` TEXT NOT NULL,
    `isi` TEXT NOT NULL,
    `estimasi_menit` INTEGER NOT NULL DEFAULT 10,
    `alat_bahan` JSON NOT NULL,
    `kriteria_k3` VARCHAR(2000) NOT NULL DEFAULT '',
    `gambar_url` TEXT NULL,
    `sikatri_id` CHAR(36) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tautan_tes` (
    `id` CHAR(36) NOT NULL,
    `jenis` ENUM('PRETEST', 'POSTTEST', 'ANGKET_LITERASI_DIGITAL', 'ANGKET_EFIKASI_DIRI') NOT NULL,
    `judul` VARCHAR(2000) NOT NULL DEFAULT '',
    `deskripsi` VARCHAR(2000) NOT NULL DEFAULT '',
    `durasi_menit` INTEGER NOT NULL DEFAULT 20,
    `url` VARCHAR(2000) NOT NULL DEFAULT '',
    `soal_json` JSON NULL,
    `aktif` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `tautan_tes_jenis_key`(`jenis`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `draf_konten` (
    `jenis` ENUM('MATERI', 'TES') NOT NULL,
    `target_id` CHAR(36) NOT NULL,
    `revisi` CHAR(36) NOT NULL,
    `isi` JSON NOT NULL,

    PRIMARY KEY (`jenis`, `target_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `versi_konten` (
    `jenis` ENUM('MATERI', 'TES') NOT NULL,
    `target_id` CHAR(36) NOT NULL,
    `nomor` INTEGER NOT NULL,
    `isi` JSON NOT NULL,
    `penerbit_id` CHAR(36) NULL,
    `diterbitkan_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`jenis`, `target_id`, `nomor`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `instrumen_tes_angkatan` (
    `id` CHAR(36) NOT NULL,
    `angkatan_id` CHAR(36) NOT NULL,
    `jenis` ENUM('PRETEST', 'POSTTEST', 'ANGKET_LITERASI_DIGITAL', 'ANGKET_EFIKASI_DIRI') NOT NULL,
    `judul` TEXT NOT NULL,
    `deskripsi` TEXT NOT NULL,
    `durasi_menit` INTEGER NOT NULL,
    `url` TEXT NOT NULL,
    `soal_json` JSON NULL,
    `dibuat_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `instrumen_tes_angkatan_angkatan_id_jenis_key`(`angkatan_id`, `jenis`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `persetujuan_peserta` (
    `peserta_id` CHAR(36) NOT NULL,
    `versi` VARCHAR(191) NOT NULL,
    `waktu` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`peserta_id`, `versi`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `mutasi_progres` (
    `peserta_id` CHAR(36) NOT NULL,
    `jenis` VARCHAR(191) NOT NULL,
    `permintaan_id` VARCHAR(191) NOT NULL,
    `dibuat_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`peserta_id`, `jenis`, `permintaan_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `progres_materi` (
    `peserta_id` CHAR(36) NOT NULL,
    `materi_id` CHAR(36) NOT NULL,
    `pertama_dibuka_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `terakhir_dibuka_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `jumlah_buka` INTEGER NOT NULL DEFAULT 1,
    `skor_kuis` INTEGER NULL,
    `selesai` BOOLEAN NOT NULL DEFAULT false,

    PRIMARY KEY (`peserta_id`, `materi_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `progres_langkah` (
    `peserta_id` CHAR(36) NOT NULL,
    `langkah_id` CHAR(36) NOT NULL,
    `selesai_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `catatan` TEXT NULL,
    `foto_id_lokal` VARCHAR(191) NULL,

    PRIMARY KEY (`peserta_id`, `langkah_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `penilaian_praktik` (
    `peserta_id` CHAR(36) NOT NULL,
    `revisi` INTEGER NOT NULL,
    `instruktur_id` CHAR(36) NOT NULL,
    `versi_rubrik` VARCHAR(191) NOT NULL,
    `indikator` JSON NOT NULL,
    `nilai` INTEGER NOT NULL,
    `catatan` TEXT NOT NULL,
    `dinilai_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `penilaian_praktik_instruktur_id_idx`(`instruktur_id`),
    PRIMARY KEY (`peserta_id`, `revisi`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `status_tes` (
    `peserta_id` CHAR(36) NOT NULL,
    `jenis` ENUM('PRETEST', 'POSTTEST', 'ANGKET_LITERASI_DIGITAL', 'ANGKET_EFIKASI_DIRI') NOT NULL,
    `dibuka_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `selesai_at` DATETIME(3) NULL,
    `nilai` DOUBLE NULL,
    `benar` INTEGER NULL,
    `total_soal` INTEGER NULL,
    `jawaban_json` JSON NULL,
    `instrumen_id` CHAR(36) NULL,
    `revisi_nilai` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`peserta_id`, `jenis`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `koreksi_nilai_tes` (
    `peserta_id` CHAR(36) NOT NULL,
    `jenis` ENUM('PRETEST', 'POSTTEST', 'ANGKET_LITERASI_DIGITAL', 'ANGKET_EFIKASI_DIRI') NOT NULL,
    `revisi` INTEGER NOT NULL,
    `instruktur_id` CHAR(36) NOT NULL,
    `nilai_sebelum` DOUBLE NOT NULL,
    `nilai_sesudah` DOUBLE NOT NULL,
    `alasan` TEXT NOT NULL,
    `dibuat_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `koreksi_nilai_tes_instruktur_id_idx`(`instruktur_id`),
    PRIMARY KEY (`peserta_id`, `jenis`, `revisi`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sesi_ar` (
    `id` CHAR(36) NOT NULL,
    `peserta_id` CHAR(36) NOT NULL,
    `mulai_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `selesai_at` DATETIME(3) NULL,
    `durasi_detik` INTEGER NOT NULL DEFAULT 0,
    `rata_fps` DOUBLE NULL,
    `jumlah_foto` INTEGER NOT NULL DEFAULT 0,
    `perangkat` TEXT NULL,

    INDEX `sesi_ar_peserta_id_idx`(`peserta_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `event_ar` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `id_lokal` CHAR(36) NULL,
    `sesi_id` CHAR(36) NOT NULL,
    `waktu` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `tipe` ENUM('TAMBAH_TITIK_MANUAL', 'GESER_TITIK', 'HAPUS_TITIK', 'SCAN_ULANG', 'MULAI', 'GANTI_SIKATRI', 'GANTI_JANGKAR', 'ATUR_SLIDER', 'AMBIL_FOTO', 'WAJAH_HILANG', 'SELESAI') NOT NULL,
    `sikatri_id` CHAR(36) NULL,
    `jangkar` ENUM('DAHI', 'PELIPIS_KIRI', 'PELIPIS_KANAN', 'PIPI_KIRI', 'PIPI_KANAN', 'HIDUNG', 'DAGU') NULL,
    `data` JSON NULL,

    INDEX `event_ar_sesi_id_idx`(`sesi_id`),
    UNIQUE INDEX `event_ar_sesi_id_id_lokal_key`(`sesi_id`, `id_lokal`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `angkatan` ADD CONSTRAINT `angkatan_instruktur_id_fkey` FOREIGN KEY (`instruktur_id`) REFERENCES `instruktur`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pengajar_angkatan` ADD CONSTRAINT `pengajar_angkatan_angkatan_id_fkey` FOREIGN KEY (`angkatan_id`) REFERENCES `angkatan`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pengajar_angkatan` ADD CONSTRAINT `pengajar_angkatan_instruktur_id_fkey` FOREIGN KEY (`instruktur_id`) REFERENCES `instruktur`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `peserta` ADD CONSTRAINT `peserta_angkatan_id_fkey` FOREIGN KEY (`angkatan_id`) REFERENCES `angkatan`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `langkah_praktik` ADD CONSTRAINT `langkah_praktik_sikatri_id_fkey` FOREIGN KEY (`sikatri_id`) REFERENCES `jenis_sikatri`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `instrumen_tes_angkatan` ADD CONSTRAINT `instrumen_tes_angkatan_angkatan_id_fkey` FOREIGN KEY (`angkatan_id`) REFERENCES `angkatan`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `persetujuan_peserta` ADD CONSTRAINT `persetujuan_peserta_peserta_id_fkey` FOREIGN KEY (`peserta_id`) REFERENCES `peserta`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `mutasi_progres` ADD CONSTRAINT `mutasi_progres_peserta_id_fkey` FOREIGN KEY (`peserta_id`) REFERENCES `peserta`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `progres_materi` ADD CONSTRAINT `progres_materi_peserta_id_fkey` FOREIGN KEY (`peserta_id`) REFERENCES `peserta`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `progres_materi` ADD CONSTRAINT `progres_materi_materi_id_fkey` FOREIGN KEY (`materi_id`) REFERENCES `materi`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `progres_langkah` ADD CONSTRAINT `progres_langkah_peserta_id_fkey` FOREIGN KEY (`peserta_id`) REFERENCES `peserta`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `progres_langkah` ADD CONSTRAINT `progres_langkah_langkah_id_fkey` FOREIGN KEY (`langkah_id`) REFERENCES `langkah_praktik`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `penilaian_praktik` ADD CONSTRAINT `penilaian_praktik_peserta_id_fkey` FOREIGN KEY (`peserta_id`) REFERENCES `peserta`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `penilaian_praktik` ADD CONSTRAINT `penilaian_praktik_instruktur_id_fkey` FOREIGN KEY (`instruktur_id`) REFERENCES `instruktur`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `status_tes` ADD CONSTRAINT `status_tes_peserta_id_fkey` FOREIGN KEY (`peserta_id`) REFERENCES `peserta`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `status_tes` ADD CONSTRAINT `status_tes_instrumen_id_fkey` FOREIGN KEY (`instrumen_id`) REFERENCES `instrumen_tes_angkatan`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `koreksi_nilai_tes` ADD CONSTRAINT `koreksi_nilai_tes_peserta_id_jenis_fkey` FOREIGN KEY (`peserta_id`, `jenis`) REFERENCES `status_tes`(`peserta_id`, `jenis`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `koreksi_nilai_tes` ADD CONSTRAINT `koreksi_nilai_tes_instruktur_id_fkey` FOREIGN KEY (`instruktur_id`) REFERENCES `instruktur`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sesi_ar` ADD CONSTRAINT `sesi_ar_peserta_id_fkey` FOREIGN KEY (`peserta_id`) REFERENCES `peserta`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `event_ar` ADD CONSTRAINT `event_ar_sesi_id_fkey` FOREIGN KEY (`sesi_id`) REFERENCES `sesi_ar`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `event_ar` ADD CONSTRAINT `event_ar_sikatri_id_fkey` FOREIGN KEY (`sikatri_id`) REFERENCES `jenis_sikatri`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

CREATE OR REPLACE VIEW rekap_peserta as
select
  p.kode_peserta,
  a.nama                                         as angkatan,
  (select count(*) from progres_materi pm where pm.peserta_id = p.id)             as materi_dibuka,
  (select count(*) from materi m where m.aktif)                                    as total_materi,
  (select coalesce(sum(pm.jumlah_buka),0) from progres_materi pm where pm.peserta_id = p.id) as total_buka_materi,
  (select count(*) from sesi_ar s where s.peserta_id = p.id)                       as jumlah_sesi_ar,
  (select coalesce(sum(s.durasi_detik),0) from sesi_ar s where s.peserta_id = p.id) as total_detik_ar,
  (select coalesce(sum(s.jumlah_foto),0) from sesi_ar s where s.peserta_id = p.id)  as total_foto_ar,
  (select count(distinct e.sikatri_id) from event_ar e join sesi_ar s on s.id = e.sesi_id
     where s.peserta_id = p.id and e.sikatri_id is not null)                       as variasi_sikatri_dicoba,
  (select count(*) from progres_langkah pl where pl.peserta_id = p.id)             as langkah_selesai,
  (select count(*) from langkah_praktik)                                            as total_langkah,
  exists (select 1 from status_tes t where t.peserta_id = p.id and t.jenis = 'PRETEST')  as pretest_dibuka,
  exists (select 1 from status_tes t where t.peserta_id = p.id and t.jenis = 'POSTTEST') as posttest_dibuka,
  p.last_login_at,
  (select t.nilai from status_tes t where t.peserta_id = p.id and t.jenis = 'PRETEST')  as nilai_pretest,
  (select t.nilai from status_tes t where t.peserta_id = p.id and t.jenis = 'POSTTEST') as nilai_posttest,
  (select t.nilai from status_tes t where t.peserta_id = p.id and t.jenis = 'ANGKET_LITERASI_DIGITAL') as skor_literasi_digital,
  (select t.nilai from status_tes t where t.peserta_id = p.id and t.jenis = 'ANGKET_EFIKASI_DIRI') as skor_efikasi_diri,
  (select round(avg(pm.skor_kuis), 1) from progres_materi pm where pm.peserta_id = p.id and pm.skor_kuis is not null) as rata_kuis_materi,
  praktik.nilai as nilai_praktik,
  praktik.versi_rubrik as versi_rubrik_praktik,
  praktik.dinilai_at as praktik_dinilai_at
from peserta p
join angkatan a on a.id = p.angkatan_id
left join lateral (
  select pp.nilai, pp.versi_rubrik, pp.dinilai_at
  from penilaian_praktik pp where pp.peserta_id = p.id
  order by pp.revisi desc limit 1
) praktik on true;

