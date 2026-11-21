"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { usePesertaId } from "@/components/ui/CakupanPeserta";
import { kunciPenyimpananPeserta } from "@/lib/cakupan-peserta";

const zona = [
  { id: "pipi", label: "Pipi di sisi kiri gambar", x: "35%", y: "51%" },
  { id: "mata", label: "Bawah mata di sisi kanan gambar", x: "61%", y: "42%" },
] as const;
const kasus = [
  {
    tanya: "Di mana kemerahan yang perlu dikoreksi?",
    zona: "pipi",
    warna: "hijau",
    penjelasan: "Totolkan hijau tipis tepat di titik yang merah. Tepuk tepinya agar warna hijau tidak melebar ke kulit sekitar.",
  },
  {
    tanya: "Di mana bayangan gelap di bawah mata?",
    zona: "mata",
    warna: "peach",
    penjelasan: "Gunakan sedikit peach atau oranye pada bagian yang gelap. Baurkan mengikuti cekungan, lalu tepuk foundation agar korektor tetap di tempat.",
  },
] as const;

function Potret({ file, kanan = false, alt }: { file: string; kanan?: boolean; alt: string }) {
  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className={"absolute top-0 h-full w-[200%] " + (kanan ? "right-0" : "left-0")}>
        <Image src={"/materi/" + file} alt={alt} fill unoptimized sizes="640px" className="object-fill" />
      </div>
    </div>
  );
}

export function LatihanKorektor({ materiId }: { materiId: string }) {
  const pesertaId = usePesertaId();
  const kunci = pesertaId ? kunciPenyimpananPeserta(pesertaId, "latihan-korektor:" + materiId) : null;
  const [langkah, setLangkah] = useState(0);
  const [area, setArea] = useState("");
  const [warna, setWarna] = useState("");
  const [hasil, setHasil] = useState<"zona" | "warna" | "benar" | null>(null);
  const [lebar, setLebar] = useState(false);
  const selesai = langkah >= kasus.length;
  const soal = kasus[langkah];

  useEffect(() => {
    if (!kunci) return;
    try {
      if (sessionStorage.getItem(kunci) === "selesai") setLangkah(kasus.length);
    } catch {
      // Latihan tetap dapat dilakukan saat penyimpanan browser dibatasi.
    }
  }, [kunci]);

  function setTahap(berikutnya: number) {
    setLangkah(berikutnya);
    setArea("");
    setWarna("");
    setHasil(null);
    if (kunci) {
      try {
        if (berikutnya >= kasus.length) sessionStorage.setItem(kunci, "selesai");
        else sessionStorage.removeItem(kunci);
      } catch {
        // Penyimpanan hanya dipakai saat peserta kembali dari AR.
      }
    }
  }

  return (
    <section id="latihan-korektor" aria-labelledby="judul-latihan-korektor"
      className="scroll-mt-20 rounded-xl border border-garis bg-permukaan p-4 sm:p-6">
      <h2 id="judul-latihan-korektor" className="font-judul text-xl font-bold">Latihan memilih korektor</h2>
      {!selesai ? (
        <form className="mt-4 grid gap-5 md:grid-cols-2" onSubmit={(event) => {
          event.preventDefault();
          if (soal && area && warna) setHasil(area !== soal.zona ? "zona" : warna !== soal.warna ? "warna" : "benar");
        }}>
          <figure className="w-full max-w-[320px]">
            <div className="relative aspect-[688/768] overflow-hidden rounded-xl bg-latar">
              <Potret file="before-after-bab1-primer.jpg" alt="Wajah model sebelum rias dengan kemerahan pada pipi dan bayangan bawah mata" />
              {zona.map((item) => (
                <button key={item.id} type="button" aria-label={item.label} aria-pressed={area === item.id}
                  onClick={() => { setArea(item.id); setHasil(null); }} disabled={hasil === "benar"}
                  className={"absolute min-h-[44px] min-w-[44px] -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full border-2 border-white shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teks " +
                    (area === item.id ? "bg-utama-gelap" : "bg-teks/65")}
                  style={{ left: item.x, top: item.y }}>
                  <span aria-hidden="true" className="block mx-auto h-2 w-2 rounded-full bg-white" />
                </button>
              ))}
            </div>
            <figcaption className="mt-2 text-sm text-teks-redup">Ketuk salah satu penanda pada foto.</figcaption>
          </figure>
          <div className="space-y-4">
            <p className="text-sm font-medium text-teks-redup">Kasus {langkah + 1} dari {kasus.length}</p>
            <p className="font-semibold">{soal?.tanya}</p>
            {area && <p className="text-sm">Area dipilih: {zona.find((item) => item.id === area)?.label}.</p>}
            <fieldset className="space-y-2" disabled={hasil === "benar"}>
              <legend className="font-medium text-sm">Pilih warna korektor</legend>
              <div className="flex flex-wrap gap-2">
                {[["hijau", "Hijau", "bg-[#99b7a2]"], ["peach", "Peach", "bg-[#eda484]"]].map(([id, label, swatch]) => (
                  <label key={id} className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-garis px-3 text-sm">
                    <input type="radio" name={"warna-korektor-" + langkah} value={id} checked={warna === id}
                      onChange={() => { setWarna(id); setHasil(null); }} />
                    <span className={"h-4 w-4 rounded-full border border-teks/20 " + swatch} aria-hidden="true" />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <p role="status" className="text-sm leading-relaxed text-teks">
              {hasil === "zona" && "Cek kembali area pada foto. Warna korektor mengikuti rona yang kamu amati."}
              {hasil === "warna" && "Area tepat. Hijau meredam kemerahan. Peach atau oranye dipakai pada area gelap."}
              {hasil === "benar" && soal?.penjelasan}
            </p>
            {hasil === "benar" ? (
              <Button type="button" onClick={() => setTahap(langkah + 1)}>
                {langkah + 1 === kasus.length ? "Lihat teknik membaurkan" : "Coba area berikutnya"}
              </Button>
            ) : <Button type="submit" disabled={!area || !warna}>Cek pilihan</Button>}
          </div>
        </form>
      ) : (
        <div className="mt-4 space-y-5">
          <div className="space-y-2">
            <h3 className="font-semibold">Jaga korektor tetap di zonanya</h3>
            <div className="flex flex-wrap gap-2" aria-label="Contoh luas area korektor">
              <Button type="button" size="sm" variant={lebar ? "secondary" : "primary"} aria-pressed={!lebar} onClick={() => setLebar(false)}>Tepat di titik merah</Button>
              <Button type="button" size="sm" variant={lebar ? "primary" : "secondary"} aria-pressed={lebar} onClick={() => setLebar(true)}>Terlalu melebar</Button>
            </div>
            <div className="grid grid-cols-2 gap-3 max-w-lg">
              <figure>
                <div className="relative aspect-[688/768] overflow-hidden rounded-lg">
                  <Potret file="before-after-bab1-primer.jpg" alt="Model sebelum rias pada contoh luas korektor" />
                  <span aria-hidden="true" className={
                    "absolute left-[35%] top-[51%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#9cba9b]/75 " +
                    (lebar ? "h-[18%] w-[28%]" : "h-[4%] w-[5%]")
                  } />
                </div>
                <figcaption className="mt-2 text-xs text-teks-redup">Ilustrasi luas totolan korektor</figcaption>
              </figure>
              <figure>
                <div className="relative aspect-[688/768] overflow-hidden rounded-lg">
                  <Potret file="before-after-bab2-korektor.jpg" kanan alt="Model setelah foundation dengan korektor yang tersamarkan" />
                </div>
                <figcaption className="mt-2 text-xs text-teks-redup">Contoh setelah foundation</figcaption>
              </figure>
            </div>
            <p role="status" className="text-sm leading-relaxed">
              {lebar ? "Hijau yang melebar dapat mengubah warna kulit di luar kemerahan. Angkat sisa produk, lalu baurkan tepinya."
                : "Totolkan tipis, tepuk tepi totolan, lalu ratakan foundation dengan tepukan ringan. Periksa agar sisa warna korektor tidak mencolok."}
            </p>
          </div>
          <Card padding="sm" className="space-y-3 bg-latar">
            <p className="text-sm">Di kamera, amati posisi hijau dan peach pada Tahap 2. Ketuk wajah untuk melihat perubahan setelah foundation di Tahap 3.</p>
            <div className="flex flex-wrap gap-2">
              <Link className="inline-flex min-h-[44px] items-center rounded-lg bg-utama-gelap px-4 text-sm font-semibold text-white"
                href={"/ar?tahap=2&kembaliMateri=" + encodeURIComponent(materiId)}>Coba di wajahku</Link>
              <Link className="inline-flex min-h-[44px] items-center rounded-lg border border-garis px-4 text-sm font-semibold text-teks"
                href="/praktik#langkah-3">Lanjut praktik pada model</Link>
            </div>
            <p className="text-sm text-teks-redup">Pada model, periksa titik yang dikoreksi setelah foundation. Apakah warna hijau atau peach masih terlihat mencolok?</p>
          </Card>
          <Button type="button" variant="ghost" size="sm" onClick={() => setTahap(0)}>Ulangi latihan</Button>
        </div>
      )}
    </section>
  );
}
