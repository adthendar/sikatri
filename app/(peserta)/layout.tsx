import React from "react";
import { PesertaShell } from "@/components/ui/PesertaShell";

export default function PesertaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PesertaShell>{children}</PesertaShell>;
}
