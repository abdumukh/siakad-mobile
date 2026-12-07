import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { isUuid, jsonError } from "@/lib/http";
import { getOwnedSesi, sesiExpiry, sesiInclude } from "@/lib/presensi";
import { prisma } from "@/lib/prisma";

/**
 * PATCH /api/presensi/sesi/[id]/refresh (DOSEN)
 * Memperbarui token QR dan memperpanjang masa berlaku 25 detik.
 */
export async function PATCH(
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

  if (!owned.sesi.isActive) {
    return jsonError("Sesi presensi sudah ditutup.", 400);
  }

  const sesi = await prisma.sesiPresensi.update({
    where: { id },
    data: {
      tokenDinamis: randomUUID(),
      expiresAt: sesiExpiry(),
    },
    include: sesiInclude,
  });

  return NextResponse.json({
    message: "Token QR berhasil diperbarui.",
    sesi,
  });
}
