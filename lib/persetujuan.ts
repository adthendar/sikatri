const versiKonfigurasi = process.env.SIKATRI_VERSI_PERSETUJUAN?.trim();
export const VERSI_PERSETUJUAN =
  !versiKonfigurasi || versiKonfigurasi === "sikatri-2026-11-v1"
    ? "sikatri-2026-12-v2"
    : versiKonfigurasi;


export function persetujuanBerlaku(
  bukti: { persetujuanAt?: Date | string | null; persetujuanVersi?: string | null } | null,
) {
  return Boolean(bukti?.persetujuanAt && bukti.persetujuanVersi === VERSI_PERSETUJUAN);
}
