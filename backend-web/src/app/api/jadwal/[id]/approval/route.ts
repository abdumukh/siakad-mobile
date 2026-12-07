import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { jadwalInclude } from "@/lib/db-select";
import {
  isUuid,
  jsonError,
  prismaErrorCode,
  readJsonObject,
  stringField,
} from "@/lib/http";
import { prisma } from "@/lib/prisma";

/**
 * PATCH /api/jadwal/[id]/approval (KAPRODI)
 * Body: { status: "DISETUJUI" | "DITOLAK" }
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireRole(request, ["KAPRODI"]);

  if (auth.response) return auth.response;

  const { id } = await params;

  if (!isUuid(id)) {
    return jsonError("ID jadwal tidak valid.", 400);
  }

  const body = await readJsonObject(request);

  if (!body) {
    return jsonError("Body request harus berupa JSON object.", 400);
  }

  const status = stringField(body, "status");

  if (status !== "DISETUJUI" && status !== "DITOLAK") {
    return jsonError(
      'Status harus "DISETUJUI" atau "DITOLAK".',
      400,
    );
  }

  try {
    const jadwal = await prisma.jadwalKuliah.update({
      where: { id },
      data: { status },
      include: jadwalInclude,
    });

    const label = status === "DISETUJUI" ? "disetujui" : "ditolak";

    return NextResponse.json({
      message: `Jadwal berhasil ${label}.`,
      jadwal,
    });
  } catch (error) {
    if (prismaErrorCode(error) === "P2025") {
      return jsonError("Jadwal kuliah tidak ditemukan.", 404);
    }

    return jsonError("Gagal memperbarui status jadwal.", 500);
  }
}
