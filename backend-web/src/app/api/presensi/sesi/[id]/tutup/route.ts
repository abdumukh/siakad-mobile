import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { isUuid, jsonError } from "@/lib/http";
import { getOwnedSesi, sesiInclude } from "@/lib/presensi";
import { prisma } from "@/lib/prisma";

/**
 * PATCH /api/presensi/sesi/[id]/tutup (DOSEN)
 * Menutup sesi presensi (isActive = false).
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

  const sesi = await prisma.sesiPresensi.update({
    where: { id },
    data: { isActive: false },
    include: sesiInclude,
  });

  return NextResponse.json({
    message: "Sesi presensi ditutup.",
    sesi,
  });
}
