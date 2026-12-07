import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/presensi/riwayat (MAHASISWA)
 * Riwayat presensi milik mahasiswa yang login.
 */
export async function GET(request: Request) {
  const auth = await requireRole(request, ["MAHASISWA"]);

  if (auth.response) return auth.response;

  const riwayat = await prisma.logPresensi.findMany({
    where: { mahasiswaId: auth.user.userId },
    orderBy: { waktuScan: "desc" },
    select: {
      id: true,
      sesiId: true,
      deviceId: true,
      latMhs: true,
      lngMhs: true,
      waktuScan: true,
      status: true,
      sesi: {
        select: {
          id: true,
          jadwalId: true,
          jadwal: {
            select: {
              id: true,
              hari: true,
              jamMulai: true,
              jamSelesai: true,
              ruangan: true,
              mataKuliah: {
                select: {
                  id: true,
                  kodeMk: true,
                  namaMk: true,
                  sks: true,
                },
              },
              kelas: {
                select: { id: true, namaKelas: true, angkatan: true },
              },
              dosen: {
                select: { id: true, nama: true },
              },
            },
          },
        },
      },
    },
  });

  return NextResponse.json({ riwayat });
}
