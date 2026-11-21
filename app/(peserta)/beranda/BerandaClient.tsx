"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ChevronRight,
  Download,
  Pencil,
  Check,
  X,
  ScanFace,
  ShieldCheck,
  Award,
  BookOpen,
  ClipboardCheck,
} from "lucide-react";
import { Header } from "@/components/ui/Header";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import {
  bacaNamaPanggilan,
  bacaProgresLokal,
  gabungProgresLokal,
  simpanNamaPanggilan,
  sinkronkanAntrianProgres,
  usePwaInstall,
  type ProgresLokal,
} from "@/lib/progres-lokal";
import type { ProgresMateriServer, StatusTesServer } from "@/lib/konten-types";

export interface SikatriPreview {
  id: string;
  slug: string;
  nama: string;
  gambarUrl: string;
}

interface BerandaClientProps {
  totalMateri: number;
  totalLangkah: number;
  daftarSikatri?: SikatriPreview[];
  kodeUnit?: string;
  judulUnit?: string;
}

interface KontenResponse {
  angkatan?: {
    nama?: string;
    kodeUnit?: string;
    judulUnit?: string;
  } | null;
  progres?: {
    materi?: ProgresMateriServer[];
    langkah?: Array<{ langkahId: string }>;
    tes?: StatusTesServer[];
    jumlahSesiAR?: number;
  } | null;
}

export function BerandaClient({
  totalMateri,
  totalLangkah,
  kodeUnit: initialKodeUnit = "S.96KEC01.032.2",
  judulUnit: initialJudulUnit = "Rias Wajah Sikatri (Korektif Kelainan Kulit Wajah)",
}: BerandaClientProps) {
  const { showToast } = useToast();
  const { bisaDipasang, terpasang, pasangAplikasi } = usePwaInstall();

  const [namaPanggilan, setNamaPanggilan] = useState("");
  const [editNama, setEditNama] = useState(false);
  const [draftNama, setDraftNama] = useState("");
  const [kodeUnit, setKodeUnit] = useState(initialKodeUnit);
  const [judulUnit, setJudulUnit] = useState(initialJudulUnit);
  const [progres, setProgres] = useState<ProgresLokal>({
    materiIds: [],
    langkahIds: [],
    tesJenis: [],
    sudahCobaAr: false,
  });
  const [tesMap, setTesMap] = useState<Record<string, StatusTesServer>>({});
  const [jumlahSesiAr, setJumlahSesiAr] = useState(0);

  useEffect(() => {
    setNamaPanggilan(bacaNamaPanggilan());
    setProgres(bacaProgresLokal());

    sinkronkanAntrianProgres().catch(() => {});

    fetch("/api/konten")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: KontenResponse | null) => {
        if (data?.angkatan?.kodeUnit) setKodeUnit(data.angkatan.kodeUnit);
        if (data?.angkatan?.judulUnit) setJudulUnit(data.angkatan.judulUnit);
        if (data?.progres) {
          const map: Record<string, StatusTesServer> = {};
          for (const t of data.progres.tes ?? []) {
            map[t.jenis] = t;
          }
          setTesMap(map);
          setJumlahSesiAr(data.progres.jumlahSesiAR ?? 0);

          setProgres(
            gabungProgresLokal({
              materiIds: data.progres.materi?.map((m) => m.materiId) ?? [],
              langkahIds: data.progres.langkah?.map((l) => l.langkahId) ?? [],
              tesJenis: data.progres.tes?.map((t) => t.jenis) ?? [],
              sudahCobaAr: (data.progres.jumlahSesiAR ?? 0) > 0,
            })
          );
        }
      })
      .catch(() => {});
  }, []);

  const pretestStatus = tesMap["PRETEST"];
  const posttestStatus = tesMap["POSTTEST"];
  const literasiStatus = tesMap["ANGKET_LITERASI_DIGITAL"];
  const efikasiStatus = tesMap["ANGKET_EFIKASI_DIRI"];

  const pretestSelesai =
    Boolean(pretestStatus?.selesaiAt) || progres.tesJenis.includes("PRETEST");
  const jumlahMateriDibuka = Math.min(progres.materiIds.length, totalMateri);
  const materiSelesai = totalMateri > 0 && jumlahMateriDibuka >= totalMateri;
  const arSelesai = progres.sudahCobaAr || jumlahSesiAr > 0;
  const praktikDanPosttestSelesai =
    Boolean(posttestStatus?.selesaiAt) ||
    progres.tesJenis.includes("POSTTEST") ||
    (totalLangkah > 0 && progres.langkahIds.length >= totalLangkah);

  const totalLangkahSelesai = [
    pretestSelesai,
    materiSelesai,
    arSelesai,
    praktikDanPosttestSelesai,
  ].filter(Boolean).length;

  const persenProgres = Math.round((totalLangkahSelesai / 4) * 100);

  const handleSimpanNama = (e: React.FormEvent) => {
    e.preventDefault();
    const bersih = draftNama.trim();
    simpanNamaPanggilan(bersih);
    setNamaPanggilan(bersih);
    setEditNama(false);
    showToast("Nama sapaan tersimpan di HP ini", "success");
  };

  const handlePasangPwa = async () => {
    if (bisaDipasang) {
      const hasil = await pasangAplikasi();
      if (hasil === "accepted") {
        showToast("Aplikasi sedang dipasang ke layar utama", "success");
      }
    } else {
      showToast(
        "Buka menu titik tiga Chrome lalu pilih Tambahkan ke layar utama",
        "info"
      );
    }
  };

  return (
    <>
      <Header title="Sikatri AR Lab" showMenu />

      <main className="mx-auto max-w-md md:max-w-6xl px-4 md:px-6 pt-4 pb-10 space-y-6">
        {/* Kartu Header Workspace Editorial */}
        <section
          aria-label="Ringkasan belajar"
          className="rounded-xl border border-utama-gelap bg-utama-gelap p-5 sm:p-7 text-white"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-7 space-y-3">
              {editNama ? (
                <form
                  onSubmit={handleSimpanNama}
                  className="flex items-center gap-2 max-w-sm"
                >
                  <input
                    type="text"
                    value={draftNama}
                    onChange={(e) => setDraftNama(e.target.value)}
                    placeholder="Nama panggilan (opsional)"
                    maxLength={40}
                    autoFocus
                    className="min-h-[44px] flex-1 rounded-lg border border-white/25 bg-white/15 px-3 text-sm text-white placeholder:text-white/70 focus:bg-white/20 focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Simpan nama"
                    className="flex h-11 w-11 items-center justify-center rounded-lg bg-white/20 hover:bg-white/30 cursor-pointer"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditNama(false)}
                    aria-label="Batal"
                    className="flex h-11 w-11 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </form>
              ) : (
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <span className="font-semibold text-white/95">
                    Halo, {namaPanggilan || "Peserta"}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftNama(namaPanggilan);
                      setEditNama(true);
                    }}
                    aria-label="Ubah nama panggilan"
                    className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-white/25 bg-white/10 px-2.5 py-1 text-xs font-medium text-white/90 hover:bg-white/20 transition-colors cursor-pointer"
                  >
                    <Pencil className="h-3 w-3" aria-hidden="true" />
                    <span>Ubah sapaan</span>
                  </button>
                </div>
              )}

              <div>
                <p className="text-xs font-medium text-white/80">
                  Unit SKKNI {kodeUnit} · UPT BLK Jember
                </p>
                <h2 className="mt-1 font-judul text-2xl sm:text-3xl font-bold leading-tight">
                  Rias Wajah Sikatri
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-white/85 max-w-xl">
                  {judulUnit}
                </p>
              </div>

              <div className="pt-1 max-w-lg">
                <div className="flex items-center justify-between text-xs font-semibold text-white/95 tabular-nums">
                  <span>Progres belajar</span>
                  <span>
                    {totalLangkahSelesai} dari 4 tahap ({persenProgres}%)
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={totalLangkahSelesai}
                  aria-valuemin={0}
                  aria-valuemax={4}
                  aria-label="Progres belajar"
                  className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/20"
                >
                  <div
                    className="h-full rounded-full bg-white transition-all duration-300"
                    style={{ width: `${Math.max(persenProgres, 6)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* 4 Metrik Ringkas */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-2.5 tabular-nums">
              <div className="rounded-lg border border-white/15 bg-white/10 p-3">
                <p className="text-[11px] font-medium text-white/80">
                  Nilai Pretest
                </p>
                <p className="mt-1 text-xl font-bold">
                  {pretestStatus?.nilai != null
                    ? `${Math.round(pretestStatus.nilai)}`
                    : "Belum"}
                </p>
              </div>
              <div className="rounded-lg border border-white/15 bg-white/10 p-3">
                <p className="text-[11px] font-medium text-white/80">
                  Materi Dibuka
                </p>
                <p className="mt-1 text-xl font-bold">
                  {jumlahMateriDibuka}/{totalMateri}
                </p>
              </div>
              <div className="rounded-lg border border-white/15 bg-white/10 p-3">
                <p className="text-[11px] font-medium text-white/80">
                  Sesi AR
                </p>
                <p className="mt-1 text-xl font-bold">{jumlahSesiAr}</p>
              </div>
              <div className="rounded-lg border border-white/15 bg-white/10 p-3">
                <p className="text-[11px] font-medium text-white/80">
                  Nilai Posttest
                </p>
                <p className="mt-1 text-xl font-bold">
                  {posttestStatus?.nilai != null
                    ? `${Math.round(posttestStatus.nilai)}`
                    : "Belum"}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Layout 12-Kolom Editorial Desktop / Stacked Mobile */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Kolom Utama: 4 Tahap Belajar */}
          <section
            aria-label="Langkah belajarmu"
            className="lg:col-span-8 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-isi text-base font-bold text-teks">
                Langkah belajarmu
              </h2>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-sukses">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Privasi wajah lokal</span>
              </span>
            </div>

            <div className="space-y-3">
              {/* Tahap 1: Pretest */}
              <article>
                <Link href="/tes" className="block">
                  <Card interactive className="flex items-center gap-4">
                    <div
                      className={[
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-sm font-bold tabular-nums",
                        pretestSelesai
                          ? "bg-sukses-muda text-sukses"
                          : "bg-latar border border-garis text-teks-redup",
                      ].join(" ")}
                    >
                      1
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-teks">Pretest</p>
                      <p className="text-xs text-teks-redup">
                        Kerjakan asesmen awal kompetensi sebelum mempelajari
                        materi
                      </p>
                    </div>
                    <span
                      className={[
                        "shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold tabular-nums",
                        pretestSelesai
                          ? "bg-sukses-muda text-sukses"
                          : "bg-latar text-teks-redup",
                      ].join(" ")}
                    >
                      {pretestStatus?.nilai != null
                        ? `Selesai · ${Math.round(pretestStatus.nilai)}`
                        : pretestSelesai
                          ? "Selesai"
                          : "Belum"}
                    </span>
                  </Card>
                </Link>
              </article>

              {/* Tahap 2: Pelajari Materi */}
              <article>
                <Link href="/materi" className="block">
                  <Card interactive className="flex items-center gap-4">
                    <div
                      className={[
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-sm font-bold tabular-nums",
                        materiSelesai
                          ? "bg-sukses-muda text-sukses"
                          : "bg-latar border border-garis text-teks-redup",
                      ].join(" ")}
                    >
                      2
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-teks">Pelajari Materi</p>
                      <p className="text-xs text-teks-redup">
                        Modul kelainan kulit, korektor warna, foundation,
                        shading, highlight, dan bedak
                      </p>
                    </div>
                    <span
                      className={[
                        "shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold tabular-nums",
                        materiSelesai
                          ? "bg-sukses-muda text-sukses"
                          : "bg-latar text-teks-redup",
                      ].join(" ")}
                    >
                      {jumlahMateriDibuka}/{totalMateri}
                    </span>
                  </Card>
                </Link>
              </article>

              {/* Tahap 3: Coba Sikatri di AR */}
              <article>
                <Link href="/ar" className="block">
                  <Card
                    highlighted
                    interactive
                    className="flex items-center gap-4"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-utama text-sm font-bold text-white tabular-nums">
                      3
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="font-bold text-teks">
                          Coba Sikatri di AR
                        </p>
                        <ScanFace
                          className="h-4 w-4 text-utama shrink-0"
                          aria-hidden="true"
                        />
                      </div>
                      <p className="text-xs text-teks-redup">
                        Filter AR 8 tahap korektif kelainan kulit dengan
                        panduan zona dan split Sebelum vs Sesudah
                      </p>
                    </div>
                    <ChevronRight
                      className="h-5 w-5 shrink-0 text-utama"
                      aria-hidden="true"
                    />
                  </Card>
                </Link>
              </article>

              {/* Tahap 4: Praktik dan Posttest */}
              <article>
                <Link href="/praktik" className="block">
                  <Card interactive className="flex items-center gap-4">
                    <div
                      className={[
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-sm font-bold tabular-nums",
                        praktikDanPosttestSelesai
                          ? "bg-sukses-muda text-sukses"
                          : "bg-latar border border-garis text-teks-redup",
                      ].join(" ")}
                    >
                      4
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-teks">
                        Praktik dan Posttest
                      </p>
                      <p className="text-xs text-teks-redup">
                        Ikuti checklist praktik dengan model lalu selesaikan
                        Posttest
                      </p>
                    </div>
                    <span
                      className={[
                        "shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold",
                        praktikDanPosttestSelesai
                          ? "bg-sukses-muda text-sukses"
                          : "bg-latar text-teks-redup",
                      ].join(" ")}
                    >
                      {praktikDanPosttestSelesai ? "Selesai" : "Belum"}
                    </span>
                  </Card>
                </Link>
              </article>
            </div>
          </section>

          {/* Kolom Samping: Quick Launch AR 8 Tahap, Ringkasan Angket & PWA */}
          <aside className="lg:col-span-4 space-y-4">
            {/* Pintasan Cepat Tahapan Filter AR Korektif 8 Tahap */}
            <Card padding="md" className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-isi text-sm font-bold text-teks">
                  Filter AR Korektif 8 Tahap
                </h3>
                <Link
                  href="/ar"
                  className="text-xs font-semibold text-utama hover:underline"
                >
                  Buka AR
                </Link>
              </div>

              <div className="space-y-2">
                {[
                  {
                    tahap: 2,
                    label: "Tahap 2: Korektor",
                    sub: "Hijau (jerawat) dan Oranye (dark circle)",
                    dot: "bg-emerald-500",
                  },
                  {
                    tahap: 3,
                    label: "Tahap 3: Foundation",
                    sub: "Perataan warna kulit merata",
                    dot: "bg-amber-300",
                  },
                  {
                    tahap: 4,
                    label: "Tahap 4: Shading",
                    sub: "Kontur dahi, hidung, pipi, rahang",
                    dot: "bg-amber-700",
                  },
                  {
                    tahap: 5,
                    label: "Tahap 5: Highlight",
                    sub: "Tengah dahi, tulang hidung, bawah mata",
                    dot: "bg-yellow-300",
                  },
                  {
                    tahap: 7,
                    label: "Tahap 7: Sebelum vs Sesudah",
                    sub: "Perbandingan split-screen koreksi",
                    dot: "bg-utama",
                  },
                ].map((item) => (
                  <Link
                    key={item.tahap}
                    href={`/ar?tahap=${item.tahap}`}
                    className="flex min-h-[44px] items-center gap-3 rounded-lg border border-garis bg-latar/60 px-3 py-2 hover:border-utama hover:bg-utama-muda/25 transition-colors"
                  >
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-sm ${item.dot}`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-teks leading-tight">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-teks-redup truncate">
                        {item.sub}
                      </p>
                    </div>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-teks-redup"
                      aria-hidden="true"
                    />
                  </Link>
                ))}
              </div>
            </Card>

            {/* Ringkasan Evaluasi & Angket */}
            <Card padding="md" className="space-y-3">
              <div className="flex items-center gap-2">
                <ClipboardCheck
                  className="h-4 w-4 text-utama"
                  aria-hidden="true"
                />
                <h3 className="font-isi text-sm font-bold text-teks">
                  Status Evaluasi dan Angket
                </h3>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between rounded-[10px] bg-latar px-3 py-2">
                  <span className="text-teks-redup">Angket Literasi Digital</span>
                  <span
                    className={
                      literasiStatus?.selesaiAt
                        ? "font-bold text-sukses"
                        : "text-teks-redup"
                    }
                  >
                    {literasiStatus?.nilai != null
                      ? `${Math.round(literasiStatus.nilai)}%`
                      : "Belum"}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-[10px] bg-latar px-3 py-2">
                  <span className="text-teks-redup">Angket Efikasi Diri</span>
                  <span
                    className={
                      efikasiStatus?.selesaiAt
                        ? "font-bold text-sukses"
                        : "text-teks-redup"
                    }
                  >
                    {efikasiStatus?.nilai != null
                      ? `${Math.round(efikasiStatus.nilai)}%`
                      : "Belum"}
                  </span>
                </div>
              </div>

              <Link href="/tes" className="block">
                <Button
                  type="button"
                  variant="soft"
                  size="sm"
                  fullWidth
                  leftIcon={<Award className="h-4 w-4" />}
                >
                  Buka Halaman Evaluasi
                </Button>
              </Link>
            </Card>

            {/* Tombol Pasang di HP (FR-07) */}
            {!terpasang && (
              <Card padding="md" className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-utama" aria-hidden="true" />
                  <h3 className="font-isi text-sm font-bold text-teks">
                    Akses Cepat Offline
                  </h3>
                </div>
                <p className="text-xs text-teks-redup leading-relaxed">
                  Pasang Sikatri AR Lab ke layar utama HP agar lebih mudah
                  dibuka saat praktik di kelas.
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  fullWidth
                  leftIcon={<Download className="h-4 w-4" />}
                  onClick={handlePasangPwa}
                >
                  Pasang di HP
                </Button>
              </Card>
            )}
          </aside>
        </div>
      </main>
    </>
  );
}
