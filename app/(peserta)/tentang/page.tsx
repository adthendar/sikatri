import React from "react";
import { ShieldCheck, GraduationCap, Building2 } from "lucide-react";
import { Header } from "@/components/ui/Header";
import { Card } from "@/components/ui/Card";

export default function TentangPage() {
  return (
    <>
      <Header title="Tentang" showBack backHref="/beranda" showMenu={false} />

      <main className="mx-auto max-w-md md:max-w-3xl px-4 md:px-6 pt-4 pb-10 space-y-4">
        <Card padding="lg" className="text-center space-y-2">
          <div
            aria-hidden="true"
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-utama font-judul text-2xl font-bold text-white"
          >
            S
          </div>
          <h2 className="font-judul text-2xl font-bold text-utama">
            Sikatri AR Lab
          </h2>
          <p className="text-sm text-teks-redup">
            Media Pembelajaran Interaktif dan Filter AR Rias Wajah Sikatri
            (Korektif 8 Tahap) Berbasis Web
          </p>
        </Card>

        <Card padding="lg" className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-utama-muda text-utama">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-isi text-sm font-bold text-teks">
                Pengembang dan Peneliti
              </h3>
              <p className="mt-0.5 text-sm text-teks-redup">
                Kharisma Hermawati, S.Pd.
              </p>
              <p className="text-xs text-teks-redup">
                Instruktur Tata Kecantikan, Mahasiswa S2 Teknologi Pembelajaran
              </p>
            </div>
          </div>

          <hr className="border-garis" />

          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-utama-muda text-utama">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-isi text-sm font-bold text-teks">Lembaga</h3>
              <p className="mt-0.5 text-sm text-teks-redup">
                UPT Balai Latihan Kerja (BLK) Jember, Kejuruan Tata Kecantikan
              </p>
            </div>
          </div>

          <hr className="border-garis" />

          <div className="space-y-1.5">
            <h3 className="font-isi text-sm font-bold text-teks">
              Tentang Rias Wajah Sikatri dan Tujuan Penelitian
            </h3>
            <p className="text-sm leading-relaxed text-teks-redup">
              Rias wajah sikatri dalam pelatihan Tata Kecantikan adalah teknik
              rias wajah korektif untuk menyamarkan kelainan kulit wajah seperti
              jerawat kemerahan, bekas jerawat, flek atau hiperpigmentasi, dark
              circle, dan smile line. Aplikasi ini memandu peserta mempelajari
              modul materi, mencoba simulasi 8 tahap korektif secara real-time
              di AR Studio (primer, korektor hijau dan oranye, foundation,
              shading, highlight, bedak matte, hingga evaluasi Sebelum vs
              Sesudah), serta menyelesaikan evaluasi pretest, posttest, dan
              angket secara terpadu.
            </p>
          </div>
        </Card>

        <Card
          padding="lg"
          className="space-y-2.5 border-sukses/30 bg-sukses-muda/40"
        >
          <div className="flex items-center gap-2.5 text-sukses">
            <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
            <h3 className="font-isi text-sm font-bold">Pernyataan Privasi</h3>
          </div>
          <p className="text-sm leading-relaxed text-teks-redup">
            Seluruh pemrosesan kamera dan deteksi wajah dilakukan langsung di
            perangkat peserta. Tidak ada video, titik landmark wajah, maupun
            foto hasil AR yang dikirim atau disimpan ke server. Rapor internal dapat menampilkan nama kepada instruktur yang ditugaskan.
            Ekspor penelitian memakai kode peserta.
          </p>
        </Card>
      </main>
    </>
  );
}
