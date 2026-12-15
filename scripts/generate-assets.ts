/**
 * Generator aset PNG transparan (512x512) untuk preset Merias Wajah Sikatri (Korektif)
 * dan ikon PWA. Memakai modul bawaan Node.js (zlib + fs) tanpa dependensi native.
 */
import fs from "fs";
import path from "path";
import zlib from "zlib";

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePNG(width: number, height: number, rgba: Uint8Array): Buffer {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    raw.set(rgba.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    signature,
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", compressed),
    makeChunk("IEND", Buffer.alloc(0)),
  ]);
}

function blendPixel(
  rgba: Uint8Array,
  width: number,
  height: number,
  x: number,
  y: number,
  r: number,
  g: number,
  b: number,
  a: number
) {
  if (x < 0 || x >= width || y < 0 || y >= height || a <= 0) return;
  const idx = (y * width + x) * 4;
  const srcA = Math.min(1, Math.max(0, a));
  const dstA = rgba[idx + 3] / 255;
  const outA = srcA + dstA * (1 - srcA);
  if (outA <= 0) return;

  rgba[idx] = Math.round((r * srcA + rgba[idx] * dstA * (1 - srcA)) / outA);
  rgba[idx + 1] = Math.round((g * srcA + rgba[idx + 1] * dstA * (1 - srcA)) / outA);
  rgba[idx + 2] = Math.round((b * srcA + rgba[idx + 2] * dstA * (1 - srcA)) / outA);
  rgba[idx + 3] = Math.round(outA * 255);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function drawSoftCircle(
  rgba: Uint8Array,
  w: number,
  h: number,
  cx: number,
  cy: number,
  radius: number,
  r: number,
  g: number,
  b: number,
  maxAlpha: number,
  feather = 0.45
) {
  const minX = Math.max(0, Math.floor(cx - radius - 2));
  const maxX = Math.min(w - 1, Math.ceil(cx + radius + 2));
  const minY = Math.max(0, Math.floor(cy - radius - 2));
  const maxY = Math.min(h - 1, Math.ceil(cy + radius + 2));
  const inner = radius * (1 - feather);

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const dist = Math.hypot(x - cx, y - cy);
      if (dist < radius) {
        const falloff = 1 - smoothstep(inner, radius, dist);
        blendPixel(rgba, w, h, x, y, r, g, b, maxAlpha * falloff);
      }
    }
  }
}

function drawSwatchBrush(
  baseRgb: [number, number, number],
  lightRgb: [number, number, number],
  darkRgb: [number, number, number],
  angleDeg = -18
): Buffer {
  const size = 512;
  const rgba = new Uint8Array(size * size * 4);
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  // Sapuan krim korektif lembut bergaya kosmetik editorial
  const steps = 140;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const lx = (t - 0.5) * 260;
    const ly = Math.sin(t * Math.PI * 1.4) * 18;
    const cx = 256 + lx * cos - ly * sin;
    const cy = 256 + lx * sin + ly * cos;
    const radius = 58 + 34 * Math.sin(t * Math.PI);

    // Bayangan lembut
    drawSoftCircle(rgba, size, size, cx + 6, cy + 12, radius * 1.06, darkRgb[0], darkRgb[1], darkRgb[2], 0.045, 0.8);
    // Sapuan utama
    drawSoftCircle(rgba, size, size, cx, cy, radius, baseRgb[0], baseRgb[1], baseRgb[2], 0.14, 0.55);
    // Kilau krim atas
    drawSoftCircle(
      rgba,
      size,
      size,
      cx - 10,
      cy - 14,
      radius * 0.58,
      lightRgb[0],
      lightRgb[1],
      lightRgb[2],
      0.085,
      0.75
    );
  }

  return encodePNG(size, size, rgba);
}

function drawRoundedRect(
  rgba: Uint8Array,
  size: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  radius: number,
  r: number,
  g: number,
  b: number,
  a = 1
) {
  for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(size - 1, Math.ceil(y1)); y++) {
    for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(size - 1, Math.ceil(x1)); x++) {
      const dx = Math.max(x0 + radius - x, 0, x - (x1 - radius));
      const dy = Math.max(y0 + radius - y, 0, y - (y1 - radius));
      const dist = Math.hypot(dx, dy);
      if (dist <= radius + 0.5) {
        const aa = dist > radius - 0.5 ? 1 - (dist - (radius - 0.5)) : 1;
        blendPixel(rgba, size, size, x, y, r, g, b, a * Math.max(0, Math.min(1, aa)));
      }
    }
  }
}

function drawRing(
  rgba: Uint8Array,
  size: number,
  cx: number,
  cy: number,
  outerR: number,
  thickness: number,
  r: number,
  g: number,
  b: number,
  a = 1
) {
  const innerR = outerR - thickness;
  for (let y = Math.max(0, Math.floor(cy - outerR - 2)); y <= Math.min(size - 1, Math.ceil(cy + outerR + 2)); y++) {
    for (let x = Math.max(0, Math.floor(cx - outerR - 2)); x <= Math.min(size - 1, Math.ceil(cx + outerR + 2)); x++) {
      const dist = Math.hypot(x - cx, y - cy);
      if (dist >= innerR - 1 && dist <= outerR + 1) {
        const outerAA = 1 - smoothstep(outerR - 0.6, outerR + 0.6, dist);
        const innerAA = smoothstep(innerR - 0.6, innerR + 0.6, dist);
        blendPixel(rgba, size, size, x, y, r, g, b, a * outerAA * innerAA);
      }
    }
  }
}

function generatePwaIcon(size: number, maskable: boolean): Buffer {
  const rgba = new Uint8Array(size * size * 4);
  const bgR = 180;
  const bgG = 83;
  const bgB = 106;

  if (maskable) {
    drawRoundedRect(rgba, size, 0, 0, size - 1, size - 1, 0, bgR, bgG, bgB, 1);
  } else {
    drawRoundedRect(rgba, size, 0, 0, size - 1, size - 1, size * 0.22, bgR, bgG, bgB, 1);
  }

  const scale = maskable ? 0.68 : 0.78;
  const half = (size * scale) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const stroke = Math.max(6, Math.round(size * 0.048));
  const arm = Math.round(half * 0.52);
  const cr = Math.max(3, Math.round(stroke / 2));

  const fgR = 255;
  const fgG = 249;
  const fgB = 247;

  const xL = cx - half;
  const xR = cx + half;
  const yT = cy - half;
  const yB = cy + half;

  drawRoundedRect(rgba, size, xL, yT, xL + arm, yT + stroke, cr, fgR, fgG, fgB, 1);
  drawRoundedRect(rgba, size, xL, yT, xL + stroke, yT + arm, cr, fgR, fgG, fgB, 1);
  drawRoundedRect(rgba, size, xR - arm, yT, xR, yT + stroke, cr, fgR, fgG, fgB, 1);
  drawRoundedRect(rgba, size, xR - stroke, yT, xR, yT + arm, cr, fgR, fgG, fgB, 1);
  drawRoundedRect(rgba, size, xL, yB - stroke, xL + arm, yB, cr, fgR, fgG, fgB, 1);
  drawRoundedRect(rgba, size, xL, yB - arm, xL + stroke, yB, cr, fgR, fgG, fgB, 1);
  drawRoundedRect(rgba, size, xR - arm, yB - stroke, xR, yB, cr, fgR, fgG, fgB, 1);
  drawRoundedRect(rgba, size, xR - stroke, yB - arm, xR, yB, cr, fgR, fgG, fgB, 1);

  drawRing(rgba, size, cx, cy, half * 0.48, stroke * 0.85, fgR, fgG, fgB, 0.96);
  drawSoftCircle(rgba, size, size, cx + half * 0.16, cy + half * 0.08, stroke * 1.15, 246, 227, 231, 0.95, 0.2);

  return encodePNG(size, size, rgba);
}

function main() {
  const sikatriDir = path.join(process.cwd(), "public", "sikatri");
  const iconsDir = path.join(process.cwd(), "public", "icons");
  fs.mkdirSync(sikatriDir, { recursive: true });
  fs.mkdirSync(iconsDir, { recursive: true });

  // 4 swatch kosmetik korektif transparan 512x512
  fs.writeFileSync(
    path.join(sikatriDir, "korektor-hijau.png"),
    drawSwatchBrush([110, 220, 170], [204, 250, 228], [46, 148, 108], -16)
  );
  fs.writeFileSync(
    path.join(sikatriDir, "korektor-oranye.png"),
    drawSwatchBrush([246, 148, 92], [255, 214, 182], [190, 92, 46], -12)
  );
  fs.writeFileSync(
    path.join(sikatriDir, "shading-kontur.png"),
    drawSwatchBrush([138, 98, 78], [186, 148, 128], [84, 56, 44], -22)
  );
  fs.writeFileSync(
    path.join(sikatriDir, "highlight-glow.png"),
    drawSwatchBrush([245, 228, 198], [255, 250, 240], [206, 176, 134], -10)
  );

  fs.writeFileSync(path.join(iconsDir, "icon-192.png"), generatePwaIcon(192, false));
  fs.writeFileSync(path.join(iconsDir, "icon-512.png"), generatePwaIcon(512, false));
  fs.writeFileSync(path.join(iconsDir, "icon-maskable-512.png"), generatePwaIcon(512, true));

  console.log("Berhasil membuat 4 PNG preset korektif di public/sikatri/ dan 3 ikon PWA di public/icons/.");
}

main();
