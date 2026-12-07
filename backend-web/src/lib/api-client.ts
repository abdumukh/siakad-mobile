export class ApiError extends Error {
  readonly status: number;
  readonly data: Record<string, unknown>;

  constructor(
    message: string,
    status: number,
    data: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

/**
 * Fetch JSON dengan pesan error yang konsisten.
 * Cookie HttpOnly otomatis dikirim karena request same-origin.
 */
export async function apiFetch<T>(
  url: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  let data: unknown = null;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const record =
      data && typeof data === "object"
        ? (data as Record<string, unknown>)
        : {};

    const message =
      typeof record.message === "string"
        ? record.message
        : "Terjadi kesalahan pada server.";

    throw new ApiError(message, response.status, record);
  }

  return data as T;
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;

  return "Terjadi kesalahan yang tidak diketahui.";
}
