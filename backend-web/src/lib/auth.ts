import { NextResponse } from "next/server";
import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { isRole, type Role } from "./types";

export const AUTH_COOKIE_NAME = "token";

/** Masa berlaku token: 7 hari (detik). */
export const TOKEN_MAX_AGE = 60 * 60 * 24 * 7;

const JWT_ALGORITHM = "HS256";
const JWT_ISSUER = "siakad-mobile";

/**
 * Data yang disimpan di dalam JWT.
 * Sengaja hanya berisi identitas ringan, bukan data sensitif.
 */
export interface AuthTokenPayload {
  userId: string;
  username: string;
  nama: string;
  role: Role;
}

function getSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error(
      "JWT_SECRET belum diset. Tambahkan JWT_SECRET di file .env (minimal 32 karakter).",
    );
  }

  return new TextEncoder().encode(secret);
}

/** Membuat JWT yang ditandatangani dengan HS256. */
export async function signAuthToken(
  payload: AuthTokenPayload,
): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    username: payload.username,
    nama: payload.nama,
    role: payload.role,
  })
    .setProtectedHeader({ alg: JWT_ALGORITHM })
    .setIssuedAt()
    .setIssuer(JWT_ISSUER)
    .setExpirationTime(`${TOKEN_MAX_AGE}s`)
    .sign(getSecretKey());
}

/** Memverifikasi JWT. Mengembalikan null jika tidak valid/kedaluwarsa. */
export async function verifyAuthToken(
  token: string,
): Promise<AuthTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: [JWT_ALGORITHM],
      issuer: JWT_ISSUER,
    });

    return toAuthPayload(payload);
  } catch {
    return null;
  }
}

function toAuthPayload(payload: JWTPayload): AuthTokenPayload | null {
  const { userId, username, nama, role } = payload;

  if (
    typeof userId !== "string" ||
    typeof username !== "string" ||
    typeof nama !== "string" ||
    !isRole(role)
  ) {
    return null;
  }

  return { userId, username, nama, role };
}

function readCookie(cookieHeader: string, name: string): string | null {
  for (const part of cookieHeader.split(";")) {
    const separator = part.indexOf("=");

    if (separator === -1) continue;

    const key = part.slice(0, separator).trim();

    if (key !== name) continue;

    const rawValue = part.slice(separator + 1).trim();

    try {
      return decodeURIComponent(rawValue);
    } catch {
      return rawValue;
    }
  }

  return null;
}

/**
 * Mengambil token dari dua sumber:
 * 1. Header `Authorization: Bearer <token>` — dipakai aplikasi Flutter.
 * 2. Cookie HttpOnly `token` — dipakai web admin.
 */
export function getTokenFromRequest(request: Request): string | null {
  const authorization = request.headers.get("authorization");

  if (authorization) {
    const [scheme, value] = authorization.split(" ");

    if (scheme?.toLowerCase() === "bearer" && value) {
      return value.trim();
    }
  }

  const cookieHeader = request.headers.get("cookie");

  if (cookieHeader) {
    return readCookie(cookieHeader, AUTH_COOKIE_NAME);
  }

  return null;
}

/** Mengambil dan memverifikasi user yang sedang login dari sebuah request. */
export async function getAuthUser(
  request: Request,
): Promise<AuthTokenPayload | null> {
  const token = getTokenFromRequest(request);

  if (!token) return null;

  return verifyAuthToken(token);
}

export type RequireAuthResult =
  | { user: AuthTokenPayload; response: null }
  | { user: null; response: NextResponse };

/**
 * Guard untuk Route Handler:
 * - 401 jika belum login / token tidak valid
 * - 403 jika role tidak termasuk yang diizinkan
 *
 * Contoh:
 *   const auth = await requireRole(request, ["ADMIN_AKADEMIK"]);
 *   if (auth.response) return auth.response;
 */
export async function requireRole(
  request: Request,
  roles?: readonly Role[],
): Promise<RequireAuthResult> {
  const user = await getAuthUser(request);

  if (!user) {
    return {
      user: null,
      response: NextResponse.json(
        { message: "Tidak terautentikasi. Silakan login terlebih dahulu." },
        { status: 401 },
      ),
    };
  }

  if (roles && !roles.includes(user.role)) {
    return {
      user: null,
      response: NextResponse.json(
        {
          message:
            "Akses ditolak. Role Anda tidak memiliki izin untuk aksi ini.",
        },
        { status: 403 },
      ),
    };
  }

  return { user, response: null };
}

/** Opsi cookie token untuk web admin (HttpOnly). */
export function authCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: TOKEN_MAX_AGE,
  };
}
