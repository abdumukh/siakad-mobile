import { jadwalInclude } from "./db-select";
import { jsonError } from "./http";
import { prisma } from "./prisma";

/** Token QR berlaku 25 detik. */
export const SESI_DURATION_MS = 25_000;

/** Radius default (meter) untuk validasi lokasi mahasiswa. */
export const DEFAULT_RADIUS_METER = 30;

export const sesiInclude = {
  jadwal: { include: jadwalInclude },
} as const;

export function sesiExpiry(): Date {
  return new Date(Date.now() + SESI_DURATION_MS);
}

/**
 * Mengambil sesi presensi sekaligus memastikan jadwalnya milik dosen
 * yang sedang login.
 */
export async function getOwnedSesi(sesiId: string, dosenId: string) {
  const sesi = await prisma.sesiPresensi.findUnique({
    where: { id: sesiId },
    select: {
      id: true,
      jadwalId: true,
      isActive: true,
      expiresAt: true,
      radiusMeter: true,
      jadwal: { select: { dosenId: true } },
    },
  });

  if (!sesi) {
    return { error: jsonError("Sesi presensi tidak ditemukan.", 404) };
  }

  if (sesi.jadwal.dosenId !== dosenId) {
    return { error: jsonError("Sesi presensi ini bukan milik Anda.", 403) };
  }

  return { sesi };
}
