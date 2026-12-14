import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { z } from "zod";
import { bacaEditor, GalatEditor, simpanDraf, terbitkanDraf } from "@/lib/penerbitan-konten";
import { getInstrukturSession } from "@/lib/instruktur-server";

const targetSchema = z.object({ jenis: z.enum(["MATERI", "TES"]), targetId: z.string().uuid() });
const simpanSchema = targetSchema.extend({
  aksi: z.literal("simpan"),
  revisi: z.string().uuid().nullable(),
  isi: z.unknown(),
});
const terbitSchema = targetSchema.extend({ aksi: z.literal("terbit"), revisi: z.string().uuid() });
const permintaanSchema = z.discriminatedUnion("aksi", [simpanSchema, terbitSchema]);

function balasGalat(error: unknown) {
  if (error instanceof GalatEditor) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof z.ZodError) {
    return NextResponse.json({
      error: "Periksa isian yang ditandai.",
      masalah: error.issues.map(({ path, message }) => ({ kolom: path.join("."), pesan: message })),
    }, { status: 400 });
  }
  console.error("Editor konten:", error);
  return NextResponse.json({ error: "Perubahan belum dapat diproses." }, { status: 500 });
}

export async function GET(request: Request) {
  try {
    if (!await getInstrukturSession()) {
      return NextResponse.json({ error: "Masuk sebagai instruktur." }, { status: 401 });
    }
    const query = new URL(request.url).searchParams;
    const target = targetSchema.parse({ jenis: query.get("jenis"), targetId: query.get("targetId") });
    return NextResponse.json(await bacaEditor(target), { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return balasGalat(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await getInstrukturSession();
    if (!session) return NextResponse.json({ error: "Masuk sebagai instruktur." }, { status: 401 });
    const { jenis, targetId, revisi, ...data } = permintaanSchema.parse(await request.json().catch(() => null));
    const target = { jenis, targetId };
    if (data.aksi === "simpan") return NextResponse.json(await simpanDraf(target, revisi, data.isi));
    const penerbitan = await terbitkanDraf(target, z.string().uuid().parse(revisi), session.instruktur.id);
    if (jenis === "MATERI") revalidateTag("materi-aktif");
    return NextResponse.json(penerbitan);
  } catch (error) {
    return balasGalat(error);
  }
}
