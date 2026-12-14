import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { SOAL_PRETEST, SOAL_POSTTEST } from "../prisma/instrumen";
import { VERSI_PERSETUJUAN } from "../lib/persetujuan";

test("form ganjil dan genap konsisten dari pendaftaran sampai CSV", async () => {
  const base = new URL(process.env.SIKATRI_TEST_BASE_URL!);
  assert.equal(base.hostname, "127.0.0.1");
  assert.equal(new URL(process.env.DATABASE_URL!).pathname, "/sikatri_test");

  async function post(path: string, data: object, headers: Record<string, string> = {}, expected = 200) {
    const response = await fetch(new URL(path, base), {
      method: "POST", headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    assert.equal(response.status, expected, await response.clone().text());
    return response;
  }

  function cookie(response: Response, name: string) {
    const value = response.headers.getSetCookie().find(item => item.startsWith(name + "="));
    assert.ok(value);
    return value.split(";")[0];
  }

  const admin = await post("/api/auth/masuk", {
    identifier: "instruktur@sikatri.id", secret: process.env.SEED_INSTRUKTUR_PASSWORD,
  });
  const owner = { Cookie: cookie(admin, "sal_instruktur") };
  const kelas = await post("/api/instruktur/peserta", {
    action: "buat_angkatan", nama: "Form uji", jumlahPeserta: 1, prefixKode: randomUUID().slice(0, 8),
  }, owner, 201);
  const { angkatan, pesertaBaru } = await kelas.json();
  const tambahan = await post("/api/instruktur/peserta", {
    action: "tambah_peserta", angkatanId: angkatan.id, jumlahPeserta: 1,
  }, owner, 201);
  const akun = [...pesertaBaru, ...(await tambahan.json()).pesertaBaru];
  for (const [i, akses] of akun.entries()) {
    const login = await post("/api/auth/masuk", akses);
    const { peserta } = await login.json();
    const headers = { Cookie: cookie(login, "sal_sesi"), "x-sikatri-peserta": peserta.id };
    const setuju = await post("/api/auth/persetujuan", { setuju: true, versi: VERSI_PERSETUJUAN }, headers);
    headers.Cookie = cookie(setuju, "sal_sesi");
    const { tautanTes, angkatan: profil } = await (await fetch(new URL("/api/konten", base), { headers })).json();
    assert.equal(profil.judulUnit, "Merias Wajah Sikatri");
    assert.doesNotMatch(JSON.stringify(tautanTes), /kunciIndex|pembahasan/);
    for (const [urutan, jenis] of ["PRETEST", "POSTTEST"].entries()) {
      const form = i === urutan ? "A" : "B";
      const bank = form === "A" ? SOAL_PRETEST : SOAL_POSTTEST;
      const tes = tautanTes.find((t: { jenis: string }) => t.jenis === jenis);
      assert.equal(tes.form, form);
      assert.deepEqual(tes.soalJson.map((s: { id: string }) => s.id), bank.map(s => s.id));
      const buka = await post("/api/progres/tes", { jenis }, headers);
      assert.equal((await buka.json()).status.form, form);
      const jawaban = Object.fromEntries(bank.map((s, n) =>
        [s.id, n < 15 ? s.kunciIndex : (s.kunciIndex + 1) % 4]));
      const hasil = await post("/api/progres/tes", { jenis, jawaban, instrumenId: tes.id }, headers);
      const { status } = await hasil.json();
      assert.equal(status.nilai, 75);
      assert.equal(status.form, form);
      assert.equal(status.instrumenId, tes.id);
    }
  }
  const csv = await fetch(new URL("/instruktur/ekspor?angkatanId=" + angkatan.id, base), { headers: owner });
  const [kolom, ...baris] = (await csv.text()).trim().split(/\r?\n/).map(row => row.split(","));
  assert.deepEqual(baris.map(row => [row[kolom.indexOf("form_pretest")], row[kolom.indexOf("form_posttest")]]),
    [["A", "B"], ["B", "A"]]);
});
