import { NextResponse } from "next/server";
import { clearPesertaSessionCookie } from "@/lib/session";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export async function POST() {
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  } catch {
    // Abaikan jika tidak ada sesi Supabase Auth aktif
  }

  const response = NextResponse.json({ ok: true });
  clearPesertaSessionCookie(response);
  return response;
}
