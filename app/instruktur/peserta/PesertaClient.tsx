"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Printer,
  RotateCcw,
  Trash2,
  Copy,
  AlertTriangle,
  KeyRound,
  X,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { NativeDialog } from "@/app/_components/NativeDialog";

import { bacaJadwal, jadwalSchema } from "@/lib/jadwal-kelas";

interface AngkatanItem {
  id: string;
  nama: string;
  kejuruan: string;
  lokasi: string;
  jumlahPeserta: number;
  bisaAturPengajar: boolean;
  demo: boolean;
  jenisAngkatan: string;
  jadwalKelas: unknown;
  pengajar: { nama: string; email: string }[];
}

interface PesertaItem {
  id: string;
  angkatanId: string;
  angkatanNama: string;
  kodePeserta: string;
  namaPanggilan?: string | null;
  persetujuanAt: string | null;
  lastLoginAt: string | null;
  gagalLogin: number;
  terkunciSampai: string | null;
}

interface KartuAksesBaru {
  kodePeserta: string;
  kodeAkses: string;
}

function formatWaktu(iso: string | null): string {
  if (!iso) return "Belum";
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

export function PesertaClient({
  initialAngkatan,
  initialPeserta,
}: {
  initialAngkatan: AngkatanItem[];
  initialPeserta: PesertaItem[];
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [angkatanList, setAngkatanList] = useState(initialAngkatan);
  const [pesertaList, setPesertaList] = useState(initialPeserta);
  const [filterAngkatan, setFilterAngkatan] = useState<string>(
    initialAngkatan[0]?.id ?? "SEMUA"
  );

  // Form buat angkatan baru (FR-91)
  const [tampilForm, setTampilForm] = useState(false);
  const [namaAngkatan, setNamaAngkatan] = useState("");
  const [kejuruan, setKejuruan] = useState("Tata Kecantikan");
  const [lokasi, setLokasi] = useState("UPT BLK Jember");
  const [prefixKode, setPrefixKode] = useState("JBR-TK");
  const [jumlahPeserta, setJumlahPeserta] = useState(16);
  const [buatLoading, setBuatLoading] = useState(false);

  const [tambahUntuk, setTambahUntuk] = useState<string | null>(null);
  const [jumlahTambahan, setJumlahTambahan] = useState("1");
  const [tambahLoading, setTambahLoading] = useState(false);
  const judulKartuAkses = useRef<HTMLHeadingElement>(null);

  // Kartu akses baru (hanya tampil sekali)
  const [kartuBaru, setKartuBaru] = useState<{
    namaAngkatan: string;
    daftar: KartuAksesBaru[];
  } | null>(null);

  useEffect(() => {
    if (kartuBaru) judulKartuAkses.current?.focus();
  }, [kartuBaru]);

  // Reset kode (FR-92)
  const [resetLoadingId, setResetLoadingId] = useState<string | null>(null);
  const [hasilReset, setHasilReset] = useState<KartuAksesBaru | null>(null);

  // Hapus log angkatan (FR-96)
  const [targetReset, setTargetReset] = useState<{ jenis: "angkatan" | "siswa"; id: string; nama: string } | null>(null);
  const [sedangReset, setSedangReset] = useState(false);
  const [memuatDaftar, setMemuatDaftar] = useState(false);
  const [emailPengajar, setEmailPengajar] = useState("");
  const [simpanPengajar, setSimpanPengajar] = useState(false);

  const pesertaTampil = useMemo(() => {
    if (filterAngkatan === "SEMUA") return pesertaList;
    return pesertaList.filter((p) => p.angkatanId === filterAngkatan);
  }, [pesertaList, filterAngkatan]);

  const angkatanAktif = angkatanList.find((a) => a.id === filterAngkatan) ?? null;

  const muatUlangData = async () => {
    const res = await fetch("/api/instruktur/peserta", { cache: "no-store" });
    if (!res.ok) return false;
    const data = (await res.json()) as {
      angkatanList: Array<{
        id: string;
        nama: string;
        kejuruan: string;
        lokasi: string;
        _count: { peserta: number };
        bisaAturPengajar: boolean;
        demo: boolean;
        jenisAngkatan: string;
        jadwalKelas: unknown;
        pengajar: AngkatanItem["pengajar"];
      }>;
      pesertaList: Array<{
        id: string;
        angkatanId: string;
        kodePeserta: string;
        namaPanggilan?: string | null;
        persetujuanAt: string | null;
        lastLoginAt: string | null;
        gagalLogin: number;
        terkunciSampai: string | null;
        angkatan: { id: string; nama: string };
      }>;
    };

    setAngkatanList(
      data.angkatanList.map((a) => ({
        id: a.id,
        nama: a.nama,
        kejuruan: a.kejuruan,
        lokasi: a.lokasi,
        jumlahPeserta: a._count.peserta,
        bisaAturPengajar: a.bisaAturPengajar,
        demo: a.demo,
        jenisAngkatan: a.jenisAngkatan,
        jadwalKelas: a.jadwalKelas,
        pengajar: a.pengajar,
      }))
    );
    setPesertaList(
      data.pesertaList.map((p) => ({
        id: p.id,
        angkatanId: p.angkatanId,
        angkatanNama: p.angkatan.nama,
        kodePeserta: p.kodePeserta,
        namaPanggilan: p.namaPanggilan ?? null,
        persetujuanAt: p.persetujuanAt,
        lastLoginAt: p.lastLoginAt,
        gagalLogin: p.gagalLogin,
        terkunciSampai: p.terkunciSampai,
      }))
    );
    router.refresh();
    return true;
  };

  const handleBuatAngkatan = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!namaAngkatan.trim()) {
      showToast("Isi nama angkatan terlebih dahulu", "warning");
      return;
    }

    setBuatLoading(true);
    try {
      const res = await fetch("/api/instruktur/peserta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "buat_angkatan",
          nama: namaAngkatan.trim(),
          jenisAngkatan: new FormData(e.currentTarget).get("jenisAngkatan"),
          kejuruan: kejuruan.trim() || "Tata Kecantikan",
          lokasi: lokasi.trim() || "UPT BLK Jember",
          prefixKode: prefixKode.trim().toUpperCase() || "JBR-TK",
          jumlahPeserta: Number(jumlahPeserta) || 16,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        angkatan?: { id: string; nama: string };
        pesertaBaru?: KartuAksesBaru[];
      };

      if (!res.ok || !data.pesertaBaru || !data.angkatan) {
        showToast(data.error || "Gagal membuat angkatan baru", "error");
        return;
      }

      setKartuBaru({
        namaAngkatan: data.angkatan.nama,
        daftar: data.pesertaBaru,
      });
      setFilterAngkatan(data.angkatan.id);
      setTampilForm(false);
      setNamaAngkatan("");
      showToast(
        `Berhasil membuat ${data.pesertaBaru.length} kode peserta`,
        "success"
      );
      await muatUlangData();
    } catch {
      showToast("Gagal terhubung ke server", "error");
    } finally {
      setBuatLoading(false);
    }
  };

  const handleTambahPeserta = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!angkatanAktif || tambahLoading) return;
    setTambahLoading(true);
    try {
      const res = await fetch("/api/instruktur/peserta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "tambah_peserta",
          angkatanId: angkatanAktif.id,
          jumlahPeserta: Number(jumlahTambahan),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        angkatan?: { id: string; nama: string };
        pesertaBaru?: KartuAksesBaru[];
      };
      if (!res.ok || !data.angkatan || !data.pesertaBaru) {
        showToast(data.error || "Peserta belum bisa ditambahkan.", "error");
        return;
      }

      setKartuBaru({ namaAngkatan: data.angkatan.nama, daftar: data.pesertaBaru });
      setFilterAngkatan(data.angkatan.id);
      setTambahUntuk(null);
      showToast(`${data.pesertaBaru.length} peserta ditambahkan.`, "success");
      await muatUlangData();
    } catch {
      showToast("Koneksi terputus. Periksa daftar peserta sebelum mencoba lagi.", "error");
    } finally {
      setTambahLoading(false);
    }
  };

  const handleResetKode = async (peserta: PesertaItem) => {
    setResetLoadingId(peserta.id);
    try {
      const res = await fetch("/api/instruktur/peserta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reset_kode",
          pesertaId: peserta.id,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        kodePeserta?: string;
        kodeAkses?: string;
      };

      if (!res.ok || !data.kodePeserta || !data.kodeAkses) {
        showToast(data.error || "Gagal mereset kode akses", "error");
        return;
      }

      setHasilReset({
        kodePeserta: data.kodePeserta,
        kodeAkses: data.kodeAkses,
      });
      showToast(`Kode akses ${data.kodePeserta} berhasil direset`, "success");
      await muatUlangData();
    } catch {
      showToast("Gagal terhubung ke server", "error");
    } finally {
      setResetLoadingId(null);
    }
  };

  const aturPengajar = async (email: string, ditugaskan: boolean) => {
    if (!angkatanAktif?.bisaAturPengajar) return;
    setSimpanPengajar(true);
    try {
      const res = await fetch("/api/instruktur/peserta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "atur_pengajar", angkatanId: angkatanAktif.id, email, ditugaskan,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Penugasan gagal disimpan.");
      if (ditugaskan) setEmailPengajar("");
      await muatUlangData();
      showToast(ditugaskan ? "Pengajar ditambahkan." : "Akses pengajar dicabut.", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Penugasan gagal disimpan.", "error");
    } finally {
      setSimpanPengajar(false);
    }
  };

  const handleMuatUlangDaftar = async () => {
    setMemuatDaftar(true);
    try {
      if (!await muatUlangData()) showToast("Daftar belum dapat dimuat. Coba masuk ulang.", "error");
    } catch {
      showToast("Gagal memuat daftar peserta. Periksa koneksi.", "error");
    } finally {
      setMemuatDaftar(false);
    }
  };

  const handleResetHasilBelajar = async () => {
    if (!targetReset || sedangReset) return;
    setSedangReset(true);
    try {
      const res = await fetch("/api/instruktur/peserta", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(targetReset.jenis === "angkatan"
          ? { action: "hapus_log_angkatan", angkatanId: targetReset.id }
          : { action: "hapus_log_peserta", pesertaId: targetReset.id }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        deleted?: Record<string, number>;
      };
      if (!res.ok) {
        showToast(data.error || "Gagal mereset hasil belajar", "error");
        return;
      }
      const jumlah = Object.values(data.deleted ?? {}).reduce((total, nilai) => total + nilai, 0);
      const pesan = jumlah > 0
        ? "Reset selesai untuk " + targetReset.nama + ". " + jumlah + " catatan belajar dihapus."
        : "Hasil belajar " + targetReset.nama + " sudah kosong.";
      setTargetReset(null);
      showToast(pesan, "success");
      await muatUlangData();
    } catch {
      showToast("Gagal terhubung ke server", "error");
    } finally {
      setSedangReset(false);
    }
  };

  const salinDaftarKartu = async () => {
    if (!kartuBaru) return;
    const teks = kartuBaru.daftar
      .map((item) => `${item.kodePeserta}\t${item.kodeAkses}`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(teks);
      showToast("Daftar kode akses disalin ke clipboard", "success");
    } catch {
      showToast("Gagal menyalin otomatis", "warning");
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div>
          <h1 className="font-judul text-2xl sm:text-3xl font-bold text-teks">
            Kelola Angkatan dan Peserta
          </h1>
          <p className="mt-1 text-sm text-teks-redup">
            Buat kode peserta massal, cetak kartu akses, dan reset kode peserta
            yang lupa.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="sm"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => setTampilForm((prev) => !prev)}
        >
          {tampilForm ? "Tutup Form" : "Buat Angkatan Baru"}
        </Button>
      </div>

      {/* Form Buat Angkatan & 16 Peserta Massal (FR-91) */}
      {tampilForm && (
        <Card padding="lg" className="print:hidden">
          <h2 className="font-judul text-xl font-bold text-teks">
            Buat Angkatan dan Kode Peserta Massal
          </h2>
          <p className="mt-1 text-sm text-teks-redup">
            Kode akses acak 6 karakter hanya ditampilkan sekali setelah dibuat.
            Segera cetak atau simpan kartu aksesnya.
          </p>

          <form
            onSubmit={handleBuatAngkatan}
            className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <label className="sm:col-span-2 text-sm font-semibold">
              Jenis angkatan
              <select name="jenisAngkatan" className="mt-1 min-h-11 w-full rounded-xl border border-garis bg-latar px-3">
                <option value="PENELITIAN">Penelitian</option>
                <option value="UJI_COBA">Uji coba</option>
                <option value="DEMO">Demo</option>
              </select>
            </label>
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-teks mb-1">
                Nama Angkatan
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: Rias Wajah Angkatan 2 Tahun 2027"
                value={namaAngkatan}
                onChange={(e) => setNamaAngkatan(e.target.value)}
                className="min-h-[44px] w-full rounded-[12px] border border-garis bg-latar px-3.5 text-sm text-teks focus:border-utama focus:bg-permukaan focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-teks mb-1">
                Kejuruan
              </label>
              <input
                type="text"
                value={kejuruan}
                onChange={(e) => setKejuruan(e.target.value)}
                className="min-h-[44px] w-full rounded-[12px] border border-garis bg-latar px-3.5 text-sm text-teks focus:border-utama focus:bg-permukaan focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-teks mb-1">
                Lokasi
              </label>
              <input
                type="text"
                value={lokasi}
                onChange={(e) => setLokasi(e.target.value)}
                className="min-h-[44px] w-full rounded-[12px] border border-garis bg-latar px-3.5 text-sm text-teks focus:border-utama focus:bg-permukaan focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-teks mb-1">
                Prefix Kode Peserta
              </label>
              <input
                type="text"
                value={prefixKode}
                onChange={(e) => setPrefixKode(e.target.value.toUpperCase())}
                placeholder="JBR-TK"
                className="min-h-[44px] w-full rounded-[12px] border border-garis bg-latar px-3.5 text-sm text-teks focus:border-utama focus:bg-permukaan focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-teks mb-1">
                Jumlah Peserta
              </label>
              <input
                type="number"
                min={1}
                max={50}
                value={jumlahPeserta}
                onChange={(e) => setJumlahPeserta(Number(e.target.value))}
                className="min-h-[44px] w-full rounded-[12px] border border-garis bg-latar px-3.5 text-sm text-teks focus:border-utama focus:bg-permukaan focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setTampilForm(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                loading={buatLoading}
              >
                Buat Angkatan dan Kode
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Kartu Akses Sekali Tampil untuk Dicetak (FR-91) */}
      {kartuBaru && (
        <Card padding="lg" highlighted className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
            <div>
              <h2 ref={judulKartuAkses} tabIndex={-1} className="font-judul text-xl font-bold text-teks">
                Kartu Akses: {kartuBaru.namaAngkatan}
              </h2>
              <p className="text-sm text-teks-redup">
                Kode akses berikut hanya tampil sekali. Cetak atau salin sebelum
                menutup kotak ini.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                leftIcon={<Copy className="h-4 w-4" />}
                onClick={salinDaftarKartu}
              >
                Salin Daftar
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                leftIcon={<Printer className="h-4 w-4" />}
                onClick={() => window.print()}
              >
                Cetak Kartu
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setKartuBaru(null)}
              >
                Tutup
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {kartuBaru.daftar.map((item) => (
              <div
                key={item.kodePeserta}
                className="rounded-[12px] border border-dashed border-utama bg-permukaan p-3.5 text-center break-inside-avoid"
              >
                <p className="text-[11px] font-bold uppercase tracking-wider text-utama">
                  Sikatri AR Lab
                </p>
                <p className="mt-1 text-base font-bold text-teks">
                  {item.kodePeserta}
                </p>
                <p className="mt-1 text-xs text-teks-redup">Kode Akses:</p>
                <p className="mt-0.5 font-mono text-lg font-bold tracking-widest text-utama">
                  {item.kodeAkses}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Filter Angkatan & Aksi Hapus Log (FR-96) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div className="flex items-center gap-2.5">
          <label
            htmlFor="filterAngkatan"
            className="text-sm font-semibold text-teks"
          >
            Angkatan:
          </label>
          <select
            id="filterAngkatan"
            value={filterAngkatan}
            onChange={(e) => setFilterAngkatan(e.target.value)}
            className="min-h-[44px] rounded-[12px] border border-garis bg-permukaan px-3.5 text-sm font-medium text-teks focus:border-utama focus:outline-none"
          >
            <option value="SEMUA">Semua Angkatan ({pesertaList.length})</option>
            {angkatanList.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nama}{a.demo ? " (Demo)" : a.jenisAngkatan === "UJI_COBA" ? " (Uji coba)" : ""} ({a.jumlahPeserta})
              </option>
            ))}
          </select>
        </div>

        <Button variant="ghost" size="sm" loading={memuatDaftar} onClick={handleMuatUlangDaftar}>
          Muat Ulang Daftar
        </Button>
        {angkatanAktif && (
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              leftIcon={<Plus className="h-4 w-4" />}
              aria-expanded={tambahUntuk === angkatanAktif.id}
              onClick={() => {
                setJumlahTambahan("1");
                setTambahUntuk(tambahUntuk === angkatanAktif.id ? null : angkatanAktif.id);
              }}
            >
              Tambah Peserta
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              leftIcon={<Trash2 className="h-4 w-4 text-bahaya" />}
              onClick={() => setTargetReset({ jenis: "angkatan", id: angkatanAktif.id, nama: angkatanAktif.nama })}
              className="text-bahaya hover:bg-bahaya/10"
            >
              Reset Angkatan
            </Button>
          </div>
        )}
      </div>

      {angkatanAktif && !angkatanAktif.demo && (
        <Card className="space-y-3 p-4">
          <a className="text-sm font-semibold text-utama underline" href={`/instruktur/ekspor?format=butir&angkatanId=${angkatanAktif.id}`}>
            Unduh jawaban per butir (CSV)
          </a>
          {angkatanAktif.jenisAngkatan === "PENELITIAN" &&
            <JadwalKelas key={angkatanAktif.id} kelas={angkatanAktif} muatUlang={muatUlangData} />}
        </Card>
      )}

      {angkatanAktif && tambahUntuk === angkatanAktif.id && (
        <Card padding="md" className="space-y-3 print:hidden">
          <h2 className="font-semibold text-teks">Tambah peserta ke {angkatanAktif.nama}</h2>
          {angkatanAktif.demo && (
            <p className="text-sm text-teks-redup">Aktivitas angkatan demo dikecualikan dari rekap penelitian.</p>
          )}
          <form className="flex flex-wrap items-end gap-3" onSubmit={handleTambahPeserta}>
            <label htmlFor="jumlahTambahan" className="space-y-1 text-sm font-medium text-teks">
              <span>Jumlah peserta baru</span>
              <input
                id="jumlahTambahan"
                type="number"
                min={1}
                max={50}
                required
                value={jumlahTambahan}
                onChange={(event) => setJumlahTambahan(event.target.value)}
                className="block min-h-[44px] w-32 rounded-lg border border-garis bg-permukaan px-3"
              />
            </label>
            <Button type="submit" size="sm" loading={tambahLoading}>
              Buat Kode Peserta
            </Button>
          </form>
        </Card>
      )}

      {angkatanAktif?.bisaAturPengajar && (
        <Card padding="md" className="space-y-3 print:hidden">
          <h2 className="font-semibold text-teks">Pengajar tambahan</h2>
          {angkatanAktif.pengajar.length > 0 && (
            <ul className="divide-y divide-garis">
              {angkatanAktif.pengajar.map(({ nama, email }) => (
                <li key={email} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span className="break-all text-sm">{nama} ({email})</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={simpanPengajar}
                    onClick={() => void aturPengajar(email, false)}
                    aria-label={"Cabut akses " + nama}
                  >
                    Cabut akses
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void aturPengajar(emailPengajar, true);
            }}
          >
            <label className="min-w-0 flex-1 space-y-1 text-sm font-medium" htmlFor="emailPengajar">
              <span>Email instruktur terdaftar</span>
              <input
                id="emailPengajar"
                type="email"
                value={emailPengajar}
                onChange={(event) => setEmailPengajar(event.target.value)}
                required
                maxLength={254}
                className="block min-h-[44px] w-full rounded-xl border border-garis bg-permukaan px-3"
              />
            </label>
            <Button type="submit" variant="soft" size="sm" loading={simpanPengajar}>
              Tambah pengajar
            </Button>
          </form>
        </Card>
      )}

      {/* Tabel Peserta */}
      <Card padding="none" className="overflow-hidden print:hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-garis text-xs font-bold text-teks-redup">
                <th className="px-5 py-3.5">Nama &amp; Kode Peserta</th>
                <th className="px-4 py-3.5">Angkatan</th>
                <th className="px-4 py-3.5">Persetujuan</th>
                <th className="px-4 py-3.5">Login terakhir</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-garis/70">
              {pesertaTampil.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-10 text-center text-teks-redup"
                  >
                    Belum ada peserta pada pilihan ini.
                  </td>
                </tr>
              ) : (
                pesertaTampil.map((p) => {
                  const terkunci =
                    p.terkunciSampai !== null &&
                    new Date(p.terkunciSampai).getTime() > Date.now();
                  return (
                    <tr
                      key={p.id}
                      className="hover:bg-latar/70 transition-colors"
                    >
                      <td className="px-5 py-3">
                        <p className="font-bold text-teks">
                          {p.namaPanggilan || p.kodePeserta}
                        </p>
                        <p className="font-mono text-[11px] text-teks-redup">
                          {p.kodePeserta}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-teks-redup">
                        {p.angkatanNama}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={
                            p.persetujuanAt
                              ? "font-semibold text-sukses"
                              : "text-teks-redup"
                          }
                        >
                          {p.persetujuanAt ? "Sudah" : "Belum"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-teks-redup">
                        {formatWaktu(p.lastLoginAt)}
                      </td>
                      <td className="px-4 py-3">
                        {terkunci ? (
                          <span className="rounded-md bg-peringatan-muda px-2 py-0.5 text-xs font-semibold text-peringatan">
                            Terkunci
                          </span>
                        ) : (
                          <span className="rounded-md bg-sukses-muda px-2 py-0.5 text-xs font-semibold text-sukses">
                            Aktif
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex flex-wrap justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-bahaya hover:bg-bahaya/10"
                            onClick={() => setTargetReset({ jenis: "siswa", id: p.id, nama: p.namaPanggilan || p.kodePeserta })}
                            leftIcon={<RotateCcw className="h-4 w-4" />}
                          >
                            Reset Siswa
                          </Button>
                          <Button
                            variant="soft"
                            size="sm"
                            loading={resetLoadingId === p.id}
                            leftIcon={<KeyRound className="h-4 w-4" />}
                            onClick={() => handleResetKode(p)}
                          >
                            Reset Kode
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Native <dialog closedby="any"> Hasil Reset Kode (FR-92) */}
      <NativeDialog
        open={Boolean(hasilReset)}
        onClose={() => setHasilReset(null)}
        ariaLabel="Kode akses baru peserta"
        className="w-full max-w-sm print:hidden"
      >
        {hasilReset && (
          <Card padding="lg" className="w-full space-y-4 text-center shadow-2xl">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setHasilReset(null)}
                aria-label="Tutup"
                className="flex h-9 w-9 items-center justify-center rounded-full text-teks-redup hover:bg-latar cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-utama-muda text-utama">
              <KeyRound className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-judul text-xl font-bold text-teks">
                Kode Akses Baru
              </h2>
              <p className="mt-1 text-sm text-teks-redup">
                Berikan kode baru berikut kepada peserta{" "}
                <strong className="text-teks">{hasilReset.kodePeserta}</strong>.
              </p>
            </div>
            <div className="rounded-[14px] bg-latar py-4 border border-garis">
              <p className="font-mono text-2xl font-bold tracking-widest text-utama">
                {hasilReset.kodeAkses}
              </p>
            </div>
            <Button
              type="button"
              variant="primary"
              fullWidth
              onClick={() => setHasilReset(null)}
            >
              Selesai
            </Button>
          </Card>
        )}
      </NativeDialog>

      <NativeDialog
        open={Boolean(targetReset)}
        onClose={() => setTargetReset(null)}
        ariaLabel={targetReset?.jenis === "siswa" ? "Konfirmasi reset siswa" : "Konfirmasi reset angkatan"}
        className="w-full max-w-md print:hidden"
      >
        {targetReset && (
          <Card padding="lg" className="w-full space-y-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-bahaya/10 text-bahaya">
                <AlertTriangle className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-judul text-lg font-bold text-teks">
                  {targetReset.jenis === "siswa" ? "Reset hasil belajar siswa?" : "Reset hasil belajar angkatan?"}
                </h2>
                <p className="mt-1 text-sm text-teks-redup">
                  Log AR, progres belajar, hasil praktik, serta jawaban dan nilai tes untuk{" "}
                  <strong className="text-teks">{targetReset.nama}</strong> akan dihapus permanen.
                  Akun, nama, kode akses, dan persetujuan tetap tersedia.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" disabled={sedangReset} onClick={() => setTargetReset(null)}>
                Batal
              </Button>
              <Button variant="danger" size="sm" loading={sedangReset} onClick={handleResetHasilBelajar}>
                {targetReset.jenis === "siswa" ? "Ya, Reset Siswa" : "Ya, Reset Angkatan"}
              </Button>
            </div>
          </Card>
        )}
      </NativeDialog>
    </div>
  );
}

function JadwalKelas({ kelas, muatUlang }: { kelas: AngkatanItem; muatUlang: () => Promise<boolean> }) {
  const [jadwal, setJadwal] = useState(() => bacaJadwal(kelas.jadwalKelas));
  const [sibuk, setSibuk] = useState(false);
  const { showToast } = useToast();
  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    if (!jadwalSchema.safeParse(jadwal).success) {
      showToast("Jam selesai harus setelah jam mulai pada hari yang sama.", "warning");
      return;
    }
    setSibuk(true);
    try {
      const res = await fetch("/api/instruktur/peserta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "atur_jadwal", angkatanId: kelas.id, jadwalKelas: jadwal }),
      });
      if (!res.ok) throw new Error();
      showToast("Jadwal kelas disimpan.", "success");
      await muatUlang();
    } catch {
      showToast("Periksa koneksi dan muat ulang jadwal kelas.", "error");
    } finally {
      setSibuk(false);
    }
  }
  const input = "min-h-11 rounded-lg border border-garis bg-latar px-2";
  return (
    <details className="text-sm">
      <summary className="cursor-pointer font-semibold">Jadwal kelas mingguan (WIB)</summary>
      <form onSubmit={simpan}>
        <fieldset className="mt-3 space-y-3" disabled={sibuk}>
          <p>Kosongkan jika durasi AR di dalam dan di luar kelas tidak perlu dipisahkan.</p>
          {jadwal.map((slot, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <select className={input} aria-label="Hari" value={slot.hari}
                onChange={e => setJadwal(jadwal.map((s, j) => j === i ? { ...s, hari: Number(e.target.value) } : s))}>
                {["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"].map((hari, j) =>
                  <option key={hari} value={j}>{hari}</option>)}
              </select>
              {(["mulai", "selesai"] as const).map(k => (
                <label key={k}>Jam {k} <input type="time" required className={input} value={slot[k]}
                  onChange={e => setJadwal(jadwal.map((s, j) => j === i ? { ...s, [k]: e.target.value } : s))} /></label>
              ))}
              <button type="button" className="min-h-11 text-bahaya" onClick={() => setJadwal(jadwal.filter((_, j) => i !== j))}>Hapus</button>
            </div>
          ))}
          <div className="flex flex-wrap gap-3">
            <button type="button" className="min-h-11 font-semibold text-utama"
              onClick={() => setJadwal([...jadwal, { hari: 1, mulai: "08:00", selesai: "10:00" }])}>Tambah jadwal</button>
            <Button type="submit" loading={sibuk}>Simpan jadwal</Button>
          </div>
        </fieldset>
      </form>
    </details>
  );
}
