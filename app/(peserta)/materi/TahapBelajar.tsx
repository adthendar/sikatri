"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { TAHAP_BELAJAR, tahapUntukModul } from "@/lib/tahap-belajar";
import { BeforeAfterStudioCard } from "./BeforeAfterStudioCard";
import { VISUAL_BAB_STUDIO } from "./materiVisuals";

const zonaPerbandingan = [
  { nama: "Pipi", x: 18, y: 49,
    tanya: "Bandingkan rona pipi pada area yang ditandai di kedua foto.",
    petunjuk: "Pada foto sesudah, kemerahan lebih samar dan batas korektor tidak tampak mencolok." },
  { nama: "Rahang", x: 29.5, y: 61,
    tanya: "Periksa peralihan warna di garis rahang pada kedua foto.",
    petunjuk: "Perhatikan bagaimana warna foundation menyatu dari rahang menuju leher." },
  { nama: "Tulang hidung", x: 23.8, y: 39,
    tanya: "Cari titik cahaya pada batang hidung yang ditandai.",
    petunjuk: "Highlight tetap terlihat setelah bedak. Area di sekitarnya tampak lebih tenang." },
];

function BandingkanZona() {
  const [pilihan, setPilihan] = useState(0);
  const [tampilPetunjuk, setTampilPetunjuk] = useState(false);
  const zona = zonaPerbandingan[pilihan];

  return (
    <div className="space-y-3">
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold text-teks">Pilih zona untuk dibandingkan</legend>
        <div className="flex flex-wrap gap-2">
          {zonaPerbandingan.map(({ nama }, index) => (
            <label key={nama} className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-garis px-3 text-sm">
              <input type="radio" name="zona-perbandingan" checked={pilihan === index}
                onChange={() => { setPilihan(index); setTampilPetunjuk(false); }} />
              {nama}
            </label>
          ))}
        </div>
      </fieldset>
      <BeforeAfterStudioCard visual={VISUAL_BAB_STUDIO[3]} compact zona={zona} />
      <p className="text-sm">{zona.tanya}</p>
      <Button variant="secondary" size="sm" onClick={() => setTampilPetunjuk((tampil) => !tampil)}
        aria-expanded={tampilPetunjuk} aria-controls="petunjuk-zona">
        {tampilPetunjuk ? "Sembunyikan petunjuk" : "Lihat petunjuk"}
      </Button>
      <p id="petunjuk-zona" role="status" className="text-sm">
        {tampilPetunjuk ? zona.petunjuk : null}
      </p>
    </div>
  );
}

export function TahapBelajar({ urutan, materiId }: { urutan: number; materiId: string }) {
  const daftar = tahapUntukModul(urutan);
  if (!daftar.length) return null;

  return (
    <section className="space-y-3" aria-labelledby="judul-tahap-belajar">
      <h2 id="judul-tahap-belajar" className="font-judul text-xl font-bold">Panduan tiap tahap</h2>
      {daftar.map((indeks) => {
        const tahap = TAHAP_BELAJAR[indeks];
        const tujuanAr = new URLSearchParams({
          tahap: String(indeks), kembaliMateri: materiId, bagianMateri: "tahap-" + indeks,
        });

        return (
          <section id={"tahap-" + indeks} aria-labelledby={"judul-tahap-" + indeks} key={indeks}
            className="scroll-mt-20 space-y-4 rounded-xl border border-garis bg-permukaan p-4 sm:p-5">
            <h3 id={"judul-tahap-" + indeks} className="font-semibold text-teks">
              Tahap {indeks} · {tahap.judul}
            </h3>
            <p className="text-sm text-teks">{tahap.tujuan}</p>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {[
                ["Zona", tahap.zona],
                ["Teknik", tahap.teknik],
                ["Yang perlu diamati", tahap.amati],
                ["Tugas pada model", tahap.tugas],
              ].map(([label, isi]) => (
                <div key={label}>
                  <dt className="font-semibold text-teks">{label}</dt>
                  <dd className="mt-0.5 text-teks-redup">{isi}</dd>
                </div>
              ))}
            </dl>
            {indeks === 7 && <BandingkanZona />}
            <div className="flex flex-wrap gap-2">
              <Link href={"/ar?" + tujuanAr}
                className="inline-flex min-h-[44px] items-center rounded-lg bg-utama-gelap px-4 text-sm font-semibold text-white">
                Coba Tahap {indeks} di AR
              </Link>
              <Link href={"/praktik#langkah-" + (indeks + 1)}
                className="inline-flex min-h-[44px] items-center rounded-lg border border-garis px-4 text-sm font-semibold text-teks">
                Langkah praktik {indeks + 1}
              </Link>
            </div>
          </section>
        );
      })}
    </section>
  );
}
