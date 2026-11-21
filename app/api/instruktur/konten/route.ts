import { NextResponse } from "next/server";
import { Jangkar, JenisTes, Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getInstrukturSession, uploadSikatriImage } from "@/lib/supabase-server";

const optionalUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (val) => val === "" || /^https?:\/\/.+/.test(val),
    "URL harus berupa tautan http/https atau dikosongkan"
  );

const materiCreateSchema = z.object({
  tipe: z.literal("materi"),
  urutan: z.coerce.number().int().min(1).max(999),
  judul: z.string().trim().min(1, "Judul materi wajib diisi").max(200),
  ringkasan: z.string().trim().max(1000).default(""),
  estimasiMenit: z.coerce.number().int().min(1).max(180).default(15),
  geniallyUrl: optionalUrlSchema.default(""),
  kontenJson: z.unknown().nullable().optional(),
  aktif: z.coerce.boolean().default(true),
});

const materiUpdateSchema = z.object({
  tipe: z.literal("materi"),
  id: z.string().uuid("ID materi tidak valid"),
  urutan: z.coerce.number().int().min(1).max(999).optional(),
  judul: z.string().trim().min(1).max(200).optional(),
  ringkasan: z.string().trim().max(1000).optional(),
  estimasiMenit: z.coerce.number().int().min(1).max(180).optional(),
  geniallyUrl: optionalUrlSchema.optional(),
  kontenJson: z.unknown().nullable().optional(),
  aktif: z.coerce.boolean().optional(),
});

const tautanTesSchema = z.object({
  tipe: z.literal("tautan_tes"),
  id: z.string().uuid().optional(),
  jenis: z.nativeEnum(JenisTes),
  judul: z.string().trim().max(200).optional(),
  deskripsi: z.string().trim().max(1000).optional(),
  durasiMenit: z.coerce.number().int().min(1).max(180).optional(),
  url: optionalUrlSchema.default(""),
  soalJson: z.unknown().nullable().optional(),
  aktif: z.coerce.boolean().default(true),
});

const sikatriCreateSchema = z.object({
  tipe: z.literal("jenis_sikatri"),
  slug: z
    .string()
    .trim()
    .min(2, "Slug minimal 2 karakter")
    .max(64)
    .regex(/^[a-z0-9-]+$/, "Slug hanya boleh huruf kecil, angka, dan tanda hubung"),
  nama: z.string().trim().min(1, "Nama sikatri wajib diisi").max(100),
  gambarUrl: z.string().trim().max(500).optional(),
  jangkarDefault: z.nativeEnum(Jangkar).default(Jangkar.PIPI_KIRI),
  skalaDefault: z.coerce.number().min(0.1).max(0.8).default(0.25),
  urutan: z.coerce.number().int().min(0).max(999).default(0),
  aktif: z.coerce.boolean().default(true),
});

const sikatriUpdateSchema = z.object({
  tipe: z.literal("jenis_sikatri"),
  id: z.string().uuid("ID sikatri tidak valid"),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  nama: z.string().trim().min(1).max(100).optional(),
  gambarUrl: z.string().trim().max(500).optional(),
  jangkarDefault: z.nativeEnum(Jangkar).optional(),
  skalaDefault: z.coerce.number().min(0.1).max(0.8).optional(),
  urutan: z.coerce.number().int().min(0).max(999).optional(),
  aktif: z.coerce.boolean().optional(),
});

const langkahCreateSchema = z.object({
  tipe: z.literal("langkah_praktik"),
  urutan: z.coerce.number().int().min(1).max(999),
  judul: z.string().trim().min(1, "Judul langkah wajib diisi").max(200),
  isi: z.string().trim().min(1, "Isi langkah wajib diisi").max(4000),
  estimasiMenit: z.coerce.number().int().min(1).max(180).default(10),
  alatBahan: z.array(z.string().trim().min(1).max(120)).max(30).default([]),
  kriteriaK3: z.string().trim().max(1000).default(""),
  gambarUrl: z.string().trim().max(500).nullable().optional(),
  sikatriId: z.string().uuid().nullable().optional(),
});

const langkahUpdateSchema = z.object({
  tipe: z.literal("langkah_praktik"),
  id: z.string().uuid("ID langkah tidak valid"),
  urutan: z.coerce.number().int().min(1).max(999).optional(),
  judul: z.string().trim().min(1).max(200).optional(),
  isi: z.string().trim().min(1).max(4000).optional(),
  estimasiMenit: z.coerce.number().int().min(1).max(180).optional(),
  alatBahan: z.array(z.string().trim().min(1).max(120)).max(30).optional(),
  kriteriaK3: z.string().trim().max(1000).optional(),
  gambarUrl: z.string().trim().max(500).nullable().optional(),
  sikatriId: z.string().uuid().nullable().optional(),
});

const deleteSchema = z.object({
  tipe: z.enum(["materi", "jenis_sikatri", "langkah_praktik", "tautan_tes"]),
  id: z.string().uuid("ID konten tidak valid"),
});

async function extractRequestPayload(request: Request): Promise<{
  fields: Record<string, unknown>;
  file: File | null;
}> {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const fields: Record<string, unknown> = {};
    let file: File | null = null;

    for (const [key, value] of formData.entries()) {
      if (value instanceof File) {
        if (key === "file" && value.size > 0) {
          file = value;
        }
      } else {
        if (value === "true") {
          fields[key] = true;
        } else if (value === "false") {
          fields[key] = false;
        } else if (value === "" && (key === "sikatriId" || key === "gambarUrl")) {
          fields[key] = null;
        } else if (
          (key === "kontenJson" || key === "soalJson" || key === "alatBahan") &&
          typeof value === "string" &&
          value.trim().length > 0
        ) {
          try {
            fields[key] = JSON.parse(value);
          } catch {
            fields[key] = value;
          }
        } else {
          fields[key] = value;
        }
      }
    }

    return { fields, file };
  }

  const json = await request.json().catch(() => null);
  return {
    fields: json && typeof json === "object" ? (json as Record<string, unknown>) : {},
    file: null,
  };
}

export async function GET() {
  try {
    const session = await getInstrukturSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
    }

    const [materi, sikatri, langkah, tautanTes] = await Promise.all([
      prisma.materi.findMany({ orderBy: { urutan: "asc" } }),
      prisma.jenisSikatri.findMany({ orderBy: { urutan: "asc" } }),
      prisma.langkahPraktik.findMany({
        orderBy: { urutan: "asc" },
        include: {
          sikatri: { select: { id: true, slug: true, nama: true } },
        },
      }),
      prisma.tautanTes.findMany({ orderBy: { jenis: "asc" } }),
    ]);

    return NextResponse.json({ materi, sikatri, langkah, tautanTes });
  } catch (error) {
    console.error("Error GET /api/instruktur/konten:", error);
    return NextResponse.json({ error: "Gagal mengambil konten." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getInstrukturSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
    }

    const { fields, file } = await extractRequestPayload(request);
    const tipe = fields.tipe;

    if (tipe === "materi") {
      const parsed = materiCreateSchema.safeParse(fields);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Data materi tidak valid." },
          { status: 400 }
        );
      }
      const created = await prisma.materi.create({
        data: {
          urutan: parsed.data.urutan,
          judul: parsed.data.judul,
          ringkasan: parsed.data.ringkasan,
          estimasiMenit: parsed.data.estimasiMenit,
          geniallyUrl: parsed.data.geniallyUrl,
          ...(parsed.data.kontenJson !== undefined
            ? {
                kontenJson:
                  parsed.data.kontenJson === null
                    ? Prisma.JsonNull
                    : (parsed.data.kontenJson as Prisma.InputJsonValue),
              }
            : {}),
          aktif: parsed.data.aktif,
        },
      });
      return NextResponse.json({ ok: true, item: created }, { status: 201 });
    }

    if (tipe === "tautan_tes") {
      const parsed = tautanTesSchema.safeParse(fields);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Data evaluasi tidak valid." },
          { status: 400 }
        );
      }
      const upserted = await prisma.tautanTes.upsert({
        where: { jenis: parsed.data.jenis },
        create: {
          jenis: parsed.data.jenis,
          judul: parsed.data.judul ?? "",
          deskripsi: parsed.data.deskripsi ?? "",
          durasiMenit: parsed.data.durasiMenit ?? 20,
          url: parsed.data.url,
          ...(parsed.data.soalJson !== undefined
            ? {
                soalJson:
                  parsed.data.soalJson === null
                    ? Prisma.JsonNull
                    : (parsed.data.soalJson as Prisma.InputJsonValue),
              }
            : {}),
          aktif: parsed.data.aktif,
        },
        update: {
          ...(parsed.data.judul !== undefined ? { judul: parsed.data.judul } : {}),
          ...(parsed.data.deskripsi !== undefined
            ? { deskripsi: parsed.data.deskripsi }
            : {}),
          ...(parsed.data.durasiMenit !== undefined
            ? { durasiMenit: parsed.data.durasiMenit }
            : {}),
          url: parsed.data.url,
          ...(parsed.data.soalJson !== undefined
            ? {
                soalJson:
                  parsed.data.soalJson === null
                    ? Prisma.JsonNull
                    : (parsed.data.soalJson as Prisma.InputJsonValue),
              }
            : {}),
          aktif: parsed.data.aktif,
        },
      });
      return NextResponse.json({ ok: true, item: upserted });
    }

    if (tipe === "jenis_sikatri") {
      const parsed = sikatriCreateSchema.safeParse(fields);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Data sikatri tidak valid." },
          { status: 400 }
        );
      }

      const existingSlug = await prisma.jenisSikatri.findUnique({
        where: { slug: parsed.data.slug },
        select: { id: true },
      });
      if (existingSlug) {
        return NextResponse.json(
          { error: "Slug sikatri sudah digunakan. Pilih slug lain." },
          { status: 409 }
        );
      }

      let gambarUrl = parsed.data.gambarUrl ?? "";
      if (file) {
        gambarUrl = await uploadSikatriImage(file, parsed.data.slug);
      }
      if (!gambarUrl) {
        return NextResponse.json(
          { error: "Unggah file PNG sikatri atau isi URL gambar." },
          { status: 400 }
        );
      }

      const created = await prisma.jenisSikatri.create({
        data: {
          slug: parsed.data.slug,
          nama: parsed.data.nama,
          gambarUrl,
          jangkarDefault: parsed.data.jangkarDefault,
          skalaDefault: parsed.data.skalaDefault,
          urutan: parsed.data.urutan,
          aktif: parsed.data.aktif,
        },
      });
      return NextResponse.json({ ok: true, item: created }, { status: 201 });
    }

    if (tipe === "langkah_praktik") {
      const parsed = langkahCreateSchema.safeParse(fields);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Data langkah praktik tidak valid." },
          { status: 400 }
        );
      }
      const created = await prisma.langkahPraktik.create({
        data: {
          urutan: parsed.data.urutan,
          judul: parsed.data.judul,
          isi: parsed.data.isi,
          estimasiMenit: parsed.data.estimasiMenit,
          alatBahan: parsed.data.alatBahan,
          kriteriaK3: parsed.data.kriteriaK3,
          gambarUrl: parsed.data.gambarUrl || null,
          sikatriId: parsed.data.sikatriId || null,
        },
      });
      return NextResponse.json({ ok: true, item: created }, { status: 201 });
    }

    return NextResponse.json({ error: "Tipe konten tidak dikenali." }, { status: 400 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menambah konten.";
    console.error("Error POST /api/instruktur/konten:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const session = await getInstrukturSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
    }

    const { fields, file } = await extractRequestPayload(request);
    const tipe = fields.tipe;

    if (tipe === "materi") {
      const parsed = materiUpdateSchema.safeParse(fields);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Data materi tidak valid." },
          { status: 400 }
        );
      }
      const { id, tipe: _tipe, kontenJson, ...rest } = parsed.data;
      void _tipe;
      const updated = await prisma.materi.update({
        where: { id },
        data: {
          ...rest,
          ...(kontenJson !== undefined
            ? {
                kontenJson:
                  kontenJson === null
                    ? Prisma.JsonNull
                    : (kontenJson as Prisma.InputJsonValue),
              }
            : {}),
        },
      });
      return NextResponse.json({ ok: true, item: updated });
    }

    if (tipe === "tautan_tes") {
      const parsed = tautanTesSchema.safeParse(fields);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Data evaluasi tidak valid." },
          { status: 400 }
        );
      }
      const updated = await prisma.tautanTes.upsert({
        where: { jenis: parsed.data.jenis },
        create: {
          jenis: parsed.data.jenis,
          judul: parsed.data.judul ?? "",
          deskripsi: parsed.data.deskripsi ?? "",
          durasiMenit: parsed.data.durasiMenit ?? 20,
          url: parsed.data.url,
          ...(parsed.data.soalJson !== undefined
            ? {
                soalJson:
                  parsed.data.soalJson === null
                    ? Prisma.JsonNull
                    : (parsed.data.soalJson as Prisma.InputJsonValue),
              }
            : {}),
          aktif: parsed.data.aktif,
        },
        update: {
          ...(parsed.data.judul !== undefined ? { judul: parsed.data.judul } : {}),
          ...(parsed.data.deskripsi !== undefined
            ? { deskripsi: parsed.data.deskripsi }
            : {}),
          ...(parsed.data.durasiMenit !== undefined
            ? { durasiMenit: parsed.data.durasiMenit }
            : {}),
          url: parsed.data.url,
          ...(parsed.data.soalJson !== undefined
            ? {
                soalJson:
                  parsed.data.soalJson === null
                    ? Prisma.JsonNull
                    : (parsed.data.soalJson as Prisma.InputJsonValue),
              }
            : {}),
          aktif: parsed.data.aktif,
        },
      });
      return NextResponse.json({ ok: true, item: updated });
    }

    if (tipe === "jenis_sikatri") {
      const parsed = sikatriUpdateSchema.safeParse(fields);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Data sikatri tidak valid." },
          { status: 400 }
        );
      }

      const existing = await prisma.jenisSikatri.findUnique({
        where: { id: parsed.data.id },
      });
      if (!existing) {
        return NextResponse.json(
          { error: "Jenis sikatri tidak ditemukan." },
          { status: 404 }
        );
      }

      let gambarUrl = parsed.data.gambarUrl;
      if (file) {
        gambarUrl = await uploadSikatriImage(file, parsed.data.slug ?? existing.slug);
      }

      const { id, tipe: _tipe, ...rest } = parsed.data;
      void _tipe;
      const updated = await prisma.jenisSikatri.update({
        where: { id },
        data: {
          ...rest,
          ...(gambarUrl ? { gambarUrl } : {}),
        },
      });
      return NextResponse.json({ ok: true, item: updated });
    }

    if (tipe === "langkah_praktik") {
      const parsed = langkahUpdateSchema.safeParse(fields);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Data langkah tidak valid." },
          { status: 400 }
        );
      }
      const { id, tipe: _tipe, ...data } = parsed.data;
      void _tipe;
      const updated = await prisma.langkahPraktik.update({
        where: { id },
        data: {
          ...data,
          ...(data.gambarUrl !== undefined ? { gambarUrl: data.gambarUrl || null } : {}),
          ...(data.sikatriId !== undefined ? { sikatriId: data.sikatriId || null } : {}),
        },
      });
      return NextResponse.json({ ok: true, item: updated });
    }

    return NextResponse.json({ error: "Tipe konten tidak dikenali." }, { status: 400 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memperbarui konten.";
    console.error("Error PUT /api/instruktur/konten:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getInstrukturSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
    }

    const url = new URL(request.url);
    const queryTipe = url.searchParams.get("tipe");
    const queryId = url.searchParams.get("id");
    const body = await request.json().catch(() => null);

    const parsed = deleteSchema.safeParse(
      body ?? (queryTipe && queryId ? { tipe: queryTipe, id: queryId } : null)
    );

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Parameter hapus konten tidak valid." },
        { status: 400 }
      );
    }

    const { tipe, id } = parsed.data;

    if (tipe === "materi") {
      await prisma.materi.delete({ where: { id } });
    } else if (tipe === "langkah_praktik") {
      await prisma.langkahPraktik.delete({ where: { id } });
    } else if (tipe === "tautan_tes") {
      await prisma.tautanTes.delete({ where: { id } });
    } else if (tipe === "jenis_sikatri") {
      await prisma.$transaction(async (tx) => {
        await tx.langkahPraktik.updateMany({
          where: { sikatriId: id },
          data: { sikatriId: null },
        });
        await tx.eventAR.updateMany({
          where: { sikatriId: id },
          data: { sikatriId: null },
        });
        await tx.jenisSikatri.delete({ where: { id } });
      });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error DELETE /api/instruktur/konten:", error);
    return NextResponse.json({ error: "Gagal menghapus konten." }, { status: 500 });
  }
}
