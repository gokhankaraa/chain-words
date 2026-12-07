import type { FinishResponse, Standing } from "@/lib/api-types";
import { nicknameKey } from "@/lib/game/nickname";

/** Tarayıcıda saklanan veriler. localStorage erişilemezse (gizli mod vb.) sessizce yok sayılır. */

const NICKNAME = "kz:nickname";
const ACTIVE_GAME = "kz:active";
const RESULT_PREFIX = "kz:result:";

export interface StoredResult {
  date: string;
  nickname: string;
  score: number;
  wordCount: number;
  rank: number | null;
  total: number;
  words: { word: string; points: number }[];
}

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export const storage = {
  getNickname: () => read<string>(NICKNAME),
  setNickname: (nickname: string) => write(NICKNAME, nickname),

  getActiveGame: () => read<{ gameId: string; date: string }>(ACTIVE_GAME),
  setActiveGame: (game: { gameId: string; date: string } | null) => write(ACTIVE_GAME, game),

  /** O günün sonucu, yalnızca aynı nickname ile oynandıysa. */
  getResult(date: string, nickname: string): StoredResult | null {
    const result = read<StoredResult>(RESULT_PREFIX + date);
    return result && nicknameKey(result.nickname) === nicknameKey(nickname) ? result : null;
  },

  setResult(result: StoredResult) {
    write(RESULT_PREFIX + result.date, result);
    // Eski günlerin sonuçlarını temizle.
    try {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key?.startsWith(RESULT_PREFIX) && key.slice(RESULT_PREFIX.length) < result.date) {
          const day = key.slice(RESULT_PREFIX.length);
          const ageDays = (Date.parse(result.date) - Date.parse(day)) / 86_400_000;
          if (ageDays > 3) localStorage.removeItem(key);
        }
      }
    } catch {}
  },
};

export const resultFromFinish = (r: FinishResponse): StoredResult => ({
  date: r.date,
  nickname: r.nickname,
  score: r.score,
  wordCount: r.wordCount,
  rank: r.rank,
  total: r.total,
  words: r.words,
});

/** 409 ALREADY_PLAYED yanıtındaki özetten sonuç (kelime listesi sunucudan gelmez). */
export const resultFromStanding = (date: string, nickname: string, s: Standing): StoredResult => ({
  date,
  nickname,
  score: s.score,
  wordCount: s.wordCount,
  rank: s.rank,
  total: s.total,
  words: [],
});
