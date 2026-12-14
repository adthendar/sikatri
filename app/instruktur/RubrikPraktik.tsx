"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { INDIKATOR_PRAKTIK, SKALA_PRAKTIK, type IndikatorPraktik } from "@/lib/rubrik-praktik";

interface Penilaian {
  revisi: number;
  versiRubrik: string;
  indikator: IndikatorPraktik;
  nilai: number;
  catatan: string;
  dinilaiAt: string;
  instruktur: { nama: string };
}

interface IsianRubrik {
  indikator: Partial<Record<keyof IndikatorPraktik, number | string>>;
  catatan: string;
}

export function RubrikPraktik({ pesertaId, onTersimpan }: {
  pesertaId: string;
  onTersimpan: () => void;
}) {
  const { showToast } = useToast();
  const [penilaian, setPenilaian] = useState<Penilaian | null | undefined>(undefined);
  const [versiMuat, setVersiMuat] = useState(0);
  const [galatMuat, setGalatMuat] = useState("");
  const [galatSimpan, setGalatSimpan] = useState("");
  const [menyimpan, setMenyimpan] = useState(false);
  const [draf, setDraf] = useState<IsianRubrik | null>(null);
  const [cadangan, setCadangan] = useState<IsianRubrik | null>(null);
  const isian = draf ?? { indikator: penilaian?.indikator ?? {}, catatan: penilaian?.catatan ?? "" };

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/instruktur/praktik?pesertaId=" + encodeURIComponent(pesertaId), {
      cache: "no-store", signal: controller.signal,
    }).then(async (res) => {
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Penilaian gagal dimuat.");
      if (!controller.signal.aborted) setPenilaian(data.penilaian);
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) {
        setGalatMuat(error instanceof Error ? error.message : "Penilaian gagal dimuat.");
      }
    });
    return () => controller.abort();
  }, [pesertaId, versiMuat]);

  function muatUlang(pertahankanIsian = false) {
    if (pertahankanIsian) {
      if (draf) setCadangan(draf);
    } else {
      setCadangan(null);
    }
    setDraf(null);
    setPenilaian(undefined);
    setGalatMuat("");
    setGalatSimpan("");
    setVersiMuat((versi) => versi + 1);
  }

  async function simpan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (menyimpan || penilaian === undefined) return;
    const form = new FormData(event.currentTarget);
    const indikator = Object.fromEntries(
      INDIKATOR_PRAKTIK.map(({ id }) => [id, Number(form.get(id))])
    );

    setMenyimpan(true);
    setGalatSimpan("");
    try {
      const res = await fetch("/api/instruktur/praktik", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pesertaId, indikator, catatan: form.get("catatan"), revisi: penilaian?.revisi ?? 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Penilaian gagal disimpan.");
      showToast("Nilai praktik disimpan.", "success");
      muatUlang();
      onTersimpan();
    } catch (error) {
      setGalatSimpan(error instanceof Error ? error.message : "Penilaian gagal disimpan.");
    } finally {
      setMenyimpan(false);
    }
  }

  const kelasInput = "block min-h-[44px] w-full rounded-lg border border-garis bg-permukaan px-3 py-2";

  return (
    <section className="space-y-3 rounded-xl border border-garis p-4" aria-labelledby="judul-rubrik">
      <h3 id="judul-rubrik" className="font-semibold">Umpan balik latihan praktik</h3>
      <p className="text-sm">Penilai eksternal mencatat nilai unjuk kerja penelitian secara terpisah.</p>
      {galatMuat ? (
        <p role="alert" className="text-sm text-bahaya">{galatMuat}</p>
      ) : penilaian === undefined ? (
        <p role="status" className="text-sm">Memuat penilaian praktik...</p>
      ) : (
        <>
          {penilaian ? (
            <div className="space-y-1 text-sm">
              <p className="font-bold">Nilai praktik {penilaian.nilai}/100</p>
              <p className="text-teks-redup">{penilaian.instruktur.nama}, {new Date(penilaian.dinilaiAt).toLocaleDateString("id-ID")}</p>
              <p className="whitespace-pre-wrap">{penilaian.catatan}</p>
            </div>
          ) : (
            <p className="text-sm text-teks-redup">Belum dinilai.</p>
          )}
          <details key={penilaian?.revisi ?? 0}>
            <summary className="cursor-pointer py-2 text-sm font-semibold">
              {penilaian ? "Perbarui penilaian" : "Isi rubrik praktik"}
            </summary>
            <form onSubmit={simpan} className="mt-2 space-y-4 text-sm">
              <p className="text-teks-redup">Isi berdasarkan praktik yang kamu amati. Enam indikator berbobot sama.</p>
              {cadangan && (
                <div className="space-y-2 rounded-lg border border-garis bg-latar p-3">
                  <p>Periksa penilaian terbaru. Kamu bisa memulihkan isianmu untuk diperiksa kembali sebelum menyimpan.</p>
                  <Button type="button" variant="secondary" size="sm" disabled={menyimpan}
                    onClick={() => { setDraf(cadangan); setCadangan(null); }}>
                    Pulihkan isian saya
                  </Button>
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                {INDIKATOR_PRAKTIK.map(({ id, label, panduan }) => (
                  <label className="block space-y-1" key={id}>
                    <span className="font-medium">{label}</span>
                    <span className="block text-xs text-teks-redup">{panduan}</span>
                    <select className={kelasInput} name={id} required disabled={menyimpan}
                      value={isian.indikator[id] ?? ""}
                      onChange={(event) => setDraf({
                        ...isian, indikator: { ...isian.indikator, [id]: event.target.value },
                      })}>
                      <option value="">Pilih skor</option>
                      {SKALA_PRAKTIK.map(({ nilai, label }) => (
                        <option key={nilai} value={nilai}>{nilai}. {label}</option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
              <label className="block space-y-1">
                <span className="font-medium">Catatan perbaikan</span>
                <textarea className={kelasInput} name="catatan" required maxLength={1000}
                  disabled={menyimpan} value={isian.catatan}
                  onChange={(event) => setDraf({ ...isian, catatan: event.target.value })}
                  placeholder="Contoh: Baurkan tepi korektor sebelum foundation." />
              </label>
              <Button type="submit" size="sm" loading={menyimpan}>Simpan nilai praktik</Button>
            </form>
          </details>
        </>
      )}
      {galatSimpan && <p role="alert" className="text-sm text-bahaya">{galatSimpan}</p>}
      {(galatMuat || galatSimpan) && (
        <Button type="button" variant="soft" size="sm" onClick={() => muatUlang(true)}>Muat ulang penilaian</Button>
      )}
    </section>
  );
}
