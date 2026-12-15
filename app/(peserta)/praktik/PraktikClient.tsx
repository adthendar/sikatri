"use client";

import { JUDUL_UNIT_SKKNI } from "@/lib/unit-skkni";
import { kepalaPermintaanPeserta } from "@/lib/cakupan-peserta";
import { TAHAP_BELAJAR } from "@/lib/tahap-belajar";
import type { IndeksTahapSikatri } from "@/components/ar/anchors";
import type { PenilaianPraktikPeserta } from "@/lib/konten-types";
import { usePesertaId } from "@/components/ui/CakupanPeserta";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Check, ScanFace, Clock, ShieldAlert, Wrench } from "lucide-react";
import { Header } from "@/components/ui/Header";
import { Card } from "@/components/ui/Card";
import {
  bacaProgresLokal,
  gabungProgresLokal,
  kirimAtauAntreProgres,
  toggleLangkahLokal,
} from "@/lib/progres-lokal";

export interface LangkahItem {
  id: string;
  urutan: number;
  judul: string;
  isi: string;
  gambarUrl: string | null;
  estimasiMenit?: number;
  alatBahan?: string[];
  kriteriaK3?: string;
  sikatri: {
    id: string;
    slug: string;
    nama: string;
  } | null;
}

export function PraktikClient({
  daftarLangkah,
}: {
  daftarLangkah: LangkahItem[];
}) {
  const pesertaId = usePesertaId();
  const [selesaiIds, setSelesaiIds] = useState<string[]>([]);
  const [penilaian, setPenilaian] = useState<PenilaianPraktikPeserta | null>(null);

  useEffect(() => {
    setSelesaiIds(bacaProgresLokal(pesertaId).langkahIds);

    fetch("/api/konten", { headers: kepalaPermintaanPeserta(pesertaId) })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: { progres?: { langkah?: Array<{ langkahId: string }>; penilaianPraktik?: PenilaianPraktikPeserta | null } | null } | null
        ) => {
          setPenilaian(data?.progres?.penilaianPraktik ?? null);
          if (data?.progres?.langkah) {
            const gabungan = gabungProgresLokal(pesertaId, {
              langkahIds: data.progres.langkah.map((l) => l.langkahId),
            });
            setSelesaiIds(gabungan.langkahIds);
          }
        }
      )
      .catch(() => {});
  }, [pesertaId]);

  const handleToggle = (langkahId: string) => {
    const sudah = selesaiIds.includes(langkahId);
    const baru = !sudah;
    const updated = toggleLangkahLokal(pesertaId, langkahId, baru);
    setSelesaiIds(updated.langkahIds);
    kirimAtauAntreProgres(pesertaId, "/api/progres/langkah", {
      langkahId,
      selesai: baru,
    }).catch(() => {});
  };

  const jumlahSelesai = daftarLangkah.filter((l) =>
    selesaiIds.includes(l.id)
  ).length;
  const persen =
    daftarLangkah.length > 0
      ? Math.round((jumlahSelesai / daftarLangkah.length) * 100)
      : 0;

  return (
    <>
      <Header
        title="Langkah Praktik"
        showBack
        backHref="/beranda"
        showMenu={false}
      />

      <main className="mx-auto max-w-md md:max-w-5xl px-4 md:px-6 pt-4 pb-10 space-y-6 animate-fade-up">
        {penilaian && (
          <Card padding="md">
            <h2 className="font-semibold">Umpan balik latihan dari instruktur</h2>
            <p>Nilai praktik aplikasi tidak digunakan sebagai nilai unjuk kerja penelitian.</p>
            <p className="font-bold text-lg">{penilaian.nilai}/100</p>
            <p className="mt-2 text-sm text-teks-redup whitespace-pre-wrap">{penilaian.catatan}</p>
          </Card>
        )}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-garis pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-utama">
              Prosedur Praktik SKKNI · {JUDUL_UNIT_SKKNI}
            </p>
            <h1 className="mt-1 font-judul text-2xl sm:text-3xl font-bold text-teks">
              Langkah Praktik
            </h1>
            <p className="mt-1 text-sm text-teks-redup">
              Ikuti urutan langkah di bawah ini saat melakukan praktik rias
              sikatri bersama model.
            </p>
          </div>
          <div className="shrink-0 text-right">
            <span className="text-sm font-bold text-sukses">
              {jumlahSelesai} dari {daftarLangkah.length} selesai
            </span>
            <div className="mt-1.5 h-2 w-40 overflow-hidden rounded-full bg-garis">
              <div
                className="h-full rounded-full bg-sukses transition-all duration-300"
                style={{ width: `${persen}%` }}
              />
            </div>
          </div>
        </div>

        {daftarLangkah.length === 0 ? (
          <Card padding="lg" className="text-center">
            <p className="text-sm text-teks-redup">
              Belum ada langkah praktik yang ditambahkan instruktur.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {daftarLangkah.map((langkah) => {
              const selesai = selesaiIds.includes(langkah.id);
              const aktifNomor = selesai || langkah.sikatri !== null;

              return (
                <Card
                  key={langkah.id}
                  id={"langkah-" + langkah.urutan}
                  padding="md"
                  className="scroll-mt-20 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3.5">
                    <div className="flex items-start gap-3">
                      <div
                        className={[
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] text-base font-bold",
                          selesai
                            ? "bg-sukses text-white"
                            : aktifNomor
                              ? "bg-utama text-white"
                              : "bg-latar text-teks-redup",
                        ].join(" ")}
                      >
                        {langkah.urutan}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teks-redup">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {langkah.estimasiMenit ?? 10} menit
                          </span>
                        </div>
                        <h2 className="mt-0.5 font-isi text-base font-bold text-teks leading-snug">
                          {langkah.judul}
                        </h2>
                        <p className="mt-1.5 text-sm leading-relaxed text-teks-redup whitespace-pre-line">
                          {langkah.isi}
                        </p>
                      </div>
                    </div>

                    {langkah.urutan >= 1 && langkah.urutan <= 8 && (
                      <p className="rounded-lg bg-latar p-3 text-sm">
                        <strong>Tugas pada model </strong>
                        {TAHAP_BELAJAR[(langkah.urutan - 1) as IndeksTahapSikatri].tugas}
                      </p>
                    )}

                    {/* Alat dan Bahan */}
                    {langkah.alatBahan && langkah.alatBahan.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-teks-redup">
                          <Wrench className="h-3 w-3 text-utama" aria-hidden="true" />
                          <span>Alat dan Bahan</span>
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {langkah.alatBahan.map((alat, idx) => (
                            <span
                              key={idx}
                              className="rounded-md border border-garis bg-latar px-2.5 py-0.5 text-xs font-medium text-teks"
                            >
                              {alat}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Kriteria K3 */}
                    {langkah.kriteriaK3 && (
                      <div className="flex items-start gap-2 rounded-[12px] border border-peringatan/25 bg-peringatan-muda/70 p-3 text-xs text-[#6B4A1B]">
                        <ShieldAlert
                          className="h-4 w-4 shrink-0 text-peringatan mt-0.5"
                          aria-hidden="true"
                        />
                        <div>
                          <span className="font-bold">Kriteria K3: </span>
                          <span>{langkah.kriteriaK3}</span>
                        </div>
                      </div>
                    )}

                    {langkah.gambarUrl ? (
                      <div className="overflow-hidden rounded-[12px] border border-garis bg-[#F2ECEB]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={langkah.gambarUrl}
                          alt={`Contoh ${langkah.judul}`}
                          className="h-44 w-full object-cover"
                        />
                      </div>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-garis/60 pt-3">
                    <label className="inline-flex min-h-[44px] items-center gap-2.5 cursor-pointer select-none">
                      <span className="relative flex h-6 w-6 shrink-0 items-center justify-center">
                        <input
                          type="checkbox"
                          checked={selesai}
                          onChange={() => handleToggle(langkah.id)}
                          className="peer sr-only"
                        />
                        <span className="flex h-6 w-6 items-center justify-center rounded-[7px] border-2 border-teks-redup/50 bg-permukaan transition-colors peer-checked:border-utama peer-checked:bg-utama">
                          {selesai && (
                            <Check
                              className="h-4 w-4 text-white"
                              strokeWidth={3}
                            />
                          )}
                        </span>
                      </span>
                      <span className="text-sm font-semibold text-teks leading-tight">
                        Sudah saya lakukan
                      </span>
                    </label>

                    {(langkah.sikatri || langkah.urutan <= 8) && (
                      <Link
                        href={"/ar?tahap=" + Math.max(0, Math.min(7, langkah.urutan - 1)) + "&kembaliPraktik=" + langkah.urutan}
                        className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg bg-utama-muda px-3.5 py-2 text-xs font-bold text-utama hover:bg-utama-muda/80 transition-colors"
                      >
                        <ScanFace
                          className="h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Lihat di AR</span>
                      </Link>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}
