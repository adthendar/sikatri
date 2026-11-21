export const VERSI_PERSETUJUAN = process.env.SIKATRI_VERSI_PERSETUJUAN?.trim() || "sikatri-2026-11-v1";

export function persetujuanBerlaku(
  bukti: { persetujuanAt?: Date | string | null; persetujuanVersi?: string | null } | null,
) {
  return Boolean(bukti?.persetujuanAt && bukti.persetujuanVersi === VERSI_PERSETUJUAN);
}
