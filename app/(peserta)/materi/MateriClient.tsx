"use client";

import { JUDUL_UNIT_SKKNI, KODE_UNIT_SKKNI } from "@/lib/unit-skkni";
import { kepalaPermintaanPeserta } from "@/lib/cakupan-peserta";
import { usePesertaId } from "@/components/ui/CakupanPeserta";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  FileText,
  Layers,
  ShieldCheck,
  Clock,
  CheckCircle2,
  ArrowRight,
  BookOpen,
  Award,
} from "lucide-react";
import { Header } from "@/components/ui/Header";
import { Card } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import {
  bacaProgresLokal,
  gabungProgresLokal,
  tandaiMateriLokal,
} from "@/lib/progres-lokal";
import type { KontenMateriJson, ProgresMateriServer } from "@/lib/konten-types";
import { BeforeAfterStudioCard, ContohGambarMateri } from "./BeforeAfterStudioCard";
import { getMateriStudioVisual } from "./materiVisuals";

export interface MateriItem {
  id: string;
  urutan: number;
  judul: string;
  ringkasan?: string;
  estimasiMenit?: number;
  kontenJson?: KontenMateriJson | null;
}

interface MateriClientProps {
  daftarMateri: MateriItem[];
}

function IkonMateri({ index }: { index: number }) {
  const icons = [FileText, Layers, ShieldCheck];
  const Icon = icons[index % icons.length];
  return <Icon className="h-5 w-5 text-utama" aria-hidden="true" />;
}

export function MateriClient({ daftarMateri }: MateriClientProps) {
  const pesertaId = usePesertaId();
  const [materiDibuka, setMateriDibuka] = useState<string[]>([]);
  const [progresMap, setProgresMap] = useState<
    Record<string, ProgresMateriServer>
  >({});
  const [terpilihId, setTerpilihId] = useState<string>(
    daftarMateri[0]?.id ?? ""
  );

  useEffect(() => {
    setMateriDibuka(bacaProgresLokal(pesertaId).materiIds);

    fetch("/api/konten", { headers: kepalaPermintaanPeserta(pesertaId) })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            progres?: { materi?: ProgresMateriServer[] } | null;
          } | null
        ) => {
          if (data?.progres?.materi) {
            const map: Record<string, ProgresMateriServer> = {};
            for (const m of data.progres.materi) {
              map[m.materiId] = m;
            }
            setProgresMap(map);
            const gabungan = gabungProgresLokal(pesertaId, {
              materiIds: data.progres.materi.map((m) => m.materiId),
            });
            setMateriDibuka(gabungan.materiIds);
          }
        }
      )
      .catch(() => {});
  }, [pesertaId]);

  const materiTerpilih =
    daftarMateri.find((m) => m.id === terpilihId) ?? daftarMateri[0] ?? null;

  const catatBuka = (materiId: string) => {
    const updated = tandaiMateriLokal(pesertaId, materiId);
    setMateriDibuka(updated.materiIds);
  };

  const studioVisual = materiTerpilih && getMateriStudioVisual(materiTerpilih.urutan);
  const contoh = materiTerpilih?.kontenJson?.bagian.find((bagian) => bagian.contohGambar)?.contohGambar;

  const jumlahSelesai = daftarMateri.filter(
    (m) => m.kontenJson && progresMap[m.id]?.selesai
  ).length;

  const jumlahTersedia = daftarMateri.filter(({ kontenJson }) => kontenJson).length;

  return (
    <>
      <Header title="Materi" showBack backHref="/beranda" showMenu={false} />

      <main className="mx-auto max-w-md md:max-w-6xl px-4 md:px-6 pt-4 pb-10 space-y-6 animate-fade-up">
        {/* Header Editorial */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-garis pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-utama">
              Unit {KODE_UNIT_SKKNI} · {JUDUL_UNIT_SKKNI}
            </p>
            <h1 className="mt-1 font-judul text-2xl sm:text-3xl font-bold text-teks">
              Modul Materi Interaktif
            </h1>
            <p className="mt-1 text-sm text-teks-redup">
              Pelajari setiap modul secara berurutan lalu kerjakan uji pemahaman
              di bagian akhir modul.
            </p>
          </div>
          <div className="shrink-0 inline-flex items-center gap-2 rounded-md border border-garis bg-permukaan px-3 py-1.5 text-xs font-semibold text-teks tabular-nums">
            <BookOpen className="h-4 w-4 text-utama" aria-hidden="true" />
            <span>
              {jumlahSelesai} dari {jumlahTersedia} modul selesai
            </span>
          </div>
        </div>

        {daftarMateri.length === 0 ? (
          <Card padding="lg" className="text-center">
            <p className="text-sm text-teks-redup">
              Belum ada materi yang diaktifkan oleh instruktur.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Kolom Kiri: Daftar Modul */}
            <div className="lg:col-span-5 space-y-3">
              {daftarMateri.map((materi, idx) => {
                const prog = progresMap[materi.id];
                const sudah = Boolean(prog) || materiDibuka.includes(materi.id);
                const tersedia = Boolean(materi.kontenJson);
                const selesai = tersedia && Boolean(prog?.selesai);
                const aktif = materiTerpilih?.id === materi.id;

                return (
                  <article
                    key={materi.id}
                    className={[
                      "rounded-xl border bg-permukaan p-4 transition-colors",
                      aktif
                        ? "border-utama bg-utama-muda/20"
                        : "border-garis hover:border-utama/50",
                    ].join(" ")}
                  >
                    <div className="flex items-start gap-3.5">
                      <button
                        type="button"
                        onClick={() => setTerpilihId(materi.id)}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-utama-muda cursor-pointer"
                        aria-label={`Pratinjau Modul ${materi.urutan}`}
                      >
                        <IkonMateri index={idx} />
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-aksen">
                            MODUL {materi.urutan}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] text-teks-redup">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {materi.estimasiMenit ?? 15} mnt
                          </span>
                        </div>

                        <Link
                          href={`/materi/${materi.id}`}
                          onClick={() => {
                            setTerpilihId(materi.id);
                            if (tersedia) catatBuka(materi.id);
                          }}
                          className="mt-1 block font-bold text-teks hover:text-utama transition-colors leading-snug"
                        >
                          {materi.judul}
                        </Link>

                        {materi.ringkasan && (
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-teks-redup">
                            {materi.ringkasan}
                          </p>
                        )}

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={[
                              "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold",
                              selesai
                                ? "bg-sukses-muda text-sukses"
                                : sudah
                                  ? "bg-utama-muda/70 text-utama"
                                  : "bg-latar text-teks-redup",
                            ].join(" ")}
                          >
                            {selesai && (
                              <CheckCircle2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            )}
                            <span>
                              {!tersedia
                                ? "Sedang disiapkan"
                                : selesai && prog?.skorKuis != null
                                ? `Selesai · Kuis ${prog.skorKuis}`
                                : sudah
                                  ? selesai ? "Selesai" : "Sudah dibuka"
                                  : "Belum dibuka"}
                            </span>
                          </span>

                          <Link
                            href={`/materi/${materi.id}`}
                            onClick={() => tersedia && catatBuka(materi.id)}
                            aria-label={tersedia ? `Pelajari ${materi.judul}` : `Lihat status ${materi.judul}`}
                            className="inline-flex min-h-11 min-w-11 items-center gap-1 rounded-md px-2 text-xs font-bold text-utama hover:bg-utama-muda/50 hover:underline"
                          >
                            <span>{tersedia ? "Pelajari" : "Lihat status"}</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Kolom Kanan: Pratinjau Interaktif Modul Terpilih (Native Reader Preview) */}
            {materiTerpilih && (
              <div className="lg:col-span-7">
                <Card padding="lg" className="space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-garis pb-4">
                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-utama-muda px-2.5 py-1 text-xs font-bold text-utama">
                        Modul {materiTerpilih.urutan} ·{" "}
                        {materiTerpilih.estimasiMenit ?? 15} menit
                      </span>
                      <h2 className="font-judul text-xl sm:text-2xl font-bold text-teks">
                        {materiTerpilih.judul}
                      </h2>
                      {materiTerpilih.kontenJson?.subjudul && (
                        <p className="text-sm text-teks-redup">
                          {materiTerpilih.kontenJson.subjudul}
                        </p>
                      )}
                    </div>

                    {materiTerpilih.kontenJson && progresMap[materiTerpilih.id]?.skorKuis != null && (
                      <div className="inline-flex items-center gap-1.5 rounded-[12px] bg-sukses-muda px-3 py-2 text-xs font-bold text-sukses">
                        <Award className="h-4 w-4" aria-hidden="true" />
                        <span>
                          Skor Kuis: {progresMap[materiTerpilih.id].skorKuis}/100
                        </span>
                      </div>
                    )}
                  </div>

                  {!materiTerpilih.kontenJson && (
                    <p className="text-sm text-teks-redup">Isi modul sedang disiapkan.</p>
                  )}
                  {materiTerpilih.kontenJson && studioVisual && <BeforeAfterStudioCard visual={studioVisual} compact />}
                  {contoh && <ContohGambarMateri {...contoh} />}

                  {/* Tujuan Pembelajaran */}
                  {materiTerpilih.kontenJson?.tujuanPembelajaran &&
                    materiTerpilih.kontenJson.tujuanPembelajaran.length > 0 && (
                      <div className="space-y-2">
                        <h3 className="font-isi text-xs font-bold uppercase tracking-wider text-teks-redup">
                          Tujuan Pembelajaran
                        </h3>
                        <ul className="space-y-1.5 text-sm text-teks">
                          {materiTerpilih.kontenJson.tujuanPembelajaran.map(
                            (tujuan, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <CheckCircle2
                                  className="h-4 w-4 shrink-0 text-sukses mt-0.5"
                                  aria-hidden="true"
                                />
                                <span>{tujuan}</span>
                              </li>
                            )
                          )}
                        </ul>
                      </div>
                    )}

                  {/* Ringkasan Topik Bagian */}
                  {materiTerpilih.kontenJson?.bagian &&
                    materiTerpilih.kontenJson.bagian.length > 0 && (
                      <div className="space-y-2">
                        <h3 className="font-isi text-xs font-bold uppercase tracking-wider text-teks-redup">
                          Pokok Bahasan ({materiTerpilih.kontenJson.bagian.length}{" "}
                          Bagian +{" "}
                          {materiTerpilih.kontenJson.kuisCepat?.length ?? 0} Kuis
                          Cepat)
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {materiTerpilih.kontenJson.bagian.map((bag, i) => (
                            <div
                              key={i}
                              className="rounded-[12px] border border-garis bg-latar/70 p-3"
                            >
                              <p className="text-xs font-bold text-utama">
                                Bagian {i + 1}
                              </p>
                              <p className="mt-0.5 text-sm font-semibold text-teks leading-snug">
                                {bag.judul}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  <div className="pt-2">
                    <ButtonLink
                      href={`/materi/${materiTerpilih.id}`}
                      onClick={() => materiTerpilih.kontenJson && catatBuka(materiTerpilih.id)}
                      fullWidth
                      rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                    >
                      {materiTerpilih.kontenJson ? "Buka Modul Interaktif" : "Lihat status"}
                    </ButtonLink>
                  </div>
                </Card>
              </div>
            )}
          </div>
        )}
      </main>
    </>
  );
}
