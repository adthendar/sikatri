import { NextResponse } from "next/server";
import { Jangkar, Prisma, TipeEventAR } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getPesertaSession } from "@/lib/session";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const eventItemSchema = z.object({
  tipe: z.nativeEnum(TipeEventAR),
  waktu: z.string().datetime().optional(),
  sikatriId: z.string().nullable().optional(),
  jangkar: z.nativeEnum(Jangkar).nullable().optional(),
  data: z.record(z.string(), z.unknown()).nullable().optional(),
});

const mulaiSchema = z.object({
  action: z.literal("mulai"),
  perangkat: z.string().trim().max(255).optional(),
  sikatriId: z.string().nullable().optional(),
  jangkar: z.nativeEnum(Jangkar).nullable().optional(),
});

const batchEventSchema = z.object({
  action: z.literal("event"),
  sesiId: z.string().uuid(),
  events: z.array(eventItemSchema).max(100),
});

const selesaiSchema = z.object({
  action: z.literal("selesai").optional(),
  sesiId: z.string().uuid(),
  durasiDetik: z.number().int().min(0).max(86400).default(0),
  rataFps: z.number().min(0).max(240).nullable().optional(),
  jumlahFoto: z.number().int().min(0).max(1000).optional(),
  perangkat: z.string().trim().max(255).optional(),
  events: z.array(eventItemSchema).max(100).optional(),
});

const postUnionSchema = z.discriminatedUnion("action", [
  mulaiSchema,
  batchEventSchema,
  selesaiSchema.extend({ action: z.literal("selesai") }),
]);

async function parseJsonBody(request: Request): Promise<unknown> {
  const raw = await request.text();
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/** Memastikan hanya sikatriId yang valid dan ada di tabel jenis_sikatri yang disimpan agar terhindar dari P2003 */
async function resolveValidSikatriIds(
  candidates: Array<string | null | undefined>
): Promise<Set<string>> {
  const uuidList = Array.from(
    new Set(
      candidates.filter(
        (id): id is string => typeof id === "string" && UUID_REGEX.test(id)
      )
    )
  );
  if (uuidList.length === 0) return new Set();

  const existing = await prisma.jenisSikatri.findMany({
    where: { id: { in: uuidList } },
    select: { id: true },
  });
  return new Set(existing.map((row) => row.id));
}

function sanitizeSikatriId(
  id: string | null | undefined,
  validIds: Set<string>
): string | null {
  return id && validIds.has(id) ? id : null;
}

async function finishSesi(
  pesertaId: string,
  input: z.infer<typeof selesaiSchema>
) {
  const sesi = await prisma.sesiAR.findFirst({
    where: {
      id: input.sesiId,
      pesertaId,
    },
    select: { id: true, jumlahFoto: true, perangkat: true },
  });

  if (!sesi) {
    return NextResponse.json({ error: "Sesi AR tidak ditemukan." }, { status: 404 });
  }

  const now = new Date();
  const rawEvents = input.events ?? [];
  const validIds = await resolveValidSikatriIds(
    rawEvents.map((ev) => ev.sikatriId)
  );

  const extraEvents = rawEvents.map((ev) => ({
    sesiId: sesi.id,
    waktu: ev.waktu ? new Date(ev.waktu) : now,
    tipe: ev.tipe,
    sikatriId: sanitizeSikatriId(ev.sikatriId, validIds),
    jangkar: ev.jangkar ?? null,
    data: ev.data
      ? (ev.data as Prisma.InputJsonValue)
      : Prisma.JsonNull,
  }));

  await prisma.$transaction(async (tx) => {
    await tx.sesiAR.update({
      where: { id: sesi.id },
      data: {
        selesaiAt: now,
        durasiDetik: input.durasiDetik,
        ...(input.rataFps !== undefined ? { rataFps: input.rataFps } : {}),
        ...(input.jumlahFoto !== undefined ? { jumlahFoto: input.jumlahFoto } : {}),
        ...(input.perangkat ? { perangkat: input.perangkat } : {}),
      },
    });

    await tx.eventAR.createMany({
      data: [
        ...extraEvents,
        {
          sesiId: sesi.id,
          waktu: now,
          tipe: TipeEventAR.SELESAI,
          data: {
            durasiDetik: input.durasiDetik,
            rataFps: input.rataFps ?? null,
            jumlahFoto: input.jumlahFoto ?? sesi.jumlahFoto,
          } as Prisma.InputJsonValue,
        },
      ],
    });
  });

  return NextResponse.json({ ok: true });
}

export async function POST(request: Request) {
  try {
    const session = await getPesertaSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
    }

    const body = await parseJsonBody(request);
    const parsed = postUnionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Payload sesi AR tidak valid." },
        { status: 400 }
      );
    }

    const data = parsed.data;

    if (data.action === "mulai") {
      const now = new Date();
      const validIds = await resolveValidSikatriIds([data.sikatriId]);
      const safeSikatriId = sanitizeSikatriId(data.sikatriId, validIds);

      const sesi = await prisma.$transaction(async (tx) => {
        const created = await tx.sesiAR.create({
          data: {
            pesertaId: session.pesertaId,
            mulaiAt: now,
            perangkat: data.perangkat ?? null,
          },
        });

        await tx.eventAR.create({
          data: {
            sesiId: created.id,
            waktu: now,
            tipe: TipeEventAR.MULAI,
            sikatriId: safeSikatriId,
            jangkar: data.jangkar ?? null,
          },
        });

        return created;
      });

      return NextResponse.json({ ok: true, sesiId: sesi.id });
    }

    if (data.action === "event") {
      const sesi = await prisma.sesiAR.findFirst({
        where: {
          id: data.sesiId,
          pesertaId: session.pesertaId,
        },
        select: { id: true },
      });

      if (!sesi) {
        return NextResponse.json({ error: "Sesi AR tidak ditemukan." }, { status: 404 });
      }

      if (data.events.length > 0) {
        const now = new Date();
        const validIds = await resolveValidSikatriIds(
          data.events.map((ev) => ev.sikatriId)
        );
        const fotoCount = data.events.filter(
          (ev) => ev.tipe === TipeEventAR.AMBIL_FOTO
        ).length;

        await prisma.$transaction(async (tx) => {
          await tx.eventAR.createMany({
            data: data.events.map((ev) => ({
              sesiId: sesi.id,
              waktu: ev.waktu ? new Date(ev.waktu) : now,
              tipe: ev.tipe,
              sikatriId: sanitizeSikatriId(ev.sikatriId, validIds),
              jangkar: ev.jangkar ?? null,
              data: ev.data
                ? (ev.data as Prisma.InputJsonValue)
                : Prisma.JsonNull,
            })),
          });

          if (fotoCount > 0) {
            await tx.sesiAR.update({
              where: { id: sesi.id },
              data: { jumlahFoto: { increment: fotoCount } },
            });
          }
        });
      }

      return NextResponse.json({ ok: true, count: data.events.length });
    }

    return finishSesi(session.pesertaId, data);
  } catch (error) {
    console.error("Error POST /api/ar/sesi:", error);
    return NextResponse.json({ error: "Gagal mencatat sesi AR." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getPesertaSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
    }

    const body = await parseJsonBody(request);
    const parsed = selesaiSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Payload selesai sesi AR tidak valid." },
        { status: 400 }
      );
    }

    return finishSesi(session.pesertaId, parsed.data);
  } catch (error) {
    console.error("Error PATCH /api/ar/sesi:", error);
    return NextResponse.json({ error: "Gagal menyelesaikan sesi AR." }, { status: 500 });
  }
}
