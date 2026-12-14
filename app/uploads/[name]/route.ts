import { readFile } from "node:fs/promises";
import path from "node:path";
import { storageDir } from "@/lib/storage";

export async function GET(_request: Request, context: { params: Promise<{ name: string }> }) {
  const { name } = await context.params;
  const match = /^[0-9a-f-]{36}\.(png|webp|jpg)$/.exec(name);
  if (!match) return new Response(null, { status: 404 });
  try {
    const bytes = await readFile(path.join(storageDir, name));
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": match[1] === "jpg" ? "image/jpeg" : `image/${match[1]}`,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return new Response(null, { status: 404 });
    throw error;
  }
}
