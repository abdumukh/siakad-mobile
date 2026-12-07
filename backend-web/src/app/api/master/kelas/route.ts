import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import {
  isUuid,
  jsonError,
  numberField,
  prismaErrorCode,
  readJsonObject,
  readResourceId,
  stringField,
} from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const auth = await requireRole(request, ["ADMIN_AKADEMIK"]);

  if (auth.response) return auth.response;

  const kelas = await prisma.kelas.findMany({
    orderBy: [{ angkatan: "desc" }, { namaKelas: "asc" }],
    include: {
      _count: { select: { mahasiswa: true, jadwal: true } },
    },
  });

  return NextResponse.json({ kelas });
}

export async function POST(request: Request) {
  const auth = await requireRole(request, ["ADMIN_AKADEMIK"]);

  if (auth.response) return auth.response;

  const body = await readJsonObject(request);

  if (!body) {
    return jsonError("Body request harus berupa JSON object.", 400);
  }

  const namaKelas = stringField(body, "namaKelas").toUpperCase();
  const angkatan = numberField(body, "angkatan");

  if (!namaKelas || angkatan === null) {
    return jsonError("Nama kelas dan angkatan wajib diisi.", 400);
  }

  if (!Number.isInteger(angkatan) || angkatan < 2000 || angkatan > 2100) {
    return jsonError("Angkatan harus berupa tahun 2000-2100.", 400);
  }

  try {
    const kelas = await prisma.kelas.create({
      data: { namaKelas, angkatan },
    });

    return NextResponse.json({ kelas }, { status: 201 });
  } catch (error) {
    if (prismaErrorCode(error) === "P2002") {
      return jsonError(
        "Kelas dengan nama dan angkatan tersebut sudah ada.",
        409,
      );
    }

    return jsonError("Gagal menambah kelas.", 500);
  }
}

export async function DELETE(request: Request) {
  const auth = await requireRole(request, ["ADMIN_AKADEMIK"]);

  if (auth.response) return auth.response;

  const id = await readResourceId(request);

  if (!id || !isUuid(id)) {
    return jsonError("ID kelas tidak valid.", 400);
  }

  try {
    await prisma.kelas.delete({ where: { id } });

    return NextResponse.json({ message: "Kelas dihapus." });
  } catch (error) {
    const code = prismaErrorCode(error);

    if (code === "P2025") {
      return jsonError("Kelas tidak ditemukan.", 404);
    }

    if (code === "P2003") {
      return jsonError(
        "Kelas masih memiliki mahasiswa atau jadwal. Pindahkan/hapus data terkait terlebih dahulu.",
        409,
      );
    }

    return jsonError("Gagal menghapus kelas.", 500);
  }
}
