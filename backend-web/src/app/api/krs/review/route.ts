import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { krsReviewInclude } from "@/lib/db-select";
import { jsonError } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { isStatusKrs, type StatusKrs } from "@/lib/types";

/**
 * GET /api/krs/review (DOSEN_WALI)
 * Daftar pengajuan KRS mahasiswa bimbingan.
 * Filter opsional: ?status=DIAJUKAN&semesterAktif=2025%2F2026%20Ganjil
 */
export async function GET(request: Request) {
  const auth = await requireRole(request, ["DOSEN_WALI"]);

  if (auth.response) return auth.response;

  const searchParams = new URL(request.url).searchParams;
  const statusParam = searchParams.get("status");
  const semesterAktif = searchParams.get("semesterAktif")?.trim() ?? "";
  let statusFilter: StatusKrs | null = null;

  if (statusParam) {
    if (!isStatusKrs(statusParam)) {
      return jsonError("Filter status tidak valid.", 400);
    }

    statusFilter = statusParam;
  }

  const krs = await prisma.krsPengajuan.findMany({
    where: {
      dosenWaliId: auth.user.userId,
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(semesterAktif ? { semesterAktif } : {}),
    },
    include: krsReviewInclude,
    orderBy: [{ updatedAt: "desc" }],
  });

  return NextResponse.json({ krs });
}
