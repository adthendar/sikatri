-- Sikatri AR Lab: SQL tambahan untuk Supabase
-- Jalankan SETELAH `npx prisma migrate deploy` membuat semua tabel.
-- Isi file ini: (1) mengunci tabel dari akses publik, (2) view rekap untuk dashboard dan ekspor tesis, (3) data awal.

-- ============================================================
-- 1. Kunci semua tabel dengan Row Level Security
-- ============================================================
-- Aplikasi mengakses database hanya dari server Next.js (Prisma, role postgres),
-- yang tidak terkena RLS. Dengan RLS aktif dan TANPA policy,
-- kunci "anon" dan "authenticated" Supabase tidak bisa membaca atau mengubah data apa pun.

alter table instruktur      enable row level security;
alter table angkatan        enable row level security;
alter table peserta         enable row level security;
alter table materi          enable row level security;
alter table jenis_sikatri   enable row level security;
alter table langkah_praktik enable row level security;
alter table tautan_tes      enable row level security;
alter table progres_materi  enable row level security;
alter table progres_langkah enable row level security;
alter table status_tes      enable row level security;
alter table sesi_ar         enable row level security;
alter table event_ar        enable row level security;

-- ============================================================
-- 2. View rekap pemakaian per peserta (dashboard instruktur dan ekspor CSV)
-- ============================================================
create or replace view rekap_peserta as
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
  p.last_login_at
from peserta p
join angkatan a on a.id = p.angkatan_id;

-- View tidak boleh terbaca lewat API publik Supabase
revoke all on rekap_peserta from anon, authenticated;

-- ============================================================
-- 3. Data awal (contoh). Ganti semua nilai bertanda [ ] sebelum dipakai.
-- ============================================================
insert into tautan_tes (id, jenis, url) values
  (gen_random_uuid(), 'PRETEST',                 'https://forms.gle/[PRETEST]'),
  (gen_random_uuid(), 'POSTTEST',                'https://forms.gle/[POSTTEST]'),
  (gen_random_uuid(), 'ANGKET_LITERASI_DIGITAL', 'https://forms.gle/[ANGKET_LITERASI]'),
  (gen_random_uuid(), 'ANGKET_EFIKASI_DIRI',     'https://forms.gle/[ANGKET_EFIKASI]');

insert into jenis_sikatri (id, slug, nama, gambar_url, jangkar_default, skala_default, urutan) values
  (gen_random_uuid(), 'sayat-pendek',  'Sayat pendek',  '/sikatri/sayat-pendek.png',  'PIPI_KIRI', 0.25, 1),
  (gen_random_uuid(), 'sayat-panjang', 'Sayat panjang', '/sikatri/sayat-panjang.png', 'PIPI_KANAN', 0.40, 2),
  (gen_random_uuid(), 'jahitan',       'Jahitan',       '/sikatri/jahitan.png',       'DAHI',      0.30, 3),
  (gen_random_uuid(), 'luka-bakar',    'Luka bakar',    '/sikatri/luka-bakar.png',    'PIPI_KIRI', 0.30, 4);

insert into materi (id, urutan, judul, genially_url) values
  (gen_random_uuid(), 1, '[JUDUL MATERI 1]', 'https://view.genially.com/[ID1]'),
  (gen_random_uuid(), 2, '[JUDUL MATERI 2]', 'https://view.genially.com/[ID2]'),
  (gen_random_uuid(), 3, '[JUDUL MATERI 3]', 'https://view.genially.com/[ID3]');
