import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { krsReviewInclude } from "@/lib/db-select";
import {
  isUuid,
  jsonError,
  optionalStringField,
  readJsonObject,
  stringField,
} from "@/lib/http";
import { prisma } from "@/lib/prisma";

/**
 * PATCH /api/krs/[id]/review (DOSEN_WALI)
 * Setujui / tolak pengajuan KRS mahasiswa bimbingan beserta catatan.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireRole(request, ["DOSEN_WALI"]);

  if (auth.response) return auth.response;

  const { id } = await params;

  if (!isUuid(id)) {
    return jsonError("ID KRS tidak valid.", 400);
  }

  const body = await readJsonObject(request);

  if (!body) {
    return jsonError("Body request harus berupa JSON object.", 400);
  }

  const status = stringField(body, "status");

  if (status !== "DISETUJUI" && status !== "DITOLAK") {
    return jsonError("Status harus DISETUJUI atau DITOLAK.", 400);
  }

  const catatanWali = optionalStringField(body, "catatanWali");

  if (catatanWali && catatanWali.length > 500) {
    return jsonError("Catatan wali maksimal 500 karakter.", 400);
  }

  const krs = await prisma.krsPengajuan.findUnique({
    where: { id },
    select: { id: true, dosenWaliId: true, status: true },
  });

  if (!krs) {
    return jsonError("Pengajuan KRS tidak ditemukan.", 404);
  }

  if (krs.dosenWaliId !== auth.user.userId) {
    return jsonError("Pengajuan KRS ini bukan bimbingan Anda.", 403);
  }

  if (krs.status !== "DIAJUKAN") {
    return jsonError(
      "Hanya pengajuan KRS berstatus DIAJUKAN yang dapat direview.",
      400,
    );
  }

  const updated = await prisma.krsPengajuan.update({
    where: { id },
    data: { status, catatanWali },
    include: krsReviewInclude,
  });

  return NextResponse.json({
    message:
      status === "DISETUJUI"
        ? "KRS mahasiswa berhasil disetujui."
        : "KRS mahasiswa berhasil ditolak.",
    krs: updated,
  });
}
