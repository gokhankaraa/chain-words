import { LETTER_COUNT, MIN_WORD_LENGTH } from "./constants";
import { createLetterChecker } from "./letters";
import { createRng, randomInt, shuffle, weightedPick, type Rng } from "./prng";
import { countVowels, splitLetters } from "./turkish";

export interface DailyRules {
  minVowels: number;
  minWords: number;
  /** En az bir kelimenin sahip olması gereken uzunluk. */
  longWordLength: number;
  maxAttempts: number;
}

export const DAILY_RULES: DailyRules = {
  minVowels: 2,
  minWords: 15,
  longWordLength: 6,
  maxAttempts: 400,
};

export interface DailyPuzzle {
  date: string;
  letters: string[];
  /** Kaçıncı seed denemesinde koşullar sağlandı. */
  attempt: number;
  /** Bu harflerle yazılabilen sözlük kelimesi sayısı. */
  wordCount: number;
  longestWordLength: number;
  /** Hiçbir deneme koşulları sağlamadıysa true: en iyi aday kullanıldı. */
  relaxed: boolean;
}

/** Türkçe metinlerdeki yaklaşık harf sıklıkları (%). Sözlükte uzun kelime yoksa kullanılır. */
const LETTER_WEIGHTS: readonly (readonly [string, number])[] = [
  ["a", 11.9], ["e", 8.9], ["i", 8.6], ["n", 7.5], ["r", 6.9], ["l", 5.9], ["ı", 5.1],
  ["k", 4.7], ["d", 4.7], ["m", 3.8], ["y", 3.3], ["u", 3.2], ["t", 3.0], ["s", 3.0],
  ["b", 2.8], ["o", 2.5], ["ü", 1.9], ["ş", 1.8], ["z", 1.5], ["g", 1.3], ["ç", 1.2],
  ["h", 1.2], ["ğ", 1.1], ["v", 1.0], ["c", 1.0], ["p", 0.9], ["ö", 0.8], ["f", 0.5],
];

export function seedFor(date: string, attempt: number): string {
  return `kelime-zinciri|${date}|${attempt}`;
}

function candidateLetters(rng: Rng, baseWords: readonly string[]): string[] {
  const letters =
    baseWords.length > 0 ? splitLetters(baseWords[randomInt(rng, baseWords.length)]) : [];
  while (letters.length < LETTER_COUNT) letters.push(weightedPick(LETTER_WEIGHTS, rng));
  return letters;
}

function evaluate(letters: readonly string[], words: readonly string[]) {
  const fits = createLetterChecker(letters);
  let wordCount = 0;
  let longest = 0;
  for (const word of words) {
    if (fits(word)) {
      wordCount++;
      const len = word.length;
      if (len > longest) longest = len;
    }
  }
  return { wordCount, longest };
}

/** Koşulları sağlamayan adaylar arasında "en iyi"yi seçmek için: önce uzun kelime, sonra kelime sayısı. */
function quality(p: DailyPuzzle, rules: DailyRules): number {
  return (p.longestWordLength >= rules.longWordLength ? 1_000_000 : 0) + p.wordCount;
}

/**
 * Günün 7 harfini seçer. Tamamen deterministiktir: aynı tarih ve aynı sözlük her zaman
 * aynı harfleri verir.
 *
 * Her denemede seed = (tarih, deneme no). Sözlükten 6–7 harfli bir "kök" kelime seçilir
 * (eksik harf, Türkçe harf sıklığına göre tamamlanır), sonra koşullar kontrol edilir:
 * en az 2 sesli harf, en az 15 yazılabilir kelime ve en az bir 6+ harfli kelime.
 * Sağlanmazsa seed bir artırılır. Hiçbiri sağlamazsa en iyi aday kullanılır.
 *
 * @param words Sözlük kelimeleri; deterministik sırada olmalı (bkz. buildDictionary).
 */
export function generateDailyPuzzle(
  date: string,
  words: readonly string[],
  rules: DailyRules = DAILY_RULES,
): DailyPuzzle {
  const playable = words.filter((w) => w.length >= MIN_WORD_LENGTH && w.length <= LETTER_COUNT);
  const baseWords = playable.filter(
    (w) => w.length >= rules.longWordLength && countVowels(w) >= rules.minVowels,
  );

  let best: DailyPuzzle | null = null;

  for (let attempt = 0; attempt < rules.maxAttempts; attempt++) {
    const rng = createRng(seedFor(date, attempt));
    const letters = candidateLetters(rng, baseWords);
    if (countVowels(letters) < rules.minVowels) continue;

    const { wordCount, longest } = evaluate(letters, playable);
    const puzzle: DailyPuzzle = {
      date,
      letters: shuffle(letters, rng),
      attempt,
      wordCount,
      longestWordLength: longest,
      relaxed: false,
    };

    if (wordCount >= rules.minWords && longest >= rules.longWordLength) return puzzle;

    if (!best || quality(puzzle, rules) > quality(best, rules)) best = puzzle;
  }

  if (best) return { ...best, relaxed: true };

  // Sözlük boş ya da hiç uygun aday yok: yine de deterministik bir harf seti dön.
  const rng = createRng(seedFor(date, rules.maxAttempts));
  const letters = ["a", "e"];
  while (letters.length < LETTER_COUNT) letters.push(weightedPick(LETTER_WEIGHTS, rng));
  return {
    date,
    letters: shuffle(letters, rng),
    attempt: rules.maxAttempts,
    wordCount: 0,
    longestWordLength: 0,
    relaxed: true,
  };
}
