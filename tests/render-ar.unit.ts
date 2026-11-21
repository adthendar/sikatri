import assert from "node:assert/strict";
import { test } from "node:test";
import { ambilFotoKomposit, buatStateSmoothingAwal, gambarOverlaySikatri } from "../components/ar/drawOverlay";
import type { IndeksTahapSikatri } from "../components/ar/anchors";

type Rekaman = { warna: string[]; bidang: number[][]; lubangBedak: number[][] };

let rekaman: Rekaman;
function buatKonteks(utama: boolean) {
  const propertiKanvas: Record<PropertyKey, unknown> = {};
  return new Proxy(propertiKanvas, {
    get(target, properti) {
      if (properti === "createRadialGradient") {
        return () => ({ addColorStop: (_stop: number, color: string) => rekaman.warna.push(color) });
      }
      if (properti === "rect" && utama) return (...params: number[]) => rekaman.bidang.push(params);
      if (properti === "ellipse") {
        return (...params: number[]) => {
          if (target.globalCompositeOperation === "destination-out") rekaman.lubangBedak.push(params);
        };
      }
      return target[properti] ?? (() => {});
    },
    set(target, properti, nilai: unknown) {
      if ((properti === "fillStyle" || properti === "strokeStyle") && typeof nilai === "string") {
        rekaman.warna.push(nilai);
      }
      target[properti] = nilai;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

function rekamTahap(tahap: IndeksTahapSikatri, presetBeautyMateri?: "full-beauty") {
  rekaman = { warna: [], bidang: [], lubangBedak: [] };
  const ctx = buatKonteks(true);
  const documentAwal = Object.getOwnPropertyDescriptor(globalThis, "document");
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { createElement: () => ({ width: 0, height: 0, getContext: () => buatKonteks(false) }) },
  });

  const landmarks = Array.from({ length: 478 }, () => ({ x: 0.65, y: 0.5 }));
  landmarks[234].x = 0.44;
  landmarks[454].x = 0.86;
  landmarks[151].y = 0.3;
  landmarks[168].y = 0.42;
  landmarks[5].y = 0.59;
  landmarks[145].x = 0.55;
  landmarks[374].x = 0.75;
  try {
    gambarOverlaySikatri({
      ctx, landmarks, lebarCanvas: 640, tinggiCanvas: 480, gambarSikatri: null,
      smoothing: buatStateSmoothingAwal(), presetBeautyMateri,
      pengaturan: {
        jangkar: "PIPI_KIRI", tahap, ukuranPersen: 28, rotasiDerajat: 0, transparansiPersen: 100,
        geserXPersen: 0, geserYPersen: 0, cermin: false, posisiSplitPersen: 50,
      },
    });
    return rekaman;
  } finally {
    if (documentAwal) Object.defineProperty(globalThis, "document", documentAwal);
    else Reflect.deleteProperty(globalThis, "document");
  }
}

test("wajah kamera menampilkan simulasi kondisi kulit di tahap pengamatan dan primer", () => {
  for (const tahap of [0, 1] as const) {
    const { warna } = rekamTahap(tahap);
    assert.ok(warna.includes("rgba(92, 54, 76, 0.36)"), "Dark circle tidak dirender");
    assert.ok(warna.includes("rgba(108, 64, 52, 0.28)"), "Garis senyum tidak dirender");
    assert.ok(warna.includes("rgba(124, 74, 46, 0.35)"), "Flek tidak dirender");
    assert.ok(warna.includes("rgba(186, 52, 66, 0.48)"), "Jerawat tidak dirender");
  }
});

test("bedak dan sisi sesudah memakai hasil korektif tanpa pewarna bibir", () => {
  assert.ok(rekamTahap(6, "full-beauty").warna.includes("rgba(206, 86, 102, 0.32)"));
  for (const tahap of [6, 7] as const) {
    assert.ok(!rekamTahap(tahap).warna.includes("rgba(206, 86, 102, 0.32)"));
  }
});

test("pembagi 50 persen mengikuti tengah wajah walau bergeser dari tengah kamera", () => {
  const { bidang } = rekamTahap(7);
  assert.deepEqual(bidang.slice(0, 2), [[0, 0, 416, 480], [416, 0, 224, 480]]);
});

test("bedak memberi ruang pada highlight dahi, hidung dan kedua bawah mata", () => {
  assert.equal(rekamTahap(5).lubangBedak.length, 0);
  const { lubangBedak, warna } = rekamTahap(6);
  assert.equal(lubangBedak.length, 4);
  assert.deepEqual(lubangBedak.map(([x]) => Math.round(x)).sort((a, b) => a - b), [352, 416, 416, 480]);
  assert.ok(warna.includes("rgba(255, 249, 232, 0.62)"), "Highlight harus tetap digambar");
  assert.ok(!warna.includes("rgba(255, 249, 234, 0.50)"), "Tulang pipi berada di luar zona highlight");
});

test("foto memotong bingkai object-cover dan mempertahankan orientasi video", () => {
  const documentAwal = Object.getOwnPropertyDescriptor(globalThis, "document");
  const video = { videoWidth: 640, videoHeight: 480, readyState: 4 } as HTMLVideoElement;
  try {
    for (const contoh of [
      { cermin: true, lebar: 240, tinggi: 480, x: 200, y: 0 },
      { cermin: false, lebar: 640, tinggi: 240, x: 0, y: 120 },
    ]) {
      const potongan: number[][] = [];
      const pembalikan: number[][] = [];
      const kanvas: { width: number; height: number }[] = [];
      Object.defineProperty(globalThis, "document", {
        configurable: true,
        value: { createElement() {
          const hasil = {
            width: 0, height: 0,
            getContext: () => ({
              fillRect: () => {},
              save: () => {},
              restore: () => {},
              translate: () => {},
              scale: (...angka: number[]) => pembalikan.push(angka),
              drawImage: (sumber: unknown, ...angka: number[]) => {
                if (sumber !== video) potongan.push(angka);
              },
            }),
            toDataURL: () => "data:image/png;base64,contoh",
          };
          kanvas.push(hasil);
          return hasil;
        } },
      });
      assert.equal(ambilFotoKomposit({
        video, landmarks: null, gambarSikatri: null,
        ukuranPratinjau: { lebar: contoh.lebar, tinggi: contoh.tinggi },
        pengaturan: {
          jangkar: "PIPI_KIRI", ukuranPersen: 28, rotasiDerajat: 0, transparansiPersen: 100,
          geserXPersen: 0, geserYPersen: 0, cermin: contoh.cermin,
        },
      }), "data:image/png;base64,contoh");
      assert.deepEqual(pembalikan, contoh.cermin ? [[-1, 1]] : []);
      assert.deepEqual(potongan, [[contoh.x, contoh.y, contoh.lebar, contoh.tinggi, 0, 0, contoh.lebar, contoh.tinggi]]);
      assert.deepEqual(kanvas.map(({ width, height }) => [width, height]), [[640, 480], [contoh.lebar, contoh.tinggi]]);
    }
  } finally {
    if (documentAwal) Object.defineProperty(globalThis, "document", documentAwal);
    else Reflect.deleteProperty(globalThis, "document");
  }
});
