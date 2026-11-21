import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { opsiCookieInstruktur } from "@/lib/session";

const SIKATRI_BUCKET = "sikatri";
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB sesuai konfigurasi bucket
const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/webp", "image/jpeg"]);

function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY wajib diatur.");
  }
  return { url, anonKey };
}

/** Client Supabase SSR khusus autentikasi instruktur di Server Component dan Route Handler */
export async function createSupabaseServerClient() {
  const { url, anonKey } = getSupabaseEnv();
  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookieOptions: opsiCookieInstruktur,
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Abaikan bila dipanggil dari Server Component yang bersifat read-only
        }
      },
    },
  });
}

/** Client Supabase Admin (server-only) untuk operasi Storage bucket sikatri */
export function createSupabaseAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY wajib tersedia di server untuk unggah file.");
  }
  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/** Memeriksa sesi Supabase Auth dan mencocokkan email di tabel instruktur (FR-90) */
export async function getInstrukturSession() {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user?.email) {
      return null;
    }

    const instruktur = await prisma.instruktur.findUnique({
      where: { authUserId: user.id },
    });

    if (!instruktur) {
      return null;
    }

    return { user, instruktur };
  } catch {
    return null;
  }
}

/** Mengunggah gambar PNG/WebP/JPEG sikatri ke bucket publik Supabase Storage */
export async function uploadSikatriImage(file: File, slug: string): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error("Format gambar harus PNG, WebP, atau JPEG.");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Ukuran gambar maksimal 2 MB.");
  }

  const ext =
    file.type === "image/webp" ? "webp" : file.type === "image/jpeg" ? "jpg" : "png";
  const safeSlug = slug.replace(/[^a-z0-9-]/gi, "-").toLowerCase();
  const filePath = `${safeSlug}-${Date.now()}.${ext}`;

  const buffer = Buffer.from(await file.arrayBuffer());
  const admin = createSupabaseAdminClient();

  const { error: uploadError } = await admin.storage
    .from(SIKATRI_BUCKET)
    .upload(filePath, buffer, {
      contentType: file.type,
      upsert: true,
    });

  if (uploadError) {
    throw new Error(`Gagal mengunggah gambar ke Storage: ${uploadError.message}`);
  }

  const { data } = admin.storage.from(SIKATRI_BUCKET).getPublicUrl(filePath);
  return data.publicUrl;
}
