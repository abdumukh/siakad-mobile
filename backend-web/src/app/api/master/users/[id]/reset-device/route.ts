import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { publicUserSelect } from "@/lib/db-select";
import { isUuid, jsonError } from "@/lib/http";
import { prisma } from "@/lib/prisma";

/**
 * PATCH /api/master/users/[id]/reset-device
 * Mengosongkan registeredDeviceId mahasiswa (mis. mahasiswa ganti HP).
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireRole(request, ["ADMIN_AKADEMIK"]);

  if (auth.response) return auth.response;

  const { id } = await params;

  if (!isUuid(id)) {
    return jsonError("ID user tidak valid.", 400);
  }

  const existing = await prisma.user.findUnique({
    where: { id },
    select: { id: true, role: true },
  });

  if (!existing) {
    return jsonError("User tidak ditemukan.", 404);
  }

  if (existing.role !== "MAHASISWA") {
    return jsonError(
      "Reset perangkat hanya berlaku untuk akun mahasiswa.",
      400,
    );
  }

  const user = await prisma.user.update({
    where: { id },
    data: { registeredDeviceId: null },
    select: publicUserSelect,
  });

  return NextResponse.json({
    message: "Device ID mahasiswa berhasil direset.",
    user,
  });
}
