import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export const storageDir = path.join(process.cwd(), "storage");

export async function uploadSikatriImage(file: File) {
  if (file.size > 2 * 1024 * 1024) throw new Error("Ukuran gambar maksimal 2 MB.");
  const bytes = Buffer.from(await file.arrayBuffer());
  let ext: string;
  if (file.type === "image/png" && bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) {
    ext = "png";
  } else if (file.type === "image/jpeg" && bytes.subarray(0, 3).equals(Buffer.from("ffd8ff", "hex"))) {
    ext = "jpg";
  } else if (file.type === "image/webp" && bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP") {
    ext = "webp";
  } else {
    throw new Error("Format gambar harus PNG, WebP, atau JPEG.");
  }
  const name = `${randomUUID()}.${ext}`;
  await mkdir(storageDir, { recursive: true });
  await writeFile(path.join(storageDir, name), bytes, { flag: "wx" });
  return `/uploads/${name}`;
}
