import { redirect } from "next/navigation";
import { getInstrukturSession } from "@/lib/instruktur-server";

export default async function MasukLayout({ children }: { children: React.ReactNode }) {
  if (await getInstrukturSession()) redirect("/instruktur");
  return children;
}
