import { test } from "node:test";
import assert from "node:assert/strict";
import { NextResponse } from "next/server";
import {
  INSTRUKTUR_COOKIE_NAME, clearInstrukturSessionCookie, setInstrukturSessionCookie,
  signPesertaToken, verifyInstrukturToken, verifyPesertaToken,
} from "../lib/session";
import { uploadSikatriImage } from "../lib/storage";
import { GET } from "../app/uploads/[name]/route";

test("cookie instruktur terpisah dari peserta dan dihapus saat keluar", async () => {
  const response = NextResponse.json({});
  await setInstrukturSessionCookie(response, "pengajar");
  const token = response.cookies.get(INSTRUKTUR_COOKIE_NAME)?.value;
  assert.equal(await verifyInstrukturToken(token), "pengajar");
  assert.equal(await verifyInstrukturToken(token + "x"), null);
  assert.equal(await verifyPesertaToken(token), null);
  const peserta = await signPesertaToken({
    pesertaId: "1", kodePeserta: "A", angkatanId: "2", persetujuanAt: null, persetujuanVersi: null,
  });
  assert.equal(await verifyInstrukturToken(peserta), null);
  clearInstrukturSessionCookie(response);
  assert.equal(response.cookies.get(INSTRUKTUR_COOKIE_NAME)?.maxAge, 0);
});

test("tolak gambar palsu, berkas besar dan nama di luar direktori unggahan", async () => {
  const png = { type: "image/png" };
  await assert.rejects(uploadSikatriImage(new File(["html"], "a.png", png)), /Format/);
  await assert.rejects(uploadSikatriImage(new File([new Uint8Array(2097153)], "a.png", png)), /2 MB/);
  const res = await GET(new Request("http://localhost"), { params: Promise.resolve({ name: "../a.png" }) });
  assert.equal(res.status, 404);
});
