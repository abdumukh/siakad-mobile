import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const auth = await getAuthUser(request);

  if (!auth) {
    return NextResponse.json(
      { message: "Tidak terautentikasi. Silakan login terlebih dahulu." },
      { status: 401 },
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: auth.userId },
    select: {
      id: true,
      username: true,
      nama: true,
      role: true,
      kelasId: true,
      registeredDeviceId: true,
      kelas: {
        select: { id: true, namaKelas: true, angkatan: true },
      },
    },
  });

  if (!user) {
    return NextResponse.json(
      { message: "Akun tidak ditemukan." },
      { status: 401 },
    );
  }

  return NextResponse.json({ user });
}
