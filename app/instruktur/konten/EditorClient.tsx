"use client";

import { useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { MateriDetailClient } from "../../(peserta)/materi/[id]/MateriDetailClient";
import { Angka, AngketFields, BagianEditor, SoalEditor, Teks } from "./EditorFields";
import { angketSchema, materiEditorSchema, tesPilihanSchema } from "@/lib/editor-konten";
import type { AngketEditor, MateriEditor, TesPilihanEditor } from "@/lib/editor-konten";

export type IsiEditor =
  | { tipe: "materi"; urutan: number; data: MateriEditor }
  | { tipe: "tes"; data: TesPilihanEditor }
  | { tipe: "angket"; data: AngketEditor };

type Masalah = { kolom: string; pesan: string };
const namaKolom: Record<string, string> = {
  judul: "Judul", bagian: "Bagian", kuisCepat: "Kuis", soalJson: "Soal atau butir",
  uraian: "Isi dan petunjuk teknik", opsi: "Pilihan jawaban", kunciIndex: "Kunci jawaban",
  estimasiMenit: "Estimasi waktu", durasiMenit: "Durasi", pertanyaan: "Pertanyaan",
  tanya: "Pertanyaan", kompetensi: "Kompetensi", pernyataan: "Pernyataan", dimensi: "Dimensi",
  contohGambar: "Gambar contoh", alt: "Keterangan gambar", url: "Alamat gambar",
};

function namaIsian(kolom: string) {
  return kolom.split(".").filter((bagian) => bagian && bagian !== "kontenJson")
    .map((bagian) => /^\d+$/.test(bagian) ? String(Number(bagian) + 1) : namaKolom[bagian] ?? bagian)
    .join(" / ");
}

export function EditorClient({ targetId, awal, token, versiAwal, riwayatAwal, aset }: {
  targetId: string; awal: IsiEditor; token: string | null; versiAwal: number;
  riwayatAwal: { nomor: number; tanggal: string }[]; aset: string[];
}) {
  const [isi, setIsi] = useState(awal);
  const [revisi, setRevisi] = useState(token);
  const [versi, setVersi] = useState(versiAwal);
  const [riwayat, setRiwayat] = useState(riwayatAwal);
  const [pratinjau, setPratinjau] = useState(false);
  const [berubah, setBerubah] = useState(false);
  const [sibuk, setSibuk] = useState<"simpan" | "terbit" | null>(null);
  const [pesan, setPesan] = useState("");
  const [galat, setGalat] = useState("");
  const [masalah, setMasalah] = useState<Masalah[]>([]);

  const update = (baru: IsiEditor) => {
    setIsi(baru);
    setBerubah(true);
    setPesan("");
  };

  const updateUmum = (data: Partial<{ judul: string; aktif: boolean }>) => {
    update({ ...isi, data: { ...isi.data, ...data } } as IsiEditor);
  };

  const lihatPratinjau = () => {
    const schema = isi.tipe === "materi" ? materiEditorSchema : isi.tipe === "tes" ? tesPilihanSchema : angketSchema;
    const valid = schema.safeParse(isi.data);
    setGalat(valid.success ? "" : "Lengkapi isian sebelum membuka pratinjau.");
    setMasalah(valid.success ? [] : valid.error.issues.map(({ path, message }) => ({
      kolom: path.join("."), pesan: message,
    })));
    setPratinjau(valid.success);
  };

  const ubahDiServer = async (aksi: "simpan" | "terbit") => {
    setSibuk(aksi);
    setGalat("");
    setMasalah([]);
    setPesan("");
    try {
      const res = await fetch("/api/instruktur/konten/editor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          aksi, revisi, targetId, jenis: isi.tipe === "materi" ? "MATERI" : "TES",
          ...(aksi === "simpan" ? { isi: isi.data } : {}),
        }),
      });
      const hasil = await res.json();
      if (!res.ok) {
        setGalat(hasil.error || "Perubahan belum disimpan.");
        setMasalah(hasil.masalah ?? []);
        return;
      }
      if (aksi === "simpan") {
        setRevisi(hasil.revisi);
        setIsi({ ...isi, data: hasil.isi });
        setBerubah(false);
        setPesan("Draf tersimpan.");
      } else {
        setRevisi(null);
        setVersi(hasil.nomor);
        setRiwayat((lama) => [{ nomor: hasil.nomor, tanggal: hasil.diterbitkanAt }, ...lama]);
        setPesan("Versi " + hasil.nomor + " diterbitkan.");
      }
    } catch {
      setGalat("Koneksi terputus. Coba lagi setelah tersambung.");
    } finally {
      setSibuk(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Link href="/instruktur/konten" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-utama-gelap">
        Kembali ke Kelola Konten
      </Link>
      <header>
        <h1 className="font-judul text-2xl font-bold sm:text-3xl">{isi.data.judul || "Sunting konten"}</h1>
        <p className="mt-1 text-sm text-teks-redup">
          Versi {versi} diterbitkan {revisi ? "| Draf tersimpan" : ""} {berubah ? "| Ada perubahan di formulir" : ""}
        </p>
        {isi.tipe !== "materi" && (
          <p className="mt-1 text-sm text-teks-redup">Versi yang sudah dipakai angkatan tetap tersedia pada rekap.</p>
        )}
      </header>

      <div className="sticky top-0 z-20 flex flex-wrap gap-2 border-y border-garis bg-permukaan px-3 py-2">
        <Button type="button" variant="secondary" disabled={!!sibuk} onClick={() => pratinjau ? setPratinjau(false) : lihatPratinjau()}>
          {pratinjau ? "Kembali menyunting" : "Pratinjau peserta"}
        </Button>
        <Button type="button" variant="secondary" disabled={!!sibuk || (!berubah && !!revisi)} loading={sibuk === "simpan"}
          onClick={() => ubahDiServer("simpan")}>Simpan draf</Button>
        <Button type="button" disabled={!!sibuk || !revisi || berubah} loading={sibuk === "terbit"}
          onClick={() => ubahDiServer("terbit")}>Terbitkan versi</Button>
      </div>

      {pesan && <p role="status" className="text-sm font-semibold text-sukses">{pesan}</p>}
      {galat && (
        <div role="alert" className="rounded-lg border border-bahaya/40 bg-bahaya/5 p-3 text-sm text-bahaya">
          <p className="font-semibold">{galat}</p>
          {masalah.length > 0 && <ul className="mt-1 list-disc pl-5">
            {masalah.map(({ kolom, pesan }, indeks) => <li key={indeks}>{namaIsian(kolom)}. {pesan}</li>)}
          </ul>}
        </div>
      )}

      {pratinjau ? (
        <section aria-label="Pratinjau peserta" className="space-y-3">
          <p className="rounded-lg bg-utama-muda px-4 py-2 text-sm font-semibold text-teks">Pratinjau peserta</p>
          {isi.tipe === "materi" ? (
            <MateriDetailClient pratinjau materi={{ ...isi.data, id: targetId, urutan: isi.urutan }} />
          ) : (
            <Card padding="lg" className="space-y-4">
              <h2 className="font-judul text-xl font-bold">{isi.data.judul}</h2>
              <p className="text-sm">{isi.data.deskripsi}</p>
              {isi.data.soalJson.map((soal, indeks) => (
                <fieldset key={soal.id} className="space-y-2 rounded-lg border border-garis p-4">
                  <legend className="px-1 text-sm font-semibold">{indeks + 1}. {"pertanyaan" in soal ? soal.pertanyaan : soal.pernyataan}</legend>
                  {("opsi" in soal ? soal.opsi : ["Sangat tidak setuju", "Tidak setuju", "Ragu-ragu", "Setuju", "Sangat setuju"])
                    .map((opsi, urutan) => <label key={urutan} className="flex min-h-[44px] items-center gap-2 text-sm">
                      <input type="radio" name={"pratinjau-" + soal.id} />{opsi}
                    </label>)}
                </fieldset>
              ))}
            </Card>
          )}
        </section>
      ) : (
        <fieldset disabled={!!sibuk} className="min-w-0">
          <legend className="sr-only">Isi konten</legend>
          <Card padding="lg" className="space-y-5">
            <Teks label="Judul" value={isi.data.judul} onChange={(judul) => updateUmum({ judul })} />
            <label className="flex min-h-[44px] items-center gap-2 text-sm">
              <input type="checkbox" checked={isi.data.aktif} onChange={(event) => updateUmum({ aktif: event.target.checked })} />
              {isi.tipe === "materi" ? "Tampilkan materi setelah terbit" : "Gunakan untuk angkatan berikutnya"}
            </label>
            {isi.tipe === "materi" ? (
              <>
                <Teks label="Ringkasan" value={isi.data.ringkasan}
                  onChange={(ringkasan) => update({ ...isi, data: { ...isi.data, ringkasan } })} multiline />
                <Angka label="Estimasi waktu (menit)" value={isi.data.estimasiMenit}
                  onChange={(estimasiMenit) => update({ ...isi, data: { ...isi.data, estimasiMenit } })} />
                <BagianEditor aset={aset} isi={isi.data.kontenJson}
                  set={(kontenJson) => update({ ...isi, data: { ...isi.data, kontenJson } })} />
              </>
            ) : (
              <>
                <Teks label="Petunjuk pengerjaan" value={isi.data.deskripsi}
                  onChange={(deskripsi) => update({ ...isi, data: { ...isi.data, deskripsi } } as IsiEditor)} multiline />
                <Angka label="Durasi (menit)" value={isi.data.durasiMenit}
                  onChange={(durasiMenit) => update({ ...isi, data: { ...isi.data, durasiMenit } } as IsiEditor)} />
                {isi.tipe === "tes" ? (
                  <SoalEditor isi={isi.data.soalJson} set={(soalJson) => update({ ...isi, data: { ...isi.data, soalJson } })} />
                ) : (
                  <AngketFields isi={isi.data.soalJson} set={(soalJson) => update({ ...isi, data: { ...isi.data, soalJson } })} />
                )}
              </>
            )}
          </Card>
        </fieldset>
      )}

      {riwayat.length > 0 && (
        <details className="rounded-lg border border-garis bg-permukaan px-4 py-3">
          <summary className="cursor-pointer text-sm font-semibold">Riwayat penerbitan</summary>
          <ul className="mt-2 space-y-1 text-sm">
            {riwayat.map(({ nomor, tanggal }) => <li key={nomor}>Versi {nomor} ({new Date(tanggal).toLocaleDateString("id-ID")})</li>)}
          </ul>
        </details>
      )}
    </div>
  );
}
