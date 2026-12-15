"use client";

import { KODE_UNIT_SKKNI } from "@/lib/unit-skkni";
import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BATAS_TEORI, BATAS_TEORI_DENGAN_KELEMAHAN, LABEL_JADWAL_ANGKATAN, perluDinilaiPraktik,
} from "@/lib/diagnostik-sikatri";
import { RubrikPraktik } from "./RubrikPraktik";
import { KoreksiNilai } from "./KoreksiNilai";
import {
  Download,
  FileBarChart2,
  X,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Clock,
  BookOpenCheck,
  Search,
  XCircle,
  Lightbulb,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { NativeDialog } from "@/app/_components/NativeDialog";
import type {
  KompetensiDiagnostikItem,
  SiswaDiagnostikItem,
} from "@/app/api/instruktur/analitik/route";

export interface RekapRow {
  kode_peserta: string;
  nama_peserta?: string | null;
  angkatan: string;
  angkatan_id: string;
  materi_dibuka: number;
  total_materi: number;
  total_buka_materi: number;
  jumlah_sesi_ar: number;
  total_detik_ar: number;
  total_foto_ar: number;
  variasi_sikatri_dicoba: number;
  langkah_selesai: number;
  total_langkah: number;
  pretest_dibuka: boolean;
  posttest_dibuka: boolean;
  last_login_at: string | null;
  nilai_pretest?: number | null;
  nilai_posttest?: number | null;
  nilai_praktik?: number | null;
  skor_literasi_digital?: number | null;
  skor_efikasi_diri?: number | null;
  rata_kuis_materi?: number | null;
}

interface AngkatanInfo {
  id: string;
  nama: string;
  kejuruan: string;
  lokasi: string;
  statusJadwal: keyof typeof LABEL_JADWAL_ANGKATAN;
}

interface AnalitikApiResponse {
  ringkasanKelas: {
    totalPeserta: number;
    pesertaAktif: number;
    pesertaSelesaiPosttest: number;
    pesertaTuntas: number;
    pesertaPerluPenguatan: number;
    pesertaBelumSelesai: number;
    rataPretest: number | null;
    rataPosttest: number | null;
    rataGain: number | null;
    rataLiterasiDigital: number | null;
    rataEfikasiDiri: number | null;
    totalMateri: number;
    totalLangkah: number;
    kompetensiTerlemah: string | null;
  };
  kompetensiDiagnostik: KompetensiDiagnostikItem[];
  siswaDiagnostik: SiswaDiagnostikItem[];
}

interface RingkasanClientProps {
  angkatanList: AngkatanInfo[];
  rekap: RekapRow[];
  angkatanAwal?: string;
}

type FilterStatus = "SEMUA" | "PERLU_PENGUATAN" | "TUNTAS" | "BELUM_SELESAI" | "MENUNGGU_PRAKTIK";

const KOMPETENSI_ORDER = [
  "Analisis Kulit & Primer",
  "Color Corrector",
  "Teknik Foundation",
  "Pemetaan Shading",
  "Highlight & Bedak",
];

function formatDurasiMenit(detik: number): string {
  if (!detik || detik <= 0) return "0 mnt";
  const menit = Math.round(detik / 60);
  if (menit === 0) return "< 1 mnt";
  return `${menit} mnt`;
}

function formatTanggalSingkat(iso: string | null): string {
  if (!iso) return "Belum login";
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function StatusKetuntasanBadge({
  status,
}: {
  status: SiswaDiagnostikItem["statusTuntas"] | null;
}) {
  if (status === null) {
    return <span className="text-xs text-teks-redup">Diagnosis belum tersedia</span>;
  }
  if (status === "TUNTAS") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-sukses-muda px-2 py-0.5 text-xs font-bold text-sukses">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        Teori tuntas
      </span>
    );
  }
  if (status === "PERLU_PENGUATAN") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-peringatan-muda px-2 py-0.5 text-xs font-bold text-peringatan">
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        Teori perlu penguatan
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-latar border border-garis px-2 py-0.5 text-xs font-semibold text-teks-redup">
      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
      Teori belum selesai
    </span>
  );
}

export function RingkasanClient({ angkatanList, rekap, angkatanAwal }: RingkasanClientProps) {
  const router = useRouter();
  const [muatUlangAnalitik, setMuatUlangAnalitik] = useState(0);
  const [angkatanTerpilih, setAngkatanTerpilih] = useState<string>(
    angkatanAwal ?? "SEMUA"
  );
  const [responsAnalitik, setResponsAnalitik] = useState<{
    kelas: string | null; isi: AnalitikApiResponse;
  } | null>(null);
  const [analitikLoading, setAnalitikLoading] = useState<boolean>(true);
  const [analitikError, setAnalitikError] = useState<string | null>(null);

  const [filterStatus, setFilterStatus] = useState<FilterStatus>("SEMUA");
  const [cariSiswa, setCariSiswa] = useState<string>("");

  const [raporKode, setRaporKode] = useState<string | null>(null);
  const [filterTesRapor, setFilterTesRapor] = useState<
    "SEMUA" | "POSTTEST" | "PRETEST"
  >("SEMUA");

  const angkatanTerpilihId = angkatanTerpilih === "SEMUA" ? null : angkatanTerpilih;

  const analitik = responsAnalitik?.kelas === angkatanTerpilihId ? responsAnalitik.isi : null;

  useEffect(() => {
    let aktif = true;
    setAnalitikLoading(true);
    setAnalitikError(null);

    const query = angkatanTerpilihId
      ? `?angkatanId=${encodeURIComponent(angkatanTerpilihId)}`
      : "";

    fetch(`/api/instruktur/analitik${query}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Gagal memuat data diagnostik kelas.");
        return (await res.json()) as AnalitikApiResponse;
      })
      .then((data) => {
        if (aktif) setResponsAnalitik({ kelas: angkatanTerpilihId, isi: data });
      })
      .catch((err: unknown) => {
        if (aktif) {
          setAnalitikError(
            err instanceof Error
              ? err.message
              : "Gagal memuat analitik 5 kompetensi."
          );
        }
      })
      .finally(() => {
        if (aktif) setAnalitikLoading(false);
      });

    return () => {
      aktif = false;
    };
  }, [angkatanTerpilihId, muatUlangAnalitik]);

  const barisRekap = useMemo(() => {
    if (angkatanTerpilih === "SEMUA") return rekap;
    return rekap.filter((r) => r.angkatan_id === angkatanTerpilih);
  }, [rekap, angkatanTerpilih]);

  const rekapByKode = useMemo(() => {
    const map = new Map<string, RekapRow>();
    for (const r of barisRekap) {
      map.set(r.kode_peserta, r);
    }
    return map;
  }, [barisRekap]);

  const diagnostikByKode = useMemo(() => {
    const map = new Map<string, SiswaDiagnostikItem>();
    for (const s of analitik?.siswaDiagnostik ?? []) {
      map.set(s.kodePeserta, s);
    }
    return map;
  }, [analitik]);

  // KPI kelas (fallback ke SSR rekap selama analitik memuat)
  const totalPeserta =
    analitik?.ringkasanKelas.totalPeserta ?? barisRekap.length;
  const pesertaAktif =
    analitik?.ringkasanKelas.pesertaAktif ??
    barisRekap.filter((r) => r.last_login_at !== null).length;
  const totalSesiAR = barisRekap.reduce((acc, r) => acc + r.jumlah_sesi_ar, 0);
  const totalDetikAR = barisRekap.reduce((acc, r) => acc + r.total_detik_ar, 0);
  const rataDurasiMenit =
    totalSesiAR > 0 ? Math.round(totalDetikAR / totalSesiAR / 60) : 0;

  const rataPretest = useMemo(() => {
    if (analitik) return analitik.ringkasanKelas.rataPretest;
    const valid = barisRekap
      .map((r) => r.nilai_pretest)
      .filter((v): v is number => typeof v === "number");
    return valid.length > 0
      ? Math.round(valid.reduce((a, b) => a + b, 0) / valid.length)
      : null;
  }, [analitik, barisRekap]);

  const rataPosttest = useMemo(() => {
    if (analitik) return analitik.ringkasanKelas.rataPosttest;
    const valid = barisRekap
      .map((r) => r.nilai_posttest)
      .filter((v): v is number => typeof v === "number");
    return valid.length > 0
      ? Math.round(valid.reduce((a, b) => a + b, 0) / valid.length)
      : null;
  }, [analitik, barisRekap]);

  const gainRata = analitik?.ringkasanKelas.rataGain ?? null;

  const rataKuisMateri = useMemo(() => {
    const valid = barisRekap
      .map((r) => r.rata_kuis_materi)
      .filter((v): v is number => typeof v === "number");
    return valid.length > 0
      ? Math.round(valid.reduce((a, b) => a + b, 0) / valid.length)
      : null;
  }, [barisRekap]);

  // Kompetensi terlemah untuk Top Diagnostic Banner
  const kompetensiTerlemah = useMemo(() => {
    const list = analitik?.kompetensiDiagnostik.filter(({ topikLemah }) => topikLemah) ?? [];
    if (list.length === 0) return null;
    if (analitik?.ringkasanKelas.kompetensiTerlemah) {
      const found = list.find(
        (k) => k.kompetensi === analitik.ringkasanKelas.kompetensiTerlemah
      );
      if (found) return found;
    }
    const dinilai = list.filter((k) => k.posttestAkurasi !== null);
    if (dinilai.length === 0) return list[0];
    return [...dinilai].sort(
      (a, b) => (a.posttestAkurasi ?? 100) - (b.posttestAkurasi ?? 100)
    )[0];
  }, [analitik]);

  // Siswa perlu pendampingan (At-Risk / Remedial Alert)
  const siswaPerluPendampingan = useMemo(() => {
    return (analitik?.siswaDiagnostik ?? [])
      .filter((s) => s.statusTuntas === "PERLU_PENGUATAN" || perluDinilaiPraktik(s.langkahSelesai, s.totalLangkah, s.nilaiPraktik))
      .sort((a, b) => (a.nilaiPosttest ?? 100) - (b.nilaiPosttest ?? 100));
  }, [analitik]);

  // Gabungkan data tabel rekap + profil diagnostik per siswa
  const barisGabungan = useMemo(() => {
    const q = cariSiswa.trim().toLowerCase();
    return barisRekap
      .map((row) => {
        const diag = diagnostikByKode.get(row.kode_peserta) ?? null;
        const nama =
          diag?.nama || row.nama_peserta || row.kode_peserta;
        const statusTuntas = diag?.statusTuntas ?? (row.nilai_posttest == null ? "BELUM_SELESAI" : null);
        const menungguPraktik = perluDinilaiPraktik(row.langkah_selesai, row.total_langkah, row.nilai_praktik ?? null);
        return {
          row,
          diag,
          nama,
          statusTuntas,
          menungguPraktik,
        };
      })
      .filter((item) => {
        const cocokStatus = filterStatus === "MENUNGGU_PRAKTIK"
          ? item.menungguPraktik
          : filterStatus === "SEMUA" || item.statusTuntas === filterStatus;
        if (!cocokStatus) {
          return false;
        }
        if (q) {
          const matchNama = item.nama.toLowerCase().includes(q);
          const matchKode = item.row.kode_peserta.toLowerCase().includes(q);
          return matchNama || matchKode;
        }
        return true;
      });
  }, [barisRekap, diagnostikByKode, filterStatus, cariSiswa]);

  const bukaRapor = (kodePeserta: string) => {
    setRaporKode(kodePeserta);
    setFilterTesRapor("SEMUA");
  };

  const raporRekap = raporKode ? rekapByKode.get(raporKode) ?? null : null;
  const raporDiag = raporKode ? diagnostikByKode.get(raporKode) ?? null : null;

  const rincianSalahTampil = useMemo(() => {
    const semua = raporDiag?.rincianSalah ?? [];
    if (filterTesRapor === "SEMUA") return semua;
    return semua.filter((r) => r.tes === filterTesRapor);
  }, [raporDiag, filterTesRapor]);

  const jumlahAngkatanAktif = angkatanList.filter(({ statusJadwal }) => statusJadwal === "AKTIF").length;
  const angkatanDipilih = angkatanList.find(({ id }) => id === angkatanTerpilih);
  const namaSubjudul =
    angkatanList.find(({ id }) => id === angkatanTerpilihId)?.nama ?? "Semua Angkatan";

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      {/* Header Halaman */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-garis pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-utama">
            Unit SKKNI {KODE_UNIT_SKKNI} · UPT BLK Jember
          </p>
          <h1 className="mt-0.5 font-judul text-2xl sm:text-3xl font-bold text-teks">
            Ringkasan Angkatan
          </h1>
          <p className="mt-1 text-sm text-teks-redup">
            {namaSubjudul}{angkatanDipilih ? " - " + LABEL_JADWAL_ANGKATAN[angkatanDipilih.statusJadwal] : ""}
          </p>
          <p className="mt-1 text-sm text-teks-redup">{jumlahAngkatanAktif} angkatan aktif berdasarkan jadwal</p>
        </div>

        <div className="flex min-w-0 flex-wrap items-center gap-3">
          {angkatanList.length > 1 && (
            <select
              aria-label="Filter angkatan"
              value={angkatanTerpilih}
              onChange={(e) => {
                setAngkatanTerpilih(e.target.value);
                setRaporKode(null);
              }}
              className="min-h-[44px] rounded-[12px] border border-garis bg-permukaan px-3.5 text-sm font-medium text-teks focus:border-utama focus:outline-none"
            >
              <option value="SEMUA">Semua Angkatan</option>
              {angkatanList.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nama} - {LABEL_JADWAL_ANGKATAN[a.statusJadwal]}
                </option>
              ))}
            </select>
          )}

          <a
            href={angkatanTerpilihId ? "/instruktur/ekspor?angkatanId=" + encodeURIComponent(angkatanTerpilihId) : "/instruktur/ekspor"}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-utama px-4 py-2 text-sm font-semibold text-white hover:bg-utama-gelap"
          >
            <Download className="h-4 w-4" aria-hidden="true" /> Unduh CSV
          </a>
        </div>
      </div>

      {/* Top Diagnostic Banner: Rekomendasi Penguatan Kelas Otomatis */}
      {kompetensiTerlemah && (
        <section
          aria-label="Rekomendasi penguatan kelas otomatis"
          className={[
            "rounded-xl border bg-permukaan p-5 sm:p-6 border-l-4",
            kompetensiTerlemah.topikLemah
              ? "border-garis border-l-peringatan"
              : "border-garis border-l-utama",
          ].join(" ")}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-peringatan">
                  Rekomendasi Penguatan Kelas Otomatis
                </span>
                {kompetensiTerlemah.topikLemah && (
                  <span className="rounded-md bg-bahaya/10 px-2 py-0.5 text-[11px] font-bold text-bahaya">
                    Di bawah {BATAS_TEORI}%
                  </span>
                )}
              </div>

              <h2 className="font-judul text-lg sm:text-xl font-bold text-teks">
                Fokus Penguatan Kelas Berikutnya:{" "}
                <span className="text-utama">
                  {kompetensiTerlemah.kompetensi}
                </span>{" "}
                <span className="font-isi text-base font-bold tabular-nums text-peringatan">
                  (Rata-rata Posttest{" "}
                  {kompetensiTerlemah.posttestAkurasi ?? "-"}%)
                </span>
              </h2>
            </div>

            <div className="flex items-center gap-4 text-right tabular-nums">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-teks-redup">
                  Pretest → Posttest
                </p>
                <p className="text-sm font-bold text-teks">
                  {kompetensiTerlemah.pretestAkurasi ?? "-"}% →{" "}
                  <span
                    className={
                      kompetensiTerlemah.topikLemah
                        ? "text-peringatan"
                        : "text-sukses"
                    }
                  >
                    {kompetensiTerlemah.posttestAkurasi ?? "-"}%
                  </span>
                </p>
              </div>
              <div className="border-l border-garis pl-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-teks-redup">
                  Siswa Keliru
                </p>
                <p className="text-sm font-bold text-bahaya">
                  {kompetensiTerlemah.jumlahSiswaSalah} /{" "}
                  {kompetensiTerlemah.totalSiswaDinilai}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3.5 lg:grid-cols-2">
            {kompetensiTerlemah.soalPalingSeringSalah && (
              <div className="rounded-[12px] border border-garis bg-latar/70 p-3.5 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-teks-redup">
                    Butir Soal Paling Sering Salah (
                    {kompetensiTerlemah.soalPalingSeringSalah.tes})
                  </span>
                  <span className="rounded-md bg-bahaya/10 px-2 py-0.5 text-[11px] font-bold tabular-nums text-bahaya">
                    {kompetensiTerlemah.soalPalingSeringSalah.persenSalah}%
                    salah ({kompetensiTerlemah.soalPalingSeringSalah.jumlahSalah}
                    /{kompetensiTerlemah.soalPalingSeringSalah.jumlahPenjawab})
                  </span>
                </div>
                <p className="text-sm font-medium text-teks leading-snug">
                  &ldquo;{kompetensiTerlemah.soalPalingSeringSalah.pertanyaan}
                  &rdquo;
                </p>
              </div>
            )}

            <div className="rounded-[12px] border border-peringatan/25 bg-peringatan-muda/50 p-3.5 space-y-1.5">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-peringatan">
                <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tindakan Penguatan untuk Instruktur</span>
              </p>
              <p className="text-sm text-[#5C3F18] leading-relaxed">
                {kompetensiTerlemah.rekomendasiPenguatan}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* 4 Kartu Statistik Utama */}
      <section
        aria-label="Statistik angkatan"
        className="grid grid-cols-2 gap-3.5 lg:grid-cols-4 animate-fade-up"
      >
        <Card padding="lg" className="border-t-2 border-t-utama">
          <p className="text-xs font-bold uppercase tracking-wider text-teks-redup">
            PESERTA AKTIF
          </p>
          <p className="mt-2 font-isi text-2xl sm:text-3xl font-bold tabular-nums text-teks">
            {pesertaAktif} / {totalPeserta}
          </p>
          <p className="mt-1 text-xs text-teks-redup tabular-nums">
            {analitik
              ? `${analitik.ringkasanKelas.pesertaTuntas} tuntas · ${analitik.ringkasanKelas.pesertaPerluPenguatan} perlu penguatan`
              : `Total sesi AR: ${totalSesiAR} (${rataDurasiMenit} mnt/sesi)`}
          </p>
        </Card>

        <Card padding="lg" className="border-t-2 border-t-sukses">
          <p className="text-xs font-bold uppercase tracking-wider text-teks-redup">
            RATA PRETEST / POSTTEST
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <p className="font-isi text-2xl sm:text-3xl font-bold tabular-nums text-teks">
              {rataPretest ?? "-"} / {rataPosttest ?? "-"}
            </p>
            {gainRata !== null && (
              <span
                className={[
                  "inline-flex items-center gap-0.5 rounded-md px-2 py-0.5 text-xs font-bold tabular-nums",
                  gainRata >= 0
                    ? "bg-sukses-muda text-sukses"
                    : "bg-bahaya/10 text-bahaya",
                ].join(" ")}
              >
                <TrendingUp className="h-3 w-3" aria-hidden="true" />
                {gainRata >= 0 ? `+${gainRata}` : gainRata}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-teks-redup">
            Peningkatan skor evaluasi kelas
          </p>
        </Card>

        <Card padding="lg" className="border-t-2 border-t-aksen">
          <p className="text-xs font-bold uppercase tracking-wider text-teks-redup">
            RATA KUIS MATERI
          </p>
          <p className="mt-2 font-isi text-2xl sm:text-3xl font-bold tabular-nums text-teks">
            {rataKuisMateri !== null ? `${rataKuisMateri}/100` : "-"}
          </p>
          <p className="mt-1 text-xs text-teks-redup">
            Uji pemahaman modul interaktif
          </p>
        </Card>

        <Card padding="lg" className="border-t-2 border-t-utama-gelap">
          <p className="text-xs font-bold uppercase tracking-wider text-teks-redup">
            TOTAL SESI AR
          </p>
          <p className="mt-2 font-isi text-2xl sm:text-3xl font-bold tabular-nums text-teks">
            {totalSesiAR}
          </p>
          <p className="mt-1 text-xs text-teks-redup tabular-nums">
            Rata durasi {rataDurasiMenit} menit per sesi
          </p>
        </Card>
      </section>

      {/* Grid Diagnostik: Peta 5 Kompetensi + Daftar Siswa Perlu Pendampingan */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Peta Penguasaan Kompetensi Kelas (Pretest vs Posttest Visual Comparison Bars) */}
        <Card padding="lg" className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-garis pb-3.5">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-utama">
                Analisis Butir Evaluasi
              </p>
              <h2 className="font-judul text-xl font-bold text-teks">
                Peta Penguasaan Kompetensi Kelas
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-teks-redup">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-aksen/60" />
                Pretest
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-sukses" />
                Posttest (≥75%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-peringatan" />
                Perlu Penguatan (&lt;75%)
              </span>
            </div>
          </div>

          {analitikLoading && !analitik ? (
            <div className="space-y-2.5 py-2">
              <p className="text-xs text-teks-redup">
                Memuat analisis kompetensi kelas...
              </p>
              {KOMPETENSI_ORDER.map((k) => (
                <div
                  key={k}
                  className="h-14 rounded-lg border border-garis bg-latar/70"
                />
              ))}
            </div>
          ) : analitikError ? (
            <p className="text-sm text-bahaya">{analitikError}</p>
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-teks-redup">
                Batang menunjukkan akurasi setiap tes. Perubahan dihitung dari siswa yang menjawab kedua tes untuk kompetensi yang sama.
              </p>
              {(analitik?.kompetensiDiagnostik ?? []).map((item) => {
                const preVal = item.pretestAkurasi ?? 0;
                const postVal = item.posttestAkurasi ?? 0;
                const isLemah = item.topikLemah;

                return (
                  <div
                    key={item.kompetensi}
                    className={[
                      "rounded-[14px] border p-3.5 space-y-2.5",
                      isLemah
                        ? "border-peringatan/40 bg-peringatan-muda/25"
                        : "border-garis bg-latar/45",
                    ].join(" ")}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-teks">
                          {item.kompetensi}
                        </span>
                        {item.posttestAkurasi === null ? (
                          <span className="rounded-md bg-latar px-2 py-0.5 text-[11px] font-semibold text-teks-redup">
                            Belum dinilai
                          </span>
                        ) : isLemah ? (
                          <span className="rounded-md bg-peringatan-muda px-2 py-0.5 text-[11px] font-bold text-peringatan">
                            Perlu Penguatan
                          </span>
                        ) : (
                          <span className="rounded-md bg-sukses-muda px-2 py-0.5 text-[11px] font-bold text-sukses">
                            Tuntas
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                        {item.deltaGain !== null && (
                          <>
                            <span className={[
                              "rounded-md px-2 py-0.5 font-bold",
                              item.deltaGain >= 0 ? "bg-sukses-muda text-sukses" : "bg-bahaya/10 text-bahaya",
                            ].join(" ")}>
                              {item.deltaGain >= 0 ? "+" : ""}{item.deltaGain} poin persentase
                            </span>
                            <span className="text-teks-redup">{item.jumlahPasangan} siswa dengan pasangan jawaban</span>
                          </>
                        )}
                        <span className="text-teks-redup">
                          {item.totalSiswaDinilai > 0
                            ? `${item.jumlahSiswaSalah} dari ${item.totalSiswaDinilai} siswa menjawab salah`
                            : "Belum ada jawaban"}
                        </span>
                      </div>
                    </div>

                    {/* Visual Comparison Bars dengan garis batas 75% */}
                    <div className="relative space-y-1.5">
                      {/* Garis ambang 75% */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-[75%] z-10 border-l border-dashed border-teks/25"
                      />

                      <div className="flex items-center gap-2.5">
                        <span className="w-14 shrink-0 text-[11px] font-semibold text-teks-redup">
                          Pretest
                        </span>
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-garis/80">
                          <div
                            className="h-full rounded-full bg-aksen/75 transition-all duration-500"
                            style={{ width: `${Math.min(100, Math.max(0, preVal))}%` }}
                          />
                        </div>
                        <span className="w-10 shrink-0 text-right text-xs font-semibold tabular-nums text-teks-redup">
                          {item.pretestAkurasi !== null ? `${preVal}%` : "-"}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <span className="w-14 shrink-0 text-[11px] font-bold text-teks">
                          Posttest
                        </span>
                        <div className="h-3 flex-1 overflow-hidden rounded-full bg-garis/80">
                          <div
                            className={[
                              "h-full rounded-full transition-all duration-500",
                              isLemah ? "bg-peringatan" : "bg-sukses",
                            ].join(" ")}
                            style={{ width: `${Math.min(100, Math.max(0, postVal))}%` }}
                          />
                        </div>
                        <span
                          className={[
                            "w-10 shrink-0 text-right text-xs font-bold tabular-nums",
                            isLemah ? "text-peringatan" : "text-sukses",
                          ].join(" ")}
                        >
                          {item.posttestAkurasi !== null ? `${postVal}%` : "-"}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Daftar Siswa Perlu Pendampingan (At-Risk / Remedial Alert) */}
        <Card padding="lg" className="lg:col-span-5 space-y-4">
          <div className="flex items-start justify-between gap-2 border-b border-garis pb-3.5">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-peringatan">
                Pendampingan &amp; Remedial
              </p>
              <h2 className="font-judul text-xl font-bold text-teks">
                Siswa Perlu Pendampingan
              </h2>
            </div>
            <span className="rounded-md bg-peringatan-muda px-2.5 py-1 text-xs font-bold tabular-nums text-peringatan">
              {siswaPerluPendampingan.length} siswa
            </span>
          </div>

          {analitikLoading && !analitik ? (
            <div className="space-y-2.5 py-2">
              <p className="text-xs text-teks-redup">
                Memuat daftar siswa perlu pendampingan...
              </p>
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-16 rounded-lg border border-garis bg-latar/70"
                />
              ))}
            </div>
          ) : analitikError ? (
            <p role="status" className="text-sm text-bahaya">Daftar tindak lanjut belum dapat dimuat.</p>
          ) : siswaPerluPendampingan.length === 0 ? (
            <div className="rounded-[14px] border border-sukses/25 bg-sukses-muda/40 p-4 text-sm text-sukses flex items-start gap-2.5">
              <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                {analitik?.ringkasanKelas.pesertaSelesaiPosttest
                  ? "Tidak ada penguatan teori atau umpan balik latihan yang menunggu."
                  : "Belum ada hasil posttest atau checklist praktik lengkap untuk ditindaklanjuti."}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
              {siswaPerluPendampingan.map((siswa) => (
                <div
                  key={siswa.pesertaId}
                  className="rounded-[14px] border border-peringatan/30 bg-latar/60 p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-teks truncate">
                        {siswa.nama}
                      </p>
                      <p className="text-[11px] font-mono text-teks-redup">
                        {siswa.kodePeserta} · Posttest{" "}
                        <strong className="text-peringatan tabular-nums">
                          {siswa.nilaiPosttest ?? "-"}
                        </strong>
                        {siswa.gain !== null && (
                          <span className="ml-1 text-teks-redup">
                            ({siswa.gain >= 0 ? `+${siswa.gain}` : siswa.gain})
                          </span>
                        )}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => bukaRapor(siswa.kodePeserta)}
                      className="shrink-0 inline-flex min-h-[34px] items-center gap-1.5 rounded-[10px] border border-utama/35 bg-permukaan px-2.5 text-xs font-bold text-utama hover:bg-utama hover:text-white transition-colors cursor-pointer"
                    >
                      <FileBarChart2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Lihat Rapor</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    {siswa.statusTuntas === "PERLU_PENGUATAN" && <span>Teori perlu penguatan</span>}
                    {perluDinilaiPraktik(siswa.langkahSelesai, siswa.totalLangkah, siswa.nilaiPraktik) &&
                      <span className="text-peringatan">Menunggu umpan balik latihan</span>}
                  </div>

                  {siswa.kelemahanKompetensi.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-teks-redup">
                        Lemah di:
                      </span>
                      {siswa.kelemahanKompetensi.map((comp) => (
                        <span
                          key={comp}
                          className="rounded-md bg-peringatan-muda px-2 py-0.5 text-[11px] font-bold text-[#8E5614]"
                        >
                          {comp}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Tabel Rekap Peserta dengan Nama Lengkap Asli & Status Diagnostik */}
      <Card padding="none" className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-garis bg-permukaan px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-judul text-lg font-bold text-teks">
              Rekap Peserta &amp; Ketuntasan Kompetensi
            </h2>
            <p className="text-xs text-teks-redup">
              Menampilkan {barisGabungan.length} dari {barisRekap.length}{" "}
              peserta. Klik Rapor untuk diagnosis soal salah per siswa.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-teks-redup"
                aria-hidden="true"
              />
              <input
                type="search"
                value={cariSiswa}
                onChange={(e) => setCariSiswa(e.target.value)}
                placeholder="Cari nama atau kode..."
                aria-label="Cari nama atau kode peserta"
                className="min-h-[38px] w-48 rounded-[10px] border border-garis bg-latar/60 pl-9 pr-3 text-xs font-medium text-teks placeholder:text-teks-redup/70 focus:border-utama focus:bg-permukaan focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  { id: "SEMUA", label: "Semua" },
                  { id: "PERLU_PENGUATAN", label: "Perlu Penguatan" },
                  { id: "MENUNGGU_PRAKTIK", label: "Menunggu Umpan Balik Latihan" },
                  { id: "TUNTAS", label: "Tuntas" },
                  { id: "BELUM_SELESAI", label: "Belum" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterStatus(tab.id)}
                  aria-pressed={filterStatus === tab.id}
                  className={[
                    "min-h-[38px] rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer",
                    filterStatus === tab.id
                      ? "bg-utama text-white"
                      : "border border-garis bg-permukaan text-teks-redup hover:border-utama hover:text-utama",
                  ].join(" ")}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div
          role="region"
          aria-label="Tabel rekap progres peserta"
          tabIndex={0}
          className="responsive-table-region max-h-[640px]"
        >
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead>
              <tr className="border-b border-garis text-xs font-bold text-teks-redup">
                <th className="px-5 py-3.5">Nama Siswa</th>
                <th className="px-3 py-3.5">Pretest</th>
                <th className="px-3 py-3.5">Posttest (Gain)</th>
                <th className="px-3 py-3.5">Kuis Materi</th>
                <th className="px-3 py-3.5">Sesi AR</th>
                <th className="px-3 py-3.5">Status Ketuntasan</th>
                <th className="px-3 py-3.5">Kompetensi Lemah</th>
                <th className="px-4 py-3.5 text-right">Rapor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-garis/70 tabular-nums">
              {barisGabungan.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-5 py-10 text-center text-teks-redup"
                  >
                    Tidak ada peserta yang sesuai dengan filter ini.
                  </td>
                </tr>
              ) : (
                barisGabungan.map(({ row, diag, nama, statusTuntas, menungguPraktik }) => {
                  const nilaiPre = diag?.nilaiPretest ?? row.nilai_pretest ?? null;
                  const nilaiPost =
                    diag?.nilaiPosttest ?? row.nilai_posttest ?? null;
                  const gain =
                    diag?.gain ??
                    (typeof nilaiPre === "number" &&
                    typeof nilaiPost === "number"
                      ? Math.round(nilaiPost - nilaiPre)
                      : null);
                  const kelemahan = diag?.kelemahanKompetensi ?? [];

                  return (
                    <tr
                      key={row.kode_peserta}
                      className="hover:bg-latar/70 transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-teks">{nama}</p>
                        <p className="text-[11px] text-teks-redup">
                          <span className="font-mono font-semibold">
                            {row.kode_peserta}
                          </span>{" "}
                          · {formatTanggalSingkat(row.last_login_at)}
                        </p>
                      </td>

                      <td className="px-3 py-3.5">
                        {typeof nilaiPre === "number" ? (
                          <span className="font-bold text-teks">
                            {Math.round(nilaiPre)}
                          </span>
                        ) : (
                          <span className="text-xs text-teks-redup">
                            {row.pretest_dibuka ? "Dibuka" : "Belum"}
                          </span>
                        )}
                      </td>

                      <td className="px-3 py-3.5">
                        {typeof nilaiPost === "number" ? (
                          <div className="inline-flex items-center gap-1.5">
                            <span
                              className={[
                                "font-bold",
                                nilaiPost >= 75
                                  ? "text-sukses"
                                  : "text-peringatan",
                              ].join(" ")}
                            >
                              {Math.round(nilaiPost)}
                            </span>
                            {gain !== null && (
                              <span
                                className={[
                                  "rounded-md px-1.5 py-0.5 text-[11px] font-bold",
                                  gain >= 0
                                    ? "bg-sukses-muda text-sukses"
                                    : "bg-bahaya/10 text-bahaya",
                                ].join(" ")}
                              >
                                {gain >= 0 ? `+${gain}` : gain}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-teks-redup">
                            {row.posttest_dibuka ? "Dibuka" : "Belum"}
                          </span>
                        )}
                      </td>

                      <td className="px-3 py-3.5 text-teks">
                        <span>
                          {row.materi_dibuka} dibuka
                        </span>
                        {typeof row.rata_kuis_materi === "number" && (
                          <span className="ml-1.5 rounded-md bg-utama-muda px-1.5 py-0.5 text-[11px] font-bold text-utama">
                            {Math.round(row.rata_kuis_materi)}
                          </span>
                        )}
                      </td>

                      <td className="px-3 py-3.5 text-teks">
                        <span className="font-semibold">
                          {row.jumlah_sesi_ar}x
                        </span>{" "}
                        <span className="text-xs text-teks-redup">
                          ({formatDurasiMenit(row.total_detik_ar)})
                        </span>
                      </td>

                      <td className="px-3 py-3.5">
                        <StatusKetuntasanBadge status={statusTuntas} />
                        {menungguPraktik && <p className="mt-1 text-xs font-semibold text-peringatan">Menunggu umpan balik latihan</p>}
                      </td>

                      <td className="px-3 py-3.5">
                        {kelemahan.length > 0 ? (
                          <div className="flex flex-wrap gap-1 max-w-[240px]">
                            {kelemahan.map((comp) => (
                              <span
                                key={comp}
                                className="rounded-md bg-peringatan-muda px-2 py-0.5 text-[11px] font-semibold text-[#8E5614]"
                              >
                                {comp}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-teks-redup">-</span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => bukaRapor(row.kode_peserta)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[10px] border border-garis bg-permukaan px-3 text-xs font-bold text-teks hover:border-utama hover:text-utama transition-colors cursor-pointer"
                        >
                          <FileBarChart2
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>Rapor</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <p className="text-xs leading-relaxed text-teks-redup">
        Laporan diagnostik dihitung langsung dari riwayat jawaban Pretest,
        Posttest, Kuis Materi, dan sesi latihan AR Studio. Tidak ada foto atau
        video wajah peserta yang tersimpan di server.
      </p>

      {/* Rapor Individual Siswa Modal (NativeDialog) */}
      <NativeDialog
        open={Boolean(raporKode)}
        onClose={() => setRaporKode(null)}
        ariaLabel={
          raporDiag
            ? `Rapor diagnostik ${raporDiag.nama}`
            : raporRekap
              ? `Rapor diagnostik ${raporRekap.kode_peserta}`
              : "Rapor siswa"
        }
        className="w-full max-w-2xl"
      >
        {(raporDiag || raporRekap) && (
          <Card
            padding="lg"
            className="flex max-h-[88dvh] flex-col gap-5 overflow-hidden shadow-2xl"
          >
            {/* Header Modal */}
            <div className="flex items-start justify-between gap-3 border-b border-garis pb-3.5 shrink-0">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-utama">
                    Rapor Diagnostik Individual
                  </span>
                  {raporDiag && (
                    <StatusKetuntasanBadge status={raporDiag.statusTuntas} />
                  )}
                </div>
                <h2 className="font-judul text-xl sm:text-2xl font-bold text-teks">
                  {raporDiag?.nama ||
                    raporRekap?.nama_peserta ||
                    raporRekap?.kode_peserta}
                </h2>
                <p className="text-xs text-teks-redup">
                  <span className="font-mono font-semibold text-teks">
                    {raporDiag?.kodePeserta ?? raporRekap?.kode_peserta}
                  </span>{" "}
                  · {raporDiag?.angkatanNama ?? raporRekap?.angkatan}
                  {raporRekap?.last_login_at
                    ? ` · Login terakhir: ${formatTanggalSingkat(raporRekap.last_login_at)}`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRaporKode(null)}
                aria-label="Tutup rapor"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-teks-redup hover:bg-latar cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Isi Scrollable */}
            <div className="flex-1 overflow-y-auto pr-1 space-y-5">
              {/* Ringkasan Skor & Aktivitas */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
                <div className="rounded-[12px] border border-garis bg-latar/70 p-3">
                  <p className="text-[11px] font-semibold text-teks-redup">
                    Pretest → Posttest
                  </p>
                  <p className="mt-1 text-base font-bold text-teks">
                    {raporDiag?.nilaiPretest ?? raporRekap?.nilai_pretest ?? "-"}{" "}
                    →{" "}
                    <span
                      className={raporDiag?.statusTuntas === "TUNTAS" ? "text-sukses" :
                        raporDiag?.statusTuntas === "PERLU_PENGUATAN" ? "text-peringatan" : ""}
                    >
                      {raporDiag?.nilaiPosttest ??
                        raporRekap?.nilai_posttest ??
                        "-"}
                    </span>
                  </p>
                  {raporDiag?.gain !== null && raporDiag?.gain !== undefined && (
                    <p className="mt-0.5 text-[11px] font-bold text-sukses">
                      Gain {raporDiag.gain >= 0 ? `+${raporDiag.gain}` : raporDiag.gain} poin
                    </p>
                  )}
                  <p className="mt-1 text-xs text-teks-redup">
                    Umpan balik latihan{" "}
                    {(raporDiag?.nilaiPraktik ?? raporRekap?.nilai_praktik) != null
                      ? (raporDiag?.nilaiPraktik ?? raporRekap?.nilai_praktik) + "/100"
                      : "belum dinilai"}
                  </p>
                </div>

                <div className="rounded-[12px] border border-garis bg-latar/70 p-3">
                  <p className="text-[11px] font-semibold text-teks-redup">
                    Kuis Materi
                  </p>
                  <p className="mt-1 text-base font-bold text-teks">
                    {raporDiag?.rataKuisMateri != null
                      ? `${Math.round(raporDiag.rataKuisMateri)}/100`
                      : raporRekap?.rata_kuis_materi != null
                        ? `${Math.round(raporRekap.rata_kuis_materi)}/100`
                        : "-"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-teks-redup">
                    {raporDiag ? raporDiag.materiSelesai + "/" + raporDiag.totalMateri + " modul aktif selesai"
                      : (raporRekap?.materi_dibuka ?? 0) + " modul dibuka"}
                  </p>
                </div>

                <div className="rounded-[12px] border border-garis bg-latar/70 p-3">
                  <p className="text-[11px] font-semibold text-teks-redup">
                    Latihan AR Studio
                  </p>
                  <p className="mt-1 text-base font-bold text-teks">
                    {raporDiag ? raporDiag.jumlahSesiARSelesai + "/" + raporDiag.jumlahSesiAR + " sesi selesai"
                      : (raporRekap?.jumlah_sesi_ar ?? 0) + " sesi tercatat"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-teks-redup">
                    {formatDurasiMenit(
                      raporDiag?.totalDetikAR ?? raporRekap?.total_detik_ar ?? 0
                    )}{" "}
                    · {raporDiag?.langkahSelesai ?? raporRekap?.langkah_selesai ?? 0}
                    /{raporDiag?.totalLangkah ?? raporRekap?.total_langkah ?? 7} langkah
                  </p>
                </div>

                <div className="rounded-[12px] border border-garis bg-latar/70 p-3">
                  <p className="text-[11px] font-semibold text-teks-redup">
                    Angket (LD / ED)
                  </p>
                  <p className="mt-1 text-base font-bold text-teks">
                    {raporDiag?.skorLiterasiDigital != null
                      ? `${raporDiag.skorLiterasiDigital}%`
                      : "-"}{" "}
                    /{" "}
                    {raporDiag?.skorEfikasiDiri != null
                      ? `${raporDiag.skorEfikasiDiri}%`
                      : "-"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-teks-redup">
                    Literasi &amp; Efikasi
                  </p>
                </div>
              </div>

              {raporDiag && (
                <RubrikPraktik
                  key={raporDiag.pesertaId}
                  pesertaId={raporDiag.pesertaId}
                  onTersimpan={() => {
                    setMuatUlangAnalitik((nilai) => nilai + 1);
                    router.refresh();
                  }}
                />
              )}

              {raporDiag && (
                <KoreksiNilai
                  key={raporDiag.pesertaId}
                  pesertaId={raporDiag.pesertaId}
                  onTersimpan={() => {
                    setMuatUlangAnalitik((nilai) => nilai + 1);
                    router.refresh();
                  }}
                />
              )}

              {raporDiag && (
                <section aria-label="Dasar penilaian teori" className="space-y-3 rounded-xl border border-garis p-4 text-sm">
                  <h3 className="font-semibold">Dasar penilaian teori</h3>
                  <p className="text-teks-redup">
                    Teori perlu penguatan jika nilai posttest di bawah {BATAS_TEORI}, atau jika nilainya di bawah
                    {" "}{BATAS_TEORI_DENGAN_KELEMAHAN} dan ada kompetensi di bawah {BATAS_TEORI}%.
                    Rincian kompetensi memakai jawaban posttest yang tercatat atau jawaban pretest bila kompetensi itu belum dinilai di posttest. Koreksi administratif memperbarui nilai akhir, sedangkan analisis butir tetap memakai jawaban awal.
                  </p>
                  {raporDiag.versiTes.length > 0 ? (
                    <ul aria-label="Versi instrumen" className="space-y-2">
                      {raporDiag.versiTes.map(({ jenis, id, judul, dibuatAt, jumlahButir }) => (
                        <li key={id} className="rounded-lg bg-latar px-3 py-2">
                          <p className="font-semibold">{jenis === "PRETEST" ? "Pretest" : "Posttest"} - {judul}</p>
                          <p className="text-teks-redup">Salinan angkatan {new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" }).format(new Date(dibuatAt))} - {jumlahButir} butir</p>
                          <p className="break-all text-xs text-teks-redup">ID instrumen {id}</p>
                        </li>
                      ))}
                    </ul>
                  ) : <p className="text-teks-redup">Belum ada salinan instrumen pada hasil yang tercatat.</p>}
                  {raporDiag.tesTanpaVersi.length > 0 && (
                    <p className="text-teks-redup">Versi soal tidak tercatat untuk {raporDiag.tesTanpaVersi.map((jenis) => jenis === "PRETEST" ? "pretest" : "posttest").join(" dan ")} lama.</p>
                  )}
                </section>
              )}

              {/* 5-Competency Mastery Breakdown */}
              {raporDiag && (
                <div className="space-y-2.5">
                  <h3 className="font-isi text-xs font-bold uppercase tracking-wider text-teks-redup">
                    Rincian Penguasaan 5 Kompetensi
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {Object.entries(raporDiag.skorPerKompetensi).map(
                      ([comp, skor]) => {
                        const pre = skor.pretest;
                        const post = skor.posttest;
                        const acuan = post ?? pre;
                        const lemah = acuan !== null && acuan < BATAS_TEORI;

                        return (
                          <div
                            key={comp}
                            className={[
                              "rounded-[12px] border p-3 space-y-2",
                              lemah
                                ? "border-peringatan/40 bg-peringatan-muda/30"
                                : "border-garis bg-permukaan",
                            ].join(" ")}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-teks">
                                {comp}
                              </span>
                              <span
                                className={[
                                  "text-xs font-bold tabular-nums",
                                  lemah
                                    ? "text-peringatan"
                                    : acuan !== null
                                      ? "text-sukses"
                                      : "text-teks-redup",
                                ].join(" ")}
                              >
                                {post !== null
                                  ? `${post}%`
                                  : pre !== null
                                    ? `Pre ${pre}%`
                                    : "-"}
                              </span>
                            </div>

                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="w-10 text-[10px] text-teks-redup">
                                  Pre
                                </span>
                                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-garis">
                                  <div
                                    className="h-full rounded-full bg-aksen/75"
                                    style={{ width: `${pre ?? 0}%` }}
                                  />
                                </div>
                                <span className="w-8 text-right text-[10px] tabular-nums text-teks-redup">
                                  {pre !== null ? `${pre}%` : "-"}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="w-10 text-[10px] font-semibold text-teks">
                                  Post
                                </span>
                                <div className="h-2 flex-1 overflow-hidden rounded-full bg-garis">
                                  <div
                                    className={[
                                      "h-full rounded-full",
                                      lemah ? "bg-peringatan" : "bg-sukses",
                                    ].join(" ")}
                                    style={{ width: `${post ?? 0}%` }}
                                  />
                                </div>
                                <span className="w-8 text-right text-[10px] font-bold tabular-nums text-teks">
                                  {post !== null ? `${post}%` : "-"}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      }
                    )}
                  </div>
                </div>
              )}

              {/* Diagnosis Soal Salah (Bukti Kesalahan Siswa) */}
              <div className="space-y-3 border-t border-garis pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-isi text-xs font-bold uppercase tracking-wider text-teks-redup">
                      Diagnosis Soal Salah (Bukti Kesalahan Siswa)
                    </h3>
                    <p className="text-xs text-teks-redup mt-0.5">
                      Gunakan daftar ini untuk pembinaan langsung pada konsep
                      yang masih keliru.
                    </p>
                  </div>

                  {raporDiag && raporDiag.rincianSalah.length > 0 && (
                    <div className="flex items-center gap-1">
                      {(["SEMUA", "POSTTEST", "PRETEST"] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setFilterTesRapor(t)}
                          className={[
                            "rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer",
                            filterTesRapor === t
                              ? "bg-utama text-white"
                              : "border border-garis bg-permukaan text-teks-redup hover:border-utama",
                          ].join(" ")}
                        >
                          {t === "SEMUA"
                            ? `Semua (${raporDiag.rincianSalah.length})`
                            : t}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {!raporDiag ? (
                  <p className="text-xs text-teks-redup">
                    Memuat rincian diagnosis jawaban siswa...
                  </p>
                ) : rincianSalahTampil.length === 0 ? (
                  <div className="flex items-center gap-2.5 rounded-[12px] border border-sukses/25 bg-sukses-muda/40 p-3.5 text-xs font-medium text-sukses">
                    <BookOpenCheck
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      {raporDiag.tesTanpaVersi.length > 0
                        ? "Rincian sebagian hasil lama tidak tersedia karena versi soal belum tercatat."
                        : "Tidak ada rincian jawaban keliru pada kategori evaluasi ini."}
                    </span>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {rincianSalahTampil.map((item, idx) => (
                      <article
                        key={`${item.tes}-${item.soalId}-${idx}`}
                        className="rounded-[14px] border border-garis bg-permukaan p-3.5 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={[
                              "rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                              item.tes === "POSTTEST"
                                ? "bg-bahaya/10 text-bahaya"
                                : "bg-latar border border-garis text-teks-redup",
                            ].join(" ")}
                          >
                            {item.tes}
                          </span>
                          <span className="rounded-md bg-utama-muda/70 px-2 py-0.5 text-[11px] font-bold text-utama">
                            {item.kompetensi}
                          </span>
                        </div>

                        <p className="text-sm font-semibold text-teks leading-snug">
                          {item.pertanyaan}
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          <div className="rounded-[10px] border border-bahaya/25 bg-bahaya/5 p-2.5 space-y-0.5">
                            <p className="inline-flex items-center gap-1 font-bold text-bahaya">
                              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Jawaban Siswa</span>
                            </p>
                            <p className="text-teks leading-snug">
                              {item.jawabanSiswa}
                            </p>
                          </div>

                          <div className="rounded-[10px] border border-sukses/25 bg-sukses-muda/60 p-2.5 space-y-0.5">
                            <p className="inline-flex items-center gap-1 font-bold text-sukses">
                              <CheckCircle2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Kunci Benar</span>
                            </p>
                            <p className="text-teks leading-snug">
                              {item.kunciJawaban}
                            </p>
                          </div>
                        </div>

                        {item.pembahasan && (
                          <div className="rounded-[10px] bg-latar/80 px-3 py-2 text-xs text-teks-redup leading-relaxed">
                            <strong className="text-teks">Pembahasan: </strong>
                            {item.pembahasan}
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end border-t border-garis pt-3 shrink-0">
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => setRaporKode(null)}
              >
                Tutup Rapor
              </Button>
            </div>
          </Card>
        )}
      </NativeDialog>
    </div>
  );
}
