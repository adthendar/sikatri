"use client";

import { usePesertaId } from "@/components/ui/CakupanPeserta";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  Clock,
  CheckCircle2,
  ScanFace,
  Lightbulb,
  Wrench,
  Award,
  AlertCircle,
  ChevronDown,
  ArrowRight,
} from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";
import { TahapBelajar } from "../TahapBelajar";
import { LatihanKorektor } from "./LatihanKorektor";
import { BeautyFilterPreview } from "@/components/ar/BeautyFilterPreview";
import {
  kirimAtauAntreProgres,
  tandaiMateriLokal,
} from "@/lib/progres-lokal";
import type { MateriItem } from "../MateriClient";
import { BeforeAfterStudioCard, ContohGambarMateri } from "../BeforeAfterStudioCard";
import { getMateriStudioVisual } from "../materiVisuals";

export function MateriDetailClient({ materi, pratinjau = false }: { materi: MateriItem; pratinjau?: boolean }) {
  const pesertaId = usePesertaId();
  const { showToast } = useToast();
  const konten = materi.kontenJson;
  const bagianList = konten?.bagian ?? [];
  const latihanKorektor = bagianList.some((bagian) => bagian.sikatriSlug === "korektor-hijau")
    && bagianList.some((bagian) => bagian.sikatriSlug === "korektor-oranye");
  const kuisList = konten?.kuisCepat ?? [];
  const studioVisual = getMateriStudioVisual(materi.urutan);
  const IsiModul = pratinjau ? "div" : "main";

  const [jawabanKuis, setJawabanKuis] = useState<Record<number, number>>({});
  const [sudahSubmit, setSudahSubmit] = useState(false);
  const [skorKuis, setSkorKuis] = useState<number | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);

  useEffect(() => {
    if (pratinjau || !konten) return;
    tandaiMateriLokal(pesertaId, materi.id);
    kirimAtauAntreProgres(pesertaId, "/api/progres/materi", { materiId: materi.id }).catch(
      () => {}
    );
  }, [konten, materi.id, pesertaId, pratinjau]);

  const semuaTerjawab =
    kuisList.length > 0 &&
    kuisList.every((_, idx) => jawabanKuis[idx] !== undefined);

  const handleSubmitKuis = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!semuaTerjawab) {
      showToast("Jawab semua pertanyaan uji pemahaman terlebih dahulu", "warning");
      return;
    }

    let benar = 0;
    kuisList.forEach((soal, idx) => {
      if (jawabanKuis[idx] === soal.kunciIndex) {
        benar += 1;
      }
    });
    const skor = Math.round((benar / kuisList.length) * 100);

    setMenyimpan(true);
    try {
      if (!pratinjau) {
        await kirimAtauAntreProgres(pesertaId, "/api/progres/materi", {
          materiId: materi.id,
          skorKuis: skor,
          selesai: true,
        });
      }
      setSkorKuis(skor);
      setSudahSubmit(true);
      showToast(`Uji pemahaman selesai. Skor kamu ${skor}/100`, "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Progres modul belum tersimpan.", "error");
    } finally {
      setMenyimpan(false);
    }
  };

  const handleTandaiSelesai = async () => {
    if (pratinjau) return;
    setMenyimpan(true);
    try {
      await kirimAtauAntreProgres(pesertaId, "/api/progres/materi", {
        materiId: materi.id,
        selesai: true,
      });
      showToast("Modul ditandai selesai dipelajari", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Progres modul belum tersimpan.", "error");
    } finally {
      setMenyimpan(false);
    }
  };

  if (!konten) {
    return (
      <IsiModul className="mx-auto w-full max-w-4xl flex-1 space-y-4 px-4 py-6">
        <Card padding="lg" className="space-y-3">
          <h1 className="font-judul text-2xl font-bold text-teks">{materi.judul}</h1>
          <p className="text-sm text-teks-redup">Isi modul sedang disiapkan.</p>
          {!pratinjau && (
            <Link href="/materi" className="inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-utama">
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              Kembali ke daftar modul
            </Link>
          )}
        </Card>
      </IsiModul>
    );
  }

  return (
    <div className="min-h-dvh bg-latar flex flex-col">
      {/* Header Reader */}
      {!pratinjau && <header className="sticky top-0 z-30 border-b border-garis bg-permukaan">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-2 px-4">
          <Link
            href="/materi"
            className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2 text-sm font-semibold text-teks hover:bg-utama-muda/50"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            <span>Kembali</span>
          </Link>

          <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-teks-redup">
            <span className="rounded-md bg-utama-muda px-2.5 py-0.5 text-utama">
              Modul {materi.urutan}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {materi.estimasiMenit ?? 15} menit
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/ar"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-utama px-3 text-xs font-semibold text-white hover:bg-utama-gelap transition-colors"
            >
              <ScanFace className="h-4 w-4" aria-hidden="true" />
              <span>Buka AR</span>
            </Link>
          </div>
        </div>
      </header>}

      <IsiModul className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:py-8 space-y-6">
        {/* Kartu Judul & Tujuan Pembelajaran */}
        <Card padding="lg" className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-utama-muda px-2.5 py-1 text-xs font-bold text-utama">
              Modul {materi.urutan}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-latar px-2.5 py-1 text-xs font-medium text-teks-redup">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Estimasi {materi.estimasiMenit ?? 15} menit
            </span>
          </div>

          <div>
            <h1 className="font-judul text-2xl sm:text-3xl font-bold text-teks leading-snug">
              {materi.judul}
            </h1>
            {(konten?.subjudul || materi.ringkasan) && (
              <p className="mt-2 text-sm sm:text-base leading-relaxed text-teks-redup">
                {konten?.subjudul ?? materi.ringkasan}
              </p>
            )}
          </div>

          {konten?.tujuanPembelajaran && konten.tujuanPembelajaran.length > 0 && (
            <div className="rounded-[14px] border border-garis bg-latar/70 p-4 space-y-2">
              <h2 className="font-isi text-xs font-bold uppercase tracking-wider text-teks-redup">
                Tujuan Pembelajaran
              </h2>
              <ul className="space-y-1.5 text-sm text-teks">
                {konten.tujuanPembelajaran.map((tujuan, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-sukses mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{tujuan}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>

        {latihanKorektor && <LatihanKorektor materiId={materi.id} />}
        {konten && <TahapBelajar urutan={materi.urutan} materiId={materi.id} />}

        {studioVisual && (
          <>
            <section
              aria-label="Referensi visual sebelum dan sesudah"
              className="space-y-2.5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
                <h2 className="font-judul text-lg sm:text-xl font-bold text-teks">
                  Referensi Visual Studio: Sebelum vs Sesudah
                </h2>
                <span className="text-xs font-semibold text-teks-redup">
                  Model Kuning Langsat · Pencahayaan Netral
                </span>
              </div>
              <BeforeAfterStudioCard visual={studioVisual} />
            </section>

            <section
              aria-label="Coba Filter Hasil Jadi (Beauty Preview)"
              className="rounded-xl border border-utama/35 bg-permukaan p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-garis pb-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-utama">
                    Beauty Preview · Hasil Jadi Bab {materi.urutan}
                  </p>
                  <h2 className="font-judul text-xl sm:text-2xl font-bold text-teks">
                    Coba Filter Hasil Jadi (Beauty Preview)
                  </h2>
                  <p className="text-sm text-teks-redup leading-relaxed max-w-2xl">
                    {studioVisual.beautyDescription}
                  </p>
                </div>

                <Link
                  href="/ar"
                  className="shrink-0 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-utama/40 bg-latar px-3.5 text-xs font-bold text-utama hover:bg-utama hover:text-white transition-colors"
                >
                  <ScanFace className="h-4 w-4" aria-hidden="true" />
                  <span>Latihan 8 Tahap di AR Studio</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <BeautyFilterPreview
                preset={studioVisual.preset}
                judulBab={materi.judul}
              />

              <div className="flex flex-col gap-2 rounded-lg border border-garis bg-latar/70 px-4 py-3 text-xs text-teks-redup sm:flex-row sm:items-center sm:justify-between">
                <p className="leading-relaxed">
                  <strong className="text-teks">Catatan Mode:</strong> Pratinjau di
                  atas menampilkan hasil jadi sesuai topik Modul {materi.urutan}.
                  Untuk berlatih langkah demi langkah (Tahap 0 sampai 7) dengan
                  garis panduan zona dan tap manual, buka{" "}
                  <strong className="text-teks">AR Studio</strong>.
                </p>
                <Link
                  href="/ar"
                  className="shrink-0 inline-flex min-h-11 items-center gap-1 rounded-md px-2 font-bold text-utama hover:underline"
                >
                  <span>Buka AR Studio</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </section>
          </>
        )}

        {/* Bagian Materi Interaktif (Native <details> Accordions) */}
        {bagianList.length > 0 ? (
          <section aria-label="Isi materi" className="space-y-3.5">
            {bagianList.map((bagian, idx) => (
              <details
                key={idx}
                open={idx === 0}
                className="group rounded-xl border border-garis bg-permukaan"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 sm:p-5 select-none">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-utama-muda text-sm font-bold text-utama">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-isi text-base font-bold text-teks leading-snug">
                        {bagian.judul}
                      </h2>
                      {bagian.anatomiTarget && (
                        <p className="text-xs text-teks-redup mt-0.5">
                          Zona target: {bagian.anatomiTarget}
                        </p>
                      )}
                    </div>
                  </div>
                  <ChevronDown
                    className="h-5 w-5 shrink-0 text-teks-redup transition-transform duration-200 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>

                <div className="border-t border-garis/70 px-4 sm:px-5 py-4 space-y-4">
                  <p className="text-sm sm:text-base leading-relaxed text-teks whitespace-pre-line">
                    {bagian.uraian}
                  </p>
                  {bagian.contohGambar && <ContohGambarMateri {...bagian.contohGambar} />}

                  {bagian.poinPenting && bagian.poinPenting.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-bold uppercase tracking-wider text-teks-redup">
                        Poin Penting
                      </p>
                      <ul className="list-disc pl-5 space-y-1 text-sm text-teks-redup">
                        {bagian.poinPenting.map((poin, pIdx) => (
                          <li key={pIdx}>{poin}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {bagian.alatBahan && bagian.alatBahan.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teks-redup">
                        <Wrench className="h-3.5 w-3.5 text-utama" aria-hidden="true" />
                        <span>Alat dan Bahan</span>
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {bagian.alatBahan.map((alat, aIdx) => (
                          <span
                            key={aIdx}
                            className="rounded-md border border-garis bg-latar px-2.5 py-1 text-xs font-medium text-teks"
                          >
                            {alat}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {bagian.tipsKlinis && (
                    <div className="flex items-start gap-2.5 rounded-[12px] border border-peringatan/25 bg-peringatan-muda/70 p-3.5 text-sm text-[#6B4A1B]">
                      <Lightbulb
                        className="h-5 w-5 shrink-0 text-peringatan mt-0.5"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-peringatan">
                          Catatan Klinis dan K3
                        </p>
                        <p className="mt-0.5 leading-relaxed">
                          {bagian.tipsKlinis}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="pt-1">
                    <Link
                      href={
                        bagian.sikatriSlug
                          ? `/ar?sikatri=${encodeURIComponent(bagian.sikatriSlug)}`
                          : "/ar"
                      }
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-utama-muda px-4 text-xs font-bold text-utama hover:bg-utama-muda/80 transition-colors"
                    >
                      <ScanFace className="h-4 w-4" aria-hidden="true" />
                      <span>Coba di AR Studio</span>
                    </Link>
                  </div>
                </div>
              </details>
            ))}
          </section>
        ) : null}

        {/* Uji Pemahaman Modul (In-App Verification Check) */}
        {kuisList.length > 0 ? (
          <Card padding="lg" className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-garis pb-3">
              <div>
                <h2 className="font-judul text-xl font-bold text-teks">
                  Uji Pemahaman Modul
                </h2>
                <p className="text-xs text-teks-redup mt-0.5">
                  Kerjakan {kuisList.length} pertanyaan singkat berikut untuk
                  mencatat ketuntasan modul.
                </p>
              </div>

              {sudahSubmit && skorKuis !== null && (
                <div className="inline-flex items-center gap-1.5 rounded-md bg-sukses-muda px-3 py-1.5 text-sm font-bold tabular-nums text-sukses">
                  <Award className="h-4 w-4" aria-hidden="true" />
                  <span>Skor: {skorKuis}/100</span>
                </div>
              )}
            </div>

            <form onSubmit={handleSubmitKuis} className="space-y-5">
              {kuisList.map((soal, qIdx) => {
                const pilihanPeserta = jawabanKuis[qIdx];
                const benar = pilihanPeserta === soal.kunciIndex;

                return (
                  <fieldset
                    key={qIdx}
                    className="space-y-2.5 rounded-[14px] border border-garis/80 bg-latar/40 p-4"
                  >
                    <legend className="text-sm font-bold text-teks leading-snug">
                      {qIdx + 1}. {soal.tanya}
                    </legend>

                    <div className="space-y-2 pt-1">
                      {soal.opsi.map((teksOpsi, oIdx) => (
                        <label
                          key={oIdx}
                          className="choice-card flex min-h-[44px] items-center gap-3 rounded-[12px] px-3.5 py-2.5 text-sm text-teks cursor-pointer"
                        >
                          <input
                            type="radio"
                            name={`kuis-${qIdx}`}
                            value={oIdx}
                            checked={pilihanPeserta === oIdx}
                            onChange={() =>
                              setJawabanKuis((prev) => ({
                                ...prev,
                                [qIdx]: oIdx,
                              }))
                            }
                            className="h-4 w-4 shrink-0"
                          />
                          <span>{teksOpsi}</span>
                        </label>
                      ))}
                    </div>

                    {sudahSubmit && (
                      <div
                        className={[
                          "mt-2 flex items-start gap-2 rounded-[10px] p-3 text-xs leading-relaxed",
                          benar
                            ? "bg-sukses-muda text-sukses"
                            : "bg-bahaya/10 text-bahaya",
                        ].join(" ")}
                      >
                        {benar ? (
                          <CheckCircle2
                            className="h-4 w-4 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        ) : (
                          <AlertCircle
                            className="h-4 w-4 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        )}
                        <div>
                          <p className="font-bold">
                            {benar
                              ? "Jawaban tepat."
                              : `Jawaban yang benar: ${soal.opsi[soal.kunciIndex]}`}
                          </p>
                          <p className="mt-0.5 text-teks">{soal.pembahasan}</p>
                        </div>
                      </div>
                    )}
                  </fieldset>
                );
              })}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <Button
                  type="submit"
                  variant="primary"
                  loading={menyimpan}
                  disabled={!semuaTerjawab}
                >
                  {sudahSubmit
                    ? "Kirim Ulang Jawaban"
                    : "Periksa Jawaban dan Selesaikan Modul"}
                </Button>

                <ButtonLink href="/materi" variant="ghost" size="sm">
                  Kembali ke Daftar Modul
                </ButtonLink>
              </div>
            </form>
          </Card>
        ) : (
          <div className="flex justify-end">
            <Button
              type="button"
              variant="primary"
              loading={menyimpan}
              onClick={handleTandaiSelesai}
            >
              Tandai Modul Selesai
            </Button>
          </div>
        )}
      </IsiModul>
    </div>
  );
}
