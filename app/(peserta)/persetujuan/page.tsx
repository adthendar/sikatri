import { redirect } from "next/navigation";
import { persetujuanBerlaku, VERSI_PERSETUJUAN } from "@/lib/persetujuan";
import { getPesertaSession } from "@/lib/session";
import { PersetujuanClient } from "./PersetujuanClient";

export default async function PersetujuanPage() {
  const sesi = await getPesertaSession();
  if (!sesi) redirect("/masuk");
  if (persetujuanBerlaku(sesi)) redirect("/beranda");

  return (
    <PersetujuanClient
      pesertaId={sesi.pesertaId}
      versi={VERSI_PERSETUJUAN}
      masaSimpan={process.env.SIKATRI_MASA_SIMPAN?.trim() || null}
      kontak={process.env.SIKATRI_KONTAK_DATA?.trim() || null}
    />
  );
}
