import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { isUuid, jsonError, prismaErrorCode } from "@/lib/http";
import { prisma } from "@/lib/prisma";

/** DELETE /api/jadwal/[id] (ADMIN_AKADEMIK). */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireRole(request, ["ADMIN_AKADEMIK"]);

  if (auth.response) return auth.response;

  const { id } = await params;

  if (!isUuid(id)) {
    return jsonError("ID jadwal tidak valid.", 400);
  }

  try {
    await prisma.jadwalKuliah.delete({ where: { id } });

    return NextResponse.json({ message: "Jadwal kuliah dihapus." });
  } catch (error) {
    const code = prismaErrorCode(error);

    if (code === "P2025") {
      return jsonError("Jadwal kuliah tidak ditemukan.", 404);
    }

    if (code === "P2003") {
      return jsonError(
        "Jadwal masih terhubung dengan data lain (KRS/presensi).",
        409,
      );
    }

    return jsonError("Gagal menghapus jadwal.", 500);
  }
}
