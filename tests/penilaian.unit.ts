import assert from "node:assert/strict";
import { test } from "node:test";
import { nilaiInstrumen, soalUntukPeserta } from "../lib/penilaian";

const pilihan = [{
  id: "a",
  pertanyaan: "Zona koreksi?",
  kompetensi: "Korektor",
  opsi: ["Pipi", "Dahi"],
  kunciIndex: 0,
  pembahasan: "Koreksi pada pipi",
  internal: "jangan dikirim",
}];
const angket = [{ id: "b", pernyataan: "Saya bisa mencoba", dimensi: "Praktik" }];

test("soal peserta hanya berisi data untuk menjawab", () => {
  assert.deepEqual(soalUntukPeserta("PRETEST", pilihan), [{
    id: "a", pertanyaan: "Zona koreksi?", kompetensi: "Korektor", opsi: ["Pipi", "Dahi"],
  }]);
  assert.deepEqual(soalUntukPeserta("ANGKET_EFIKASI_DIRI", angket), angket);
});

test("penilaian menolak jawaban tidak lengkap dan di luar rentang", () => {
  assert.equal(nilaiInstrumen("PRETEST", pilihan, {}), null);
  assert.equal(nilaiInstrumen("PRETEST", pilihan, { a: 2 }), null);
  assert.equal(nilaiInstrumen("POSTTEST", pilihan, { a: 1, tambahan: 0 }), null);
  assert.equal(nilaiInstrumen("ANGKET_EFIKASI_DIRI", angket, { b: 0 }), null);
  assert.equal(nilaiInstrumen("ANGKET_EFIKASI_DIRI", angket, { b: 2.5 }), null);
});

test("penilaian menghasilkan nilai dan jumlah butir", () => {
  assert.deepEqual(nilaiInstrumen("PRETEST", pilihan, { a: 0 }), {
    nilai: 100, benar: 1, totalSoal: 1,
  });
  assert.deepEqual(nilaiInstrumen("ANGKET_EFIKASI_DIRI", angket, { b: 4 }), {
    nilai: 80, benar: null, totalSoal: 1,
  });
});
