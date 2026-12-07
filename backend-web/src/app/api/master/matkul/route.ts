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

  const mataKuliah = await prisma.mataKuliah.findMany({
    orderBy: { kodeMk: "asc" },
    include: {
      _count: { select: { jadwal: true } },
    },
  });

  return NextResponse.json({ mataKuliah });
}

export async function POST(request: Request) {
  const auth = await requireRole(request, ["ADMIN_AKADEMIK"]);

  if (auth.response) return auth.response;

  const body = await readJsonObject(request);

  if (!body) {
    return jsonError("Body request harus berupa JSON object.", 400);
  }

  const kodeMk = stringField(body, "kodeMk").toUpperCase();
  const namaMk = stringField(body, "namaMk");
  const sks = numberField(body, "sks");
  const semester = numberField(body, "semester");

  if (!kodeMk || !namaMk || sks === null || semester === null) {
    return jsonError("Kode MK, nama MK, SKS, dan semester wajib diisi.", 400);
  }

  if (!Number.isInteger(sks) || sks < 1 || sks > 8) {
    return jsonError("SKS harus berupa bilangan bulat 1-8.", 400);
  }

  if (!Number.isInteger(semester) || semester < 1 || semester > 14) {
    return jsonError("Semester harus berupa bilangan bulat 1-14.", 400);
  }

  try {
    const mataKuliah = await prisma.mataKuliah.create({
      data: { kodeMk, namaMk, sks, semester },
    });

    return NextResponse.json({ mataKuliah }, { status: 201 });
  } catch (error) {
    if (prismaErrorCode(error) === "P2002") {
      return jsonError("Kode mata kuliah sudah digunakan.", 409);
    }

    return jsonError("Gagal menambah mata kuliah.", 500);
  }
}

export async function DELETE(request: Request) {
  const auth = await requireRole(request, ["ADMIN_AKADEMIK"]);

  if (auth.response) return auth.response;

  const id = await readResourceId(request);

  if (!id || !isUuid(id)) {
    return jsonError("ID mata kuliah tidak valid.", 400);
  }

  try {
    await prisma.mataKuliah.delete({ where: { id } });

    return NextResponse.json({ message: "Mata kuliah dihapus." });
  } catch (error) {
    const code = prismaErrorCode(error);

    if (code === "P2025") {
      return jsonError("Mata kuliah tidak ditemukan.", 404);
    }

    if (code === "P2003") {
      return jsonError(
        "Mata kuliah masih dipakai pada jadwal kuliah. Hapus jadwalnya terlebih dahulu.",
        409,
      );
    }

    return jsonError("Gagal menghapus mata kuliah.", 500);
  }
}
