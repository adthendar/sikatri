import assert from "node:assert/strict";
import { test } from "node:test";
import { SOAL_PRETEST, SOAL_POSTTEST, ANGKET_LITERASI_DIGITAL, ANGKET_EFIKASI_DIRI } from "../prisma/instrumen";
import { nilaiInstrumen, soalUntukPeserta } from "../lib/penilaian";

for (const [jenis, bank] of [["PRETEST", SOAL_PRETEST], ["POSTTEST", SOAL_POSTTEST]] as const) {
  test(jenis + " memenuhi kisi-kisi dan skor proposal", () => {
    assert.equal(bank.length, 20);
    assert.equal(new Set(bank.map(s => s.id)).size, 20);
    for (const soal of bank) {
      assert.equal(soal.opsi.length, 4);
      assert.equal(new Set(soal.opsi).size, 4);
    }
    for (const kunci of [0, 1, 2, 3]) {
      assert.equal(bank.filter(s => s.kunciIndex === kunci).length, 5);
    }
    for (const nama of ["Analisis Kulit & Primer", "Color Corrector", "Teknik Foundation", "Pemetaan Shading", "Highlight & Bedak"]) {
      assert.equal(bank.filter(s => s.kompetensi === nama).length, 4);
    }
    for (const benar of [0, 15, 20]) {
      const jawaban = Object.fromEntries(bank.map((s, i) =>
        [s.id, i < benar ? s.kunciIndex : (s.kunciIndex + 1) % 4]));
      assert.equal(nilaiInstrumen(jenis, bank, jawaban)?.nilai, benar * 5);
    }
    assert.ok(soalUntukPeserta(jenis, bank)?.every(s => !("kunciIndex" in s)));
  });
}

for (const [awalan, angket] of [["ld", ANGKET_LITERASI_DIGITAL], ["ed", ANGKET_EFIKASI_DIRI]] as const) {
  test("Angket awal " + awalan, () => {
    assert.equal(angket.length, 6);
    angket.forEach((butir, i) => {
      assert.equal(butir.id, awalan + "-" + (i + 1));
      assert.doesNotMatch(butir.pernyataan, /AR Studio|Studio AR|Split-Screen|Galeri|modul Sikatri|Sikatri AR Lab/i);
    });
  });
}
