import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { isUuid, jsonError } from "@/lib/http";
import { getOwnedSesi } from "@/lib/presensi";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/presensi/sesi/[id]/rekap (DOSEN)
 * Daftar mahasiswa yang sudah scan beserta status kehadirannya.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireRole(request, ["DOSEN", "DOSEN_WALI"]);

  if (auth.response) return auth.response;

  const { id } = await params;

  if (!isUuid(id)) {
    return jsonError("ID sesi presensi tidak valid.", 400);
  }

  const owned = await getOwnedSesi(id, auth.user.userId);

  if ("error" in owned) return owned.error;

  const [sesi, logPresensi] = await Promise.all([
    prisma.sesiPresensi.findUnique({
      where: { id },
      select: {
        id: true,
        jadwalId: true,
        isActive: true,
        expiresAt: true,
        radiusMeter: true,
        createdAt: true,
        jadwal: {
          select: {
            id: true,
            hari: true,
            jamMulai: true,
            jamSelesai: true,
            ruangan: true,
            mataKuliah: {
              select: { id: true, kodeMk: true, namaMk: true },
            },
            kelas: {
              select: { id: true, namaKelas: true, angkatan: true },
            },
          },
        },
      },
    }),
    prisma.logPresensi.findMany({
      where: { sesiId: id },
      orderBy: { waktuScan: "asc" },
      select: {
        id: true,
        mahasiswaId: true,
        deviceId: true,
        latMhs: true,
        lngMhs: true,
        waktuScan: true,
        status: true,
        mahasiswa: {
          select: {
            id: true,
            username: true,
            nama: true,
            kelas: {
              select: { id: true, namaKelas: true, angkatan: true },
            },
          },
        },
      },
    }),
  ]);

  return NextResponse.json({
    sesi,
    jumlahHadir: logPresensi.length,
    logPresensi,
  });
}
