import { persetujuanBerlaku } from "@/lib/persetujuan";
import { redirect } from "next/navigation";
import { TesClient } from "./TesClient";
import { daftarTesUntukPeserta } from "@/lib/instrumen-tes";
import { prisma } from "@/lib/prisma";
import { getPesertaSession } from "@/lib/session";

export default async function TesPage() {
  const session = await getPesertaSession();
  if (!session) redirect("/masuk");
  if (!persetujuanBerlaku(session)) redirect("/persetujuan");

  const [daftarTes, statusTes] = await Promise.all([
    daftarTesUntukPeserta(session.angkatanId, session.pesertaId),
    prisma.statusTes.findMany({
      where: { pesertaId: session.pesertaId },
      select: {
        jenis: true,
        dibukaAt: true,
        selesaiAt: true,
        nilai: true,
        revisiNilai: true,
        benar: true,
        totalSoal: true,
        jawabanJson: true,
      },
    }),
  ]);
  const statusAwal = statusTes.map(({ dibukaAt, selesaiAt, jawabanJson, ...status }) => ({
    ...status,
    dibukaAt: dibukaAt.toISOString(),
    selesaiAt: selesaiAt?.toISOString() ?? null,
    jawabanJson: jawabanJson as Record<string, number> | null,
  }));

  return <TesClient daftarTes={daftarTes} statusAwal={statusAwal} />;
}
