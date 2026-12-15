# Rancangan Database: Sikatri AR Lab

Dokumen ini menyimpan rancangan awal (PostgreSQL/Supabase). Database aktif adalah MySQL 8.4. Lihat [skema Prisma aktif](../../prisma/schema.prisma) dan [migrasi](../../prisma/migrations/) untuk struktur saat ini.

- **DBMS:** PostgreSQL (Supabase)
- **Akses:** hanya dari server Next.js lewat Prisma
- **File:** `schema.prisma` (skema utama) dan `supabase_tambahan.sql` (RLS, view rekap, data awal)
- **Prinsip privasi:** tidak ada tabel atau kolom untuk foto, video, atau titik wajah. Identitas peserta di data penelitian hanya `kode_peserta`.

## 1. Diagram Relasi (ERD)

```mermaid
erDiagram
    INSTRUKTUR ||--o{ ANGKATAN : mengelola
    ANGKATAN ||--o{ PESERTA : berisi
    PESERTA ||--o{ PROGRES_MATERI : membuka
    MATERI ||--o{ PROGRES_MATERI : dibuka
    PESERTA ||--o{ PROGRES_LANGKAH : menyelesaikan
    LANGKAH_PRAKTIK ||--o{ PROGRES_LANGKAH : diselesaikan
    JENIS_SIKATRI |o--o{ LANGKAH_PRAKTIK : dirujuk
    PESERTA ||--o{ STATUS_TES : membuka
    PESERTA ||--o{ SESI_AR : memakai
    SESI_AR ||--o{ EVENT_AR : mencatat
    JENIS_SIKATRI |o--o{ EVENT_AR : dipilih

    INSTRUKTUR { uuid id PK  uuid auth_user_id  text nama  text email }
    ANGKATAN { uuid id PK  text nama  text kejuruan  text lokasi  date tanggal_mulai  date tanggal_selesai  uuid instruktur_id FK }
    PESERTA { uuid id PK  uuid angkatan_id FK  text kode_peserta UK  text kode_akses_hash  text nama_panggilan  timestamp persetujuan_at  timestamp last_login_at }
    MATERI { uuid id PK  int urutan  text judul  text genially_url  bool aktif }
    JENIS_SIKATRI { uuid id PK  text slug UK  text nama  text gambar_url  enum jangkar_default  float skala_default }
    LANGKAH_PRAKTIK { uuid id PK  int urutan  text judul  text isi  text gambar_url  uuid sikatri_id FK }
    TAUTAN_TES { uuid id PK  enum jenis UK  text url  bool aktif }
    PROGRES_MATERI { uuid peserta_id PK  uuid materi_id PK  timestamp pertama_dibuka_at  int jumlah_buka }
    PROGRES_LANGKAH { uuid peserta_id PK  uuid langkah_id PK  timestamp selesai_at }
    STATUS_TES { uuid peserta_id PK  enum jenis PK  timestamp dibuka_at }
    SESI_AR { uuid id PK  uuid peserta_id FK  timestamp mulai_at  int durasi_detik  float rata_fps  int jumlah_foto  text perangkat }
    EVENT_AR { bigint id PK  uuid sesi_id FK  timestamp waktu  enum tipe  uuid sikatri_id FK  enum jangkar  json data }
```

## 2. Kamus Data Singkat

| Tabel | Isi | Diisi oleh |
|---|---|---|
| `instruktur` | Akun instruktur, terhubung ke Supabase Auth | Seed atau admin |
| `angkatan` | Satu kelas pelatihan (16 peserta) | Instruktur |
| `peserta` | Kode peserta anonim dan hash kode akses | Dibuat massal oleh instruktur |
| `materi` | Daftar materi Genially | Instruktur |
| `jenis_sikatri` | Gambar PNG sikatri dan pengaturan bawaan | Instruktur |
| `langkah_praktik` | Urutan langkah rias sikatri | Instruktur |
| `tautan_tes` | Tautan Google Form pretest, posttest, angket | Instruktur |
| `progres_materi` | Kapan dan berapa kali materi dibuka | Otomatis |
| `progres_langkah` | Langkah praktik yang dicentang | Otomatis |
| `status_tes` | Kapan peserta membuka tautan tes (bukan nilai) | Otomatis |
| `sesi_ar` | Satu kali pemakaian AR Studio | Otomatis |
| `event_ar` | Aksi di dalam sesi AR | Otomatis |

View `rekap_peserta` menggabungkan semua data di atas menjadi satu baris per peserta untuk dashboard dan ekspor CSV.

## 3. Hubungan dengan Variabel Tesis

| Variabel | Sumber data utama | Peran data aplikasi |
|---|---|---|
| X1 Literasi digital | Angket (Google Form) | Tidak ada |
| X2 Pemanfaatan media hybrid | Angket atau penilaian sesuai definisi operasional di Bab 3 | **Data pendukung:** jumlah sesi AR, durasi, variasi sikatri, materi dibuka |
| Moderator efikasi diri | Angket skala 1 sampai 5 | Tidak ada |
| Y Prestasi kompetensi | Rubrik praktik oleh ahli dan tes | Tidak ada |

Catatan: data log aplikasi sebaiknya dipakai sebagai data pendukung atau triangulasi. Jika ingin dipakai sebagai indikator X2, definisikan dulu indikatornya di Bab 3 dan konsultasikan ke pembimbing.

Agar data aplikasi bisa dicocokkan dengan Google Form, tambahkan isian **Kode peserta** di setiap form.

## 4. Keamanan

1. RLS aktif di semua tabel tanpa policy. Kunci `anon` Supabase tidak bisa membaca data.
2. Prisma terhubung dengan role server dan hanya dipakai di Route Handler atau Server Action.
3. Kode akses disimpan sebagai hash bcrypt, tidak pernah dalam bentuk asli.
4. Setelah penelitian selesai, data log bisa dihapus per angkatan (FR-96). Simpan dulu CSV rekap sebagai arsip penelitian.

## 5. Contoh Query

```sql
-- Rekap satu angkatan
select * from rekap_peserta where angkatan = '[NAMA ANGKATAN]' order by kode_peserta;

-- Sikatri yang paling sering dicoba
select js.nama, count(*) as jumlah
from event_ar e join jenis_sikatri js on js.id = e.sikatri_id
where e.tipe = 'GANTI_SIKATRI'
group by js.nama order by jumlah desc;
```
