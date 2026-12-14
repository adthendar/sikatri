import { NextResponse } from "next/server";
import { JenisTes } from "@prisma/client";
import { bacaKontenMateri } from "@/lib/konten-materi";
import { prisma } from "@/lib/prisma";
import { angkatanPenelitianInstruktur, pesertaPenelitianInstruktur } from "@/lib/akses-instruktur";
import { getInstrukturSession } from "@/lib/instruktur-server";
import type { SoalPilihanGanda } from "@/lib/konten-types";
import { BATAS_TEORI, statusJadwalAngkatan, tentukanStatusTeori } from "@/lib/diagnostik-sikatri";

const KOMPETENSI_STANDAR = [
  "Analisis Kulit & Primer",
  "Color Corrector",
  "Teknik Foundation",
  "Pemetaan Shading",
  "Highlight & Bedak",
] as const;

type KompetensiStandar = (typeof KOMPETENSI_STANDAR)[number];

const REKOMENDASI_KLINIS: Record<KompetensiStandar, string> = {
  "Analisis Kulit & Primer":
    "Ulangi identifikasi 5 kelainan kulit di bawah cahaya netral (Tahap 0) serta demonstrasikan teknik pressing pore-blurring primer seukuran biji kacang hijau di zona T dan bekas jerawat agar tidak pilling (Tahap 1).",
  "Color Corrector":
    "Latih ulang roda warna komplementer: totol hijau tipis tepat di titik jerawat merah, dan bedakan peach (kulit kuning langsat) vs oranye hangat (sawo matang) untuk dark circle, flek, dan smile line agar tidak abu-abu (ashy).",
  "Teknik Foundation":
    "Demonstrasikan ulang gerakan tepuk vertikal (tap/stippling) memakai beauty sponge lembap pada Tahap 3, dan tekankan agar spons tidak diseret sehingga korektor di bawahnya tetap utuh.",
  "Pemetaan Shading":
    "Fokuskan praktik ulang pada peta kontur Tahap 4 di AR Studio: biarkan tengah dahi tetap bersih, buat dua garis tipis sejajar di sisi batang hidung, hentikan shading pipi sejajar tengah pupil, dan baurkan batas rahang hingga mulus.",
  "Highlight & Bedak":
    "Tekankan penempatan highlight hanya pada area bebas tekstur (tengah dahi, garis tipis tulang hidung, segitiga under-eye) serta teknik press-and-roll bedak matte sangat tipis di garis senyum agar tidak creasing.",
};

interface SoalMissStat {
  tes: "PRETEST" | "POSTTEST";
  soal: SoalPilihanGanda;
  jumlahSalah: number;
  jumlahPenjawab: number;
}

export interface KompetensiDiagnostikItem {
  kompetensi: string;
  pretestAkurasi: number | null;
  posttestAkurasi: number | null;
  deltaGain: number | null;
  jumlahPasangan: number;
  jumlahSiswaSalah: number;
  totalSiswaDinilai: number;
  topikLemah: boolean;
  soalPalingSeringSalah: {
    tes: "PRETEST" | "POSTTEST";
    soalId: string;
    pertanyaan: string;
    persenSalah: number;
    jumlahSalah: number;
    jumlahPenjawab: number;
    rekomendasiInstruktur: string;
  } | null;
  rekomendasiPenguatan: string;
}

export interface RincianSalahSiswa {
  tes: "PRETEST" | "POSTTEST";
  soalId: string;
  pertanyaan: string;
  kompetensi: string;
  jawabanSiswa: string;
  kunciJawaban: string;
  pembahasan: string;
}

export interface SiswaDiagnostikItem {
  pesertaId: string;
  angkatanId: string;
  angkatanNama: string;
  kodePeserta: string;
  nama: string;
  namaPanggilan: string | null;
  nilaiPretest: number | null;
  nilaiPosttest: number | null;
  nilaiPraktik: number | null;
  gain: number | null;
  rataKuisMateri: number | null;
  materiSelesai: number;
  totalMateri: number;
  jumlahSesiAR: number;
  jumlahSesiARSelesai: number;
  totalDetikAR: number;
  langkahSelesai: number;
  totalLangkah: number;
  skorLiterasiDigital: number | null;
  skorEfikasiDiri: number | null;
  statusTuntas: "TUNTAS" | "PERLU_PENGUATAN" | "BELUM_SELESAI";
  kelemahanKompetensi: string[];
  skorPerKompetensi: Record<
    string,
    { pretest: number | null; posttest: number | null }
  >;
  rincianSalah: RincianSalahSiswa[];
  tesTanpaVersi: Array<"PRETEST" | "POSTTEST">;
  versiTes: Array<{
    jenis: "PRETEST" | "POSTTEST";
    id: string;
    judul: string;
    dibuatAt: string;
    jumlahButir: number;
  }>;
}

function parseSoalPilihanGanda(raw: unknown): SoalPilihanGanda[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is SoalPilihanGanda => {
    if (!item || typeof item !== "object") return false;
    const obj = item as Record<string, unknown>;
    return (
      typeof obj.id === "string" &&
      typeof obj.pertanyaan === "string" &&
      Array.isArray(obj.opsi) &&
      typeof obj.kunciIndex === "number" &&
      typeof obj.kompetensi === "string"
    );
  });
}

function parseJawabanRecord(raw: unknown): Record<string, number> | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const hasil: Record<string, number> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof val === "number" && Number.isFinite(val)) {
      hasil[key] = val;
    }
  }
  return Object.keys(hasil).length > 0 ? hasil : null;
}

function hitungRataNullable(values: Array<number | null>): number | null {
  const valid = values.filter((v): v is number => v !== null && Number.isFinite(v));
  if (valid.length === 0) return null;
  return Math.round(valid.reduce((acc, v) => acc + v, 0) / valid.length);
}

function getRekomendasiKompetensi(kompetensi: string): string {
  if (kompetensi in REKOMENDASI_KLINIS) {
    return REKOMENDASI_KLINIS[kompetensi as KompetensiStandar];
  }
  return `Tinjau ulang teori dan demonstrasi praktik untuk kompetensi ${kompetensi} di AR Studio.`;
}

function evaluasiButirKompetensi(
  soalList: SoalPilihanGanda[],
  jawaban: Record<string, number> | null
): { akurasi: number | null; salah: number; dijawab: number } {
  if (!jawaban || soalList.length === 0) {
    return { akurasi: null, salah: 0, dijawab: 0 };
  }
  let benar = 0;
  let dijawab = 0;
  for (const soal of soalList) {
    const pilih = jawaban[soal.id];
    if (typeof pilih === "number") {
      dijawab += 1;
      if (pilih === soal.kunciIndex) {
        benar += 1;
      }
    }
  }
  if (dijawab === 0) {
    return { akurasi: null, salah: 0, dijawab: 0 };
  }
  return {
    akurasi: Math.round((benar / dijawab) * 100),
    salah: dijawab - benar,
    dijawab,
  };
}

function kumpulkanRincianSalah(
  tes: "PRETEST" | "POSTTEST",
  soalList: SoalPilihanGanda[],
  jawaban: Record<string, number> | null
): RincianSalahSiswa[] {
  if (!jawaban) return [];
  const rincian: RincianSalahSiswa[] = [];
  for (const soal of soalList) {
    const pilih = jawaban[soal.id];
    if (typeof pilih === "number" && pilih !== soal.kunciIndex) {
      rincian.push({
        tes,
        soalId: soal.id,
        pertanyaan: soal.pertanyaan,
        kompetensi: soal.kompetensi,
        jawabanSiswa: soal.opsi[pilih] ?? `Opsi ${pilih + 1}`,
        kunciJawaban: soal.opsi[soal.kunciIndex] ?? "-",
        pembahasan: soal.pembahasan ?? "",
      });
    }
  }
  return rincian;
}

/**
 * GET /api/instruktur/analitik
 * Menghasilkan analisis diagnostik 5 kompetensi kelas & profil individu peserta.
 */
export async function GET(request: Request) {
  try {
    const session = await getInstrukturSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
    }

    const url = new URL(request.url);
    const angkatanIdFilter = url.searchParams.get("angkatanId")?.trim() || null;

    const [angkatanList, pesertaList, daftarMateri, totalLangkah] =
      await Promise.all([
        prisma.angkatan.findMany({
          where: angkatanPenelitianInstruktur(session.instruktur.id),
          orderBy: { createdAt: "desc" },
          include: {
            _count: { select: { peserta: { where: pesertaPenelitianInstruktur(session.instruktur.id) } } },
          },
        }),
        prisma.peserta.findMany({
          where: {
            ...pesertaPenelitianInstruktur(session.instruktur.id),
            ...(angkatanIdFilter ? { angkatanId: angkatanIdFilter } : {}),
          },
          orderBy: [{ kodePeserta: "asc" }],
          select: {
            id: true,
            angkatanId: true,
            kodePeserta: true,
            namaPanggilan: true,
            lastLoginAt: true,
            angkatan: {
              select: { id: true, nama: true },
            },
            progresMateri: {
              select: {
                materiId: true,
                skorKuis: true,
                selesai: true,
              },
            },
            progresLangkah: {
              select: { langkahId: true },
            },
            penilaianPraktik: {
              take: 1, orderBy: { revisi: "desc" }, select: { nilai: true },
            },
            statusTes: {
              select: {
                jenis: true,
                nilai: true,
                selesaiAt: true,
                jawabanJson: true,
                instrumen: { select: { id: true, jenis: true, judul: true, dibuatAt: true, soalJson: true } },
              },
            },
            sesiAR: {
              select: {
                id: true,
                durasiDetik: true,
                selesaiAt: true,
              },
            },
          },
        }),
        prisma.materi.findMany({ where: { aktif: true }, select: { id: true, kontenJson: true } }),
        prisma.langkahPraktik.count(),
      ]);
    const materiTersedia = new Set(
      daftarMateri.filter(({ kontenJson }) => bacaKontenMateri(kontenJson)).map(({ id }) => id)
    );
    const totalMateri = materiTersedia.size;


    const daftarKompetensi = new Set<string>(KOMPETENSI_STANDAR);
    const preMissMap = new Map<string, SoalMissStat>();
    const postMissMap = new Map<string, SoalMissStat>();

    for (const { statusTes } of pesertaList) {
      for (const status of statusTes) {
        for (const soal of parseSoalPilihanGanda(status.instrumen?.soalJson)) {
          if (soal.kompetensi) daftarKompetensi.add(soal.kompetensi);
        }
      }
    }

    function hitungButir(
      tes: "PRETEST" | "POSTTEST",
      instrumenId: string | undefined,
      soalList: SoalPilihanGanda[],
      jawaban: ReturnType<typeof parseJawabanRecord>
    ) {
      if (!instrumenId || !jawaban) return;
      const statMap = tes === "PRETEST" ? preMissMap : postMissMap;
      for (const soal of soalList) {
        const pilih = jawaban[soal.id];
        if (typeof pilih !== "number") continue;
        const key = JSON.stringify([instrumenId, soal.id]);
        const stat = statMap.get(key) ?? { tes, soal, jumlahSalah: 0, jumlahPenjawab: 0 };
        stat.jumlahPenjawab += 1;
        if (pilih !== soal.kunciIndex) stat.jumlahSalah += 1;
        statMap.set(key, stat);
      }
    }

    const siswaDiagnostik: SiswaDiagnostikItem[] = [];

    for (const peserta of pesertaList) {
      const statusPre = peserta.statusTes.find((t) => t.jenis === JenisTes.PRETEST);
      const statusPost = peserta.statusTes.find((t) => t.jenis === JenisTes.POSTTEST);
      const statusLD = peserta.statusTes.find(
        (t) => t.jenis === JenisTes.ANGKET_LITERASI_DIGITAL
      );
      const statusED = peserta.statusTes.find(
        (t) => t.jenis === JenisTes.ANGKET_EFIKASI_DIRI
      );

      const jawabanPre = parseJawabanRecord(statusPre?.jawabanJson);
      const jawabanPost = parseJawabanRecord(statusPost?.jawabanJson);

      const soalPretest = parseSoalPilihanGanda(statusPre?.instrumen?.soalJson);
      const soalPosttest = parseSoalPilihanGanda(statusPost?.instrumen?.soalJson);
      hitungButir("PRETEST", statusPre?.instrumen?.id, soalPretest, jawabanPre);
      hitungButir("POSTTEST", statusPost?.instrumen?.id, soalPosttest, jawabanPost);

      const tesTanpaVersi: SiswaDiagnostikItem["tesTanpaVersi"] = [];
      const preTercatat = Boolean(statusPre?.selesaiAt || statusPre?.nilai != null);
      const postTercatat = Boolean(statusPost?.selesaiAt || statusPost?.nilai != null);
      if (preTercatat && !statusPre?.instrumen) tesTanpaVersi.push("PRETEST");
      if (postTercatat && !statusPost?.instrumen) tesTanpaVersi.push("POSTTEST");

      const skorPerKompetensi: Record<
        string,
        { pretest: number | null; posttest: number | null }
      > = {};
      const kelemahanKompetensi: string[] = [];

      for (const comp of daftarKompetensi) {
        const preSoalComp = soalPretest.filter((s) => s.kompetensi === comp);
        const postSoalComp = soalPosttest.filter((s) => s.kompetensi === comp);

        const preEval = evaluasiButirKompetensi(preSoalComp, jawabanPre);
        const postEval = evaluasiButirKompetensi(postSoalComp, jawabanPost);

        skorPerKompetensi[comp] = {
          pretest: preEval.akurasi,
          posttest: postEval.akurasi,
        };

        const acuan = postEval.akurasi ?? preEval.akurasi;
        if (acuan !== null && acuan < BATAS_TEORI) {
          kelemahanKompetensi.push(comp);
        }
      }

      const nilaiPretest =
        statusPre?.nilai != null
          ? Math.round(statusPre.nilai)
          : null;
      const nilaiPosttest =
        statusPost?.nilai != null
          ? Math.round(statusPost.nilai)
          : null;
      const gain =
        nilaiPretest !== null && nilaiPosttest !== null
          ? nilaiPosttest - nilaiPretest
          : null;

      const statusTuntas = tentukanStatusTeori(nilaiPosttest, kelemahanKompetensi.length > 0);

      const kuisSkorValid = peserta.progresMateri
        .map((pm) => pm.skorKuis)
        .filter((v): v is number => v !== null && Number.isFinite(v));
      const rataKuisMateri =
        kuisSkorValid.length > 0
          ? Math.round(
              (kuisSkorValid.reduce((acc, v) => acc + v, 0) /
                kuisSkorValid.length) *
                10
            ) / 10
          : null;

      const totalDetikAR = peserta.sesiAR.reduce(
        (acc, s) => acc + (s.durasiDetik ?? 0),
        0
      );

      const rincianSalah = [
        ...kumpulkanRincianSalah("POSTTEST", soalPosttest, jawabanPost),
        ...kumpulkanRincianSalah("PRETEST", soalPretest, jawabanPre),
      ];

      siswaDiagnostik.push({
        pesertaId: peserta.id,
        angkatanId: peserta.angkatanId,
        angkatanNama: peserta.angkatan.nama,
        kodePeserta: peserta.kodePeserta,
        nama: peserta.namaPanggilan || peserta.kodePeserta,
        namaPanggilan: peserta.namaPanggilan,
        nilaiPretest,
        nilaiPosttest,
        nilaiPraktik: peserta.penilaianPraktik[0]?.nilai ?? null,
        gain,
        rataKuisMateri,
        materiSelesai: peserta.progresMateri.filter((pm) => pm.selesai && materiTersedia.has(pm.materiId)).length,
        totalMateri,
        jumlahSesiAR: peserta.sesiAR.length,
        jumlahSesiARSelesai: peserta.sesiAR.filter(({ selesaiAt }) => selesaiAt !== null).length,
        totalDetikAR,
        langkahSelesai: peserta.progresLangkah.length,
        totalLangkah,
        skorLiterasiDigital:
          statusLD?.nilai != null
            ? Math.round(statusLD.nilai)
            : null,
        skorEfikasiDiri:
          statusED?.nilai != null
            ? Math.round(statusED.nilai)
            : null,
        statusTuntas,
        kelemahanKompetensi,
        skorPerKompetensi,
        rincianSalah,
        tesTanpaVersi,
        versiTes: ([
          { jenis: "PRETEST", instrumen: preTercatat ? statusPre?.instrumen : null, jumlahButir: soalPretest.length },
          { jenis: "POSTTEST", instrumen: postTercatat ? statusPost?.instrumen : null, jumlahButir: soalPosttest.length },
        ] as const).flatMap(({ jenis, instrumen, jumlahButir }) => instrumen ? [{
          jenis,
          id: instrumen.id,
          judul: instrumen.jenis === jenis ? instrumen.judul : jenis === "PRETEST" ? "Pretest (Form B)" : "Posttest (Form A)",
          dibuatAt: instrumen.dibuatAt.toISOString(),
          jumlahButir,
        }] : []),
      });
    }

    const kompetensiDiagnostik: KompetensiDiagnostikItem[] = [...daftarKompetensi].map(
      (comp) => {
        const preItems = Array.from(preMissMap.values()).filter(
          (m) => m.soal.kompetensi === comp
        );
        const postItems = Array.from(postMissMap.values()).filter(
          (m) => m.soal.kompetensi === comp
        );

        const prePenjawab = preItems.reduce((acc, i) => acc + i.jumlahPenjawab, 0);
        const preSalah = preItems.reduce((acc, i) => acc + i.jumlahSalah, 0);
        const pretestAkurasi =
          prePenjawab > 0
            ? Math.round(((prePenjawab - preSalah) / prePenjawab) * 100)
            : null;

        const postPenjawab = postItems.reduce(
          (acc, i) => acc + i.jumlahPenjawab,
          0
        );
        const postSalah = postItems.reduce((acc, i) => acc + i.jumlahSalah, 0);
        const posttestAkurasi =
          postPenjawab > 0
            ? Math.round(((postPenjawab - postSalah) / postPenjawab) * 100)
            : null;

        const perubahanBerpasangan = siswaDiagnostik.flatMap(({ skorPerKompetensi }) => {
          const skor = skorPerKompetensi[comp];
          return skor?.pretest != null && skor.posttest != null ? [skor.posttest - skor.pretest] : [];
        });
        const deltaGain = hitungRataNullable(perubahanBerpasangan);

        const tesAcuan = postPenjawab > 0 ? "posttest" : "pretest";
        const skorDinilai = siswaDiagnostik
          .map(({ skorPerKompetensi }) => skorPerKompetensi[comp]?.[tesAcuan])
          .filter((skor): skor is number => skor != null);
        const jumlahSiswaSalah = skorDinilai.filter((skor) => skor < 100).length;

        const topikLemah =
          posttestAkurasi !== null ? posttestAkurasi < BATAS_TEORI : false;

        const kandidatSoalSalah = [...postItems, ...preItems]
          .filter((i) => i.jumlahPenjawab > 0 && i.jumlahSalah > 0)
          .sort((a, b) => {
            if (a.tes !== b.tes) return a.tes === "POSTTEST" ? -1 : 1;
            const rateA = a.jumlahSalah / a.jumlahPenjawab;
            const rateB = b.jumlahSalah / b.jumlahPenjawab;
            return rateB - rateA;
          });

        const topSalah = kandidatSoalSalah[0] ?? null;
        const rekomendasiPenguatan = getRekomendasiKompetensi(comp);

        return {
          kompetensi: comp,
          pretestAkurasi,
          posttestAkurasi,
          deltaGain,
          jumlahPasangan: perubahanBerpasangan.length,
          jumlahSiswaSalah,
          totalSiswaDinilai: skorDinilai.length,
          topikLemah,
          soalPalingSeringSalah: topSalah
            ? {
                tes: topSalah.tes,
                soalId: topSalah.soal.id,
                pertanyaan: topSalah.soal.pertanyaan,
                persenSalah: Math.round(
                  (topSalah.jumlahSalah / topSalah.jumlahPenjawab) * 100
                ),
                jumlahSalah: topSalah.jumlahSalah,
                jumlahPenjawab: topSalah.jumlahPenjawab,
                rekomendasiInstruktur: rekomendasiPenguatan,
              }
            : null,
          rekomendasiPenguatan,
        };
      }
    );

    const kompetensiTerurutLemah = [...kompetensiDiagnostik]
      .filter((k) => k.posttestAkurasi !== null)
      .sort((a, b) => (a.posttestAkurasi ?? 100) - (b.posttestAkurasi ?? 100));

    const ringkasanKelas = {
      totalPeserta: pesertaList.length,
      pesertaAktif: pesertaList.filter((p) => p.lastLoginAt !== null).length,
      pesertaSelesaiPosttest: siswaDiagnostik.filter(
        (s) => s.nilaiPosttest !== null
      ).length,
      pesertaTuntas: siswaDiagnostik.filter((s) => s.statusTuntas === "TUNTAS")
        .length,
      pesertaPerluPenguatan: siswaDiagnostik.filter(
        (s) => s.statusTuntas === "PERLU_PENGUATAN"
      ).length,
      pesertaBelumSelesai: siswaDiagnostik.filter(
        (s) => s.statusTuntas === "BELUM_SELESAI"
      ).length,
      rataPretest: hitungRataNullable(siswaDiagnostik.map((s) => s.nilaiPretest)),
      rataPosttest: hitungRataNullable(
        siswaDiagnostik.map((s) => s.nilaiPosttest)
      ),
      rataGain: hitungRataNullable(siswaDiagnostik.map((s) => s.gain)),
      rataLiterasiDigital: hitungRataNullable(
        siswaDiagnostik.map((s) => s.skorLiterasiDigital)
      ),
      rataEfikasiDiri: hitungRataNullable(
        siswaDiagnostik.map((s) => s.skorEfikasiDiri)
      ),
      totalMateri,
      totalLangkah,
      kompetensiTerlemah: kompetensiTerurutLemah[0]?.kompetensi ?? null,
    };

    return NextResponse.json({
      ringkasanKelas,
      angkatanList: angkatanList.map((a) => ({
        id: a.id,
        nama: a.nama,
        kejuruan: a.kejuruan,
        lokasi: a.lokasi,
        kodeUnit: a.kodeUnit,
        judulUnit: a.judulUnit,
        jumlahPeserta: a._count.peserta,
        statusJadwal: statusJadwalAngkatan(a.tanggalMulai, a.tanggalSelesai),
      })),
      kompetensiDiagnostik,
      siswaDiagnostik,
    });
  } catch (error) {
    console.error("Error GET /api/instruktur/analitik:", error);
    return NextResponse.json(
      { error: "Gagal memproses analitik 5 kompetensi." },
      { status: 500 }
    );
  }
}
