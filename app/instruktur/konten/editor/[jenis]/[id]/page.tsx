import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { getInstrukturSession } from "@/lib/instruktur-server";
import { bacaEditor, GalatEditor } from "@/lib/penerbitan-konten";
import type { AngketEditor, MateriEditor, TesPilihanEditor } from "@/lib/editor-konten";
import { InstrukturShell } from "../../../../_components/InstrukturShell";
import { EditorClient, type IsiEditor } from "../../../EditorClient";
import { bagianBaru } from "../../../EditorFields";

async function asetMateri() {
  const files = await readdir(join(process.cwd(), "public", "materi")).catch(() => []);
  return files.filter((name) => /^[a-z0-9_-]+\.(?:png|jpe?g|webp|avif)$/i.test(name))
    .sort().map((name) => "/materi/" + name);
}

export default async function EditorKontenPage({ params }: {
  params: Promise<{ jenis: string; id: string }>;
}) {
  const session = await getInstrukturSession();
  if (!session) redirect("/instruktur/masuk");
  const { jenis, id } = await params;
  if ((jenis !== "materi" && jenis !== "tes") || !z.string().uuid().safeParse(id).success) notFound();
  const target = { jenis: jenis === "materi" ? "MATERI" : "TES", targetId: id } as const;
  const editor = await bacaEditor(target).catch((error: unknown) => {
    if (error instanceof GalatEditor && error.status === 404) notFound();
    throw error;
  });
  const { konten, draf, riwayat, versi } = editor;

  let awal: IsiEditor;
  if (konten.jenis === "MATERI") {
    const { urutan, judul, ringkasan, estimasiMenit, aktif, kontenJson } = konten.data;
    const standar: MateriEditor = {
      judul, ringkasan, estimasiMenit, aktif,
      kontenJson: (kontenJson as MateriEditor["kontenJson"] | null) ??
        { subjudul: "", tujuanPembelajaran: [], bagian: [bagianBaru()], kuisCepat: [] },
    };
    awal = { tipe: "materi", urutan, data: draf ? draf.isi as MateriEditor : standar };
  } else {
    const { judul, deskripsi, durasiMenit, aktif, soalJson, jenis } = konten.data;
    const umum = { judul, deskripsi, durasiMenit, aktif };
    awal = jenis === "PRETEST" || jenis === "POSTTEST"
      ? { tipe: "tes", data: draf ? draf.isi as TesPilihanEditor :
        { ...umum, soalJson: (soalJson as TesPilihanEditor["soalJson"] | null) ?? [] } }
      : { tipe: "angket", data: draf ? draf.isi as AngketEditor :
        { ...umum, soalJson: (soalJson as AngketEditor["soalJson"] | null) ?? [] } };
  }

  return (
    <InstrukturShell namaInstruktur={session.instruktur.nama}>
      <EditorClient targetId={id} awal={awal} token={draf?.revisi ?? null} versiAwal={versi}
        riwayatAwal={riwayat.map(({ nomor, diterbitkanAt }) => ({ nomor, tanggal: diterbitkanAt.toISOString() }))}
        aset={konten.jenis === "MATERI" ? await asetMateri() : []} />
    </InstrukturShell>
  );
}
