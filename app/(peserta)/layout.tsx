import { alasanTerkunci } from "@/lib/pengukuran-awal";
import { persetujuanBerlaku } from "@/lib/persetujuan";
import React from "react";
import { getPesertaSession } from "@/lib/session";
import { PesertaShell } from "@/components/ui/PesertaShell";

export default async function PesertaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getPesertaSession();
  const pesertaId = session && persetujuanBerlaku(session) ? session.pesertaId : null;
  return <PesertaShell kunci={pesertaId ? await alasanTerkunci(pesertaId) : null} key={pesertaId ?? "tamu"} pesertaId={pesertaId}>{children}</PesertaShell>;
}
