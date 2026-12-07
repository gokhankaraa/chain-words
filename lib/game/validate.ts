import { MIN_WORD_LENGTH } from "./constants";
import { canForm } from "./letters";
import { pointsForWord } from "./scoring";
import { isTurkishWord, normalizeWord } from "./turkish";

export type WordRejection =
  | "TOO_SHORT"
  | "INVALID_CHARS"
  | "LETTERS"
  | "NOT_IN_LIST"
  | "DUPLICATE"
  | "TIME_UP";

export type WordCheck =
  | { ok: true; word: string; points: number }
  | { ok: false; word: string; reason: WordRejection };

export const REJECTION_MESSAGES: Record<WordRejection, string> = {
  TOO_SHORT: "En az 3 harf",
  INVALID_CHARS: "Geçersiz karakter",
  LETTERS: "Bu harflerle yazılamaz",
  NOT_IN_LIST: "Listede yok",
  DUPLICATE: "Zaten buldun",
  TIME_UP: "Süre doldu",
};

export interface WordContext {
  letters: readonly string[];
  dictionary: ReadonlySet<string>;
  found: ReadonlySet<string> | readonly string[];
}

/** Bir kelimeyi oyun kurallarına göre doğrular ve puanını hesaplar. */
export function checkWord(raw: string, ctx: WordContext): WordCheck {
  const word = normalizeWord(raw);
  if (Array.from(word).length < MIN_WORD_LENGTH) return { ok: false, word, reason: "TOO_SHORT" };
  if (!isTurkishWord(word)) return { ok: false, word, reason: "INVALID_CHARS" };
  if (!canForm(word, ctx.letters)) return { ok: false, word, reason: "LETTERS" };
  if (!ctx.dictionary.has(word)) return { ok: false, word, reason: "NOT_IN_LIST" };
  const found = ctx.found instanceof Set ? ctx.found : new Set(ctx.found as readonly string[]);
  if (found.has(word)) return { ok: false, word, reason: "DUPLICATE" };
  return { ok: true, word, points: pointsForWord(word) };
}
