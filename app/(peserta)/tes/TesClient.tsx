"use client";

import { useRouter } from "next/navigation";

import { kepalaPermintaanPeserta } from "@/lib/cakupan-peserta";
import { usePesertaId } from "@/components/ui/CakupanPeserta";

import React, { useCallback, useEffect, useState } from "react";
import {
  Info,
  ClipboardList,
  Monitor,
  Star,
  Check,
  ChevronLeft,
  Clock,
  Award,
  ArrowRight,
} from "lucide-react";
import { Header } from "@/components/ui/Header";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import {
  bacaTesMenungguSinkron,
  EVENT_TES_TERSINKRON,
  gabungProgresLokal,
  type DetailTesTersinkron,
  kirimAtauAntreProgres,
  tandaiTesLokal,
} from "@/lib/progres-lokal";
import { evaluasiTercatat } from "@/lib/konten-types";
import type {
  JenisTesEnum,
  PernyataanAngket,
  SoalPilihanGanda,
  StatusTesServer,
} from "@/lib/konten-types";

type SoalPeserta = Pick<SoalPilihanGanda, "id" | "pertanyaan" | "opsi" | "kompetensi">;

export interface TautanTesItem {
  id: string;
  jenis: JenisTesEnum;
  aktif: boolean;
  judul?: string;
  deskripsi?: string;
  durasiMenit?: number;
  soalJson?: Array<SoalPeserta | PernyataanAngket> | null;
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
  { nilai: 3, label: "Ragu-ragu", singkat: "RR" },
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

export function TesClient({
  daftarTes,
  statusAwal,
}: {
  daftarTes: TautanTesItem[];
  statusAwal: StatusTesServer[];
}) {
  const pesertaId = usePesertaId();
  const { showToast } = useToast();
  const [dibukaJenis, setDibukaJenis] = useState<string[]>(() => statusAwal.map((status) => status.jenis));
  const router = useRouter();
  const [statusMap, setStatusMap] = useState<Record<string, StatusTesServer>>(
    () => Object.fromEntries(statusAwal.map((status) => [status.jenis, status]))
  );
  const [aktifTes, setAktifTes] = useState<TautanTesItem | null>(null);
  const [jawaban, setJawaban] = useState<Record<string, number>>({});
  const [menyimpan, setMenyimpan] = useState(false);
  const [tesMenunggu, setTesMenunggu] = useState<string[]>([]);
  const [ulangAngket, setUlangAngket] = useState(false);
  const menunggu = aktifTes ? tesMenunggu.includes(aktifTes.jenis) : false;
  const statusAktif = aktifTes && statusMap[aktifTes.jenis];
  const hasilSubmit = !ulangAngket && !menunggu && evaluasiTercatat(statusAktif) ? statusAktif : null;

  const perbaruiHasilTes = useCallback(async (jenis: string[], signal?: AbortSignal) => {
    const res = await fetch("/api/progres/tes", {
      headers: kepalaPermintaanPeserta(pesertaId), cache: "no-store", signal,
    });
    if (!res.ok) throw new Error("Hasil tes belum dapat dimuat.");
    const { status } = await res.json() as { status: StatusTesServer[] };
    const hasil = status.filter((item) => jenis.includes(item.jenis));
    if (signal?.aborted) return;
    setStatusMap((prev) => ({ ...prev, ...Object.fromEntries(hasil.map((item) => [item.jenis, item])) }));
    setTesMenunggu(bacaTesMenungguSinkron(pesertaId));
  }, [pesertaId]);

  useEffect(() => {
    setTesMenunggu(bacaTesMenungguSinkron(pesertaId));
    const controller = new AbortController();
    function sesudahSinkron(event: Event) {
      const data = (event as CustomEvent<DetailTesTersinkron>).detail;
      if (data.pesertaId === pesertaId) {
        void perbaruiHasilTes(data.jenis, controller.signal).catch(() => {});
      }
    }
    window.addEventListener(EVENT_TES_TERSINKRON, sesudahSinkron);
    return () => {
      controller.abort();
      window.removeEventListener(EVENT_TES_TERSINKRON, sesudahSinkron);
    };
  }, [pesertaId, perbaruiHasilTes]);

  useEffect(() => {
    const gabungan = gabungProgresLokal(pesertaId, {
      tesJenis: statusAwal.map((status) => status.jenis),
    });
    setDibukaJenis(gabungan.tesJenis);
  }, [pesertaId, statusAwal]);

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
    const statusLama = statusMap[tes.jenis];
    const sudah = evaluasiTercatat(statusLama);
    setAktifTes(tes);
    setJawaban(sudah ? statusLama?.jawabanJson ?? {} : {});
    setUlangAngket(false);
    if (sudah || tesMenunggu.includes(tes.jenis)) return;

    const updated = tandaiTesLokal(pesertaId, tes.jenis);
    setDibukaJenis(updated.tesJenis);
    kirimAtauAntreProgres(pesertaId, "/api/progres/tes", { jenis: tes.jenis }).catch(
      () => {}
    );
  };

  const handleKirimJawaban = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aktifTes || hasilSubmit || menunggu || menyimpan) return;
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
    const body = { jenis: aktifTes.jenis, instrumenId: aktifTes.id, jawaban, selesai: true };
    try {
      const res = await fetch("/api/progres/tes", {
        method: "POST",
        headers: kepalaPermintaanPeserta(pesertaId, { "Content-Type": "application/json" }),
        body: JSON.stringify(body),
      }).catch(() => null);

      if (!res) {
        const terkirim = await kirimAtauAntreProgres(pesertaId, "/api/progres/tes", body);
        if (terkirim) {
          await perbaruiHasilTes([aktifTes.jenis]);
        } else {
          const antrean = bacaTesMenungguSinkron(pesertaId);
          if (!antrean.includes(aktifTes.jenis)) throw new Error("Jawaban belum dapat disimpan di perangkat. Coba lagi saat online.");
          setTesMenunggu(antrean);
        }
        setUlangAngket(false);
        return;
      }

      const data = (await res.json().catch(() => ({}))) as {
        status?: StatusTesServer;
        error?: string;
      };
      const statusBaru = data.status;
      if (!res.ok || !statusBaru) {
        showToast(data.error || "Gagal menyimpan jawaban tes", "error");
        return;
      }

      if (statusBaru.selesaiAt) router.refresh();
      setStatusMap((prev) => ({ ...prev, [aktifTes.jenis]: statusBaru }));
      setUlangAngket(false);
      setJawaban(statusBaru.jawabanJson ?? {});
      showToast("Jawaban berhasil disimpan dan dinilai", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Gagal menyimpan jawaban tes", "error");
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
              className="inline-flex min-h-[44px] items-center gap-1 rounded-[10px] px-2 text-sm font-semibold text-teks-redup hover:bg-utama-muda/40 hover:text-teks cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Kembali ke Daftar Evaluasi</span>
            </button>

            {!hasilSubmit && !menunggu && (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-garis bg-permukaan px-2.5 py-1 text-xs font-semibold tabular-nums text-teks">
                <Clock className="h-3.5 w-3.5 text-utama" aria-hidden="true" />
                <span>
                  Terjawab {terjawab} dari {soalList.length}
                </span>
              </span>
            )}
          </div>

          {menunggu && (
            <Card padding="lg" role="status" className="space-y-1 border-peringatan/30 bg-peringatan-muda">
              <h2 className="font-judul text-xl font-bold text-teks">Menunggu sinkronisasi</h2>
              <p className="text-sm text-teks-redup">Jawaban ada di perangkat ini. Nilai muncul setelah jawaban dikirim saat koneksi pulih.</p>
            </Card>
          )}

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
                      {hasilSubmit.nilai == null
                        ? "Nilai belum tersedia"
                        : isUjian
                          ? `Nilai: ${Math.round(hasilSubmit.nilai)} / 100`
                          : `Skor Indeks: ${Math.round(hasilSubmit.nilai)}%`}
                    </h2>
                    {isUjian &&
                      hasilSubmit.benar != null &&
                      hasilSubmit.totalSoal != null && (
                        <p className="text-xs text-teks-redup">
                          {hasilSubmit.revisiNilai ? "Jawaban awal: " : ""}
                          Benar {hasilSubmit.benar} dari {hasilSubmit.totalSoal}{" "}
                          soal
                        </p>
                      )}
                  </div>
                </div>

                {!isUjian && soalList.length > 0 && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setUlangAngket(true);
                      setJawaban({});
                    }}
                  >
                    Isi Ulang Angket
                  </Button>
                )}
              </div>
            </Card>
          )}

          {/* Form Butir Soal / Pernyataan Likert */}
          <form onSubmit={handleKirimJawaban} className="space-y-4">
            {(menunggu || (isUjian && hasilSubmit) ? [] : soalList).map((butir, idx) => {
              if (isUjian) {
                const soal = butir as SoalPeserta;
                const terpilih = jawaban[soal.id];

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
                    </fieldset>
                  </Card>
                );
              }

              // Pernyataan Angket Likert 1-5
              const item = butir as PernyataanAngket;
              const terpilih = hasilSubmit?.jawabanJson?.[item.id] ?? jawaban[item.id];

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

            {!hasilSubmit && !menunggu && soalList.length > 0 && (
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
            Selesaikan kedua angket dan pretest untuk membuka materi, Studio AR, dan praktik. Lalu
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
                const sudah = evaluasiTercatat(status);
                const tertunda = tesMenunggu.includes(tes.jenis);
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
                            {tertunda ? "Menunggu sinkronisasi" : status?.nilai != null
                              ? META_TES[tes.jenis].tipe === "ujian"
                                ? `Selesai · Nilai ${Math.round(status.nilai)}/100`
                                : `Selesai · Skor ${Math.round(status.nilai)}%`
                              : sudah
                                ? "Selesai"
                                : dibukaJenis.includes(tes.jenis) ? "Sudah dibuka" : "Belum dikerjakan"}
                          </span>
                          <span className="text-xs text-teks-redup">
                            {tes.soalJson?.length ?? 0} butir ·{" "}
                            {tes.durasiMenit ?? 15} mnt
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-garis/60 pt-2.5">
                      {(tertunda || sudah || punyaSoal) && (
                        <Button
                          type="button"
                          variant={tertunda || sudah ? "soft" : "primary"}
                          size="sm"
                          rightIcon={<ArrowRight className="h-4 w-4" />}
                          onClick={() => bukaRunner(tes)}
                        >
                          {tertunda ? "Lihat status pengiriman" : sudah
                            ? META_TES[tes.jenis].tipe === "ujian" ? "Lihat Nilai" : "Lihat Hasil"
                            : "Kerjakan Sekarang"}
                        </Button>
                      )}

                      {!tertunda && !sudah && !punyaSoal && <p className="text-sm text-teks-redup">Soal sedang disiapkan oleh instruktur.</p>}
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
                const sudah = evaluasiTercatat(status);
                const tertunda = tesMenunggu.includes(tes.jenis);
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
                          {tertunda ? "Menunggu sinkronisasi" : status?.nilai != null
                            ? `Selesai · Nilai ${Math.round(status.nilai)}/100`
                            : sudah
                              ? "Selesai"
                              : dibukaJenis.includes(tes.jenis) ? "Sudah dibuka" : "Belum dikerjakan"}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/20 pt-3">
                      {(tertunda || sudah || punyaSoal) && (
                        <button
                          type="button"
                          onClick={() => bukaRunner(tes)}
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-white px-4 text-sm font-bold text-utama hover:bg-utama-muda transition-colors cursor-pointer"
                        >
                          <span>
                            {tertunda ? "Lihat status pengiriman" : sudah ? "Lihat Nilai" : "Mulai Posttest"}
                          </span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}

                      {!tertunda && !sudah && !punyaSoal && <p className="text-sm text-white/85">Soal sedang disiapkan oleh instruktur.</p>}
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
              Belum ada tes atau angket yang aktif untuk angkatan ini.
            </p>
          </Card>
        )}
      </main>
    </>
  );
}
