import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AUTH_COOKIE_NAME, verifyAuthToken } from "./auth";
import { publicUserSelect } from "./db-select";
import { prisma } from "./prisma";
import type { Role, UserDTO } from "./types";

/**
 * Membaca user dari cookie HttpOnly dan memverifikasi JWT.
 * Dipakai oleh Server Component (halaman web).
 */
export async function getSessionUser(): Promise<UserDTO | null> {
  const token = (await cookies()).get(AUTH_COOKIE_NAME)?.value;

  if (!token) return null;

  const payload = await verifyAuthToken(token);

  if (!payload) return null;

  return prisma.user.findUnique({
    where: { id: payload.userId },
    select: publicUserSelect,
  });
}

/**
 * Guard halaman: redirect ke /login jika belum login,
 * atau ke dashboard yang sesuai jika role tidak diizinkan.
 */
export async function requirePageRole(
  roles: readonly Role[],
): Promise<UserDTO> {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  if (!roles.includes(user.role)) {
    if (user.role === "ADMIN_AKADEMIK") redirect("/admin");
    if (user.role === "KAPRODI") redirect("/kaprodi");
    redirect("/login?error=forbidden");
  }

  return user;
}
