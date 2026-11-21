// Engine WebGL Bilateral Skin Smoothing, Pore Blur, Foundation Tone-Evening & Specular Matte Control
// (Gaya Filter Beauty TikTok / Instagram Real-Time 60 FPS di GPU)
// Menghaluskan tekstur pori-pori, menyamarkan kemerahan/bekas luka secara piksel, dan meratakan rona foundation
// sambil menjaga bayangan 3D alami wajah serta ketajaman mata, alis, dan bibir melalui feathered mask cutout 478 landmark.
// Memiliki fallback otomatis ke Canvas 2D Soft-Focus apabila WebGL tidak tersedia (mis. headless browser).

import {
  type TitikLandmark,
  JALUR_ZONA_WAJAH,
} from "@/components/ar/anchors";

export interface ZonaKilapWajah {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rotasi: number;
}

export interface OpsiRenderWebGLBeauty {
  ctxTarget: CanvasRenderingContext2D;
  video: HTMLVideoElement | null;
  landmarks: TitikLandmark[];
  lebarCanvas: number;
  tinggiCanvas: number;
  cermin: boolean;
  /** Kekuatan bilateral skin smoothing & pore blur 0.0 s.d. 1.0 (Primer ~0.42, Foundation ~0.78, Bedak Matte ~0.86) */
  uSmoothStrength: number;
  /** Warna foundation RGB (0..255) untuk Ivory / Natural Kuning Langsat / Sawo Matang */
  uFoundationColor?: [number, number, number];
  /** Opasitas perataan rona foundation di dalam shader (0.0 s.d. 0.55) dengan tetap menjaga bayangan 3D wajah */
  uFoundationAlpha?: number;
  /** Kekuatan peredam kilap minyak / velvet matte finish (0.0 s.d. 1.0, Tahap 6 menggunakan ~0.68) */
  uMatteStrength?: number;
  zonaHighlight?: ZonaKilapWajah[];
  /** Kecerahan / skin radiance halus (0.0 s.d. 0.15) */
  uBrighten?: number;
  /** Kompatibilitas parameter lama */
  strength?: number;
  warmthRgb?: [number, number, number];
  warmthMix?: number;
  matteFinish?: boolean;
}

const VERTEX_SHADER_SRC = `
attribute vec2 a_position;
attribute vec2 a_texCoord;
varying vec2 v_texCoord;
uniform float u_flipX;

void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
  float tx = u_flipX > 0.5 ? (1.0 - a_texCoord.x) : a_texCoord.x;
  v_texCoord = vec2(tx, a_texCoord.y);
}
`;

// Fragment Shader: 17-tap Multi-Ring Edge-Preserving Bilateral Filter
// + Local Redness/Blemish Neutralizer + Luminance-Preserving Foundation Evening + Specular Matte Control
const FRAGMENT_SHADER_SRC = `
precision mediump float;
varying vec2 v_texCoord;

uniform sampler2D u_image;
uniform vec2 u_texelSize;
uniform float u_smoothStrength;
uniform vec3 u_foundationColor;
uniform float u_foundationAlpha;
uniform float u_matteStrength;
uniform float u_powderStrength;
uniform float u_canvasHeight;
uniform vec4 u_powderZones[4];
uniform vec4 u_powderAxes[2];
uniform float u_brighten;

float getLuma(vec3 c) {
  return dot(c, vec3(0.299, 0.587, 0.114));
}

void main() {
  vec4 centerTex = texture2D(u_image, v_texCoord);
  vec3 c0 = centerTex.rgb;
  float luma0 = getLuma(c0);

  // Radius dan ambang batas bilateral beradaptasi dengan u_smoothStrength
  float radius = 1.15 + u_smoothStrength * 1.85;
  float sigmaColor = 0.065 + u_smoothStrength * 0.115;
  float invTwoSigmaSq = 1.0 / (2.0 * sigmaColor * sigmaColor + 0.0001);

  vec2 s1 = u_texelSize * radius;
  vec2 s2 = u_texelSize * (radius * 2.15);
  vec2 s3 = u_texelSize * (radius * 3.25);

  vec3 sumBilateral = c0 * 0.18;
  float sumWeight = 0.18;

  // Rata-rata lingkungan luas (tanpa bobot range ketat) untuk mendeteksi pori gelap / bintik jerawat lokal
  vec3 sumLocalAvg = c0 * 0.12;
  float sumLocalW = 0.12;

  vec2 offsets[16];
  // Cincin 1 (Pore blur halus)
  offsets[0]  = vec2( s1.x,  0.0);
  offsets[1]  = vec2(-s1.x,  0.0);
  offsets[2]  = vec2( 0.0,   s1.y);
  offsets[3]  = vec2( 0.0,  -s1.y);
  offsets[4]  = vec2( s1.x * 0.72,  s1.y * 0.72);
  offsets[5]  = vec2(-s1.x * 0.72,  s1.y * 0.72);
  offsets[6]  = vec2( s1.x * 0.72, -s1.y * 0.72);
  offsets[7]  = vec2(-s1.x * 0.72, -s1.y * 0.72);
  // Cincin 2 (Bilateral skin smoothing)
  offsets[8]  = vec2( s2.x,  0.0);
  offsets[9]  = vec2(-s2.x,  0.0);
  offsets[10] = vec2( 0.0,   s2.y);
  offsets[11] = vec2( 0.0,  -s2.y);
  offsets[12] = vec2( s2.x * 0.71,  s2.y * 0.71);
  offsets[13] = vec2(-s2.x * 0.71, -s2.y * 0.71);
  // Cincin 3 (Macro complexion evening)
  offsets[14] = vec2( s3.x,  s3.y * 0.35);
  offsets[15] = vec2(-s3.x, -s3.y * 0.35);

  for (int i = 0; i < 16; i++) {
    vec2 uv = clamp(v_texCoord + offsets[i], 0.001, 0.999);
    vec3 sc = texture2D(u_image, uv).rgb;
    vec3 diff = sc - c0;
    float distSq = dot(diff, diff);

    float spatialW = (i < 4) ? 0.10 : ((i < 8) ? 0.075 : ((i < 12) ? 0.055 : 0.035));
    float rangeW = exp(-distSq * invTwoSigmaSq);
    float w = spatialW * rangeW;

    sumBilateral += sc * w;
    sumWeight += w;

    // Untuk rata-rata kulit lokal, gunakan range lebih longgar agar bintik jerawat/bekas luka ikut terangkat
    float looseRangeW = exp(-distSq * (invTwoSigmaSq * 0.32));
    float lw = spatialW * looseRangeW;
    sumLocalAvg += sc * lw;
    sumLocalW += lw;
  }

  vec3 bilateralCol = sumBilateral / max(0.001, sumWeight);
  vec3 localAvgCol = sumLocalAvg / max(0.001, sumLocalW);

  // Campurkan antara piksel asli dan bilateral sesuai u_smoothStrength
  vec3 skin = mix(c0, bilateralCol, clamp(u_smoothStrength * 1.08, 0.0, 1.0));

  // Penyamaran noda mikro (jerawat kemerahan & bintik gelap/pori) saat foundation aktif
  float concealFactor = clamp(u_foundationAlpha * 1.45 + u_smoothStrength * 0.35, 0.0, 0.92);
  float localLuma = getLuma(localAvgCol);
  float skinLuma = getLuma(skin);

  // Angkat cekungan gelap mikro (pori/bekas luka tipis) menuju luminansi kulit sekitar tanpa merusak kontur besar
  float darkDip = clamp(localLuma - skinLuma, 0.0, 0.18);
  skin += vec3(darkDip * concealFactor * 0.72);

  // Redam kemerahan lokal berlebih (R - G tinggi pada jerawat) menuju kromatisitas kulit sekitar
  float excessRed = clamp((skin.r - skin.g) - (localAvgCol.r - localAvgCol.g), 0.0, 0.22);
  skin.r -= excessRed * concealFactor * 0.55;
  skin.g += excessRed * concealFactor * 0.25;

  // Luminance-Preserving Foundation Evening:
  // Meratakan rona kulit ke warna foundation (Ivory / Kuning Langsat / Sawo Matang)
  // sambil mempertahankan struktur pencahayaan 3D wajah asli (tidak terlihat seperti cat datar!)
  if (u_foundationAlpha > 0.005) {
    float currentLuma = getLuma(skin);
    float foundLuma = max(0.05, getLuma(u_foundationColor));
    // Warna foundation yang disesuaikan dengan terang-gelap kontur wajah asli
    vec3 shadedFoundation = clamp(u_foundationColor * (0.32 + 0.68 * (currentLuma / foundLuma)), 0.0, 1.0);

    // Soft-light blend antara kulit halus dan warna foundation
    vec3 softLightFound = mix(
      2.0 * skin * u_foundationColor,
      1.0 - 2.0 * (1.0 - skin) * (1.0 - u_foundationColor),
      step(0.5, skin)
    );

    vec3 blendedFoundation = mix(shadedFoundation, softLightFound, 0.42);
    skin = mix(skin, blendedFoundation, clamp(u_foundationAlpha, 0.0, 0.62));
  }

  // Skin Radiance / Brightening halus
  float midtoneMask = 1.0 - pow(abs(getLuma(skin) - 0.52) * 1.75, 2.0);
  skin += vec3(u_brighten * clamp(midtoneMask, 0.2, 1.0));

  // Velvet Matte Finish (Tahap 6 Bedak): meredam kilap minyak berlebih (specular hot-spots)
  // tanpa membuat wajah kusam
  float matteStrength = u_matteStrength;
  if (u_powderStrength > 0.01) {
    // FragCoord memakai titik nol kiri bawah, sedangkan zona kanvas memakai kiri atas.
    vec2 px = vec2(gl_FragCoord.x, u_canvasHeight - gl_FragCoord.y);
    float proteksi = 0.0;
    for (int i = 0; i < 4; i++) {
      vec4 zona = u_powderZones[i];
      vec2 axis = i == 0 ? u_powderAxes[0].xy : i == 1 ? u_powderAxes[0].zw :
        i == 2 ? u_powderAxes[1].xy : u_powderAxes[1].zw;
      vec2 delta = px - zona.xy;
      vec2 relatif = vec2(dot(delta, axis), dot(delta, vec2(-axis.y, axis.x)));
      vec2 jarak = relatif / max(zona.zw, vec2(1.0));
      proteksi = max(proteksi, 1.0 - smoothstep(1.0, 1.50, dot(jarak, jarak)));
    }
    matteStrength += u_powderStrength * (1.0 - proteksi);
  }
  if (matteStrength > 0.01) {
    float l = getLuma(skin);
    float specularExcess = smoothstep(0.66, 0.96, l);
    vec3 warmMatteTarget = mix(skin, u_foundationColor * 0.95, 0.35);
    skin = mix(skin, warmMatteTarget - vec3(0.045 * specularExcess), specularExcess * matteStrength * 0.65);
  }

  gl_FragColor = vec4(clamp(skin, 0.0, 1.0), 1.0);
}
`;

interface KonteksWebGLInternal {
  glCanvas: HTMLCanvasElement;
  gl: WebGLRenderingContext;
  program: WebGLProgram;
  texture: WebGLTexture;
  uTexelSize: WebGLUniformLocation | null;
  uSmoothStrength: WebGLUniformLocation | null;
  uFoundationColor: WebGLUniformLocation | null;
  uFoundationAlpha: WebGLUniformLocation | null;
  uMatteStrength: WebGLUniformLocation | null;
  uPowderStrength: WebGLUniformLocation | null;
  uCanvasHeight: WebGLUniformLocation | null;
  uPowderZones: WebGLUniformLocation | null;
  uPowderAxes: WebGLUniformLocation | null;
  uBrighten: WebGLUniformLocation | null;
  uFlipX: WebGLUniformLocation | null;
}

let stateWebGL: KonteksWebGLInternal | null = null;
let webglGagalInisialisasi = false;
let webglSedangAktif = false;
let canvasMaskComposite: HTMLCanvasElement | null = null;
let canvasFeatherMask: HTMLCanvasElement | null = null;

export function apakahWebGLBeautyAktif(): boolean {
  return webglSedangAktif && !webglGagalInisialisasi;
}

function buatShader(
  gl: WebGLRenderingContext,
  tipe: number,
  sumber: string
): WebGLShader | null {
  const shader = gl.createShader(tipe);
  if (!shader) return null;
  gl.shaderSource(shader, sumber);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function getKonteksWebGL(
  lebar: number,
  tinggi: number
): KonteksWebGLInternal | null {
  if (typeof document === "undefined" || webglGagalInisialisasi) return null;

  if (!stateWebGL) {
    try {
      const glCanvas = document.createElement("canvas");
      glCanvas.width = lebar;
      glCanvas.height = tinggi;

      const gl =
        (glCanvas.getContext("webgl2", {
          premultipliedAlpha: false,
          preserveDrawingBuffer: false,
        }) as WebGLRenderingContext | null) ||
        (glCanvas.getContext("webgl", {
          premultipliedAlpha: false,
          preserveDrawingBuffer: false,
        }) as WebGLRenderingContext | null);

      if (!gl) {
        webglGagalInisialisasi = true;
        return null;
      }

      const vs = buatShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
      const fs = buatShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
      if (!vs || !fs) {
        webglGagalInisialisasi = true;
        return null;
      }

      const program = gl.createProgram();
      if (!program) {
        webglGagalInisialisasi = true;
        return null;
      }
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);

      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        webglGagalInisialisasi = true;
        return null;
      }

      gl.useProgram(program);

      // Quad penuh layar (-1..1) + UV (0..1)
      const vertices = new Float32Array([
        -1, -1, 0, 1,
         1, -1, 1, 1,
        -1,  1, 0, 0,
        -1,  1, 0, 0,
         1, -1, 1, 1,
         1,  1, 1, 0,
      ]);

      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

      const aPos = gl.getAttribLocation(program, "a_position");
      const aTex = gl.getAttribLocation(program, "a_texCoord");
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 16, 0);
      gl.enableVertexAttribArray(aTex);
      gl.vertexAttribPointer(aTex, 2, gl.FLOAT, false, 16, 8);

      const texture = gl.createTexture();
      if (!texture) {
        webglGagalInisialisasi = true;
        return null;
      }
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

      stateWebGL = {
        glCanvas,
        gl,
        program,
        texture,
        uTexelSize: gl.getUniformLocation(program, "u_texelSize"),
        uSmoothStrength: gl.getUniformLocation(program, "u_smoothStrength"),
        uFoundationColor: gl.getUniformLocation(program, "u_foundationColor"),
        uFoundationAlpha: gl.getUniformLocation(program, "u_foundationAlpha"),
        uMatteStrength: gl.getUniformLocation(program, "u_matteStrength"),
        uPowderStrength: gl.getUniformLocation(program, "u_powderStrength"),
        uCanvasHeight: gl.getUniformLocation(program, "u_canvasHeight"),
        uPowderZones: gl.getUniformLocation(program, "u_powderZones[0]"),
        uPowderAxes: gl.getUniformLocation(program, "u_powderAxes[0]"),
        uBrighten: gl.getUniformLocation(program, "u_brighten"),
        uFlipX: gl.getUniformLocation(program, "u_flipX"),
      };
      webglSedangAktif = true;
    } catch {
      webglGagalInisialisasi = true;
      return null;
    }
  }

  if (
    stateWebGL.glCanvas.width !== lebar ||
    stateWebGL.glCanvas.height !== tinggi
  ) {
    stateWebGL.glCanvas.width = lebar;
    stateWebGL.glCanvas.height = tinggi;
    stateWebGL.gl.viewport(0, 0, lebar, tinggi);
  }

  return stateWebGL;
}

function getMaskCompositeCanvas(
  lebar: number,
  tinggi: number
): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  featherCanvas: HTMLCanvasElement;
  featherCtx: CanvasRenderingContext2D;
} | null {
  if (typeof document === "undefined") return null;
  if (!canvasMaskComposite) {
    canvasMaskComposite = document.createElement("canvas");
  }
  if (!canvasFeatherMask) {
    canvasFeatherMask = document.createElement("canvas");
  }
  if (
    canvasMaskComposite.width !== lebar ||
    canvasMaskComposite.height !== tinggi
  ) {
    canvasMaskComposite.width = lebar;
    canvasMaskComposite.height = tinggi;
  }
  if (
    canvasFeatherMask.width !== lebar ||
    canvasFeatherMask.height !== tinggi
  ) {
    canvasFeatherMask.width = lebar;
    canvasFeatherMask.height = tinggi;
  }
  const ctx = canvasMaskComposite.getContext("2d");
  const featherCtx = canvasFeatherMask.getContext("2d");
  if (!ctx || !featherCtx) return null;
  ctx.clearRect(0, 0, lebar, tinggi);
  featherCtx.clearRect(0, 0, lebar, tinggi);
  return {
    canvas: canvasMaskComposite,
    ctx,
    featherCanvas: canvasFeatherMask,
    featherCtx,
  };
}

/**
 * Menggambar poligon masker wajah bertepi ultra-halus (Gaussian-feathered mask)
 * termasuk ekstensi dahi atas 17% di atas landmark 10/109/338,
 * lalu melubangi area mata, alis, lubang hidung, dan bibir dengan tepi lembut agar tetap tajam 100%.
 */
export function buatMaskerWajahTajamMataBibir(
  mCtx: CanvasRenderingContext2D,
  featherCanvas: HTMLCanvasElement,
  featherCtx: CanvasRenderingContext2D,
  landmarks: TitikLandmark[],
  lebarCanvas: number,
  tinggiCanvas: number,
  cermin: boolean
) {
  const kePx = (lm: TitikLandmark, dxNorm = 0, dyNorm = 0) => {
    const vx = lm.x + dxNorm;
    const vy = lm.y + dyNorm;
    const nx = cermin ? 1 - vx : vx;
    return { x: nx * lebarCanvas, y: vy * tinggiCanvas };
  };

  const lmDahi = landmarks[10] ?? { x: 0.5, y: 0.23 };
  const lmDagu = landmarks[152] ?? { x: 0.5, y: 0.72 };
  const tinggiNorm = Math.max(
    0.2,
    Math.hypot(lmDagu.x - lmDahi.x, lmDagu.y - lmDahi.y)
  );
  const dirUpX = (lmDahi.x - lmDagu.x) / tinggiNorm;
  const dirUpY = (lmDahi.y - lmDagu.y) / tinggiNorm;
  const ekstensiDahi = tinggiNorm * 0.17;

  const setTopDahi = new Set<number>([103, 67, 109, 10, 338, 297, 332]);

  const titikPoligon: { x: number; y: number }[] = [];
  for (const idx of JALUR_ZONA_WAJAH.ovalWajah) {
    const lm = landmarks[idx];
    if (!lm) continue;
    if (setTopDahi.has(idx)) {
      const f =
        idx === 10 ? 1.0 : idx === 109 || idx === 338 ? 0.92 : 0.65;
      titikPoligon.push(
        kePx(lm, dirUpX * ekstensiDahi * f, dirUpY * ekstensiDahi * f)
      );
    } else {
      titikPoligon.push(kePx(lm));
    }
  }

  if (titikPoligon.length < 3) return;

  const pKiri = kePx(landmarks[234] ?? { x: 0.33, y: 0.47 });
  const pKanan = kePx(landmarks[454] ?? { x: 0.67, y: 0.47 });
  const lebarWajah = Math.max(
    40,
    Math.hypot(pKanan.x - pKiri.x, pKanan.y - pKiri.y)
  );

  // Gambar bentuk masker di featherCtx terlebih dahulu
  featherCtx.save();
  featherCtx.clearRect(0, 0, lebarCanvas, tinggiCanvas);
  featherCtx.beginPath();
  featherCtx.moveTo(titikPoligon[0].x, titikPoligon[0].y);
  for (let i = 1; i < titikPoligon.length; i++) {
    const prev = titikPoligon[i - 1];
    const curr = titikPoligon[i];
    featherCtx.quadraticCurveTo(
      prev.x,
      prev.y,
      (prev.x + curr.x) / 2,
      (prev.y + curr.y) / 2
    );
  }
  featherCtx.closePath();
  featherCtx.fillStyle = "#FFFFFF";
  featherCtx.fill();

  // Lubangi area mata, alis, dan bibir dengan destination-out
  featherCtx.globalCompositeOperation = "destination-out";
  const potongFitur = (jalur: readonly number[], skala = 1.2) => {
    const pts = jalur
      .map((idx) => landmarks[idx])
      .filter((lm): lm is TitikLandmark => Boolean(lm))
      .map((lm) => kePx(lm));
    if (pts.length < 3) return;
    const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
    const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;

    featherCtx.beginPath();
    pts.forEach((p, i) => {
      const x = cx + (p.x - cx) * skala;
      const y = cy + (p.y - cy) * skala;
      if (i === 0) featherCtx.moveTo(x, y);
      else featherCtx.lineTo(x, y);
    });
    featherCtx.closePath();
    featherCtx.fillStyle = "rgba(0, 0, 0, 1)";
    featherCtx.fill();
  };

  potongFitur(JALUR_ZONA_WAJAH.mataKiri, 1.28);
  potongFitur(JALUR_ZONA_WAJAH.mataKanan, 1.28);
  potongFitur(JALUR_ZONA_WAJAH.bibirLuar, 1.18);

  // Lubangi garis alis kiri & kanan
  featherCtx.lineWidth = Math.max(4, lebarWajah * 0.052);
  featherCtx.lineCap = "round";
  featherCtx.strokeStyle = "rgba(0, 0, 0, 1)";
  for (const jalurAlis of [
    JALUR_ZONA_WAJAH.alisKiri,
    JALUR_ZONA_WAJAH.alisKanan,
  ]) {
    featherCtx.beginPath();
    jalurAlis.forEach((idx, i) => {
      const lm = landmarks[idx];
      if (!lm) return;
      const p = kePx(lm);
      if (i === 0) featherCtx.moveTo(p.x, p.y);
      else featherCtx.lineTo(p.x, p.y);
    });
    featherCtx.stroke();
  }
  featherCtx.restore();

  // Salin ke mCtx dengan Gaussian blur agar seluruh pinggiran masker menyatu mulus seperti airbrush
  const blurPx = Math.max(4, Math.min(16, Math.round(lebarWajah * 0.045)));
  mCtx.save();
  mCtx.clearRect(0, 0, lebarCanvas, tinggiCanvas);
  try {
    mCtx.filter = `blur(${blurPx}px)`;
  } catch {
    // Fallback jika browser tidak mendukung ctx.filter
  }
  mCtx.drawImage(featherCanvas, 0, 0);
  mCtx.filter = "none";
  mCtx.restore();
}

/**
 * Merender lapisan WebGL Bilateral Skin Smoothing + Foundation Tone-Evening + Matte Control
 * ke atas ctxTarget di dalam area kulit wajah bertepi airbrush halus.
 */
export function renderWebGLBeautySkin(opsi: OpsiRenderWebGLBeauty): boolean {
  const {
    ctxTarget,
    video,
    landmarks,
    lebarCanvas,
    tinggiCanvas,
    cermin,
  } = opsi;

  const uSmoothStrength =
    opsi.uSmoothStrength ?? opsi.strength ?? 0.72;
  const uFoundationColor =
    opsi.uFoundationColor ?? opsi.warmthRgb ?? [228, 188, 156];
  const uFoundationAlpha =
    opsi.uFoundationAlpha ?? opsi.warmthMix ?? 0.22;
  const uMatteStrength =
    opsi.uMatteStrength ?? (opsi.matteFinish ? 0.65 : 0.2);
  const uBrighten = opsi.uBrighten ?? 0.04;

  if (uSmoothStrength <= 0.02 || !landmarks || landmarks.length < 455) {
    return false;
  }

  const maskObj = getMaskCompositeCanvas(lebarCanvas, tinggiCanvas);
  if (!maskObj) return false;
  const {
    canvas: maskCanvas,
    ctx: maskCtx,
    featherCanvas,
    featherCtx,
  } = maskObj;

  // 1. Siapkan masker wajah bertepi Gaussian blur (ekstensi dahi atas & cutout mata/alis/bibir)
  buatMaskerWajahTajamMataBibir(
    maskCtx,
    featherCanvas,
    featherCtx,
    landmarks,
    lebarCanvas,
    tinggiCanvas,
    cermin
  );

  // 2. Jika video nyata tersedia dan WebGL aktif, jalankan multi-tap GPU bilateral shader
  const videoSiap =
    video &&
    video.readyState >= 2 &&
    video.videoWidth > 0 &&
    video.videoHeight > 0;

  if (videoSiap) {
    const glState = getKonteksWebGL(lebarCanvas, tinggiCanvas);
    if (glState) {
      try {
        const { gl, glCanvas, program, texture } = glState;
        gl.useProgram(program);
        gl.viewport(0, 0, lebarCanvas, tinggiCanvas);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          video
        );

        gl.uniform2f(
          glState.uTexelSize,
          1 / Math.max(1, video.videoWidth),
          1 / Math.max(1, video.videoHeight)
        );
        gl.uniform1f(
          glState.uSmoothStrength,
          Math.min(1.0, Math.max(0.0, uSmoothStrength))
        );
        gl.uniform3f(
          glState.uFoundationColor,
          uFoundationColor[0] / 255,
          uFoundationColor[1] / 255,
          uFoundationColor[2] / 255
        );
        gl.uniform1f(
          glState.uFoundationAlpha,
          Math.min(0.62, Math.max(0.0, uFoundationAlpha))
        );
        gl.uniform1f(
          glState.uMatteStrength,
          Math.min(1.0, Math.max(0.0, uMatteStrength))
        );
        const zonaHighlight = opsi.zonaHighlight;
        gl.uniform1f(glState.uPowderStrength, zonaHighlight ? 0.40 : 0);
        if (zonaHighlight) {
          gl.uniform1f(glState.uCanvasHeight, tinggiCanvas);
          gl.uniform4fv(glState.uPowderZones, zonaHighlight.flatMap(({ x, y, rx, ry }) =>
            [x, y, rx * 1.2, ry * 1.2]));
          gl.uniform4fv(glState.uPowderAxes, zonaHighlight.flatMap(({ rotasi }) =>
            [Math.cos(rotasi), Math.sin(rotasi)]));
        }
        gl.uniform1f(
          glState.uBrighten,
          Math.min(0.18, Math.max(0.0, uBrighten))
        );
        gl.uniform1f(glState.uFlipX, cermin ? 1.0 : 0.0);

        gl.drawArrays(gl.TRIANGLES, 0, 6);

        // Komposit hasil WebGL ke dalam masker wajah bertepi lembut (source-in)
        maskCtx.save();
        maskCtx.globalCompositeOperation = "source-in";
        maskCtx.drawImage(glCanvas, 0, 0, lebarCanvas, tinggiCanvas);
        maskCtx.restore();

        // Gambar ke canvas utama: karena shader sudah melakukan mix(c0, bilateralCol, uSmoothStrength),
        // kita dapat menempelkannya dengan opasitas tinggi agar pori-pori asli tidak bocor dari video di bawahnya!
        ctxTarget.save();
        ctxTarget.globalAlpha = Math.min(0.98, 0.45 + uSmoothStrength * 0.55);
        ctxTarget.drawImage(maskCanvas, 0, 0);
        ctxTarget.restore();
        webglSedangAktif = true;
        return true;
      } catch {
        // Lanjut ke fallback Canvas 2D bila terjadi kendala tekstur video
      }
    }
  }

  // 3. Fallback Canvas 2D Soft-Focus Pore Veil (ketika WebGL tidak tersedia di headless browser / siluet sintetis)
  const [r, g, b] = uFoundationColor;
  maskCtx.save();
  maskCtx.globalCompositeOperation = "source-in";
  maskCtx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.18 + uFoundationAlpha * 0.65})`;
  maskCtx.fillRect(0, 0, lebarCanvas, tinggiCanvas);
  maskCtx.restore();

  ctxTarget.save();
  ctxTarget.globalAlpha = Math.min(0.88, uSmoothStrength * 0.78);
  ctxTarget.drawImage(maskCanvas, 0, 0);
  ctxTarget.restore();

  return false;
}
