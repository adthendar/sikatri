ALTER TABLE angkatan ALTER COLUMN judul_unit SET DEFAULT 'Merias Wajah Sikatri';
UPDATE angkatan SET judul_unit = 'Merias Wajah Sikatri'
WHERE judul_unit = 'Rias Wajah Sikatri (Korektif Kelainan Kulit Wajah)';

ALTER TABLE peserta ADD COLUMN form_pretest ENUM('A','B') NOT NULL DEFAULT 'A';
ALTER TABLE status_tes ADD COLUMN form ENUM('A','B') NULL;

-- Pertahankan urutan lama jika peserta pernah membuka salah satu tes.
UPDATE peserta p SET form_pretest = 'B'
WHERE p.kode_peserta REGEXP '[02468]$'
AND NOT EXISTS (
  SELECT 1 FROM status_tes t WHERE t.peserta_id = p.id AND t.jenis IN ('PRETEST','POSTTEST')
);
UPDATE status_tes SET form = IF(jenis = 'PRETEST', 'A', 'B')
WHERE jenis IN ('PRETEST','POSTTEST');
