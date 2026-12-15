import { penolakanBelajar } from "@/lib/pengukuran-awal";
import { persetujuanBerlaku } from "@/lib/persetujuan";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { Jangkar, Prisma, TipeEventAR } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { permintaanSesuaiPeserta } from "@/lib/cakupan-peserta";
import { getPesertaSession } from "@/lib/session";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const sumberTitik = z.strictObject({ sumber: z.enum(["auto", "manual"]) });

const eventItemSchema = z.object({
  idLokal: z.uuid().optional(),
  tipe: z.nativeEnum(TipeEventAR),
  waktu: z.string().datetime().optional(),
  sikatriId: z.string().nullable().optional(),
  jangkar: z.nativeEnum(Jangkar).nullable().optional(),
  data: z.record(z.string(), z.unknown()).nullable().optional(),
}).refine(({ tipe, data }) => {
  if (tipe === "SCAN_ULANG") return data == null;
  if (tipe === "TAMBAH_TITIK_MANUAL") return sumberTitik.safeParse(data).success && data?.sumber === "manual";
  if (tipe === "GESER_TITIK" || tipe === "HAPUS_TITIK") return sumberTitik.safeParse(data).success;
  return true;
});

// Event yang tidak valid dibuang satu per satu agar tidak menahan seluruh batch.
const daftarEventSchema = z.array(z.unknown()).max(100).transform((daftar) =>
  daftar.flatMap((ev) => {
    const hasil = eventItemSchema.safeParse(ev);
    return hasil.success ? [hasil.data] : [];
  })
);

const BATAS_MASA_LALU_MS = 30 * 24 * 60 * 60 * 1000;
const TOLERANSI_JAM_MS = 60 * 1000;

/** Waktu dari perangkat dipakai bila wajar: tidak di masa depan dan tidak lebih dari 30 hari lalu. */
function waktuPerangkat(waktu: string | undefined, now: Date): Date {
  if (!waktu) return now;
  const tanggal = new Date(waktu);
  const selisih = +now - +tanggal;
  if (Number.isNaN(+tanggal) || selisih > BATAS_MASA_LALU_MS) return now;
  return selisih < -TOLERANSI_JAM_MS ? now : new Date(Math.min(+tanggal, +now));
}

const mulaiSchema = z.object({
  action: z.literal("mulai"),
  idLokal: z.uuid().optional(),
  mulaiAt: z.string().datetime().optional(),
  perangkat: z.string().trim().max(255).optional(),
  sikatriId: z.string().nullable().optional(),
  jangkar: z.nativeEnum(Jangkar).nullable().optional(),
});

const batchEventSchema = z.object({
  action: z.literal("event"),
  sesiId: z.string().uuid(),
  events: daftarEventSchema,
});

const selesaiSchema = z.object({
  action: z.literal("selesai").optional(),
  sesiId: z.string().uuid(),
  durasiDetik: z.number().int().min(0).max(86400).default(0),
  rataFps: z.number().min(0).max(240).nullable().optional(),
  jumlahFoto: z.number().int().min(0).max(1000).optional(),
  perangkat: z.string().trim().max(255).optional(),
  events: daftarEventSchema.optional(),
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
    select: { id: true, jumlahFoto: true, perangkat: true, mulaiAt: true },
  });

  if (!sesi) {
    return NextResponse.json({ error: "Sesi AR tidak ditemukan." }, { status: 404 });
  }

  // Sesi yang disinkronkan belakangan ditutup pada waktu sebenarnya, bukan waktu sinkronisasi.
  const now = new Date(Math.min(Date.now(), +sesi.mulaiAt + input.durasiDetik * 1000));
  const rawEvents = input.events ?? [];
  const validIds = await resolveValidSikatriIds(
    rawEvents.map((ev) => ev.sikatriId)
  );

  const extraEvents = rawEvents.map((ev) => ({
    sesiId: sesi.id,
    idLokal: ev.idLokal,
    waktu: waktuPerangkat(ev.waktu, now),
    tipe: ev.tipe,
    sikatriId: sanitizeSikatriId(ev.sikatriId, validIds),
    jangkar: ev.jangkar ?? null,
    data: ev.data
      ? (ev.data as Prisma.InputJsonValue)
      : Prisma.JsonNull,
  }));

  await prisma.$transaction(async (tx) => {
    const ditutup = await tx.sesiAR.updateMany({
      where: { id: sesi.id, pesertaId, selesaiAt: null },
      data: {
        selesaiAt: now,
        durasiDetik: input.durasiDetik,
        ...(input.rataFps !== undefined ? { rataFps: input.rataFps } : {}),
        ...(input.jumlahFoto !== undefined ? { jumlahFoto: input.jumlahFoto } : {}),
        ...(input.perangkat ? { perangkat: input.perangkat } : {}),
      },
    });

    if (ditutup.count === 0) return;

    await tx.eventAR.createMany({
      skipDuplicates: true,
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
    if (!permintaanSesuaiPeserta(request, session.pesertaId)) {
      return NextResponse.json({ error: "Akun peserta telah berganti." }, { status: 409 });
    }
    if (!persetujuanBerlaku(session)) {
      return NextResponse.json({ error: "Persetujuan peserta diperlukan." }, { status: 403 });
    }
    const ditolak = await penolakanBelajar(session.pesertaId);
    if (ditolak) return ditolak;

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
      const now = waktuPerangkat(data.mulaiAt, new Date());
      const validIds = await resolveValidSikatriIds([data.sikatriId]);
      const safeSikatriId = sanitizeSikatriId(data.sikatriId, validIds);

      const id = data.idLokal ?? randomUUID();
      const milikPeserta = await prisma.$transaction(async (tx) => {
        const dibuat = await tx.sesiAR.createMany({
          data: { id, pesertaId: session.pesertaId, mulaiAt: now, perangkat: data.perangkat ?? null },
          skipDuplicates: true,
        });
        if (dibuat.count === 0) {
          return Boolean(await tx.sesiAR.findFirst({
            where: { id, pesertaId: session.pesertaId },
            select: { id: true },
          }));
        }
        await tx.eventAR.create({
          data: {
            sesiId: id,
            waktu: now,
            tipe: TipeEventAR.MULAI,
            sikatriId: safeSikatriId,
            jangkar: data.jangkar ?? null,
          },
        });
        return true;
      });

      if (!milikPeserta) {
        return NextResponse.json({ error: "Sesi AR tidak ditemukan." }, { status: 404 });
      }
      return NextResponse.json({ ok: true, sesiId: id });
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
        await prisma.$transaction(async (tx) => {
          const terbuka = await tx.sesiAR.updateMany({
            where: { id: sesi.id, pesertaId: session.pesertaId, selesaiAt: null },
            data: { jumlahFoto: { increment: 0 } },
          });
          if (!terbuka.count) return;

          const events = data.events.map((ev) => ({
            sesiId: sesi.id,
            idLokal: ev.idLokal,
            waktu: waktuPerangkat(ev.waktu, now),
            tipe: ev.tipe,
            sikatriId: sanitizeSikatriId(ev.sikatriId, validIds),
            jangkar: ev.jangkar ?? null,
            data: ev.data ? ev.data as Prisma.InputJsonValue : Prisma.JsonNull,
          }));
          const foto = events.filter((ev) => ev.tipe === TipeEventAR.AMBIL_FOTO);
          const aktivitas = events.filter((ev) => ev.tipe !== TipeEventAR.AMBIL_FOTO);
          if (aktivitas.length) {
            await tx.eventAR.createMany({ data: aktivitas, skipDuplicates: true });
          }
          if (foto.length) {
            const tercatat = await tx.eventAR.createMany({ data: foto, skipDuplicates: true });
            await tx.sesiAR.update({
              where: { id: sesi.id },
              data: { jumlahFoto: { increment: tercatat.count } },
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
    if (!permintaanSesuaiPeserta(request, session.pesertaId)) {
      return NextResponse.json({ error: "Akun peserta telah berganti." }, { status: 409 });
    }
    if (!persetujuanBerlaku(session)) {
      return NextResponse.json({ error: "Persetujuan peserta diperlukan." }, { status: 403 });
    }
    const ditolak = await penolakanBelajar(session.pesertaId);
    if (ditolak) return ditolak;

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
