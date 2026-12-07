import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { isValidCoordinate } from "@/lib/geo";
import {
  isUuid,
  jsonError,
  numberField,
  readJsonObject,
  stringField,
} from "@/lib/http";
import {
  DEFAULT_RADIUS_METER,
  SESI_DURATION_MS,
  sesiInclude,
} from "@/lib/presensi";
import { prisma } from "@/lib/prisma";

/**
 * POST /api/presensi/sesi (DOSEN)
 * Membuat sesi presensi baru untuk jadwal yang sudah DISETUJUI.
 * Sesi aktif sebelumnya pada jadwal yang sama otomatis dinonaktifkan.
 */
export async function POST(request: Request) {
  const auth = await requireRole(request, ["DOSEN", "DOSEN_WALI"]);

  if (auth.response) return auth.response;

  const body = await readJsonObject(request);

  if (!body) {
    return jsonError("Body request harus berupa JSON object.", 400);
  }

  const jadwalId = stringField(body, "jadwalId");
  const latKampus = numberField(body, "latKampus");
  const lngKampus = numberField(body, "lngKampus");
  const radiusMeter =
    body.radiusMeter === undefined
      ? DEFAULT_RADIUS_METER
      : numberField(body, "radiusMeter");

  if (!jadwalId || latKampus === null || lngKampus === null) {
    return jsonError(
      "jadwalId, latKampus, dan lngKampus wajib diisi.",
      400,
    );
  }

  if (!isUuid(jadwalId)) {
    return jsonError("ID jadwal tidak valid.", 400);
  }

  if (!isValidCoordinate(latKampus, lngKampus)) {
    return jsonError("Koordinat kampus tidak valid.", 400);
  }

  if (
    radiusMeter === null ||
    !Number.isInteger(radiusMeter) ||
    radiusMeter < 1 ||
    radiusMeter > 1000
  ) {
    return jsonError("radiusMeter harus bilangan bulat 1-1000 meter.", 400);
  }

  const jadwal = await prisma.jadwalKuliah.findUnique({
    where: { id: jadwalId },
    select: { id: true, dosenId: true, status: true },
  });

  if (!jadwal) {
    return jsonError("Jadwal kuliah tidak ditemukan.", 404);
  }

  if (jadwal.dosenId !== auth.user.userId) {
    return jsonError("Jadwal ini bukan milik Anda.", 403);
  }

  if (jadwal.status !== "DISETUJUI") {
    return jsonError(
      "Jadwal belum disetujui. Sesi presensi hanya dapat dibuat untuk jadwal DISETUJUI.",
      400,
    );
  }

  const now = Date.now();

  const sesi = await prisma.$transaction(async (tx) => {
    // Hanya boleh ada satu sesi aktif per jadwal.
    await tx.sesiPresensi.updateMany({
      where: { jadwalId, isActive: true },
      data: { isActive: false },
    });

    return tx.sesiPresensi.create({
      data: {
        jadwalId,
        tokenDinamis: randomUUID(),
        expiresAt: new Date(now + SESI_DURATION_MS),
        latKampus,
        lngKampus,
        radiusMeter,
        isActive: true,
      },
      include: sesiInclude,
    });
  });

  return NextResponse.json(
    { message: "Sesi presensi berhasil dibuat.", sesi },
    { status: 201 },
  );
}
