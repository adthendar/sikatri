import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import type { BagianMateri } from "@/lib/konten-types";
import type { AngketEditor, MateriEditor, TesPilihanEditor } from "@/lib/editor-konten";

const field = "min-h-[44px] w-full rounded-lg border border-garis bg-permukaan px-3 py-2 text-sm text-teks";

export function Teks({ label, value, onChange, multiline = false }: {
  label: string; value: string; onChange: (value: string) => void; multiline?: boolean;
}) {
  return (
    <label className="block space-y-1">
      <span className="block text-sm font-semibold">{label}</span>
      {multiline ? (
        <textarea className={field} rows={3} value={value} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input className={field} value={value} onChange={(event) => onChange(event.target.value)} />
      )}
    </label>
  );
}

function DaftarTeks({ label, value, onChange }: { label: string; value: string[]; onChange: (value: string[]) => void }) {
  return <Teks label={label + " (satu per baris)"} value={value.join("\n")}
    onChange={(isi) => onChange(isi.split("\n"))} multiline />;
}

export function Angka({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="block space-y-1">
      <span className="block text-sm font-semibold">{label}</span>
      <input className={field} type="number" min={1} max={180} value={value || ""}
        onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}

function UbahDaftar<T>({ items, judul, label, buat, set, children, kunci }: {
  items: T[]; judul: string; label: string; buat: () => T; set: (items: T[]) => void;
  children: (item: T, update: (item: T) => void) => ReactNode; kunci?: (item: T) => string;
}) {
  return (
    <section className="space-y-3">
      <h2 className="font-judul text-lg font-bold">{judul}</h2>
      {items.map((item, index) => (
        <details key={kunci?.(item) ?? index} className="rounded-lg border border-garis bg-latar/50">
          <summary className="cursor-pointer px-4 py-3 text-sm font-semibold">{label} {index + 1}</summary>
          <div className="space-y-4 border-t border-garis p-4">
            {children(item, (baru) => set(items.map((lama, posisi) => posisi === index ? baru : lama)))}
            <Button type="button" variant="ghost" onClick={() => set(items.filter((_, posisi) => posisi !== index))}>
              Hapus {label.toLowerCase()} {index + 1}
            </Button>
          </div>
        </details>
      ))}
      <Button type="button" variant="secondary" onClick={() => set([...items, buat()])}>
        Tambah {label.toLowerCase()}
      </Button>
    </section>
  );
}

function Opsi({ isi, update }: {
  isi: { opsi: string[]; kunciIndex: number; pembahasan: string };
  update: (data: Partial<typeof isi>) => void;
}) {
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-semibold">Pilihan jawaban</legend>
      {isi.opsi.map((opsi, index) => (
        <div key={index} className="grid gap-2 sm:grid-cols-[1fr_auto]">
          <Teks label={"Pilihan " + (index + 1)} value={opsi} onChange={(value) => update({
            opsi: isi.opsi.map((lama, posisi) => posisi === index ? value : lama),
          })} />
          <Button type="button" variant="ghost" disabled={isi.opsi.length <= 2} onClick={() => {
            const kunciIndex = isi.kunciIndex === index ? 0 : isi.kunciIndex - Number(isi.kunciIndex > index);
            update({ opsi: isi.opsi.filter((_, posisi) => posisi !== index), kunciIndex });
          }}>Hapus pilihan {index + 1}</Button>
        </div>
      ))}
      <Button type="button" variant="secondary" disabled={isi.opsi.length >= 8}
        onClick={() => update({ opsi: [...isi.opsi, ""] })}>Tambah pilihan</Button>
      <label className="block space-y-1">
        <span className="block text-sm font-semibold">Kunci jawaban</span>
        <select className={field} value={isi.kunciIndex}
          onChange={(event) => update({ kunciIndex: Number(event.target.value) })}>
          {isi.opsi.map((opsi, index) => (
            <option key={index} value={index}>{index + 1}. {opsi}</option>
          ))}
        </select>
      </label>
      <Teks label="Pembahasan" value={isi.pembahasan} onChange={(pembahasan) => update({ pembahasan })} multiline />
    </fieldset>
  );
}

export const bagianBaru = (): BagianMateri => ({
  judul: "", uraian: "", poinPenting: [], anatomiTarget: "", alatBahan: [], tipsKlinis: "",
});
/**
 * ID butir baru mengikuti pola bank yang ada (misalnya pre-20 menjadi pre-21) agar id_butir
 * di ekspor tetap terbaca. UUID hanya dipakai bila bank belum memakai pola tersebut.
 */
export function idButirBerikutnya(items: { id: string }[]): string {
  const cocok = items.map(({ id }) => /^([a-z]+)-(\d+)$/.exec(id)).filter((m) => m !== null);
  if (!cocok.length) return crypto.randomUUID();
  const awalan = cocok[0][1];
  const nomor = cocok.filter((m) => m[1] === awalan).map((m) => Number(m[2]));
  return `${awalan}-${Math.max(...nomor) + 1}`;
}

const pilihanBaru = (id: string) => ({ id, opsi: ["", ""], kunciIndex: 0, pembahasan: "" });

function Gambar({ bagian, update, aset }: { bagian: BagianMateri; update: (bagian: BagianMateri) => void; aset: string[] }) {
  const gambar = bagian.contohGambar;
  return (
    <div className="space-y-2">
      {gambar ? (
        <>
          <label className="block space-y-1">
            <span className="block text-sm font-semibold">Pilih aset Sikatri</span>
            <select className={field} value={aset.includes(gambar.url) ? gambar.url : ""}
              onChange={(event) => update({ ...bagian, contohGambar: { ...gambar, url: event.target.value } })}>
              <option value="">Pilih gambar</option>
              {aset.map((url) => <option key={url} value={url}>{url.split("/").at(-1)}</option>)}
            </select>
          </label>
          <Teks label="Alamat gambar" value={gambar.url}
            onChange={(url) => update({ ...bagian, contohGambar: { ...gambar, url } })} />
          <Teks label="Keterangan gambar" value={gambar.alt}
            onChange={(alt) => update({ ...bagian, contohGambar: { ...gambar, alt } })} />
          <Button type="button" variant="ghost"
            onClick={() => update({ ...bagian, contohGambar: undefined })}>Hapus gambar</Button>
        </>
      ) : (
        <Button type="button" variant="secondary"
          onClick={() => update({ ...bagian, contohGambar: { url: "", alt: "" } })}>Tambah gambar contoh</Button>
      )}
    </div>
  );
}

export function BagianEditor({ isi, set, aset }: {
  isi: MateriEditor["kontenJson"]; set: (isi: MateriEditor["kontenJson"]) => void; aset: string[];
}) {
  return (
    <>
      <Teks label="Subjudul" value={isi.subjudul} onChange={(subjudul) => set({ ...isi, subjudul })} />
      <DaftarTeks label="Tujuan pembelajaran" value={isi.tujuanPembelajaran}
        onChange={(tujuanPembelajaran) => set({ ...isi, tujuanPembelajaran })} />
      <UbahDaftar items={isi.bagian} judul="Bagian materi" label="Bagian" buat={bagianBaru}
        set={(bagian) => set({ ...isi, bagian })}>
        {(bagian, update) => (
          <>
            <Teks label="Judul bagian" value={bagian.judul} onChange={(judul) => update({ ...bagian, judul })} />
            <Teks label="Isi dan petunjuk teknik" value={bagian.uraian} onChange={(uraian) => update({ ...bagian, uraian })} multiline />
            <Teks label="Zona wajah" value={bagian.anatomiTarget} onChange={(anatomiTarget) => update({ ...bagian, anatomiTarget })} />
            <DaftarTeks label="Poin penting" value={bagian.poinPenting} onChange={(poinPenting) => update({ ...bagian, poinPenting })} />
            <DaftarTeks label="Alat dan bahan" value={bagian.alatBahan} onChange={(alatBahan) => update({ ...bagian, alatBahan })} />
            <Teks label="Tips praktik" value={bagian.tipsKlinis} onChange={(tipsKlinis) => update({ ...bagian, tipsKlinis })} multiline />
            <Gambar bagian={bagian} update={update} aset={aset} />
          </>
        )}
      </UbahDaftar>
      <UbahDaftar items={isi.kuisCepat} judul="Latihan kuis" label="Pertanyaan" buat={() => ({ ...pilihanBaru(crypto.randomUUID()), tanya: "" })}
        set={(kuisCepat) => set({ ...isi, kuisCepat })} kunci={({ id }) => id}>
        {(soal, update) => (
          <>
            <Teks label="Pertanyaan" value={soal.tanya} onChange={(tanya) => update({ ...soal, tanya })} multiline />
            <Opsi isi={soal} update={(data) => update({ ...soal, ...data })} />
          </>
        )}
      </UbahDaftar>
    </>
  );
}

export function SoalEditor({ isi, set }: {
  isi: TesPilihanEditor["soalJson"]; set: (isi: TesPilihanEditor["soalJson"]) => void;
}) {
  return (
    <UbahDaftar items={isi} judul="Soal tes" label="Soal" buat={() => ({ ...pilihanBaru(idButirBerikutnya(isi)), kompetensi: "", pertanyaan: "" })}
      set={set} kunci={({ id }) => id}>
      {(soal, update) => (
        <>
          <Teks label="Pertanyaan" value={soal.pertanyaan} onChange={(pertanyaan) => update({ ...soal, pertanyaan })} multiline />
          <Teks label="Kompetensi" value={soal.kompetensi} onChange={(kompetensi) => update({ ...soal, kompetensi })} />
          <Opsi isi={soal} update={(data) => update({ ...soal, ...data })} />
        </>
      )}
    </UbahDaftar>
  );
}

export function AngketFields({ isi, set }: {
  isi: AngketEditor["soalJson"]; set: (isi: AngketEditor["soalJson"]) => void;
}) {
  return (
    <UbahDaftar items={isi} judul="Butir angket" label="Pernyataan"
      buat={() => ({ id: idButirBerikutnya(isi), pernyataan: "", dimensi: "" })} set={set} kunci={({ id }) => id}>
      {(soal, update) => (
        <>
          <Teks label="Pernyataan" value={soal.pernyataan} onChange={(pernyataan) => update({ ...soal, pernyataan })} multiline />
          <Teks label="Dimensi" value={soal.dimensi} onChange={(dimensi) => update({ ...soal, dimensi })} />
        </>
      )}
    </UbahDaftar>
  );
}
