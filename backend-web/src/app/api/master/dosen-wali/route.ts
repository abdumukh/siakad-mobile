import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/master/dosen-wali (login required)
 * Daftar user dengan role DOSEN_WALI, dipakai mahasiswa saat mengajukan KRS.
 */
export async function GET(request: Request) {
  const auth = await requireRole(request);

  if (auth.response) return auth.response;

  const dosenWali = await prisma.user.findMany({
    where: { role: "DOSEN_WALI" },
    orderBy: { nama: "asc" },
    select: { id: true, username: true, nama: true, role: true },
  });

  return NextResponse.json({ dosenWali });
}
