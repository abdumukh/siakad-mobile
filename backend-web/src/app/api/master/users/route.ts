import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { requireRole } from "@/lib/auth";
import { publicUserSelect } from "@/lib/db-select";
import {
  jsonError,
  optionalStringField,
  prismaErrorCode,
  readJsonObject,
  stringField,
} from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { isRole, type Role } from "@/lib/types";

/** GET /api/master/users?role=MAHASISWA */
export async function GET(request: Request) {
  const auth = await requireRole(request, ["ADMIN_AKADEMIK"]);

  if (auth.response) return auth.response;

  const roleParam = new URL(request.url).searchParams.get("role");
  let roleFilter: Role | null = null;

  if (roleParam) {
    if (!isRole(roleParam)) {
      return jsonError("Filter role tidak valid.", 400);
    }

    roleFilter = roleParam;
  }

  const users = await prisma.user.findMany({
    where: roleFilter ? { role: roleFilter } : undefined,
    select: publicUserSelect,
    orderBy: [{ role: "asc" }, { nama: "asc" }],
  });

  return NextResponse.json({ users });
}

/** POST /api/master/users */
export async function POST(request: Request) {
  const auth = await requireRole(request, ["ADMIN_AKADEMIK"]);

  if (auth.response) return auth.response;

  const body = await readJsonObject(request);

  if (!body) {
    return jsonError("Body request harus berupa JSON object.", 400);
  }

  const username = stringField(body, "username");
  const nama = stringField(body, "nama");
  const password = stringField(body, "password");
  const roleRaw = stringField(body, "role");
  const kelasId = optionalStringField(body, "kelasId");

  if (!username || !nama || !password) {
    return jsonError("Username, nama, dan password wajib diisi.", 400);
  }

  if (username.length < 3) {
    return jsonError("Username minimal 3 karakter.", 400);
  }

  if (password.length < 6) {
    return jsonError("Password minimal 6 karakter.", 400);
  }

  if (!isRole(roleRaw)) {
    return jsonError("Role tidak valid.", 400);
  }

  if (kelasId) {
    const kelas = await prisma.kelas.findUnique({
      where: { id: kelasId },
      select: { id: true },
    });

    if (!kelas) {
      return jsonError("Kelas tidak ditemukan.", 400);
    }
  }

  const passwordHash = await bcrypt.hash(password, 10);

  try {
    const user = await prisma.user.create({
      data: {
        username,
        nama,
        passwordHash,
        role: roleRaw,
        kelasId,
      },
      select: publicUserSelect,
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    const code = prismaErrorCode(error);

    if (code === "P2002") {
      return jsonError("Username sudah digunakan.", 409);
    }

    if (code === "P2003") {
      return jsonError("Kelas tidak ditemukan.", 400);
    }

    return jsonError("Gagal membuat user.", 500);
  }
}
