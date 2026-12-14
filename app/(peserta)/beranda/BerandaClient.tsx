"use client";

import { KunciBelajar, tautanTerkunci } from "@/components/ui/CakupanPeserta";
import { useContext } from "react";

import { kepalaPermintaanPeserta } from "@/lib/cakupan-peserta";
import { usePesertaId } from "@/components/ui/CakupanPeserta";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ChevronRight,
  Images,
  Download,
  Pencil,
  Check,
  X,
  ShieldCheck,
  Award,
  BookOpen,
  ClipboardCheck,
} from "lucide-react";
import { Header } from "@/components/ui/Header";
import { Card } from "@/components/ui/Card";
import { Button, ButtonLink } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import {
  bacaNamaPanggilan,
  bacaProgresLokal,
  gabungProgresLokal,
  simpanNamaPanggilan,
  usePwaInstall,
  type ProgresLokal,
} from "@/lib/progres-lokal";
import { evaluasiTercatat } from "@/lib/konten-types";
import type { ProgresMateriServer, StatusTesServer, PenilaianPraktikPeserta } from "@/lib/konten-types";

export interface SikatriPreview {
  id: string;
  slug: string;
  nama: string;
  gambarUrl: string;
}

interface BerandaClientProps {
  materiTersedia: string[];
  totalLangkah: number;
  daftarSikatri?: SikatriPreview[];
  kodeUnit?: string;
  judulUnit?: string;
  namaPanggilanAwal?: string | null;
}

interface KontenResponse {
  materiTersedia?: string[];
  tautanTes?: Array<{ jenis: string }>;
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
    jumlahSesiARSelesai?: number;
    penilaianPraktik?: PenilaianPraktikPeserta | null;
  } | null;
}

export function BerandaClient({
  materiTersedia: materiTersediaAwal,
  totalLangkah,
  kodeUnit: initialKodeUnit = "S.96KEC01.081.2",
  judulUnit: initialJudulUnit = "Merias Wajah Sikatri",
  namaPanggilanAwal,
}: BerandaClientProps) {
  const pesertaId = usePesertaId();
  const { showToast } = useToast();
  const { bisaDipasang, terpasang, pasangAplikasi } = usePwaInstall();

  const [namaPanggilan, setNamaPanggilan] = useState(namaPanggilanAwal ?? "");
  const [editNama, setEditNama] = useState(false);
  const [draftNama, setDraftNama] = useState("");
  const [menyimpanNama, setMenyimpanNama] = useState(false);
  const [kodeUnit, setKodeUnit] = useState(initialKodeUnit);
  const [judulUnit, setJudulUnit] = useState(initialJudulUnit);
  const [progres, setProgres] = useState<ProgresLokal>({
    materiIds: [],
    langkahIds: [],
    tesJenis: [],
    sudahCobaAr: false,
  });
  const [tesTersedia, setTesTersedia] = useState<string[] | null>(null);
  const [tesMap, setTesMap] = useState<Record<string, StatusTesServer>>({});
  const [jumlahSesiARSelesai, setJumlahSesiARSelesai] = useState(0);
  const [materiTersedia, setMateriTersedia] = useState(materiTersediaAwal);
  const [jumlahMateriSelesai, setJumlahMateriSelesai] = useState(0);
  const [nilaiPraktik, setNilaiPraktik] = useState<number | null>(null);

  useEffect(() => {
    setNamaPanggilan(namaPanggilanAwal ?? bacaNamaPanggilan(pesertaId));
  }, [pesertaId, namaPanggilanAwal]);

  useEffect(() => {
    setProgres(bacaProgresLokal(pesertaId));

    fetch("/api/konten", { headers: kepalaPermintaanPeserta(pesertaId) })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: KontenResponse | null) => {
        if (data?.tautanTes) setTesTersedia(data.tautanTes.map(({ jenis }) => jenis));
        if (data?.angkatan?.kodeUnit) setKodeUnit(data.angkatan.kodeUnit);
        if (data?.angkatan?.judulUnit) setJudulUnit(data.angkatan.judulUnit);
        if (data?.progres) {
          const map: Record<string, StatusTesServer> = {};
          for (const t of data.progres.tes ?? []) {
            map[t.jenis] = t;
          }
          setTesMap(map);
          setNilaiPraktik(data.progres.penilaianPraktik?.nilai ?? null);
          setJumlahSesiARSelesai(data.progres.jumlahSesiARSelesai ?? 0);
          const materiAktif = new Set(data.materiTersedia);
          if (data.materiTersedia) setMateriTersedia(data.materiTersedia);
          setJumlahMateriSelesai(data.progres.materi?.filter(
            ({ materiId, selesai }) => selesai && materiAktif.has(materiId)
          ).length ?? 0);

          setProgres(
            gabungProgresLokal(pesertaId, {
              materiIds: data.progres.materi?.filter((m) => materiAktif.has(m.materiId)).map((m) => m.materiId) ?? [],
              langkahIds: data.progres.langkah?.map((l) => l.langkahId) ?? [],
              tesJenis: data.progres.tes?.map((t) => t.jenis) ?? [],
              sudahCobaAr: (data.progres.jumlahSesiAR ?? 0) > 0,
            })
          );
        }
      })
      .catch(() => {});
  }, [pesertaId]);

  const pretestStatus = tesMap["PRETEST"];
  const posttestStatus = tesMap["POSTTEST"];
  const literasiStatus = tesMap["ANGKET_LITERASI_DIGITAL"];
  const efikasiStatus = tesMap["ANGKET_EFIKASI_DIRI"];

  const pretestSelesai = evaluasiTercatat(pretestStatus);
  const posttestSelesai = evaluasiTercatat(posttestStatus);
  const totalMateri = materiTersedia.length;
  const jumlahMateriDibuka = materiTersedia.filter((id) => progres.materiIds.includes(id)).length;
  const materiSelesai = totalMateri > 0 && jumlahMateriSelesai >= totalMateri;
  const arSelesai = jumlahSesiARSelesai > 0;
  const checklistSelesai = totalLangkah > 0 && progres.langkahIds.length >= totalLangkah;
  const praktikSelesai = nilaiPraktik !== null;

  const kunci = useContext(KunciBelajar);
  const tahapBelajar = [pretestSelesai, materiSelesai, arSelesai, praktikSelesai, posttestSelesai];
  const totalLangkahSelesai = tahapBelajar.filter(Boolean).length;
  const persenProgres = Math.round((totalLangkahSelesai / tahapBelajar.length) * 100);

  const pretestTersedia = tesTersedia?.includes("PRETEST") ?? true;
  const posttestTersedia = tesTersedia?.includes("POSTTEST") ?? true;
  const daftarLangkah = [
    {
      href: "/tes", judul: "Pretest", tindakan: "Kerjakan pretest",
      keterangan: "Cek pemahaman awal sebelum mulai belajar.",
      perlu: pretestTersedia && !pretestSelesai, selesai: pretestSelesai,
      status: pretestStatus?.nilai == null
        ? (!pretestTersedia ? "Belum tersedia" : progres.tesJenis.includes("PRETEST") ? "Sudah dibuka" : "Belum")
        : "Selesai (" + Math.round(pretestStatus.nilai) + "/100)",
    },
    {
      href: "/materi", judul: "Pelajari Materi", tindakan: "Lanjutkan materi",
      keterangan: "Pelajari contoh koreksi dan kerjakan kuis singkat.",
      perlu: totalMateri > 0 && !materiSelesai, selesai: materiSelesai,
      status: totalMateri > 0 ? jumlahMateriSelesai + "/" + totalMateri + " selesai" : "Belum tersedia",
    },
    {
      href: "/ar", judul: "Coba Sikatri di AR", tindakan: "Coba di Studio AR",
      keterangan: "Lihat letak produk koreksi di wajahmu sendiri.",
      perlu: !arSelesai, selesai: arSelesai, status: arSelesai ? "Selesai" : "Belum",
    },
    {
      href: "/praktik", judul: "Praktik pada Model", tindakan: "Lanjutkan praktik",
      keterangan: "Coba pada model dan centang tiap langkah yang sudah dilakukan.",
      perlu: totalLangkah > 0 && !checklistSelesai && !praktikSelesai, selesai: praktikSelesai,
      status: praktikSelesai ? "Dinilai" : checklistSelesai ? "Menunggu nilai" : "Belum",
    },
    {
      href: "/tes", judul: "Posttest", tindakan: "Kerjakan posttest",
      keterangan: "Cek pemahamanmu setelah praktik.",
      perlu: posttestTersedia && !posttestSelesai, selesai: posttestSelesai,
      status: posttestSelesai ? "Selesai" : posttestTersedia ? "Belum" : "Belum tersedia",
    },
  ];
  const langkahBerikutnya = kunci ? { href: "/tes", tindakan: "Buka Tes", keterangan: kunci } : daftarLangkah.find(({ perlu }) => perlu) ?? {
    href: "/tes", tindakan: "Lihat hasil belajar", keterangan: "Buka nilai tes dan lihat angket yang masih perlu diisi.",
  };

  const handleSimpanNama = async (e: React.FormEvent) => {
    e.preventDefault();
    if (menyimpanNama) return;
    setMenyimpanNama(true);
    try {
      const res = await fetch("/api/auth/profil", {
        method: "PATCH",
        headers: kepalaPermintaanPeserta(pesertaId, { "Content-Type": "application/json" }),
        body: JSON.stringify({ namaPanggilan: draftNama.trim() || null }),
      }).catch(() => null);
      const data = await res?.json().catch(() => null);
      if (!res?.ok || !data?.peserta) {
        showToast(data?.error || "Nama belum tersimpan. Periksa koneksi lalu coba lagi.", "error");
        return;
      }
      const nama = data.peserta.namaPanggilan ?? "";
      simpanNamaPanggilan(pesertaId, nama);
      setNamaPanggilan(nama);
      setEditNama(false);
      showToast("Nama peserta tersimpan", "success");
    } finally {
      setMenyimpanNama(false);
    }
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
          className="rounded-2xl border border-utama-gelap bg-utama-gelap p-5 text-white sm:p-7 [&_:focus-visible]:outline-white"
        >
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-3">
              {editNama ? (
                <form
                  onSubmit={handleSimpanNama}
                  className="flex flex-wrap items-center gap-2 max-w-sm"
                  aria-describedby="keterangan-simpan-nama"
                >
                  <input
                    type="text"
                    aria-label="Nama panggilan"
                    value={draftNama}
                    onChange={(e) => setDraftNama(e.target.value)}
                    placeholder="Nama panggilan (opsional)"
                    maxLength={40}
                    disabled={menyimpanNama}
                    autoFocus
                    className="min-h-[44px] min-w-0 flex-1 rounded-lg border border-white/70 bg-white/15 px-3 text-base text-white placeholder:text-white/90 focus:bg-white/20 focus-visible:outline-white"
                  />
                  <button
                    type="submit"
                    aria-label="Simpan nama"
                    disabled={menyimpanNama}
                    className="flex h-11 w-11 items-center justify-center rounded-lg bg-white/20 hover:bg-white/30 cursor-pointer"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditNama(false)}
                    aria-label="Batal"
                    disabled={menyimpanNama}
                    className="flex h-11 w-11 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  <p id="keterangan-simpan-nama" className="basis-full text-xs text-white/85">Nama ini terlihat oleh instruktur kelas.</p>
                </form>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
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
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-white/25 bg-white/10 px-2.5 py-1 text-xs font-medium text-white/90 hover:bg-white/20 transition-colors cursor-pointer"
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
                <h1 className="mt-1 font-judul text-3xl font-bold leading-tight sm:text-4xl">
                  Rias Wajah Sikatri
                </h1>
                <p className="mt-1 text-xs sm:text-sm text-white/85 max-w-xl">
                  {judulUnit}
                </p>
              </div>

              <div className="pt-1 max-w-lg">
                <div className="flex flex-wrap items-center justify-between gap-1 text-sm font-semibold text-white tabular-nums">
                  <span>Progres belajar</span>
                  <span>
                    {totalLangkahSelesai} dari {tahapBelajar.length} tahap ({persenProgres}%)
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={totalLangkahSelesai}
                  aria-valuemin={0}
                  aria-valuemax={tahapBelajar.length}
                  aria-label="Progres belajar"
                  className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/20"
                >
                  <div
                    className="h-full rounded-full bg-white transition-all duration-300"
                    style={{ width: `${persenProgres}%` }}
                  />
                </div>
              </div>
            </div>

            <section aria-label="Langkah berikutnya" className="rounded-xl bg-permukaan p-4 text-teks lg:col-span-5 [&_:focus-visible]:outline-utama-gelap">
              <p className="text-sm font-semibold text-utama">Langkah berikutnya</p>
              <p className="mt-1 text-sm text-teks-redup">{langkahBerikutnya.keterangan}</p>
              <Link href={langkahBerikutnya.href} className="mt-3 flex min-h-12 items-center justify-between gap-2 rounded-lg bg-utama px-4 py-2 font-semibold text-white hover:bg-utama-gelap">
                {langkahBerikutnya.tindakan} <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0" />
              </Link>
            </section>
          </div>
        </section>

        {/* Layout 12-Kolom Editorial Desktop / Stacked Mobile */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section aria-label="Galeri hasil" className="min-w-0 overflow-hidden rounded-xl border border-garis bg-permukaan lg:col-start-9 lg:col-span-4 lg:row-start-1">
              <div className="p-4">
                <h2 className="font-judul text-xl font-bold">Foto hasilmu</h2>
                <p className="mt-1 text-sm text-teks-redup">Lihat foto yang kamu simpan dari Studio AR di HP ini.</p>
                <Link href="/galeri" className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg font-semibold text-utama-gelap hover:underline">
                  <Images aria-hidden="true" className="h-5 w-5" /> Buka Galeri
                </Link>
              </div>
            </section>
          {/* Kolom Utama: 4 Tahap Belajar */}
          <section
            aria-label="Langkah belajarmu"
            className="space-y-3.5 lg:col-start-1 lg:col-span-8 lg:row-start-1 lg:row-span-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-isi text-base font-bold text-teks">
                Langkah belajarmu
              </h2>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-sukses">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Privasi wajah lokal</span>
              </span>
            </div>

            <ol className="space-y-3">
              {daftarLangkah.map((langkah, indeks) => (
                <li key={langkah.judul}>
                  {kunci && tautanTerkunci(langkah.href) ? (
                    <div aria-disabled="true" className="rounded-xl border border-garis p-4 text-sm text-teks-redup">
                      <strong>{langkah.judul} - Terkunci</strong>
                      <p>{kunci}</p>
                    </div>
                  ) : <Link href={langkah.href}
                    className="grid min-h-11 grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-2 rounded-xl border border-garis bg-permukaan p-3 hover:border-utama sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:p-4">
                    <span aria-hidden="true" className={`row-span-2 flex h-9 w-9 items-center justify-center rounded-lg text-sm font-bold
                      ${langkah.selesai ? "bg-sukses-muda text-sukses" : "bg-latar text-teks-redup"} sm:row-span-1`}>
                      {indeks + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-bold text-teks">{langkah.judul}</span>
                      <span className="block text-sm text-teks-redup">
                        {langkah.href === "/materi" ? jumlahMateriDibuka + "/" + totalMateri + " modul dibuka" : langkah.keterangan}
                      </span>
                    </span>
                    <span className={`col-start-2 max-w-full justify-self-start rounded-md px-2 py-1 text-sm font-semibold sm:col-start-auto sm:justify-self-end
                      ${langkah.selesai ? "bg-sukses-muda text-sukses" : "bg-latar text-teks-redup"}`}>
                      {langkah.status}
                    </span>
                  </Link>}
                </li>
              ))}
            </ol>
          </section>

          {/* Kolom Samping: Quick Launch AR 8 Tahap, Ringkasan Angket & PWA */}
          <aside className="space-y-4 lg:col-start-9 lg:col-span-4 lg:row-start-2">
            {!kunci && <>
            <details className="overflow-hidden rounded-xl border border-garis bg-permukaan">
              <summary className="min-h-11 px-4 py-3 font-semibold text-teks">Contoh sebelum dan sesudah</summary>
              <Image src="/materi/before-after-bab3-final.jpg" alt="Wajah model sebelum koreksi di kiri dan hasil rias di kanan"
                width={1376} height={768} sizes="(max-width: 1024px) 100vw, 360px" className="h-auto w-full" />
            </details>
            {/* Pintasan Cepat Tahapan Filter AR Korektif 8 Tahap */}
            <Card padding="md" className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-isi text-sm font-bold text-teks">
                  Filter AR Korektif 8 Tahap
                </h3>
                <Link
                  href="/ar"
                  className="inline-flex min-h-11 items-center text-sm font-semibold text-utama hover:underline"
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

            </>}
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
                      evaluasiTercatat(literasiStatus)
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
                      evaluasiTercatat(efikasiStatus)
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

              <ButtonLink
                href="/tes"
                variant="soft"
                size="sm"
                fullWidth
                leftIcon={<Award className="h-4 w-4" aria-hidden="true" />}
              >
                Buka Halaman Evaluasi
              </ButtonLink>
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
