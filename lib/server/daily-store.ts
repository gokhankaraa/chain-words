import "server-only";
import { generateDailyPuzzle } from "@/lib/game/daily";
import { getDictionary } from "./dictionary";
import { getRedis, keys, TTL } from "./redis";

interface StoredDaily {
  date: string;
  letters: string[];
  wordCount: number;
}

const memory = new Map<string, StoredDaily>();

/**
 * Günün harfleri. Sırasıyla: bellek → Redis (daily:{date}) → hesapla ve Redis'e yaz.
 * Redis'e NX ile yazılır; aynı anda iki sunucu hesaplasa bile ilk yazılan kazanır ve herkes
 * aynı harfleri görür (sözlük dağıtımlar arasında değişse bile o gün sabit kalır).
 */
export async function getDaily(date: string): Promise<StoredDaily> {
  const cached = memory.get(date);
  if (cached) return cached;

  const redis = getRedis();
  const key = keys.daily(date);
  let raw = await redis.get<string>(key);

  if (!raw) {
    const puzzle = generateDailyPuzzle(date, getDictionary().list);
    if (puzzle.relaxed) {
      console.warn(`[daily] ${date}: koşullar sağlanamadı, en iyi aday kullanıldı`, puzzle);
    }
    const value: StoredDaily = { date, letters: puzzle.letters, wordCount: puzzle.wordCount };
    const written = await redis.set(key, JSON.stringify(value), { nx: true, ex: TTL.daily });
    raw = written ? JSON.stringify(value) : await redis.get<string>(key);
  }

  const daily = JSON.parse(raw!) as StoredDaily;
  if (memory.size > 10) memory.clear();
  memory.set(date, daily);
  return daily;
}
