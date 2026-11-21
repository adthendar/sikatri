BEGIN TRANSACTION READ ONLY;

WITH kode_seed AS (
  SELECT 'JBR-TK-' || lpad(n::text, 2, '0') AS kode_peserta
  FROM generate_series(1, 16) AS n
  UNION ALL
  SELECT 'DEMO-01'
),
kandidat AS (
  SELECT
    a.id AS angkatan_id,
    a.nama AS nama_angkatan,
    a.demo,
    count(p.kode_peserta) AS jumlah_peserta,
    count(k.kode_peserta) AS jumlah_kode_seed
  FROM angkatan a
  LEFT JOIN peserta p ON p.angkatan_id = a.id
  LEFT JOIN kode_seed k ON k.kode_peserta = p.kode_peserta
  GROUP BY a.id, a.nama, a.demo
)
SELECT
  angkatan_id,
  nama_angkatan,
  jumlah_peserta,
  jumlah_kode_seed,
  CASE
    WHEN demo THEN 'DEMO_TERCATAT'
    WHEN jumlah_kode_seed = 17 AND jumlah_peserta = 17 THEN 'POLA_SEED_LENGKAP'
    WHEN jumlah_kode_seed < jumlah_peserta AND jumlah_kode_seed > 0 THEN 'POLA_SEED_DAN_KODE_LAIN'
    WHEN jumlah_kode_seed > 0 THEN 'POLA_SEED_SEBAGIAN'
    ELSE 'NAMA_SEED_SAMA'
  END AS status_tinjau
FROM kandidat
WHERE demo OR jumlah_kode_seed > 0 OR nama_angkatan IN (
  'Rias Wajah Angkatan 1 Tahun 2027',
  'Demo Sikatri'
)
ORDER BY status_tinjau, nama_angkatan, angkatan_id;

COMMIT;
