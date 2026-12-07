import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import {
  AUTH_COOKIE_NAME,
  authCookieOptions,
  signAuthToken,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface LoginRequestBody {
  username?: unknown;
  password?: unknown;
  deviceId?: unknown;
}

export async function POST(request: Request) {
  let body: LoginRequestBody;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Body request harus berupa JSON yang valid." },
      { status: 400 },
    );
  }

  const username =
    typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const deviceId =
    typeof body.deviceId === "string" ? body.deviceId.trim() : "";

  if (!username || !password) {
    return NextResponse.json(
      { message: "Username dan password wajib diisi." },
      { status: 400 },
    );
  }

  const user = await prisma.user.findUnique({
    where: { username },
    include: {
      kelas: {
        select: { id: true, namaKelas: true, angkatan: true },
      },
    },
  });

  if (!user) {
    return NextResponse.json(
      { message: "Username atau password salah." },
      { status: 401 },
    );
  }

  const passwordValid = await bcrypt.compare(password, user.passwordHash);

  if (!passwordValid) {
    return NextResponse.json(
      { message: "Username atau password salah." },
      { status: 401 },
    );
  }

  // Ikatan perangkat hanya berlaku untuk mahasiswa (anti-titip absen).
  let registeredDeviceId = user.registeredDeviceId;

  if (user.role === "MAHASISWA" && deviceId) {
    if (registeredDeviceId === null) {
      const updated = await prisma.user.update({
        where: { id: user.id },
        data: { registeredDeviceId: deviceId },
        select: { registeredDeviceId: true },
      });

      registeredDeviceId = updated.registeredDeviceId;
    } else if (registeredDeviceId !== deviceId) {
      return NextResponse.json(
        {
          message:
            "Akun terikat pada perangkat lain. Hubungi Admin untuk reset perangkat.",
        },
        { status: 403 },
      );
    }
  }

  const token = await signAuthToken({
    userId: user.id,
    username: user.username,
    nama: user.nama,
    role: user.role,
  });

  const response = NextResponse.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      nama: user.nama,
      role: user.role,
      kelasId: user.kelasId,
      registeredDeviceId,
      kelas: user.kelas,
    },
  });

  response.cookies.set(AUTH_COOKIE_NAME, token, authCookieOptions());

  return response;
}
