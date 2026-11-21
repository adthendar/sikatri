\set ON_ERROR_STOP on

CREATE TEMP TABLE angkatan (id uuid PRIMARY KEY, nama text NOT NULL, demo boolean NOT NULL);
CREATE TEMP TABLE peserta (
  angkatan_id uuid REFERENCES angkatan(id),
  kode_peserta text UNIQUE NOT NULL
);

INSERT INTO angkatan VALUES
  ('00000000-0000-0000-0000-000000000001', 'Rias Wajah Angkatan 1 Tahun 2027', false),
  ('00000000-0000-0000-0000-000000000002', 'Rias Wajah Angkatan 1 Tahun 2027', false),
  ('00000000-0000-0000-0000-000000000003', 'Kelas penelitian', false),
  ('00000000-0000-0000-0000-000000000004', 'Demo Sikatri', true),
  ('00000000-0000-0000-0000-000000000005', 'Angkatan yang diubah namanya', false);

INSERT INTO peserta
SELECT '00000000-0000-0000-0000-000000000001'::uuid, 'JBR-TK-' || lpad(n::text, 2, '0')
FROM generate_series(1, 16) AS n;
INSERT INTO peserta VALUES
  ('00000000-0000-0000-0000-000000000001', 'DEMO-01'),
  ('00000000-0000-0000-0000-000000000002', 'ASLI-01'),
  ('00000000-0000-0000-0000-000000000003', 'JBR-TK-17');

\set QUIET on
\ir ../prisma/audit-demo-warisan.sql

UPDATE peserta SET angkatan_id = '00000000-0000-0000-0000-000000000005'
WHERE kode_peserta = 'DEMO-01';
INSERT INTO peserta VALUES ('00000000-0000-0000-0000-000000000005', 'ASLI-02');

\ir ../prisma/audit-demo-warisan.sql

SELECT count(*) AS angkatan_demo FROM angkatan WHERE demo;
SELECT count(*) AS peserta_tetap FROM peserta;
