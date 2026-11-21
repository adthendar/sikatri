export const HEADER_PESERTA = "x-sikatri-peserta";

export function kunciPenyimpananPeserta(pesertaId: string, nama: string) {
  return "sal-peserta:" + pesertaId + ":" + nama;
}

export function kepalaPermintaanPeserta(pesertaId: string | null, headers?: HeadersInit) {
  const hasil = new Headers(headers);
  if (pesertaId) hasil.set(HEADER_PESERTA, pesertaId);
  return hasil;
}

export function permintaanSesuaiPeserta(request: Request, pesertaId: string) {
  return request.headers.get(HEADER_PESERTA) === pesertaId;
}

export async function keluarPeserta(pesertaId: string | null) {
  const pesan = "Gagal keluar. Periksa koneksi lalu coba lagi.";
  const response = await fetch("/api/auth/keluar", {
    method: "POST",
    headers: kepalaPermintaanPeserta(pesertaId),
  }).catch(() => null);
  if (!response) throw new Error(pesan);
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.error || pesan);
  }
}

export const RUTE_PESERTA_PRIBADI = [
  "/beranda", "/materi", "/ar", "/galeri", "/praktik", "/tes", "/panduan", "/tentang", "/persetujuan",
];

export function rutePesertaPribadi(pathname: string) {
  if (/^\/materi\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:png|jpe?g|webp|avif)$/i.test(pathname)) return false;
  return RUTE_PESERTA_PRIBADI.some((rute) => pathname === rute || pathname.startsWith(rute + "/"));
}
