"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, CameraOff, FileText, Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export default function PersetujuanPage() {
  const router = useRouter();
  const [setuju, setSetuju] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLanjut = async () => {
    if (!setuju) return;
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/persetujuan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setErrorMsg(
          data.error || "Gagal menyimpan persetujuan. Silakan coba lagi."
        );
        return;
      }
      router.push("/beranda");
      router.refresh();
    } catch {
      setErrorMsg(
        "Tidak dapat terhubung ke server. Periksa koneksi internet lalu coba lagi."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-dvh px-5 py-8 max-w-md mx-auto flex flex-col justify-between gap-6">
      <div className="space-y-5">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-[18px] bg-utama-muda text-utama">
            <ShieldCheck className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="font-judul text-2xl font-bold text-teks">
            Persetujuan Peserta
          </h1>
          <p className="mt-1 text-sm text-teks-redup">
            Harap baca penjelasan singkat berikut sebelum mulai belajar.
          </p>
        </div>

        <Card padding="lg" className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-utama-muda text-utama">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-isi text-base font-bold text-teks">
                Tujuan Kegiatan
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-teks-redup">
                Sikatri AR Lab adalah Media Pembelajaran Interaktif dan Filter
                AR Rias Wajah Sikatri (Korektif 8 Tahap) untuk pelatihan Tata
                Kecantikan di UPT BLK Jember sekaligus bagian dari penelitian
                tesis S2 Teknologi Pembelajaran.
              </p>
            </div>
          </div>

          <hr className="border-garis" />

          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-sukses-muda text-sukses">
              <CameraOff className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-isi text-base font-bold text-teks">
                Jaminan Privasi Wajah
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-teks-redup">
                Kamera AR hanya diproses langsung di HP ini. Video wajah, titik
                wajah, dan foto hasil AR{" "}
                <strong className="text-teks">
                  tidak direkam, tidak disimpan di server, dan tidak dikirim ke
                  mana pun
                </strong>
                . Foto yang kamu ambil hanya tersimpan di HP sendiri.
              </p>
            </div>
          </div>

          <hr className="border-garis" />

          <div className="space-y-1.5 text-sm leading-relaxed text-teks-redup">
            <p className="font-semibold text-teks">
              Data yang dicatat oleh sistem:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                Kode peserta anonim (seperti JBR-TK-01) tanpa nama lengkap atau
                foto wajah.
              </li>
              <li>
                Catatan progres belajar seperti materi dibuka, langkah praktik,
                dan durasi pemakaian AR.
              </li>
              <li>
                Data hanya digunakan untuk keperluan pelatihan dan analisis
                penelitian pendidikan.
              </li>
            </ul>
          </div>
        </Card>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-[12px] border border-bahaya/30 bg-bahaya/10 p-3.5 text-sm text-bahaya"
          >
            {errorMsg}
          </div>
        )}

        <label className="flex items-start gap-3 rounded-[16px] border border-garis bg-permukaan p-4 cursor-pointer select-none">
          <span className="relative mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center">
            <input
              type="checkbox"
              checked={setuju}
              onChange={(e) => setSetuju(e.target.checked)}
              className="peer sr-only"
            />
            <span className="flex h-6 w-6 items-center justify-center rounded-[8px] border-2 border-garis bg-latar transition-colors peer-checked:border-utama peer-checked:bg-utama">
              {setuju && <Check className="h-4 w-4 text-white" strokeWidth={3} />}
            </span>
          </span>
          <span className="text-sm leading-snug text-teks">
            Saya telah membaca penjelasan di atas, memahami jaminan privasi
            kamera, dan menyetujui penggunaan aplikasi Sikatri AR Lab.
          </span>
        </label>
      </div>

      <div className="pb-4">
        <Button
          type="button"
          variant="primary"
          size="lg"
          fullWidth
          disabled={!setuju}
          loading={loading}
          onClick={handleLanjut}
        >
          Saya Setuju dan Lanjutkan
        </Button>
      </div>
    </main>
  );
}
