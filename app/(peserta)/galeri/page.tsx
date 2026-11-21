"use client";

import { usePesertaId } from "@/components/ui/CakupanPeserta";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Download, Trash2, X, Camera, AlertTriangle } from "lucide-react";
import { Header } from "@/components/ui/Header";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";
import { NativeDialog } from "@/app/_components/NativeDialog";
import {
  ambilSemuaFotoGaleri,
  hapusFotoGaleri,
  hapusSemuaFotoGaleri,
  unduhFotoGaleri,
  type FotoGaleri,
} from "@/lib/galeri-idb";

function formatTanggal(iso: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default function GaleriPage() {
  const pesertaId = usePesertaId();
  const { showToast } = useToast();
  const [daftarFoto, setDaftarFoto] = useState<FotoGaleri[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [fotoTerpilih, setFotoTerpilih] = useState<FotoGaleri | null>(null);
  const [konfirmasiHapusSemua, setKonfirmasiHapusSemua] = useState(false);

  const muatFoto = useCallback(async () => {
    setMemuat(true);
    try {
      const hasil = await ambilSemuaFotoGaleri(pesertaId);
      setDaftarFoto(hasil);
    } finally {
      setMemuat(false);
    }
  }, [pesertaId]);

  useEffect(() => {
    muatFoto();
  }, [muatFoto]);

  const handleHapusSatu = async (foto: FotoGaleri) => {
    await hapusFotoGaleri(pesertaId, foto.id);
    setFotoTerpilih(null);
    setDaftarFoto((prev) => prev.filter((item) => item.id !== foto.id));
    showToast("Foto berhasil dihapus dari galeri", "info");
  };

  const handleHapusSemua = async () => {
    await hapusSemuaFotoGaleri(pesertaId);
    setDaftarFoto([]);
    setFotoTerpilih(null);
    setKonfirmasiHapusSemua(false);
    showToast("Semua foto telah dihapus dari HP ini", "info");
  };

  const handleUnduh = (foto: FotoGaleri) => {
    unduhFotoGaleri(foto);
    showToast("Foto sedang diunduh", "success");
  };

  return (
    <>
      <Header
        title="Galeri Hasil AR"
        showBack
        backHref="/beranda"
        showMenu={false}
        rightAction={
          daftarFoto.length > 0 ? (
            <button
              type="button"
              onClick={() => setKonfirmasiHapusSemua(true)}
              className="min-h-[44px] px-2 text-sm font-semibold text-utama hover:underline cursor-pointer"
            >
              Hapus semua
            </button>
          ) : undefined
        }
      />

      <main className="mx-auto max-w-md md:max-w-4xl px-4 pt-3 pb-8 space-y-4 animate-fade-up">
        <p className="text-sm text-teks-redup">
          Foto hanya tersimpan di HP ini. {daftarFoto.length} foto
        </p>

        {memuat ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="aspect-[3/4] rounded-xl border border-garis bg-garis/40"
              />
            ))}
          </div>
        ) : daftarFoto.length === 0 ? (
          <Card padding="lg" className="text-center space-y-4 py-12 max-w-md mx-auto">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-utama-muda text-utama">
              <Camera className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <p className="font-bold text-teks">
                Galeri masih kosong
              </p>
              <p className="mt-1 text-sm text-teks-redup">
                Di Studio AR, pilih Ambil Foto. Hasilnya muncul di sini sebagai acuan praktik.
              </p>
            </div>
            <Link href="/ar" className="flex min-h-12 items-center justify-center rounded-lg bg-utama px-4 py-2 font-semibold text-white hover:bg-utama-gelap">
              Buka AR Studio
            </Link>
          </Card>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
            {daftarFoto.map((foto) => (
              <button
                key={foto.id}
                type="button"
                onClick={() => setFotoTerpilih(foto)}
                className="group relative aspect-[3/4] overflow-hidden rounded-[18px] bg-[#4A3B3F] shadow-sm hover:shadow-md focus-visible:outline-2 focus-visible:outline-utama cursor-pointer"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={foto.dataUrl}
                  alt={`Hasil AR ${foto.sikatriNama}`}
                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                />
                <span className="absolute bottom-2.5 left-2.5 max-w-[85%] truncate rounded-md bg-teks/85 px-2.5 py-1 text-xs font-semibold text-white">
                  {foto.sikatriNama}
                </span>
              </button>
            ))}
          </div>
        )}
      </main>

      {/* Native <dialog closedby="any"> Tampilan Besar Foto (FR-51) */}
      <NativeDialog
        open={Boolean(fotoTerpilih)}
        onClose={() => setFotoTerpilih(null)}
        ariaLabel={
          fotoTerpilih
            ? `Detail foto ${fotoTerpilih.sikatriNama}`
            : "Detail foto"
        }
        className="w-full max-w-md rounded-[22px] bg-[#191215] text-white shadow-2xl"
      >
        {fotoTerpilih && (
          <div className="flex max-h-[88dvh] flex-col p-4 gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-bold text-white">
                  {fotoTerpilih.sikatriNama}
                </p>
                <p className="text-xs text-white/75">
                  {formatTanggal(fotoTerpilih.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFotoTerpilih(null)}
                aria-label="Tutup pratinjau"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-1 items-center justify-center overflow-hidden rounded-[14px] bg-black/40">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={fotoTerpilih.dataUrl}
                alt={`Hasil AR ${fotoTerpilih.sikatriNama}`}
                className="max-h-[60dvh] w-auto object-contain"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <Button
                type="button"
                variant="primary"
                leftIcon={<Download className="h-5 w-5" />}
                onClick={() => handleUnduh(fotoTerpilih)}
              >
                Unduh
              </Button>
              <Button
                type="button"
                variant="danger"
                leftIcon={<Trash2 className="h-5 w-5" />}
                onClick={() => handleHapusSatu(fotoTerpilih)}
              >
                Hapus
              </Button>
            </div>
          </div>
        )}
      </NativeDialog>

      {/* Native <dialog closedby="any"> Konfirmasi Hapus Semua (FR-52) */}
      <NativeDialog
        open={konfirmasiHapusSemua}
        onClose={() => setKonfirmasiHapusSemua(false)}
        ariaLabel="Konfirmasi hapus semua foto"
        className="w-full max-w-sm"
      >
        <Card padding="lg" className="space-y-4 shadow-2xl">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bahaya/10 text-bahaya">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-judul text-lg font-bold text-teks">
                Hapus semua foto?
              </h2>
              <p className="mt-1 text-sm text-teks-redup">
                Seluruh {daftarFoto.length} foto hasil AR di HP ini akan dihapus
                permanen dan tidak bisa dikembalikan.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setKonfirmasiHapusSemua(false)}
            >
              Batal
            </Button>
            <Button type="button" variant="danger" onClick={handleHapusSemua}>
              Ya, Hapus
            </Button>
          </div>
        </Card>
      </NativeDialog>
    </>
  );
}
