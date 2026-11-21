-- Sikatri AR Lab: RLS dan View Rekap untuk Supabase
-- Jalankan setelah `prisma db push` atau `prisma migrate deploy`.

-- ============================================================
-- 1. Kunci semua tabel dengan Row Level Security (tanpa policy publik)
-- ============================================================
alter table instruktur      enable row level security;
alter table angkatan        enable row level security;
alter table pengajar_angkatan enable row level security;
revoke all on pengajar_angkatan from public, anon, authenticated;
alter table peserta         enable row level security;
alter table persetujuan_peserta enable row level security;
revoke all on persetujuan_peserta from public, anon, authenticated;
alter table materi          enable row level security;
alter table jenis_sikatri   enable row level security;
alter table langkah_praktik enable row level security;
alter table tautan_tes      enable row level security;
alter table instrumen_tes_angkatan enable row level security;
revoke all on instrumen_tes_angkatan from public, anon, authenticated;
alter table draf_konten enable row level security;
alter table versi_konten enable row level security;
revoke all on draf_konten, versi_konten from public, anon, authenticated;
alter table mutasi_progres enable row level security;
revoke all on mutasi_progres from public, anon, authenticated;
alter table progres_materi  enable row level security;
alter table progres_langkah enable row level security;
alter table penilaian_praktik enable row level security;
revoke all on penilaian_praktik from public, anon, authenticated;
alter table status_tes      enable row level security;
alter table koreksi_nilai_tes enable row level security;
revoke all on koreksi_nilai_tes from public, anon, authenticated;
alter table sesi_ar         enable row level security;
alter table event_ar        enable row level security;

-- ============================================================
-- 2. View rekap pemakaian & capaian belajar per peserta
--    (dashboard instruktur dan ekspor CSV)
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
  p.last_login_at,
  (select t.nilai from status_tes t where t.peserta_id = p.id and t.jenis = 'PRETEST')  as nilai_pretest,
  (select t.nilai from status_tes t where t.peserta_id = p.id and t.jenis = 'POSTTEST') as nilai_posttest,
  (select t.nilai from status_tes t where t.peserta_id = p.id and t.jenis = 'ANGKET_LITERASI_DIGITAL') as skor_literasi_digital,
  (select t.nilai from status_tes t where t.peserta_id = p.id and t.jenis = 'ANGKET_EFIKASI_DIRI') as skor_efikasi_diri,
  (select round(avg(pm.skor_kuis)::numeric, 1) from progres_materi pm where pm.peserta_id = p.id and pm.skor_kuis is not null) as rata_kuis_materi,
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

-- View tidak boleh terbaca lewat API publik Supabase
revoke all on rekap_peserta from public, anon, authenticated;
