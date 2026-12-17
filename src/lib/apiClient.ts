/**
 * Cliente HTTP centralizado para comunicarse con la API FastAPI (/api/v1/*).
 * - Incluye cookies HttpOnly automáticamente (`credentials: "include"`).
 * - Ante un 401 intenta refrescar el access token una sola vez de forma compartida.
 */

export class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

const SKIP_REFRESH_PATHS = [
  "/api/v1/auth/login",
  "/api/v1/auth/register",
  "/api/v1/auth/refresh",
  "/api/v1/auth/logout",
];

let refreshPromise: Promise<boolean> | null = null;

/**
 * Intenta renovar la sesión usando la cookie `yaya_refresh_token`.
 * Reutiliza la misma promesa si hay múltiples peticiones concurrentes.
 */
export async function refreshAuthSession(): Promise<boolean> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const res = await fetch("/api/v1/auth/refresh", {
        method: "POST",
        credentials: "include",
        cache: "no-store",
      });
      return res.ok;
    } catch {
      return false;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

/**
 * Ejecuta `fetch` con cookies HttpOnly y auto-refresh silencioso ante 401.
 */
export async function apiFetch(
  input: string,
  init: RequestInit = {},
  options: { skipAutoRefresh?: boolean } = {}
): Promise<Response> {
  const requestInit: RequestInit = {
    ...init,
    credentials: "include",
  };

  const response = await fetch(input, requestInit);

  const shouldSkipRefresh =
    options.skipAutoRefresh ||
    SKIP_REFRESH_PATHS.some((path) => input.startsWith(path));

  if (response.status === 401 && !shouldSkipRefresh) {
    const refreshed = await refreshAuthSession();
    if (refreshed) {
      return fetch(input, requestInit);
    }
  }

  return response;
}

/**
 * Extrae un mensaje legible desde una respuesta de error FastAPI.
 */
export async function extractApiError(
  res: Response,
  fallback = "Ocurrió un error inesperado"
): Promise<string> {
  try {
    const data = (await res.json()) as { detail?: unknown };
    if (typeof data.detail === "string" && data.detail.trim()) {
      return data.detail;
    }
  } catch {
    // Respuesta sin cuerpo JSON válido
  }
  return `${fallback} (HTTP ${res.status})`;
}

/**
 * Ejecuta `apiFetch` y parsea JSON o lanza `ApiError` si `!res.ok`.
 */
export async function apiFetchJson<T>(
  input: string,
  init: RequestInit = {},
  options: { skipAutoRefresh?: boolean; errorFallback?: string } = {}
): Promise<T> {
  const res = await apiFetch(input, init, {
    skipAutoRefresh: options.skipAutoRefresh,
  });

  if (!res.ok) {
    const detail = await extractApiError(res, options.errorFallback);
    throw new ApiError(res.status, detail);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return (await res.json()) as T;
}
