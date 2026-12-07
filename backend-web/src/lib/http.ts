import { NextResponse } from "next/server";

/** Response JSON error dengan format konsisten: { message, ...extra }. */
export function jsonError(
  message: string,
  status = 400,
  extra: Record<string, unknown> = {},
) {
  return NextResponse.json({ message, ...extra }, { status });
}

/**
 * Membaca body JSON dan memastikan hasilnya adalah object.
 * Mengembalikan null jika body kosong / bukan JSON object.
 */
export async function readJsonObject(
  request: Request,
): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json();

    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return null;
    }

    return body as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function stringField(
  body: Record<string, unknown>,
  key: string,
): string {
  const value = body[key];

  return typeof value === "string" ? value.trim() : "";
}

export function numberField(
  body: Record<string, unknown>,
  key: string,
): number | null {
  const value = body[key];

  if (typeof value === "number" && Number.isFinite(value)) return value;

  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);

    if (Number.isFinite(parsed)) return parsed;
  }

  return null;
}

export function optionalStringField(
  body: Record<string, unknown>,
  key: string,
): string | null {
  const value = body[key];

  if (typeof value !== "string") return null;

  const trimmed = value.trim();

  return trimmed === "" ? null : trimmed;
}

/** Mengambil id resource dari query string `?id=` atau body JSON. */
export async function readResourceId(request: Request): Promise<string | null> {
  const id = new URL(request.url).searchParams.get("id");

  if (id?.trim()) return id.trim();

  const body = await readJsonObject(request);

  if (!body) return null;

  const bodyId = stringField(body, "id");

  return bodyId || null;
}

/** Kode error Prisma (mis. P2002 unique, P2003 foreign key, P2025 not found). */
export function prismaErrorCode(error: unknown): string | null {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return null;
  }

  const code = (error as { code?: unknown }).code;

  return typeof code === "string" ? code : null;
}

/** Validasi format jam "HH:MM" 24 jam. */
export function isValidTime(value: string): boolean {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);

  return match !== null;
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}
