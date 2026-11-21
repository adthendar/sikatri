"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  KeyRound,
  UserCheck,
  Eye,
  EyeOff,
  AlertCircle,
  Lock,
} from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function MasukTerpaduPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [tampilSandi, setTampilSandi] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [terkunci, setTerkunci] = useState(false);

  const isModeInstruktur = identifier.includes("@");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setTerkunci(false);

    const idTrim = identifier.trim();
    const secretTrim = password.trim();

    if (!idTrim || !secretTrim) {
      setErrorMsg(
        "Masukkan kode peserta atau email instruktur beserta kode akses atau kata sandi."
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/masuk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: idTrim,
          secret: secretTrim,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        role?: "INSTRUKTUR" | "PESERTA";
        redirectTo?: string;
        butuhPersetujuan?: boolean;
        error?: string;
        message?: string;
      };

      if (!res.ok) {
        if (res.status === 429) {
          setTerkunci(true);
        }
        setErrorMsg(
          data.error ||
            data.message ||
            "Kredensial tidak sesuai. Periksa kembali kode peserta, email, atau kata sandi."
        );
        return;
      }

      if (data.redirectTo) {
        router.push(data.redirectTo);
      } else if (data.role === "INSTRUKTUR") {
        router.push("/instruktur");
      } else if (data.butuhPersetujuan) {
        router.push("/persetujuan");
      } else {
        router.push("/beranda");
      }
      router.refresh();
    } catch {
      setErrorMsg(
        "Tidak dapat terhubung ke server. Periksa koneksi internet lalu coba lagi."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-dvh bg-latar flex items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Panel Identitas Lembaga (Desktop) */}
        <section
          aria-label="Tentang Sikatri AR Lab"
          className="hidden lg:flex lg:col-span-6 flex-col justify-between space-y-8 pr-4"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-utama font-judul text-lg font-bold text-white"
              >
                S
              </span>
              <div className="text-xs leading-tight text-teks-redup">
                <p className="font-semibold text-teks">UPT BLK Jember</p>
                <p>Kejuruan Tata Kecantikan · Unit S.96KEC01.032.2</p>
              </div>
            </div>

            <h1 className="font-judul text-4xl font-bold leading-tight text-teks">
              Sikatri <span className="text-utama">AR Lab</span>
            </h1>

            <p className="text-sm leading-relaxed text-teks-redup max-w-md">
              Media pembelajaran dan simulasi AR Rias Wajah Sikatri (korektif 8
              tahap) untuk pelatihan Tata Kecantikan. Memuat modul materi,
              simulasi kamera lokal, panduan praktik, dan evaluasi kelas.
            </p>
          </div>

          <dl className="divide-y divide-garis border-y border-garis text-sm">
            <div className="py-3.5 flex items-baseline justify-between gap-4">
              <dt className="font-semibold text-teks">Simulasi AR 8 Tahap</dt>
              <dd className="text-xs text-teks-redup text-right">
                Primer, korektor, foundation, shading, highlight, bedak
              </dd>
            </div>
            <div className="py-3.5 flex items-baseline justify-between gap-4">
              <dt className="font-semibold text-teks">Privasi Kamera Lokal</dt>
              <dd className="text-xs text-teks-redup text-right">
                Diproses di perangkat, foto tidak dikirim ke server
              </dd>
            </div>
            <div className="py-3.5 flex items-baseline justify-between gap-4">
              <dt className="font-semibold text-teks">Evaluasi Terpadu</dt>
              <dd className="text-xs text-teks-redup text-right">
                Pretest, kuis modul, praktik, posttest, dan rapor instruktur
              </dd>
            </div>
          </dl>
        </section>

        {/* Form Masuk Terpadu (Peserta & Instruktur) */}
        <section className="lg:col-span-6 w-full max-w-md mx-auto">
          {/* Header Mobile */}
          <div className="mb-6 lg:hidden space-y-2">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-utama font-judul text-base font-bold text-white"
              >
                S
              </span>
              <span className="text-xs font-medium text-teks-redup">
                UPT BLK Jember · Tata Kecantikan
              </span>
            </div>
            <h1 className="font-judul text-3xl font-bold text-teks">
              Sikatri <span className="text-utama">AR Lab</span>
            </h1>
            <p className="text-sm text-teks-redup">
              Media pembelajaran dan simulasi AR Rias Wajah Sikatri.
            </p>
          </div>

          <div className="rounded-xl border border-garis bg-permukaan p-6 sm:p-7">
            <div className="flex items-start justify-between gap-3 border-b border-garis pb-4">
              <div>
                <h2 className="font-judul text-2xl font-bold text-teks">
                  Masuk
                </h2>
                <p className="mt-1 text-sm text-teks-redup">
                  Gunakan kode peserta atau akun email instruktur.
                </p>
              </div>
              <span
                className={[
                  "shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold",
                  isModeInstruktur
                    ? "bg-peringatan-muda text-[#7A552C]"
                    : "bg-utama-muda text-utama",
                ].join(" ")}
              >
                {isModeInstruktur ? "Instruktur" : "Peserta"}
              </span>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className={[
                  "mt-4 flex items-start gap-2.5 rounded-lg p-3.5 text-sm",
                  terkunci
                    ? "bg-peringatan-muda text-peringatan border border-peringatan/30"
                    : "bg-bahaya/10 text-bahaya border border-bahaya/25",
                ].join(" ")}
              >
                {terkunci ? (
                  <Lock
                    className="h-5 w-5 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertCircle
                    className="h-5 w-5 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                )}
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="identifier"
                  className="block text-sm font-semibold text-teks mb-1.5"
                >
                  Kode Peserta atau Email Instruktur
                </label>
                <div className="relative">
                  <UserCheck
                    className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-teks-redup"
                    aria-hidden="true"
                  />
                  <input
                    id="identifier"
                    name="identifier"
                    type="text"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    enterKeyHint="next"
                    required
                    placeholder="Contoh: JBR-TK-01 atau instruktur@sikatri.id"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    disabled={loading}
                    className="min-h-[48px] w-full rounded-lg border border-garis bg-permukaan pl-11 pr-4 text-base font-medium text-teks placeholder:text-teks-redup/60 focus:border-utama focus:outline-none focus:ring-2 focus:ring-utama/20"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="current-password"
                  className="block text-sm font-semibold text-teks mb-1.5"
                >
                  Kode Akses atau Kata Sandi
                </label>
                <div className="relative">
                  <KeyRound
                    className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-teks-redup"
                    aria-hidden="true"
                  />
                  <input
                    id="current-password"
                    name="password"
                    type={tampilSandi ? "text" : "password"}
                    autoComplete="current-password"
                    spellCheck={false}
                    enterKeyHint="done"
                    required
                    placeholder="Masukkan kode akses atau kata sandi"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                    className="min-h-[48px] w-full rounded-lg border border-garis bg-permukaan pl-11 pr-12 text-base font-medium text-teks placeholder:text-teks-redup/60 focus:border-utama focus:outline-none focus:ring-2 focus:ring-utama/20"
                  />
                  <button
                    type="button"
                    onClick={() => setTampilSandi((prev) => !prev)}
                    aria-label={
                      tampilSandi
                        ? "Sembunyikan kata sandi"
                        : "Tampilkan kata sandi"
                    }
                    className="absolute right-1 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-lg text-teks-redup hover:bg-utama-muda/50 cursor-pointer"
                  >
                    {tampilSandi ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                loading={loading}
                className="mt-2"
              >
                {isModeInstruktur ? "Masuk Dashboard Instruktur" : "Masuk"}
              </Button>
            </form>
          </div>

          <p className="mt-4 text-center text-xs text-teks-redup">
            Hubungi instruktur jika lupa kode akses.
          </p>
        </section>
      </div>
    </main>
  );
}
