import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { haversineDistance, isValidCoordinate } from "@/lib/geo";
import {
  jsonError,
  numberField,
  prismaErrorCode,
  readJsonObject,
  stringField,
} from "@/lib/http";
import { prisma } from "@/lib/prisma";

/**
 * POST /api/presensi/scan (MAHASISWA)
 * Validasi berurutan: token QR -> radius GPS -> device -> kelas -> duplikat.
 */
export async function POST(request: Request) {
  const auth = await requireRole(request, ["MAHASISWA"]);

  if (auth.response) return auth.response;

  const body = await readJsonObject(request);

  if (!body) {
    return jsonError("Body request harus berupa JSON object.", 400);
  }

  const tokenDinamis = stringField(body, "tokenDinamis");
  const deviceId = stringField(body, "deviceId");
  const latMhs = numberField(body, "latMhs");
  const lngMhs = numberField(body, "lngMhs");

  if (!tokenDinamis || !deviceId || latMhs === null || lngMhs === null) {
    return jsonError(
      "tokenDinamis, deviceId, latMhs, dan lngMhs wajib diisi.",
      400,
    );
  }

  if (!isValidCoordinate(latMhs, lngMhs)) {
    return jsonError("Koordinat mahasiswa tidak valid.", 400);
  }

  // (a) Token harus milik sesi aktif dan belum kedaluwarsa.
  const sesi = await prisma.sesiPresensi.findFirst({
    where: {
      tokenDinamis,
      isActive: true,
      expiresAt: { gt: new Date() },
    },
    select: {
      id: true,
      radiusMeter: true,
      latKampus: true,
      lngKampus: true,
      jadwalId: true,
      jadwal: {
        select: {
          id: true,
          kelasId: true,
          hari: true,
          jamMulai: true,
          jamSelesai: true,
          mataKuliah: { select: { kodeMk: true, namaMk: true } },
        },
      },
    },
  });

  if (!sesi) {
    return jsonError("QR Code tidak valid atau sudah kedaluwarsa.", 400);
  }

  // (b) Jarak GPS harus di dalam radius kampus/ruang kelas.
  const jarak = haversineDistance(
    latMhs,
    lngMhs,
    sesi.latKampus,
    sesi.lngKampus,
  );

  if (jarak > sesi.radiusMeter) {
    return jsonError("Anda berada di luar radius ruang kelas.", 403);
  }

  // (c) Perangkat harus terikat pada akun mahasiswa.
  const user = await prisma.user.findUnique({
    where: { id: auth.user.userId },
    select: { id: true, kelasId: true, registeredDeviceId: true },
  });

  if (!user) {
    return jsonError("Akun tidak ditemukan.", 401);
  }

  if (!user.registeredDeviceId || user.registeredDeviceId !== deviceId) {
    return jsonError("Perangkat tidak sesuai dengan akun terdaftar.", 403);
  }

  // (d) Mahasiswa harus terdaftar pada kelas jadwal tersebut.
  if (!user.kelasId || user.kelasId !== sesi.jadwal.kelasId) {
    return jsonError(
      "Anda tidak terdaftar pada kelas jadwal ini.",
      403,
    );
  }

  // (e) Satu mahasiswa hanya boleh presensi sekali per sesi.
  const existing = await prisma.logPresensi.findUnique({
    where: {
      sesiId_mahasiswaId: {
        sesiId: sesi.id,
        mahasiswaId: user.id,
      },
    },
    select: { id: true },
  });

  if (existing) {
    return jsonError(
      "Anda sudah melakukan presensi pada sesi ini.",
      409,
    );
  }

  try {
    const logPresensi = await prisma.logPresensi.create({
      data: {
        sesiId: sesi.id,
        mahasiswaId: user.id,
        deviceId,
        latMhs,
        lngMhs,
        status: "HADIR",
      },
      select: {
        id: true,
        sesiId: true,
        mahasiswaId: true,
        deviceId: true,
        latMhs: true,
        lngMhs: true,
        waktuScan: true,
        status: true,
      },
    });

    return NextResponse.json(
      {
        message: "Presensi berhasil dicatat.",
        jarakMeter: Math.round(jarak * 100) / 100,
        logPresensi,
      },
      { status: 201 },
    );
  } catch (error) {
    // Antisipasi race condition: dua request scan bersamaan.
    if (prismaErrorCode(error) === "P2002") {
      return jsonError(
        "Anda sudah melakukan presensi pada sesi ini.",
        409,
      );
    }

    return jsonError("Gagal menyimpan presensi.", 500);
  }
}
