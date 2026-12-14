import { KEY_ANTRIAN_AR_UTAMA, sinkronkanSemuaAntrianOffline } from "../lib/antrian-log";
import assert from "node:assert/strict";
import { test } from "node:test";
import { HEADER_PESERTA, kunciPenyimpananPeserta, permintaanSesuaiPeserta, rutePesertaPribadi } from "../lib/cakupan-peserta";
import { bacaProgresLokal, bacaTesMenungguSinkron, EVENT_TES_TERSINKRON, type DetailTesTersinkron, gabungProgresLokal, kirimAtauAntreProgres, simpanProgresLokal, sinkronkanAntrianProgres, tandaiTesLokal } from "../lib/progres-lokal";

test("antrean dan progres peserta tetap terpisah ketika akun perangkat berganti", async (t) => {
  const localStorage = new Map<string, string>();
  const browser = { onLine: false };
  const kabar: DetailTesTersinkron[] = [];
  const propertiWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const propertiNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "window", {
    configurable: true, value: {
      localStorage: {
        getItem: (key: string) => localStorage.get(key) ?? null,
        setItem: (key: string, value: string) => localStorage.set(key, value),
      },
      dispatchEvent(event: CustomEvent<DetailTesTersinkron>) {
        assert.equal(event.type, EVENT_TES_TERSINKRON);
        kabar.push(event.detail);
      },
    },
  });
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: browser });

  try {
    localStorage.set("sal_antrian_progres", JSON.stringify([{ id: "lama", url: "/api/progres/tes" }]));
    tandaiTesLokal("peserta-a", "PRETEST");
    assert.deepEqual(bacaProgresLokal("peserta-b").tesJenis, []);
    await kirimAtauAntreProgres("peserta-a", "/api/progres/tes", { jenis: "PRETEST", selesai: true });
    assert.deepEqual(bacaTesMenungguSinkron("peserta-a"), ["PRETEST"]);
    assert.deepEqual(bacaTesMenungguSinkron("peserta-b"), []);

    let terkunci = false;
    let sesiAktif = "peserta-b";
    const fetchMock = t.mock.method(globalThis, "fetch", async (url: string, init?: RequestInit) => {
      const request = new Request("https://sikatri.test" + url, init);
      assert.equal(request.headers.get(HEADER_PESERTA), "peserta-a");
      if (terkunci && url === "/api/progres/materi" && request.method === "GET") {
        return new Response(null, { status: 403 });
      }
      return new Response(null, { status: permintaanSesuaiPeserta(request, sesiAktif) ? 204 : 409 });
    });
    browser.onLine = true;
    assert.equal(await sinkronkanAntrianProgres("peserta-b"), 0);
    assert.equal(fetchMock.mock.callCount(), 0);
    assert.equal(await sinkronkanAntrianProgres("peserta-a"), 0);
    assert.deepEqual(kabar, []);

    sesiAktif = "peserta-a";
    assert.equal(await sinkronkanAntrianProgres("peserta-a"), 1);
    assert.equal(await sinkronkanAntrianProgres("peserta-a"), 0);
    assert.equal(fetchMock.mock.callCount(), 2);
    assert.deepEqual(kabar, [{ pesertaId: "peserta-a", jenis: ["PRETEST"] }]);
    assert.deepEqual(bacaTesMenungguSinkron("peserta-a"), []);
    assert.equal(localStorage.get(kunciPenyimpananPeserta("peserta-a", "sal_antrian_progres")), "[]");
    assert.ok(localStorage.has("sal_antrian_progres"));
    browser.onLine = false;
    const progresLama = { materiIds: ["materi-lama"], langkahIds: ["langkah-lama"], tesJenis: ["PRETEST"], sudahCobaAr: true };
    simpanProgresLokal("peserta-a", progresLama);
    await kirimAtauAntreProgres("peserta-a", "/api/progres/materi", { materiId: "materi-baru" });
    await kirimAtauAntreProgres("peserta-a", "/api/progres/langkah", { langkahId: "langkah-server", selesai: false });
    await kirimAtauAntreProgres("peserta-a", "/api/progres/langkah", { langkahId: "langkah-baru", selesai: true });
    await kirimAtauAntreProgres("peserta-a", "/api/progres/tes", { jenis: "POSTTEST" });

    const dariServer = { materiIds: [], langkahIds: ["langkah-server"], tesJenis: [], sudahCobaAr: false };
    assert.deepEqual(gabungProgresLokal("peserta-a", dariServer), {
      materiIds: ["materi-baru"], langkahIds: ["langkah-baru"], tesJenis: ["POSTTEST"], sudahCobaAr: false,
    });
    assert.deepEqual(gabungProgresLokal("peserta-b", dariServer), dariServer);
    assert.deepEqual(gabungProgresLokal("peserta-a", { tesJenis: [] }).langkahIds, ["langkah-baru"]);

    const keyAR = kunciPenyimpananPeserta("peserta-a", KEY_ANTRIAN_AR_UTAMA);
    localStorage.set(keyAR, JSON.stringify([{ durasiDetik: 20 }]));
    browser.onLine = true;
    terkunci = true;
    assert.equal(await sinkronkanSemuaAntrianOffline("peserta-a"), 1);
    assert.deepEqual(fetchMock.mock.calls.slice(2).map(({ arguments: [url] }) => url),
      ["/api/progres/materi", "/api/progres/tes"]);
    assert.equal(localStorage.get(keyAR), JSON.stringify([{ durasiDetik: 20 }]));
    assert.deepEqual(gabungProgresLokal("peserta-a", dariServer).materiIds, ["materi-baru"]);
  } finally {
    if (propertiWindow) Object.defineProperty(globalThis, "window", propertiWindow);
    else Reflect.deleteProperty(globalThis, "window");
    if (propertiNavigator) Object.defineProperty(globalThis, "navigator", propertiNavigator);
    else Reflect.deleteProperty(globalThis, "navigator");
  }
});

test("gambar materi publik tetap dapat ditampilkan di pratinjau instruktur", () => {
  assert.equal(rutePesertaPribadi("/materi/before-after-bab1-primer.jpg"), false);
  assert.equal(rutePesertaPribadi("/materi/uji-modul"), true);
});
