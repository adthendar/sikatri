import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

export const SANDI_INSTRUKTUR_UJI = "Sikatri-E2E-lokal";
export const INSTRUKTUR_UJI = [
  { id: "10820b22-de7d-42af-9d06-2d020a2b53f1", email: "pemilik-e2e@example.test", nama: "Pemilik Kelas Uji" },
  { id: "a2527998-8bf9-4c17-825d-ca4d8edf1d25", email: "pengajar-e2e@example.test", nama: "Pengajar Kelas Uji" },
] as const;
export const NAMA_PESERTA_UJI = "Nama Privat Uji Sikatri";

async function siapkanDatabase() {
  const database = new URL(process.env.DATABASE_URL ?? "");
  if (database.protocol !== "postgresql:" || database.hostname !== "127.0.0.1" ||
      database.pathname !== "/sikatri_test") {
    throw new Error("Gunakan PostgreSQL sementara di 127.0.0.1 dengan nama sikatri_test.");
  }
  const { prisma } = await import("../lib/prisma");
  try {
    if (await prisma.peserta.count() || await prisma.instruktur.count()) {
      throw new Error("Gunakan database uji baru tanpa akun peserta atau instruktur.");
    }

    const soal = (id: string, pertanyaan: string, opsi: string[]) => ({
      id, pertanyaan, opsi, kunciIndex: 0, pembahasan: "Periksa panduan teknik.", kompetensi: "Korektor",
    });
    await prisma.$transaction(async (tx) => {
      await tx.instruktur.createMany({ data: INSTRUKTUR_UJI.map(({ id, ...data }) => ({ authUserId: id, ...data })) });
      const instrumen = [
        { jenis: "PRETEST", judul: "Pretest Uji", soalJson: [
          soal("warna", "Korektor untuk kemerahan?", ["Hijau", "Peach"]),
          soal("zona", "Di mana letak dark circle?", ["Bawah mata", "Tengah dahi"]),
        ] },
        { jenis: "POSTTEST", judul: "Posttest Uji", soalJson: [
          soal("aplikasi", "Bagaimana membaurkan foundation?", ["Tipis merata", "Tebal di satu titik"]),
        ] },
        { jenis: "ANGKET_LITERASI_DIGITAL", judul: "Literasi Uji", soalJson: [
          { id: "literasi", pernyataan: "Saya memahami petunjuk di layar.", dimensi: "Penggunaan" },
        ] },
        { jenis: "ANGKET_EFIKASI_DIRI", judul: "Efikasi Uji", soalJson: [
          { id: "efikasi", pernyataan: "Saya bisa memilih korektor.", dimensi: "Kepercayaan diri" },
        ] },
      ] as const;
      for (const { jenis, judul, soalJson } of instrumen) {
        const data = { judul, soalJson: [...soalJson], aktif: true, url: "" };
        await tx.tautanTes.upsert({ where: { jenis }, create: { jenis, ...data }, update: data });
      }
    });
  } finally {
    await prisma.$disconnect();
  }
}

function json(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

function mulaiAuth() {
  const expiresAt = Math.floor(Date.now() / 1000) + 3600;
  const sesi = INSTRUKTUR_UJI.map(({ id, email }) => {
    const user = { id, email, aud: "authenticated", role: "authenticated", app_metadata: {}, user_metadata: {} };
    const segmen = (isi: object) => Buffer.from(JSON.stringify(isi)).toString("base64url");
    const access_token = [
      segmen({ alg: "HS256", typ: "JWT" }),
      segmen({ sub: id, exp: expiresAt, role: "authenticated" }),
      "Zml4dHVyZQ",
    ].join(".");
    return { access_token, refresh_token: "fixture-" + id, expires_in: 3600, token_type: "bearer", user };
  });

  async function balas(req: IncomingMessage, res: ServerResponse) {
    if (req.url === "/auth/v1/user" && req.method === "GET") {
      const data = sesi.find(({ access_token }) => req.headers.authorization === "Bearer " + access_token);
      return data ? json(res, 200, data.user) : json(res, 401, { msg: "Sesi uji tidak ada." });
    }
    if (req.url?.startsWith("/auth/v1/token") && req.method === "POST") {
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 4096) return json(res, 413, { msg: "Permintaan melebihi batas." });
      }
      const { email, password } = JSON.parse(body);
      const data = sesi.find(({ user }) => user.email === email && password === SANDI_INSTRUKTUR_UJI);
      return data ? json(res, 200, data) : json(res, 401, { msg: "Login uji tidak sesuai." });
    }
    if (req.url?.startsWith("/auth/v1/logout") && req.method === "POST") {
      res.writeHead(204);
      return res.end();
    }
    return json(res, 404, { msg: "Rute uji tidak ada." });
  }

  createServer((req, res) => {
    balas(req, res).catch(() => json(res, 400, { msg: "Permintaan uji tidak valid." }));
  }).listen(55441, "127.0.0.1", () => console.log("Auth uji Sikatri siap di 127.0.0.1:55441"));
}

if (process.argv[1]?.endsWith("e2e-fixture.ts")) {
  const aksi = process.argv[2];
  if (aksi === "auth") mulaiAuth();
  else if (aksi === "seed") siapkanDatabase().catch((error) => { console.error(error); process.exitCode = 1; });
  else {
    console.error("Pilih seed atau auth.");
    process.exitCode = 1;
  }
}
