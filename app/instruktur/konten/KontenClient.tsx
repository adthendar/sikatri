"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Save, Trash2, Upload } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

type JangkarType =
  | "DAHI"
  | "PELIPIS_KIRI"
  | "PELIPIS_KANAN"
  | "PIPI_KIRI"
  | "PIPI_KANAN"
  | "HIDUNG"
  | "DAGU";

type JenisTesType =
  | "PRETEST"
  | "POSTTEST"
  | "ANGKET_LITERASI_DIGITAL"
  | "ANGKET_EFIKASI_DIRI";

interface MateriRow {
  id: string;
  urutan: number;
  judul: string;
  geniallyUrl: string;
  aktif: boolean;
}

interface SikatriRow {
  id: string;
  slug: string;
  nama: string;
  gambarUrl: string;
  jangkarDefault: JangkarType;
  skalaDefault: number;
  urutan: number;
  aktif: boolean;
}

interface LangkahRow {
  id: string;
  urutan: number;
  judul: string;
  isi: string;
  gambarUrl: string | null;
  sikatriId: string | null;
  sikatri: { id: string; slug: string; nama: string } | null;
}

interface TautanTesRow {
  id: string;
  jenis: JenisTesType;
  url: string;
  aktif: boolean;
}

const JANGKAR_OPTIONS: Array<{ value: JangkarType; label: string }> = [
  { value: "DAHI", label: "Dahi" },
  { value: "PELIPIS_KIRI", label: "Pelipis kiri" },
  { value: "PELIPIS_KANAN", label: "Pelipis kanan" },
  { value: "PIPI_KIRI", label: "Pipi kiri" },
  { value: "PIPI_KANAN", label: "Pipi kanan" },
  { value: "HIDUNG", label: "Hidung" },
  { value: "DAGU", label: "Dagu" },
];

const LABEL_TES: Record<JenisTesType, string> = {
  PRETEST: "Pretest",
  ANGKET_LITERASI_DIGITAL: "Angket Literasi Digital",
  ANGKET_EFIKASI_DIRI: "Angket Efikasi Diri",
  POSTTEST: "Posttest",
};

export function KontenClient({
  initialMateri,
  initialSikatri,
  initialLangkah,
  initialTautanTes,
}: {
  initialMateri: MateriRow[];
  initialSikatri: SikatriRow[];
  initialLangkah: LangkahRow[];
  initialTautanTes: TautanTesRow[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const tabParam = searchParams.get("tab");
  const tabAktif =
    tabParam === "sikatri" || tabParam === "langkah" ? tabParam : "materi";

  const [materiList, setMateriList] = useState(initialMateri);
  const [sikatriList, setSikatriList] = useState(initialSikatri);
  const [langkahList, setLangkahList] = useState(initialLangkah);
  const [tesList, setTesList] = useState(initialTautanTes);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  // State form tambah materi
  const [newMateri, setNewMateri] = useState({
    urutan: initialMateri.length + 1,
    judul: "",
    geniallyUrl: "",
  });

  // State form tambah sikatri
  const [newSikatri, setNewSikatri] = useState({
    slug: "",
    nama: "",
    jangkarDefault: "PIPI_KIRI" as JangkarType,
    skalaDefault: 0.28,
    urutan: initialSikatri.length + 1,
  });
  const [fileSikatri, setFileSikatri] = useState<File | null>(null);

  // State form tambah langkah
  const [newLangkah, setNewLangkah] = useState({
    urutan: initialLangkah.length + 1,
    judul: "",
    isi: "",
    sikatriId: "",
  });

  const refreshAll = async () => {
    const res = await fetch("/api/instruktur/konten");
    if (!res.ok) return;
    const data = (await res.json()) as {
      materi: MateriRow[];
      sikatri: SikatriRow[];
      langkah: LangkahRow[];
      tautanTes: TautanTesRow[];
    };
    setMateriList(data.materi);
    setSikatriList(data.sikatri);
    setLangkahList(data.langkah);
    setTesList(data.tautanTes);
    router.refresh();
  };

  const setTab = (tab: "materi" | "sikatri" | "langkah") => {
    router.push(`/instruktur/konten?tab=${tab}`);
  };

  // --- MATERI HANDLERS ---
  const handleSimpanMateri = async (item: MateriRow) => {
    setBusyKey(`materi-${item.id}`);
    try {
      const res = await fetch("/api/instruktur/konten", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipe: "materi",
          id: item.id,
          urutan: Number(item.urutan),
          judul: item.judul,
          geniallyUrl: item.geniallyUrl,
          aktif: item.aktif,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        showToast(data.error || "Gagal menyimpan materi", "error");
        return;
      }
      showToast("Materi berhasil diperbarui", "success");
      await refreshAll();
    } finally {
      setBusyKey(null);
    }
  };

  const handleTambahMateri = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyKey("tambah-materi");
    try {
      const res = await fetch("/api/instruktur/konten", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipe: "materi",
          urutan: Number(newMateri.urutan),
          judul: newMateri.judul,
          geniallyUrl: newMateri.geniallyUrl,
          aktif: true,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        showToast(data.error || "Gagal menambah materi", "error");
        return;
      }
      setNewMateri({
        urutan: materiList.length + 2,
        judul: "",
        geniallyUrl: "",
      });
      showToast("Materi baru ditambahkan", "success");
      await refreshAll();
    } finally {
      setBusyKey(null);
    }
  };

  const handleHapusItem = async (
    tipe: "materi" | "jenis_sikatri" | "langkah_praktik",
    id: string
  ) => {
    setBusyKey(`hapus-${id}`);
    try {
      const res = await fetch("/api/instruktur/konten", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tipe, id }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        showToast(data.error || "Gagal menghapus item", "error");
        return;
      }
      showToast("Konten dihapus", "info");
      await refreshAll();
    } finally {
      setBusyKey(null);
    }
  };

  // --- TAUTAN TES HANDLER ---
  const handleSimpanTes = async (item: TautanTesRow) => {
    setBusyKey(`tes-${item.jenis}`);
    try {
      const res = await fetch("/api/instruktur/konten", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipe: "tautan_tes",
          jenis: item.jenis,
          url: item.url,
          aktif: item.aktif,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        showToast(data.error || "Gagal menyimpan tautan tes", "error");
        return;
      }
      showToast(`${LABEL_TES[item.jenis]} berhasil disimpan`, "success");
      await refreshAll();
    } finally {
      setBusyKey(null);
    }
  };

  // --- JENIS SIKATRI HANDLERS ---
  const handleTambahSikatri = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileSikatri) {
      showToast("Pilih file PNG transparan terlebih dahulu", "warning");
      return;
    }
    setBusyKey("tambah-sikatri");
    try {
      const fd = new FormData();
      fd.append("tipe", "jenis_sikatri");
      fd.append(
        "slug",
        newSikatri.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-")
      );
      fd.append("nama", newSikatri.nama.trim());
      fd.append("jangkarDefault", newSikatri.jangkarDefault);
      fd.append("skalaDefault", String(newSikatri.skalaDefault));
      fd.append("urutan", String(newSikatri.urutan));
      fd.append("aktif", "true");
      fd.append("file", fileSikatri);

      const res = await fetch("/api/instruktur/konten", {
        method: "POST",
        body: fd,
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        showToast(data.error || "Gagal mengunggah sikatri", "error");
        return;
      }

      setNewSikatri({
        slug: "",
        nama: "",
        jangkarDefault: "PIPI_KIRI",
        skalaDefault: 0.28,
        urutan: sikatriList.length + 2,
      });
      setFileSikatri(null);
      showToast("Jenis sikatri baru berhasil diunggah", "success");
      await refreshAll();
    } finally {
      setBusyKey(null);
    }
  };

  const handleToggleSikatri = async (item: SikatriRow) => {
    setBusyKey(`sikatri-${item.id}`);
    try {
      const res = await fetch("/api/instruktur/konten", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipe: "jenis_sikatri",
          id: item.id,
          aktif: !item.aktif,
        }),
      });
      if (!res.ok) {
        showToast("Gagal mengubah status sikatri", "error");
        return;
      }
      showToast("Status sikatri diperbarui", "success");
      await refreshAll();
    } finally {
      setBusyKey(null);
    }
  };

  // --- LANGKAH PRAKTIK HANDLERS ---
  const handleSimpanLangkah = async (item: LangkahRow) => {
    setBusyKey(`langkah-${item.id}`);
    try {
      const res = await fetch("/api/instruktur/konten", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipe: "langkah_praktik",
          id: item.id,
          urutan: Number(item.urutan),
          judul: item.judul,
          isi: item.isi,
          sikatriId: item.sikatriId || null,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        showToast(data.error || "Gagal menyimpan langkah", "error");
        return;
      }
      showToast("Langkah praktik disimpan", "success");
      await refreshAll();
    } finally {
      setBusyKey(null);
    }
  };

  const handleTambahLangkah = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyKey("tambah-langkah");
    try {
      const res = await fetch("/api/instruktur/konten", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipe: "langkah_praktik",
          urutan: Number(newLangkah.urutan),
          judul: newLangkah.judul,
          isi: newLangkah.isi,
          sikatriId: newLangkah.sikatriId || null,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        showToast(data.error || "Gagal menambah langkah praktik", "error");
        return;
      }
      setNewLangkah({
        urutan: langkahList.length + 2,
        judul: "",
        isi: "",
        sikatriId: "",
      });
      showToast("Langkah praktik baru ditambahkan", "success");
      await refreshAll();
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-judul text-2xl sm:text-3xl font-bold text-teks">
          Kelola Konten Pembelajaran
        </h1>
        <p className="mt-1 text-sm text-teks-redup">
          Perbarui materi Genially, tautan Google Form, gambar PNG sikatri, dan
          langkah praktik tanpa perlu mengubah kode.
        </p>
      </div>

      {/* Tab Navigasi */}
      <div className="flex flex-wrap gap-2 border-b border-garis pb-3">
        {(
          [
            { key: "materi", label: "Materi dan Tautan Tes" },
            { key: "sikatri", label: "Jenis Sikatri" },
            { key: "langkah", label: "Langkah Praktik" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setTab(tab.key)}
            className={[
              "min-h-[44px] rounded-[12px] px-4 text-sm font-semibold transition-colors cursor-pointer",
              tabAktif === tab.key
                ? "bg-utama text-white"
                : "bg-permukaan text-teks-redup border border-garis hover:bg-utama-muda/40",
            ].join(" ")}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: MATERI & TAUTAN TES */}
      {tabAktif === "materi" && (
        <div className="space-y-6">
          <section className="space-y-3">
            <h2 className="font-judul text-xl font-bold text-teks">
              Daftar Materi Genially
            </h2>

            {materiList.map((item) => (
              <Card key={item.id} padding="md" className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-teks-redup mb-1">
                      Urutan
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={item.urutan}
                      onChange={(e) =>
                        setMateriList((prev) =>
                          prev.map((m) =>
                            m.id === item.id
                              ? { ...m, urutan: Number(e.target.value) }
                              : m
                          )
                        )
                      }
                      className="min-h-[42px] w-full rounded-[10px] border border-garis bg-latar px-3 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-xs font-semibold text-teks-redup mb-1">
                      Judul Materi
                    </label>
                    <input
                      type="text"
                      value={item.judul}
                      onChange={(e) =>
                        setMateriList((prev) =>
                          prev.map((m) =>
                            m.id === item.id ? { ...m, judul: e.target.value } : m
                          )
                        )
                      }
                      className="min-h-[42px] w-full rounded-[10px] border border-garis bg-latar px-3 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-6">
                    <label className="block text-xs font-semibold text-teks-redup mb-1">
                      URL Genially
                    </label>
                    <input
                      type="url"
                      value={item.geniallyUrl}
                      onChange={(e) =>
                        setMateriList((prev) =>
                          prev.map((m) =>
                            m.id === item.id
                              ? { ...m, geniallyUrl: e.target.value }
                              : m
                          )
                        )
                      }
                      className="min-h-[42px] w-full rounded-[10px] border border-garis bg-latar px-3 text-sm"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <label className="inline-flex items-center gap-2 text-sm text-teks cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.aktif}
                      onChange={(e) =>
                        setMateriList((prev) =>
                          prev.map((m) =>
                            m.id === item.id
                              ? { ...m, aktif: e.target.checked }
                              : m
                          )
                        )
                      }
                      className="h-4 w-4 accent-utama"
                    />
                    <span>Tampilkan ke peserta</span>
                  </label>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      loading={busyKey === `hapus-${item.id}`}
                      leftIcon={<Trash2 className="h-4 w-4 text-bahaya" />}
                      onClick={() => handleHapusItem("materi", item.id)}
                      className="text-bahaya"
                    >
                      Hapus
                    </Button>
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      loading={busyKey === `materi-${item.id}`}
                      leftIcon={<Save className="h-4 w-4" />}
                      onClick={() => handleSimpanMateri(item)}
                    >
                      Simpan
                    </Button>
                  </div>
                </div>
              </Card>
            ))}

            {/* Tambah Materi Baru */}
            <Card padding="md">
              <h3 className="font-isi text-sm font-bold text-teks mb-3">
                Tambah Materi Baru
              </h3>
              <form
                onSubmit={handleTambahMateri}
                className="grid grid-cols-1 gap-3 sm:grid-cols-12"
              >
                <div className="sm:col-span-2">
                  <input
                    type="number"
                    min={1}
                    required
                    placeholder="Urutan"
                    value={newMateri.urutan}
                    onChange={(e) =>
                      setNewMateri((p) => ({
                        ...p,
                        urutan: Number(e.target.value),
                      }))
                    }
                    className="min-h-[44px] w-full rounded-[10px] border border-garis bg-latar px-3 text-sm"
                  />
                </div>
                <div className="sm:col-span-4">
                  <input
                    type="text"
                    required
                    placeholder="Judul materi"
                    value={newMateri.judul}
                    onChange={(e) =>
                      setNewMateri((p) => ({ ...p, judul: e.target.value }))
                    }
                    className="min-h-[44px] w-full rounded-[10px] border border-garis bg-latar px-3 text-sm"
                  />
                </div>
                <div className="sm:col-span-4">
                  <input
                    type="url"
                    required
                    placeholder="https://view.genially.com/..."
                    value={newMateri.geniallyUrl}
                    onChange={(e) =>
                      setNewMateri((p) => ({
                        ...p,
                        geniallyUrl: e.target.value,
                      }))
                    }
                    className="min-h-[44px] w-full rounded-[10px] border border-garis bg-latar px-3 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Button
                    type="submit"
                    variant="secondary"
                    size="sm"
                    fullWidth
                    loading={busyKey === "tambah-materi"}
                    leftIcon={<Plus className="h-4 w-4" />}
                  >
                    Tambah
                  </Button>
                </div>
              </form>
            </Card>
          </section>

          {/* Tautan Tes dan Angket */}
          <section className="space-y-3">
            <h2 className="font-judul text-xl font-bold text-teks">
              Tautan Tes dan Angket (Google Form)
            </h2>
            <p className="text-sm text-teks-redup">
              Nonaktifkan centang untuk menyembunyikan tombol dari halaman
              peserta (misalnya Posttest sebelum praktik selesai).
            </p>

            <div className="space-y-3">
              {tesList.map((tes) => (
                <Card key={tes.id} padding="md" className="space-y-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="sm:w-52 shrink-0">
                      <p className="font-bold text-teks">
                        {LABEL_TES[tes.jenis]}
                      </p>
                      <label className="mt-1 inline-flex items-center gap-2 text-xs text-teks-redup cursor-pointer">
                        <input
                          type="checkbox"
                          checked={tes.aktif}
                          onChange={(e) =>
                            setTesList((prev) =>
                              prev.map((t) =>
                                t.id === tes.id
                                  ? { ...t, aktif: e.target.checked }
                                  : t
                              )
                            )
                          }
                          className="h-4 w-4 accent-utama"
                        />
                        <span>Aktif</span>
                      </label>
                    </div>

                    <input
                      type="url"
                      value={tes.url}
                      onChange={(e) =>
                        setTesList((prev) =>
                          prev.map((t) =>
                            t.id === tes.id ? { ...t, url: e.target.value } : t
                          )
                        )
                      }
                      placeholder="https://docs.google.com/forms/..."
                      className="min-h-[44px] flex-1 rounded-[10px] border border-garis bg-latar px-3 text-sm"
                    />

                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      loading={busyKey === `tes-${tes.jenis}`}
                      leftIcon={<Save className="h-4 w-4" />}
                      onClick={() => handleSimpanTes(tes)}
                    >
                      Simpan
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: JENIS SIKATRI */}
      {tabAktif === "sikatri" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sikatriList.map((item) => (
              <Card key={item.id} padding="md" className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[12px] border border-garis bg-latar p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.gambarUrl}
                      alt={item.nama}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-teks">{item.nama}</p>
                    <p className="text-xs text-teks-redup">Slug: {item.slug}</p>
                    <p className="text-xs text-teks-redup">
                      Default: {item.jangkarDefault.replace("_", " ")} (
                      {Math.round(item.skalaDefault * 100)}%)
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-garis pt-2.5">
                  <Button
                    type="button"
                    variant={item.aktif ? "soft" : "ghost"}
                    size="sm"
                    loading={busyKey === `sikatri-${item.id}`}
                    onClick={() => handleToggleSikatri(item)}
                  >
                    {item.aktif ? "Aktif" : "Nonaktif"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    loading={busyKey === `hapus-${item.id}`}
                    leftIcon={<Trash2 className="h-4 w-4 text-bahaya" />}
                    onClick={() => handleHapusItem("jenis_sikatri", item.id)}
                    className="text-bahaya"
                  >
                    Hapus
                  </Button>
                </div>
              </Card>
            ))}
          </div>

          <Card padding="lg">
            <h2 className="font-judul text-xl font-bold text-teks">
              Unggah Jenis Sikatri Baru (PNG Transparan)
            </h2>
            <p className="mt-1 text-sm text-teks-redup">
              File diunggah ke Supabase Storage bucket publik sikatri. Gunakan
              gambar PNG berlatar transparan ukuran sekitar 512 x 512 px.
            </p>

            <form
              onSubmit={handleTambahSikatri}
              className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2"
            >
              <div>
                <label className="block text-sm font-semibold text-teks mb-1">
                  Nama Sikatri
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Korektor Hijau Jerawat"
                  value={newSikatri.nama}
                  onChange={(e) => {
                    const nama = e.target.value;
                    setNewSikatri((p) => ({
                      ...p,
                      nama,
                      slug:
                        p.slug ||
                        nama
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, "-")
                          .replace(/^-|-$/g, ""),
                    }));
                  }}
                  className="min-h-[44px] w-full rounded-[10px] border border-garis bg-latar px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-teks mb-1">
                  Slug (huruf kecil dan tanda hubung)
                </label>
                <input
                  type="text"
                  required
                  placeholder="korektor-hijau-jerawat"
                  value={newSikatri.slug}
                  onChange={(e) =>
                    setNewSikatri((p) => ({ ...p, slug: e.target.value }))
                  }
                  className="min-h-[44px] w-full rounded-[10px] border border-garis bg-latar px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-teks mb-1">
                  Posisi Jangkar Bawaan
                </label>
                <select
                  value={newSikatri.jangkarDefault}
                  onChange={(e) =>
                    setNewSikatri((p) => ({
                      ...p,
                      jangkarDefault: e.target.value as JangkarType,
                    }))
                  }
                  className="min-h-[44px] w-full rounded-[10px] border border-garis bg-latar px-3 text-sm"
                >
                  {JANGKAR_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-teks mb-1">
                  Skala Bawaan (0.10 sampai 0.60)
                </label>
                <input
                  type="number"
                  step="0.02"
                  min={0.1}
                  max={0.6}
                  value={newSikatri.skalaDefault}
                  onChange={(e) =>
                    setNewSikatri((p) => ({
                      ...p,
                      skalaDefault: Number(e.target.value),
                    }))
                  }
                  className="min-h-[44px] w-full rounded-[10px] border border-garis bg-latar px-3 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold text-teks mb-1">
                  File Gambar PNG
                </label>
                <input
                  type="file"
                  accept="image/png,image/webp"
                  required
                  onChange={(e) => setFileSikatri(e.target.files?.[0] ?? null)}
                  className="block w-full rounded-[10px] border border-garis bg-latar p-2.5 text-sm file:mr-3 file:rounded-[8px] file:border-0 file:bg-utama-muda file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-utama"
                />
              </div>

              <div className="sm:col-span-2 flex justify-end">
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={busyKey === "tambah-sikatri"}
                  leftIcon={<Upload className="h-4 w-4" />}
                >
                  Unggah dan Simpan
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* TAB 3: LANGKAH PRAKTIK */}
      {tabAktif === "langkah" && (
        <div className="space-y-4">
          {langkahList.map((item) => (
            <Card key={item.id} padding="md" className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-teks-redup mb-1">
                    Urutan
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={item.urutan}
                    onChange={(e) =>
                      setLangkahList((prev) =>
                        prev.map((l) =>
                          l.id === item.id
                            ? { ...l, urutan: Number(e.target.value) }
                            : l
                        )
                      )
                    }
                    className="min-h-[42px] w-full rounded-[10px] border border-garis bg-latar px-3 text-sm"
                  />
                </div>

                <div className="sm:col-span-6">
                  <label className="block text-xs font-semibold text-teks-redup mb-1">
                    Judul Langkah
                  </label>
                  <input
                    type="text"
                    value={item.judul}
                    onChange={(e) =>
                      setLangkahList((prev) =>
                        prev.map((l) =>
                          l.id === item.id ? { ...l, judul: e.target.value } : l
                        )
                      )
                    }
                    className="min-h-[42px] w-full rounded-[10px] border border-garis bg-latar px-3 text-sm"
                  />
                </div>

                <div className="sm:col-span-4">
                  <label className="block text-xs font-semibold text-teks-redup mb-1">
                    Tautan Tombol Lihat di AR
                  </label>
                  <select
                    value={item.sikatriId ?? ""}
                    onChange={(e) =>
                      setLangkahList((prev) =>
                        prev.map((l) =>
                          l.id === item.id
                            ? { ...l, sikatriId: e.target.value || null }
                            : l
                        )
                      )
                    }
                    className="min-h-[42px] w-full rounded-[10px] border border-garis bg-latar px-3 text-sm"
                  >
                    <option value="">Tidak ditautkan</option>
                    {sikatriList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nama}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-12">
                  <label className="block text-xs font-semibold text-teks-redup mb-1">
                    Isi Penjelasan Langkah
                  </label>
                  <textarea
                    rows={3}
                    value={item.isi}
                    onChange={(e) =>
                      setLangkahList((prev) =>
                        prev.map((l) =>
                          l.id === item.id ? { ...l, isi: e.target.value } : l
                        )
                      )
                    }
                    className="w-full rounded-[10px] border border-garis bg-latar p-3 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  loading={busyKey === `hapus-${item.id}`}
                  leftIcon={<Trash2 className="h-4 w-4 text-bahaya" />}
                  onClick={() => handleHapusItem("langkah_praktik", item.id)}
                  className="text-bahaya"
                >
                  Hapus
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  loading={busyKey === `langkah-${item.id}`}
                  leftIcon={<Save className="h-4 w-4" />}
                  onClick={() => handleSimpanLangkah(item)}
                >
                  Simpan
                </Button>
              </div>
            </Card>
          ))}

          {/* Form Tambah Langkah Baru */}
          <Card padding="lg">
            <h2 className="font-judul text-lg font-bold text-teks mb-3">
              Tambah Langkah Praktik Baru
            </h2>
            <form onSubmit={handleTambahLangkah} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <div className="sm:col-span-2">
                  <input
                    type="number"
                    min={1}
                    required
                    value={newLangkah.urutan}
                    onChange={(e) =>
                      setNewLangkah((p) => ({
                        ...p,
                        urutan: Number(e.target.value),
                      }))
                    }
                    className="min-h-[44px] w-full rounded-[10px] border border-garis bg-latar px-3 text-sm"
                  />
                </div>
                <div className="sm:col-span-6">
                  <input
                    type="text"
                    required
                    placeholder="Judul langkah"
                    value={newLangkah.judul}
                    onChange={(e) =>
                      setNewLangkah((p) => ({ ...p, judul: e.target.value }))
                    }
                    className="min-h-[44px] w-full rounded-[10px] border border-garis bg-latar px-3 text-sm"
                  />
                </div>
                <div className="sm:col-span-4">
                  <select
                    value={newLangkah.sikatriId}
                    onChange={(e) =>
                      setNewLangkah((p) => ({
                        ...p,
                        sikatriId: e.target.value,
                      }))
                    }
                    className="min-h-[44px] w-full rounded-[10px] border border-garis bg-latar px-3 text-sm"
                  >
                    <option value="">Tautkan ke AR (opsional)</option>
                    {sikatriList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nama}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <textarea
                rows={3}
                required
                placeholder="Tulis urutan instruksi praktik di sini..."
                value={newLangkah.isi}
                onChange={(e) =>
                  setNewLangkah((p) => ({ ...p, isi: e.target.value }))
                }
                className="w-full rounded-[10px] border border-garis bg-latar p-3 text-sm"
              />

              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="secondary"
                  size="sm"
                  loading={busyKey === "tambah-langkah"}
                  leftIcon={<Plus className="h-4 w-4" />}
                >
                  Tambah Langkah
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
