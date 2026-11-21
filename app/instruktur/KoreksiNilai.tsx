"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

interface NilaiTes {
  jenis: "PRETEST" | "POSTTEST";
  nilai: number;
  revisiNilai: number;
  koreksi: {
    revisi: number;
    nilaiSebelum: number;
    nilaiSesudah: number;
    alasan: string;
    dibuatAt: string;
    instruktur: { nama: string };
  }[];
}

const labelTes = { PRETEST: "Pretest", POSTTEST: "Posttest" } as const;

export function KoreksiNilai({ pesertaId, onTersimpan }: {
  pesertaId: string;
  onTersimpan: () => void;
}) {
  const { showToast } = useToast();
  const [daftar, setDaftar] = useState<NilaiTes[] | null>(null);
  const [galatMuat, setGalatMuat] = useState("");
  const [galatSimpan, setGalatSimpan] = useState("");
  const [muatUlang, setMuatUlang] = useState(0);
  const [pilihan, setPilihan] = useState<NilaiTes["jenis"] | "">("");
  const [nilai, setNilai] = useState("");
  const [alasan, setAlasan] = useState("");
  const [menyimpan, setMenyimpan] = useState(false);
  const dipilih = daftar?.find(({ jenis }) => jenis === pilihan);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/instruktur/nilai?pesertaId=" + encodeURIComponent(pesertaId), {
      signal: controller.signal,
      cache: "no-store",
    }).then(async (res) => {
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Riwayat koreksi gagal dimuat.");
      if (!controller.signal.aborted) setDaftar(data.statusTes);
    }).catch((error) => {
      if (!controller.signal.aborted) setGalatMuat(error.message);
    });
    return () => controller.abort();
  }, [pesertaId, muatUlang]);

  function perbaruiRiwayat() {
    setDaftar(null);
    setGalatMuat("");
    setGalatSimpan("");
    setPilihan("");
    setNilai("");
    setAlasan("");
    setMuatUlang((jumlah) => jumlah + 1);
  }

  async function simpan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dipilih || menyimpan) return;
    setMenyimpan(true);
    setGalatSimpan("");
    try {
      const res = await fetch("/api/instruktur/nilai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pesertaId, jenis: dipilih.jenis, revisi: dipilih.revisiNilai, nilai: Number(nilai), alasan,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Koreksi gagal disimpan.");
      showToast("Koreksi nilai disimpan.", "success");
      perbaruiRiwayat();
      onTersimpan();
    } catch (error) {
      setGalatSimpan(error instanceof Error ? error.message : "Koreksi gagal disimpan.");
    } finally {
      setMenyimpan(false);
    }
  }

  const inputClass = "block min-h-[44px] w-full rounded-xl border border-garis bg-permukaan px-3 py-2";

  return (
    <section className="space-y-3 rounded-xl border border-garis p-4" aria-labelledby="koreksi-nilai-judul">
      <h3 id="koreksi-nilai-judul" className="font-semibold">Koreksi nilai tes</h3>
      {galatMuat ? <p role="alert" className="text-sm text-bahaya">{galatMuat}</p>
        : !daftar ? <p role="status" className="text-sm">Memuat riwayat koreksi...</p>
        : daftar.length === 0 ? <p className="text-sm">Belum ada pretest atau posttest selesai.</p>
        : (
          <>
            <form onSubmit={simpan} className="space-y-3 text-sm">
              <label className="block">
                Tes yang dikoreksi
                <select className={inputClass} value={pilihan} disabled={menyimpan} onChange={(event) => {
                  const jenis = event.target.value as typeof pilihan;
                  setPilihan(jenis);
                  const hasil = daftar.find((item) => item.jenis === jenis);
                  setNilai(hasil ? String(hasil.nilai) : "");
                  setAlasan("");
                  setGalatSimpan("");
                }}>
                  <option value="">Pilih tes</option>
                  {daftar.map((item) => (
                    <option key={item.jenis} value={item.jenis}>{labelTes[item.jenis]} ({item.nilai}/100)</option>
                  ))}
                </select>
              </label>
              {dipilih && (
                <>
                  <label className="block">
                    Nilai pengganti
                    <input className={inputClass} type="number" min={0} max={100} step={1}
                      value={nilai} required disabled={menyimpan}
                      onChange={(event) => setNilai(event.target.value)} />
                  </label>
                  <label className="block">
                    Alasan koreksi
                    <textarea className={inputClass} minLength={5} maxLength={500}
                      value={alasan} required disabled={menyimpan}
                      onChange={(event) => setAlasan(event.target.value)} />
                  </label>
                  <Button type="submit" size="sm" loading={menyimpan}>
                    Simpan koreksi
                  </Button>
                </>
              )}
            </form>
            {daftar.some(({ koreksi }) => koreksi.length > 0) && (
              <details>
                <summary className="cursor-pointer text-sm font-semibold">Riwayat koreksi</summary>
                <ul className="mt-2 space-y-2 text-sm">
                  {daftar.flatMap(({ jenis, koreksi }) => koreksi.map((item) => (
                    <li key={jenis + "-" + item.revisi} className="rounded-lg bg-latar p-3">
                      <p className="font-medium">
                        {labelTes[jenis]} dari {item.nilaiSebelum} ke {item.nilaiSesudah}
                      </p>
                      <p>{item.alasan}</p>
                      <p className="text-teks-redup">
                        {item.instruktur.nama} {"\u00b7"} {new Date(item.dibuatAt).toLocaleString("id-ID")}
                      </p>
                    </li>
                  )))}
                </ul>
              </details>
            )}
          </>
        )}
      {galatSimpan && <p role="alert" className="text-sm text-bahaya">{galatSimpan}</p>}
      {(galatMuat || galatSimpan) && (
        <Button type="button" size="sm" variant="soft" onClick={perbaruiRiwayat}>
          Muat ulang riwayat
        </Button>
      )}
    </section>
  );
}
