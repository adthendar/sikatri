import assert from "node:assert/strict";
import { test } from "node:test";
import { pindaiKelainanKulitWajah } from "../components/ar/skinScanner";

test("auto-scan tanpa bukti piksel tidak menghasilkan titik", () => {
  const video = { readyState: 2, videoWidth: 640, videoHeight: 480 } as HTMLVideoElement;
  const landmarks = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
  const pindai = (alasan: string, opsi = { video, landmarks }) => {
    const hasil = pindaiKelainanKulitWajah({ ...opsi, cermin: false });
    assert.deepEqual(hasil.titik, []);
    assert.equal(hasil.alasan, alasan);
  };
  pindai("VIDEO_BELUM_SIAP", { video: { readyState: 0 } as HTMLVideoElement, landmarks });
  pindai("LANDMARK_KURANG", { video, landmarks: [] });
  pindai("KANVAS_GAGAL");

  let warna = 150;
  let gagal = false;
  let nomor = 0;
  const createElement = () => {
    const masker = nomor++ === 1;
    const ctx = new Proxy({
      getImageData() {
        if (gagal) throw new Error("Kanvas tidak dapat dibaca");
        return { data: new Uint8ClampedArray(160 * 120 * 4).fill(masker ? 255 : warna) };
      },
    }, { get: (target, key) => Reflect.get(target, key) ?? (() => {}) });
    return { getContext: () => ctx };
  };
  Object.defineProperty(globalThis, "document", { configurable: true, value: { createElement } });
  try {
    pindai("VARIASI_RENDAH");
    warna = 0;
    pindai("PIKSEL_KULIT_KURANG");
    gagal = true;
    pindai("KANVAS_GAGAL");
  } finally {
    Reflect.deleteProperty(globalThis, "document");
  }
});
