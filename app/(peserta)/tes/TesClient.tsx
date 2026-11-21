"use client";

import React, { useEffect, useState } from "react";
import {
  Info,
  ClipboardList,
  Monitor,
  Star,
  Check,
  ExternalLink,
  ChevronLeft,
  CheckCircle2,
  AlertCircle,
  Clock,
  Award,
  ArrowRight,
} from "lucide-react";
import { Header } from "@/components/ui/Header";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import {
  bacaProgresLokal,
  gabungProgresLokal,
  kirimAtauAntreProgres,
  tandaiTesLokal,
} from "@/lib/progres-lokal";
import type {
  JenisTesEnum,
  PernyataanAngket,
  SoalPilihanGanda,
  StatusTesServer,
} from "@/lib/konten-types";

export interface TautanTesItem {
  id: string;
  jenis: JenisTesEnum;
  url: string;
  aktif: boolean;
  judul?: string;
  deskripsi?: string;
  durasiMenit?: number;
  soalJson?: Array<SoalPilihanGanda | PernyataanAngket> | null;
}

const META_TES: Record<
  JenisTesEnum,
  {
    judulDefault: string;
    kelompok: "sebelum" | "setelah";
    urutan: number;
    tipe: "ujian" | "angket";
  }
> = {
  PRETEST: {
    judulDefault: "Pretest",
    kelompok: "sebelum",
    urutan: 1,
    tipe: "ujian",
  },
  ANGKET_LITERASI_DIGITAL: {
    judulDefault: "Angket Literasi Digital",
    kelompok: "sebelum",
    urutan: 2,
    tipe: "angket",
  },
  ANGKET_EFIKASI_DIRI: {
    judulDefault: "Angket Efikasi Diri",
    kelompok: "sebelum",
    urutan: 3,
    tipe: "angket",
  },
  POSTTEST: {
    judulDefault: "Posttest",
    kelompok: "setelah",
    urutan: 4,
    tipe: "ujian",
  },
};

const SKALA_LIKERT = [
  { nilai: 1, label: "Sangat Tidak Setuju", singkat: "STS" },
  { nilai: 2, label: "Tidak Setuju", singkat: "TS" },
  { nilai: 3, label: "Netral", singkat: "N" },
  { nilai: 4, label: "Setuju", singkat: "S" },
  { nilai: 5, label: "Sangat Setuju", singkat: "SS" },
] as const;

function IkonTes({ jenis }: { jenis: JenisTesEnum }) {
  switch (jenis) {
    case "PRETEST":
      return <ClipboardList className="h-5 w-5 text-utama" aria-hidden="true" />;
    case "ANGKET_LITERASI_DIGITAL":
      return <Monitor className="h-5 w-5 text-utama" aria-hidden="true" />;
    case "ANGKET_EFIKASI_DIRI":
      return <Star className="h-5 w-5 text-utama" aria-hidden="true" />;
    case "POSTTEST":
      return <Check className="h-5 w-5 text-white" aria-hidden="true" />;
  }
}

export function TesClient({ daftarTes }: { daftarTes: TautanTesItem[] }) {
  const { showToast } = useToast();
  const [dibukaJenis, setDibukaJenis] = useState<string[]>([]);
  const [statusMap, setStatusMap] = useState<Record<string, StatusTesServer>>(
    {}
  );
  const [aktifTes, setAktifTes] = useState<TautanTesItem | null>(null);
  const [jawaban, setJawaban] = useState<Record<string, number>>({});
  const [menyimpan, setMenyimpan] = useState(false);
  const [hasilSubmit, setHasilSubmit] = useState<{
    nilai: number;
    benar?: number | null;
    totalSoal?: number | null;
    jawaban: Record<string, number>;
  } | null>(null);

  useEffect(() => {
    setDibukaJenis(bacaProgresLokal().tesJenis);

    fetch("/api/konten")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: { progres?: { tes?: StatusTesServer[] } | null } | null
        ) => {
          if (data?.progres?.tes) {
            const map: Record<string, StatusTesServer> = {};
            for (const t of data.progres.tes) {
              map[t.jenis] = t;
            }
            setStatusMap(map);
            const gabungan = gabungProgresLokal({
              tesJenis: data.progres.tes.map((t) => t.jenis),
            });
            setDibukaJenis(gabungan.tesJenis);
          }
        }
      )
      .catch(() => {});
  }, []);

  const urutTes = [...daftarTes].sort(
    (a, b) => META_TES[a.jenis].urutan - META_TES[b.jenis].urutan
  );
  const sebelumBelajar = urutTes.filter(
    (t) => META_TES[t.jenis].kelompok === "sebelum"
  );
  const setelahPraktik = urutTes.filter(
    (t) => META_TES[t.jenis].kelompok === "setelah"
  );

  const bukaRunner = (tes: TautanTesItem) => {
    const updated = tandaiTesLokal(tes.jenis);
    setDibukaJenis(updated.tesJenis);
    kirimAtauAntreProgres("/api/progres/tes", { jenis: tes.jenis }).catch(
      () => {}
    );

    const statusLama = statusMap[tes.jenis];
    setAktifTes(tes);
    if (statusLama?.selesaiAt && statusLama.nilai != null) {
      setJawaban(statusLama.jawabanJson ?? {});
      setHasilSubmit({
        nilai: statusLama.nilai,
        benar: statusLama.benar,
        totalSoal: statusLama.totalSoal,
        jawaban: statusLama.jawabanJson ?? {},
      });
    } else {
      setJawaban({});
      setHasilSubmit(null);
    }
  };

  const handleKirimJawaban = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aktifTes) return;
    const soalList = aktifTes.soalJson ?? [];
    if (soalList.length === 0) return;

    const belumTerjawab = soalList.filter((s) => jawaban[s.id] === undefined);
    if (belumTerjawab.length > 0) {
      showToast(
        `Masih ada ${belumTerjawab.length} butir yang belum dijawab`,
        "warning"
      );
      return;
    }

    setMenyimpan(true);
    try {
      const res = await fetch("/api/progres/tes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jenis: aktifTes.jenis,
          jawaban,
          selesai: true,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        status?: StatusTesServer;
        error?: string;
      };

      if (!res.ok) {
        showToast(data.error || "Gagal menyimpan jawaban tes", "error");
        return;
      }

      const statusBaru = data.status;
      if (statusBaru) {
        setStatusMap((prev) => ({ ...prev, [aktifTes.jenis]: statusBaru }));
        setHasilSubmit({
          nilai: statusBaru.nilai ?? 0,
          benar: statusBaru.benar,
          totalSoal: statusBaru.totalSoal,
          jawaban,
        });
      }
      showToast("Jawaban berhasil disimpan dan dinilai", "success");
    } catch {
      await kirimAtauAntreProgres("/api/progres/tes", {
        jenis: aktifTes.jenis,
        jawaban,
        selesai: true,
      });
      showToast("Tersimpan di antrean offline dan akan dikirim saat online", "info");
    } finally {
      setMenyimpan(false);
    }
  };

  // --- TAMPILAN RUNNER IN-APP (UJIAN / ANGKET) ---
  if (aktifTes) {
    const meta = META_TES[aktifTes.jenis];
    const soalList = aktifTes.soalJson ?? [];
    const terjawab = soalList.filter((s) => jawaban[s.id] !== undefined).length;
    const isUjian = meta.tipe === "ujian";

    return (
      <>
        <Header
          title={aktifTes.judul || meta.judulDefault}
          showBack
          onBack={() => setAktifTes(null)}
          showMenu={false}
        />

        <main className="mx-auto max-w-md md:max-w-3xl px-4 pt-4 pb-10 space-y-5 animate-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setAktifTes(null)}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-[10px] px-2 text-sm font-semibold text-teks-redup hover:bg-utama-muda/40 hover:text-teks cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Kembali ke Daftar Evaluasi</span>
            </button>

            <span className="inline-flex items-center gap-1.5 rounded-md border border-garis bg-permukaan px-2.5 py-1 text-xs font-semibold tabular-nums text-teks">
              <Clock className="h-3.5 w-3.5 text-utama" aria-hidden="true" />
              <span>
                Terjawab {terjawab} dari {soalList.length}
              </span>
            </span>
          </div>

          {/* Kartu Ringkasan Hasil Bila Sudah Selesai */}
          {hasilSubmit && (
            <Card
              padding="lg"
              className="border-sukses/40 bg-sukses-muda/40 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-sukses text-white">
                    <Award className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-sukses">
                      Evaluasi Tercatat
                    </p>
                    <h2 className="font-judul text-xl font-bold text-teks">
                      {isUjian
                        ? `Nilai: ${Math.round(hasilSubmit.nilai)} / 100`
                        : `Skor Indeks: ${Math.round(hasilSubmit.nilai)}%`}
                    </h2>
                    {isUjian &&
                      hasilSubmit.benar != null &&
                      hasilSubmit.totalSoal != null && (
                        <p className="text-xs text-teks-redup">
                          Benar {hasilSubmit.benar} dari {hasilSubmit.totalSoal}{" "}
                          soal
                        </p>
                      )}
                  </div>
                </div>

                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setHasilSubmit(null);
                    setJawaban({});
                  }}
                >
                  Kerjakan Ulang
                </Button>
              </div>
            </Card>
          )}

          {/* Form Butir Soal / Pernyataan Likert */}
          <form onSubmit={handleKirimJawaban} className="space-y-4">
            {soalList.map((butir, idx) => {
              if (isUjian) {
                const soal = butir as SoalPilihanGanda;
                const terpilih = jawaban[soal.id];
                const benar = hasilSubmit
                  ? terpilih === soal.kunciIndex
                  : false;

                return (
                  <Card key={soal.id} padding="md">
                    <fieldset className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-utama">
                          Soal {idx + 1}
                        </span>
                        {soal.kompetensi && (
                          <span className="rounded-md bg-latar px-2 py-0.5 text-[11px] font-medium text-teks-redup">
                            {soal.kompetensi}
                          </span>
                        )}
                      </div>

                      <legend className="text-sm sm:text-base font-bold text-teks leading-snug">
                        {soal.pertanyaan}
                      </legend>

                      <div className="space-y-2 pt-1">
                        {soal.opsi.map((opsiTeks, oIdx) => {
                          const huruf = String.fromCharCode(65 + oIdx);
                          return (
                            <label
                              key={oIdx}
                              className="choice-card flex min-h-[46px] items-center gap-3 rounded-[12px] px-3.5 py-2.5 text-sm text-teks cursor-pointer"
                            >
                              <input
                                type="radio"
                                name={`soal-${soal.id}`}
                                value={oIdx}
                                disabled={Boolean(hasilSubmit)}
                                checked={terpilih === oIdx}
                                onChange={() =>
                                  setJawaban((prev) => ({
                                    ...prev,
                                    [soal.id]: oIdx,
                                  }))
                                }
                                className="h-4 w-4 shrink-0"
                              />
                              <span className="font-bold text-utama">
                                {huruf}.
                              </span>
                              <span>{opsiTeks}</span>
                            </label>
                          );
                        })}
                      </div>

                      {hasilSubmit && (
                        <div
                          className={[
                            "flex items-start gap-2 rounded-[12px] p-3 text-xs leading-relaxed",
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
                                ? "Jawaban benar."
                                : `Kunci jawaban: ${soal.opsi[soal.kunciIndex]}`}
                            </p>
                            {soal.pembahasan && (
                              <p className="mt-0.5 text-teks">
                                {soal.pembahasan}
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </fieldset>
                  </Card>
                );
              }

              // Pernyataan Angket Likert 1-5
              const item = butir as PernyataanAngket;
              const terpilih = jawaban[item.id];

              return (
                <Card key={item.id} padding="md">
                  <fieldset className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-utama">
                        Pernyataan {idx + 1}
                      </span>
                      {item.dimensi && (
                        <span className="rounded-md bg-latar px-2 py-0.5 text-[11px] font-medium text-teks-redup">
                          {item.dimensi}
                        </span>
                      )}
                    </div>

                    <legend className="text-sm sm:text-base font-semibold text-teks leading-snug">
                      {item.pernyataan}
                    </legend>

                    <div className="grid grid-cols-5 gap-2 pt-1">
                      {SKALA_LIKERT.map((skala) => (
                        <label
                          key={skala.nilai}
                          title={skala.label}
                          className="choice-card flex flex-col items-center justify-center gap-1 rounded-[12px] p-2.5 text-center cursor-pointer"
                        >
                          <input
                            type="radio"
                            name={`angket-${item.id}`}
                            value={skala.nilai}
                            disabled={Boolean(hasilSubmit)}
                            checked={terpilih === skala.nilai}
                            onChange={() =>
                              setJawaban((prev) => ({
                                ...prev,
                                [item.id]: skala.nilai,
                              }))
                            }
                            className="h-4 w-4"
                          />
                          <span className="text-sm font-bold text-teks">
                            {skala.nilai}
                          </span>
                          <span className="text-[10px] font-medium text-teks-redup leading-tight">
                            {skala.singkat}
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </Card>
              );
            })}

            {!hasilSubmit && soalList.length > 0 && (
              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  loading={menyimpan}
                >
                  {isUjian ? "Kirim Jawaban dan Lihat Nilai" : "Simpan Jawaban Angket"}
                </Button>
              </div>
            )}
          </form>
        </main>
      </>
    );
  }

  // --- TAMPILAN DAFTAR EVALUASI & ANGKET ---
  return (
    <>
      <Header
        title="Tes dan Angket"
        showBack
        backHref="/beranda"
        showMenu={false}
      />

      <main className="mx-auto max-w-md md:max-w-5xl px-4 md:px-6 pt-4 pb-10 space-y-6">
        <div className="flex flex-col gap-2 border-b border-garis pb-4">
          <p className="text-xs font-bold uppercase tracking-wider text-utama">
            Evaluasi Kompetensi dan Instrumen Penelitian
          </p>
          <h1 className="font-judul text-2xl sm:text-3xl font-bold text-teks">
            Tes dan Angket
          </h1>
          <p className="text-sm text-teks-redup">
            Seluruh evaluasi dapat dikerjakan langsung di aplikasi ini. Hasil
            otomatis tercatat pada rekap angkatan instruktur.
          </p>
        </div>

        <div className="flex items-start gap-3 rounded-[16px] border border-peringatan/20 bg-peringatan-muda p-4 text-sm text-[#6B4A1B]">
          <Info
            className="h-5 w-5 shrink-0 mt-0.5 text-peringatan"
            aria-hidden="true"
          />
          <p className="leading-relaxed">
            Kerjakan Pretest dan angket sebelum mempelajari materi, lalu
            kerjakan Posttest setelah menyelesaikan praktik rias sikatri.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          {/* Kelompok SEBELUM BELAJAR */}
          {sebelumBelajar.length > 0 && (
            <section className="space-y-3" aria-label="Sebelum belajar">
              <h2 className="font-isi text-xs font-bold uppercase tracking-wider text-teks-redup">
                SEBELUM BELAJAR
              </h2>

              {sebelumBelajar.map((tes) => {
                const status = statusMap[tes.jenis];
                const sudah =
                  Boolean(status?.selesaiAt) || dibukaJenis.includes(tes.jenis);
                const punyaSoal = (tes.soalJson?.length ?? 0) > 0;
                const judul = tes.judul || META_TES[tes.jenis].judulDefault;

                return (
                  <Card
                    key={tes.id}
                    padding="md"
                    className="space-y-3"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-utama-muda">
                        <IkonTes jenis={tes.jenis} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-teks">{judul}</p>
                        {tes.deskripsi && (
                          <p className="mt-0.5 text-xs text-teks-redup leading-relaxed">
                            {tes.deskripsi}
                          </p>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <span
                            className={[
                              "rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums",
                              sudah
                                ? "bg-sukses-muda text-sukses"
                                : "bg-latar text-teks-redup",
                            ].join(" ")}
                          >
                            {status?.nilai != null
                              ? META_TES[tes.jenis].tipe === "ujian"
                                ? `Selesai · Nilai ${Math.round(status.nilai)}/100`
                                : `Selesai · Skor ${Math.round(status.nilai)}%`
                              : sudah
                                ? "Sudah dikerjakan"
                                : "Belum dikerjakan"}
                          </span>
                          <span className="text-xs text-teks-redup">
                            {tes.soalJson?.length ?? 0} butir ·{" "}
                            {tes.durasiMenit ?? 15} mnt
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-garis/60 pt-2.5">
                      {punyaSoal ? (
                        <Button
                          type="button"
                          variant={status?.selesaiAt ? "soft" : "primary"}
                          size="sm"
                          rightIcon={<ArrowRight className="h-4 w-4" />}
                          onClick={() => bukaRunner(tes)}
                        >
                          {status?.selesaiAt
                            ? "Lihat Hasil dan Pembahasan"
                            : "Kerjakan Sekarang"}
                        </Button>
                      ) : null}

                      <a
                        href={tes.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          tandaiTesLokal(tes.jenis);
                          kirimAtauAntreProgres("/api/progres/tes", {
                            jenis: tes.jenis,
                          }).catch(() => {});
                        }}
                        aria-label={`Buka ${judul} di tautan eksternal`}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-[10px] px-2.5 text-xs font-semibold text-teks-redup hover:bg-latar hover:text-utama"
                      >
                        <span>Form Eksternal</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </Card>
                );
              })}
            </section>
          )}

          {/* Kelompok SETELAH PRAKTIK */}
          {setelahPraktik.length > 0 && (
            <section className="space-y-3" aria-label="Setelah praktik">
              <h2 className="font-isi text-xs font-bold uppercase tracking-wider text-teks-redup">
                SETELAH PRAKTIK
              </h2>

              {setelahPraktik.map((tes) => {
                const status = statusMap[tes.jenis];
                const sudah =
                  Boolean(status?.selesaiAt) || dibukaJenis.includes(tes.jenis);
                const punyaSoal = (tes.soalJson?.length ?? 0) > 0;
                const judul = tes.judul || META_TES[tes.jenis].judulDefault;

                return (
                  <div
                    key={tes.id}
                    className="rounded-xl border border-utama-gelap bg-utama-gelap p-5 text-white space-y-4"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/15">
                        <IkonTes jenis={tes.jenis} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-lg font-bold text-white">{judul}</p>
                        {tes.deskripsi && (
                          <p className="mt-0.5 text-xs text-white/85 leading-relaxed">
                            {tes.deskripsi}
                          </p>
                        )}
                        <p className="mt-2 inline-flex rounded-md bg-white/15 px-2.5 py-0.5 text-xs font-semibold text-white tabular-nums">
                          {status?.nilai != null
                            ? `Selesai · Nilai ${Math.round(status.nilai)}/100`
                            : sudah
                              ? "Sudah dibuka"
                              : "Dibuka setelah praktik selesai"}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/20 pt-3">
                      {punyaSoal && (
                        <button
                          type="button"
                          onClick={() => bukaRunner(tes)}
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-white px-4 text-sm font-bold text-utama hover:bg-utama-muda transition-colors cursor-pointer"
                        >
                          <span>
                            {status?.selesaiAt
                              ? "Lihat Nilai dan Pembahasan"
                              : "Mulai Posttest"}
                          </span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}

                      <a
                        href={tes.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          tandaiTesLokal(tes.jenis);
                          kirimAtauAntreProgres("/api/progres/tes", {
                            jenis: tes.jenis,
                          }).catch(() => {});
                        }}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-[10px] px-2.5 text-xs font-semibold text-white/90 hover:bg-white/15"
                      >
                        <span>Form Eksternal</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </section>
          )}
        </div>

        {daftarTes.length === 0 && (
          <Card padding="lg" className="text-center">
            <p className="text-sm text-teks-redup">
              Belum ada tautan tes atau angket yang diaktifkan oleh instruktur.
            </p>
          </Card>
        )}
      </main>
    </>
  );
}
