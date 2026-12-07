import "server-only";
import { ConfigError } from "./redis";
import { rateLimit } from "./ratelimit";

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly extra?: Record<string, unknown>,
  ) {
    super(message);
  }
}

export function errorResponse(status: number, code: string, message: string, extra?: object) {
  return Response.json({ error: code, message, ...extra }, { status, headers: noStore });
}

const noStore = { "Cache-Control": "no-store" };

export function json(data: unknown, init?: ResponseInit) {
  return Response.json(data, { ...init, headers: { ...noStore, ...init?.headers } });
}

export async function readJson<T>(request: Request): Promise<Partial<T>> {
  try {
    const body = await request.json();
    return body && typeof body === "object" ? (body as Partial<T>) : {};
  } catch {
    throw new HttpError(400, "BAD_REQUEST", "Geçersiz istek gövdesi.");
  }
}

/**
 * Route handler sarmalayıcı: rate limit uygular, bilinen hataları JSON'a çevirir.
 */
export async function handle(request: Request, fn: () => Promise<Response>): Promise<Response> {
  try {
    const limited = await rateLimit(request);
    if (limited) return limited;
    return await fn();
  } catch (err) {
    if (err instanceof HttpError) return errorResponse(err.status, err.code, err.message, err.extra);
    if (err instanceof ConfigError) {
      console.error(err.message);
      return errorResponse(503, "NOT_CONFIGURED", "Sunucu yapılandırması eksik.");
    }
    console.error(err);
    return errorResponse(500, "INTERNAL", "Beklenmeyen bir hata oluştu.");
  }
}
