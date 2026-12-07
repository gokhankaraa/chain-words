import type {
  DailyResponse,
  FinishResponse,
  GameStateResponse,
  LeaderboardResponse,
  WordResponse,
} from "@/lib/api-types";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly body: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

/** Sık karşılaşılan durumlar için kullanıcıya gösterilecek açık mesajlar. */
const FRIENDLY: Record<string, string> = {
  NETWORK: "Sunucuya ulaşılamadı. Bağlantını kontrol edip tekrar dene.",
  RATE_LIMITED: "Çok fazla istek gönderildi. Bir dakika bekleyip tekrar dene.",
  NOT_CONFIGURED: "Oyun sunucusu henüz yapılandırılmamış (veritabanı bağlantısı yok).",
};

/** Bir hatayı ekranda gösterilecek Türkçe metne çevirir. */
export function errorMessage(err: unknown, fallback = "Bir şeyler ters gitti. Tekrar dene."): string {
  if (!(err instanceof ApiError)) return fallback;
  if (err.status === 429) return FRIENDLY.RATE_LIMITED;
  if (err.status === 503) return FRIENDLY.NOT_CONFIGURED;
  return FRIENDLY[err.code] ?? err.message ?? fallback;
}

async function request<T>(path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: body === undefined ? "GET" : "POST",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, "NETWORK", FRIENDLY.NETWORK);
  }
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    throw new ApiError(
      res.status,
      typeof data.error === "string" ? data.error : `HTTP_${res.status}`,
      typeof data.message === "string" ? data.message : "Bir şeyler ters gitti.",
      data,
    );
  }
  return data as T;
}

const id = (gameId: string) => encodeURIComponent(gameId);

export const api = {
  daily: () => request<DailyResponse>("/api/daily"),
  start: (nickname: string) => request<GameStateResponse>("/api/game/start", { nickname }),
  game: (gameId: string) => request<GameStateResponse>(`/api/game/${id(gameId)}`),
  word: (gameId: string, word: string) => request<WordResponse>(`/api/game/${id(gameId)}/word`, { word }),
  finish: (gameId: string) => request<FinishResponse>(`/api/game/${id(gameId)}/finish`, {}),
  leaderboard: (date: string) =>
    request<LeaderboardResponse>(`/api/leaderboard?date=${encodeURIComponent(date)}`),
};
