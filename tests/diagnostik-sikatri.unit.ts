import assert from "node:assert/strict";
import { test } from "node:test";
import { perluDinilaiPraktik, statusJadwalAngkatan, tentukanStatusTeori } from "../lib/diagnostik-sikatri";

test("ketuntasan teori memakai nilai final dan batas kompetensi yang berbeda", () => {
  assert.equal(tentukanStatusTeori(null, false), "BELUM_SELESAI");
  assert.equal(tentukanStatusTeori(0, false), "PERLU_PENGUATAN");
  assert.equal(tentukanStatusTeori(74, false), "PERLU_PENGUATAN");
  assert.equal(tentukanStatusTeori(75, false), "TUNTAS");
  assert.equal(tentukanStatusTeori(79, true), "PERLU_PENGUATAN");
  assert.equal(tentukanStatusTeori(80, true), "TUNTAS");
});

test("checklist lengkap menunggu observasi dan skor nol merupakan nilai", () => {
  assert.equal(perluDinilaiPraktik(8, 8, null), true);
  assert.equal(perluDinilaiPraktik(8, 8, 0), false);
  assert.equal(perluDinilaiPraktik(7, 8, null), false);
  assert.equal(perluDinilaiPraktik(0, 0, null), false);
});

test("tanggal angkatan memakai hari di Jember dan tanggal akhir inklusif", () => {
  const waktu = new Date("2027-01-07T20:00:00Z");
  const pagi = new Date("2027-01-08");
  assert.equal(statusJadwalAngkatan(pagi, pagi, waktu), "AKTIF");
  assert.equal(statusJadwalAngkatan(null, new Date("2027-01-07"), waktu), "SELESAI");
  assert.equal(statusJadwalAngkatan(new Date("2027-01-09"), null, waktu), "AKAN_DATANG");
  assert.equal(statusJadwalAngkatan(null, null, waktu), "TANPA_JADWAL");
});
