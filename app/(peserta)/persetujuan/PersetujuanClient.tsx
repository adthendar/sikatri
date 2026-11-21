"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { keluarPeserta, kepalaPermintaanPeserta } from "@/lib/cakupan-peserta";

export function PersetujuanClient({ pesertaId, versi, masaSimpan, kontak }: {
  pesertaId: string;
  versi: string;
  masaSimpan: string | null;
  kontak: string | null;
}) {
  const [setuju, setSetuju] = useState(false);
  const [aksi, setAksi] = useState<"setuju" | "keluar" | null>(null);
  const [galat, setGalat] = useState("");

  async function simpan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!setuju || aksi) return;
    setAksi("setuju");
    setGalat("");
    try {
      const res = await fetch("/api/auth/persetujuan", {
        method: "POST",
        headers: kepalaPermintaanPeserta(pesertaId, { "Content-Type": "application/json" }),
        body: JSON.stringify({ setuju, versi }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || "Persetujuan gagal disimpan.");
      }
      window.location.replace("/beranda");
    } catch (error) {
      setGalat(error instanceof Error ? error.message : "Persetujuan gagal disimpan.");
      setAksi(null);
    }
  }

  async function keluar() {
    if (aksi) return;
    setAksi("keluar");
    setGalat("");
    try {
      await keluarPeserta(pesertaId);
      window.location.replace("/masuk");
    } catch (error) {
      setGalat(error instanceof Error ? error.message : "Gagal keluar. Periksa koneksi lalu coba lagi.");
      setAksi(null);
    }
  }

  return (
    <main className="mx-auto max-w-xl space-y-5 px-4 py-8 text-teks">
      <header>
        <h1 className="font-judul text-2xl font-bold">Persetujuan peserta</h1>
        <p className="mt-2 text-sm text-teks-redup">
          Baca informasi ini sebelum memakai Sikatri AR Lab untuk pelatihan rias korektif.
        </p>
      </header>
      <Card padding="md" className="space-y-4 text-sm leading-relaxed">
        <section>
          <h2 className="font-bold">Yang dicatat di Sikatri</h2>
          <p>
            Sistem memakai kode peserta dan mencatat nama jika tersedia pada profil kelas, progres belajar,
            jawaban tes dan angket, serta nilai. Instruktur dapat menambahkan nilai dan catatan praktik.
            Sesi AR mencatat waktu, durasi, jenis latihan, dan jumlah foto.
          </p>
        </section>
        <section>
          <h2 className="font-bold">Siapa yang melihat hasil</h2>
          <p>
            Instruktur yang ditugaskan dapat melihat nama dan hasil di rapor internal kelas.
            Unduhan CSV penelitian memakai kode peserta. CSV tidak memuat nama, catatan praktik, atau foto wajah.
          </p>
        </section>
        <section>
          <h2 className="font-bold">Kamera dan foto</h2>
          <p>
            Video dan pelacakan wajah diproses di perangkat ini. Foto hanya dibuat saat kamu memilih
            Ambil Foto dan disimpan di Galeri pada perangkat. Kamu dapat menghapusnya dari Galeri.
          </p>
        </section>
        <section>
          <h2 className="font-bold">Masa simpan dan permintaan penghapusan</h2>
          <p>{masaSimpan ?? "Tanyakan jadwal penyimpanan data kelas kepada instruktur."}</p>
          {kontak ? (
            <p>Untuk menanyakan atau meminta penghapusan data, hubungi {kontak}.</p>
          ) : (
            <p>Sampaikan pertanyaan atau permintaan penghapusan data kepada instruktur kelas.</p>
          )}
        </section>
      </Card>
      <form onSubmit={simpan} className="space-y-4">
        <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border border-garis bg-permukaan p-4 text-sm">
          <input type="checkbox" checked={setuju} onChange={(e) => setSetuju(e.target.checked)}
            disabled={Boolean(aksi)} className="mt-0.5 h-5 w-5 shrink-0 accent-utama" />
          Saya sudah membaca penjelasan dan setuju melanjutkan pelatihan menggunakan Sikatri AR Lab.
        </label>
        {galat && <p role="alert" className="text-sm text-bahaya">{galat}</p>}
        <Button type="submit" variant="primary" size="lg" fullWidth
          disabled={!setuju || aksi === "keluar"} loading={aksi === "setuju"}>
          Saya Setuju dan Lanjutkan
        </Button>
        <Button type="button" variant="ghost" fullWidth onClick={keluar}
          disabled={aksi === "setuju"} loading={aksi === "keluar"}>
          Keluar
        </Button>
        <p className="text-center text-xs text-teks-redup">Versi penjelasan {versi}</p>
      </form>
    </main>
  );
}
