import "server-only";
import { Redis } from "@upstash/redis";

export class ConfigError extends Error {}

let client: Redis | null = null;

/**
 * Upstash Redis istemcisi. automaticDeserialization kapalı: değerler her zaman string döner
 * (ör. "12345" gibi bir nickname sayıya çevrilmez); JSON'u kendimiz parse ederiz.
 */
export function getRedis(): Redis {
  if (client) return client;
  client = new Redis({ ...redisConfig(), automaticDeserialization: false });
  return client;
}

/**
 * Bağlantı bilgileri. Vercel Marketplace'teki Upstash entegrasyonu değişkenleri
 * KV_REST_API_URL / KV_REST_API_TOKEN adıyla da tanımlayabildiği için ikisi de okunur.
 */
export function redisConfig(): { url: string; token: string } {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) {
    throw new ConfigError("UPSTASH_REDIS_REST_URL ve UPSTASH_REDIS_REST_TOKEN tanımlı değil.");
  }
  return { url, token };
}

/** Redis anahtarları tek yerde. */
export const keys = {
  daily: (date: string) => `daily:${date}`,
  game: (id: string) => `game:${id}`,
  played: (date: string, nicknameKey: string) => `played:${date}:${nicknameKey}`,
  leaderboard: (date: string) => `leaderboard:${date}`,
  /** nickname → bulunan kelime sayısı (liderlik tablosunda gösterilir). */
  leaderboardMeta: (date: string) => `leaderboard:${date}:words`,
};

export const TTL = {
  game: 60 * 60, // 1 saat
  played: 2 * 24 * 60 * 60, // 2 gün
  leaderboard: 3 * 24 * 60 * 60, // 3 gün
  daily: 7 * 24 * 60 * 60, // 7 gün
} as const;
