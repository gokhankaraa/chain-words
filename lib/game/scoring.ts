import { LETTER_COUNT, MIN_WORD_LENGTH } from "./constants";

/** Kelime uzunluğuna göre puan. 7 harfli kelime günün 7 harfinin tamamını kullanır. */
const POINTS_BY_LENGTH: Readonly<Record<number, number>> = {
  3: 1,
  4: 2,
  5: 4,
  6: 7,
  7: 12,
};

export function pointsForLength(length: number): number {
  if (length < MIN_WORD_LENGTH) return 0;
  if (length >= LETTER_COUNT) return POINTS_BY_LENGTH[LETTER_COUNT];
  return POINTS_BY_LENGTH[length] ?? 0;
}

/** Normalize edilmiş bir kelimenin puanı (harf sayısına göre). */
export function pointsForWord(word: string): number {
  return pointsForLength(Array.from(word).length);
}

export function totalScore(words: Iterable<string>): number {
  let total = 0;
  for (const word of words) total += pointsForWord(word);
  return total;
}
