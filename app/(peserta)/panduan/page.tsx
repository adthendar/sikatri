import React from "react";
import {
  Sun,
  Glasses,
  Smartphone,
  ScanFace,
  Layers,
  Camera,
  Download,
  Check,
} from "lucide-react";
import { Header } from "@/components/ui/Header";
import { InformasiPenelitian } from "@/components/ui/InformasiPenelitian";
import { Card } from "@/components/ui/Card";

const TAHAPAN_AR = [
  {
    nomor: "1/8",
    judul: "Tahap 0: Kelainan Kulit Awal",
    ket: "Mengamati kondisi kulit awal: jerawat kemerahan, bekas jerawat, flek, dark circle, dan smile line.",
  },
  {
    nomor: "2/8",
    judul: "Tahap 1: Aplikasi Primer",
    ket: "Menghaluskan tampilan pori dan tekstur bekas jerawat sebelum koreksi warna. Kelainan kulit masih terlihat.",
  },
  {
    nomor: "3/8",
    judul: "Tahap 2: Concealer Korektor",
    ket: "Korektor hijau untuk menetralkan kemerahan jerawat dan korektor oranye/peach untuk area gelap (dark circle, flek, smile line). Kamu juga dapat mengaktifkan Mode Tap Jerawat untuk menandai titik jerawat langsung di wajah.",
  },
  {
    nomor: "4/8",
    judul: "Tahap 3: Foundation Merata",
    ket: "Meratakan warna kulit dengan pilihan shade (Ivory, Natural, Sawo Matang) tanpa menggeser korektor.",
  },
  {
    nomor: "5/8",
    judul: "Tahap 4: Shading / Kontur",
    ket: "Membentuk dimensi wajah pada pinggir dahi, sisi batang hidung, cekungan tulang pipi, dan garis rahang.",
  },
  {
    nomor: "6/8",
    judul: "Tahap 5: Highlight",
    ket: "Memberi cahaya pada tengah dahi, tulang hidung, dan area bawah mata.",
  },
  {
    nomor: "7/8",
    judul: "Tahap 6: Penguncian Bedak Matte",
    ket: "Mengunci riasan dengan lapisan bedak tipis agar tahan lama dan tampak alami.",
  },
  {
    nomor: "8/8",
    judul: "Tahap 7: Evaluasi Sebelum vs Sesudah",
    ket: "Membandingkan tampilan wajah sebelum dan sesudah koreksi dengan mode split-screen.",
  },
] as const;

export default function PanduanPage() {
  return (
    <>
      <Header title="Panduan" showBack backHref="/beranda" showMenu={false} />

      <main className="mx-auto max-w-md md:max-w-4xl px-4 md:px-6 pt-4 pb-10 space-y-5 animate-fade-up">
        <div className="border-b border-garis pb-4">
          <p className="text-xs font-bold uppercase tracking-wider text-utama">
            Panduan Peserta · Filter AR 8 Tahap
          </p>
          <h1 className="mt-1 font-judul text-2xl sm:text-3xl font-bold text-teks">
            Cara Memakai Sikatri AR Lab
          </h1>
          <p className="mt-1 text-sm text-teks-redup">
            Ikuti panduan berikut untuk mempraktikkan simulasi Rias Wajah
            Sikatri (korektif kelainan kulit wajah) di HP atau
            laptop.
          </p>
        </div>

        <Card padding="lg" className="space-y-3">
          <h2 className="font-judul text-lg font-bold text-teks">Urutan belajar</h2>
          <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-teks-redup">
            <li>Di <strong className="text-teks">Masuk</strong>, isi kode peserta dan kode akses dari instruktur. Baca persetujuan sebelum melanjutkan.</li>
            <li>Buka <strong className="text-teks">Tes</strong>, lalu selesaikan angket literasi digital, angket efikasi diri, dan pretest. Materi, Studio AR, dan praktik terkunci sampai ketiganya selesai.</li>
            <li>Buka <strong className="text-teks">Materi</strong>. Pelajari bab sesuai urutan dan jawab kuis singkat.</li>
            <li>Ketuk <strong className="text-teks">Coba Tahap di AR</strong> dari panduan tahap, lalu pilih <strong className="text-teks">Buka Kamera</strong>.</li>
            <li>Buka <strong className="text-teks">Praktik</strong>, ikuti tugas pada model, lalu centang langkah yang sudah dilakukan. Instruktur menilai hasil praktik.</li>
            <li>Kembali ke <strong className="text-teks">Tes</strong> untuk mengerjakan posttest setelah praktik.</li>
          </ol>
        </Card>

        {/* 8 Tahap Filter AR */}
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-utama-muda text-utama">
              <Layers className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-judul text-lg font-bold text-teks">
                Delapan tahap simulasi rias korektif
              </h2>
              <p className="text-xs text-teks-redup">
                Ketuk gambar kamera atau tombol Tahap berikutnya. Setelah 8/8, ketukan berikutnya kembali ke 1/8.
              </p>
            </div>
          </div>

          <ol className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            {TAHAPAN_AR.map((item) => (
              <li
                key={item.nomor}
                className="rounded-[14px] border border-garis bg-latar/70 p-3.5 space-y-1"
              >
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-utama px-2 py-0.5 text-[11px] font-bold tabular-nums text-white">
                    {item.nomor}
                  </span>
                  <span className="font-bold text-teks">{item.judul}</span>
                </div>
                <p className="text-xs leading-relaxed text-teks-redup">
                  {item.ket}
                </p>
              </li>
            ))}
          </ol>
        </Card>

        {/* Fitur Interaktif Studio */}
        <Card padding="lg" className="space-y-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-utama-muda text-utama">
              <ScanFace className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="font-judul text-lg font-bold text-teks">
              Fitur Bantu di AR Studio
            </h2>
          </div>

          <ul className="space-y-2.5 text-sm text-teks-redup">
            <li className="flex items-start gap-2.5">
              <Check
                className="h-4 w-4 shrink-0 text-utama mt-1"
                aria-hidden="true"
              />
              <span>
                <strong className="text-teks">Garis Putus-Putus (Panduan Zona):</strong>{" "}
                Aktifkan atau sembunyikan garis panduan zona korektor, shading,
                dan highlight di atas wajah untuk memeriksa ketepatan letak.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Check
                className="h-4 w-4 shrink-0 text-utama mt-1"
                aria-hidden="true"
              />
              <span>
                <strong className="text-teks">Tap Jerawat pada tahap 0 atau 2.</strong>{" "}
                Aktifkan, pilih kemerahan atau area gelap, lalu ketuk zona yang ingin ditandai. Tekan lagi untuk kembali ke ketukan pindah tahap.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Check
                className="h-4 w-4 shrink-0 text-utama mt-1"
                aria-hidden="true"
              />
              <span>
                <strong className="text-teks">Sebelum vs Sesudah pada tahap 7.</strong>{" "}
                Bandingkan kelainan kulit di kiri dengan hasil akhir di kanan. Ketuk{" "}
                <strong className="text-teks">Ambil Foto</strong> sebagai acuan
                praktik.
              </span>
            </li>
          </ul>
        </Card>

        {/* Tips Pencahayaan dan Akurasi */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card padding="lg" className="space-y-3.5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-peringatan-muda text-peringatan">
                <Sun className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="font-judul text-lg font-bold text-teks">
                Tips agar wajah terdeteksi
              </h2>
            </div>

            <ul className="space-y-3 text-sm text-teks-redup">
              <li className="flex items-start gap-3">
                <Sun
                  className="h-5 w-5 shrink-0 text-aksen mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  Hadap ke sumber cahaya seperti jendela atau lampu ring light
                  agar warna korektor terlihat jelas.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Glasses
                  className="h-5 w-5 shrink-0 text-aksen mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  Lepas kacamata sementara agar area bawah mata (dark circle)
                  dan batang hidung terdeteksi stabil.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Smartphone
                  className="h-5 w-5 shrink-0 text-aksen mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  Pegang HP sejajar dengan wajah. Arahkan wajah ke kamera dan pastikan area yang ingin dilatih terlihat.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Camera
                  className="h-5 w-5 shrink-0 text-aksen mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  Jika izin ditolak, buka pengaturan izin untuk situs ini di browser, izinkan kamera, lalu pilih Coba Lagi.
                </span>
              </li>
            </ul>
          </Card>

          {/* Cara Pasang ke Layar Utama (PWA) */}
          <Card padding="lg" className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-sukses-muda text-sukses">
                <Download className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="font-judul text-lg font-bold text-teks">
                Memasang Aplikasi di HP
              </h2>
            </div>

            <ol className="list-decimal pl-5 space-y-2 text-sm text-teks-redup">
              <li>Buka Sikatri AR Lab di Google Chrome Android.</li>
              <li>
                Ketuk tombol{" "}
                <strong className="text-teks">Pasang di HP</strong> di halaman
                Beranda, atau ketuk menu titik tiga di pojok kanan atas Chrome.
              </li>
              <li>
                Pilih{" "}
                <strong className="text-teks">Tambahkan ke layar utama</strong>{" "}
                lalu konfirmasi <strong className="text-teks">Instal</strong>.
              </li>
            </ol>
          </Card>
          <Card padding="md" className="space-y-2">
            <h2 className="font-bold">Privasi dan penelitian</h2>
            <InformasiPenelitian kontak={process.env.SIKATRI_KONTAK_DATA?.trim()} />
          </Card>
        </div>
      </main>
    </>
  );
}
