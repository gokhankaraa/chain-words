import { splitLetters } from "./turkish";

export function letterCounts(letters: Iterable<string>): Map<string, number> {
  const counts = new Map<string, number>();
  for (const letter of letters) counts.set(letter, (counts.get(letter) ?? 0) + 1);
  return counts;
}

/**
 * Kelime, verilen harflerle yazılabiliyor mu? Her harf verildiği kadar kullanılabilir:
 * "e" bir kez verildiyse "ekmek" yazılamaz.
 */
export function canForm(word: string, letters: readonly string[]): boolean {
  return createLetterChecker(letters)(word);
}

/**
 * Aynı harf setiyle çok sayıda kelimeyi kontrol etmek için (ör. günün harflerini seçerken
 * sözlüğün tamamını taramak) harf sayımlarını bir kez hesaplayan hızlı denetleyici.
 */
export function createLetterChecker(letters: readonly string[]): (word: string) => boolean {
  const available = letterCounts(letters);
  const total = letters.length;
  return (word: string) => {
    const chars = splitLetters(word);
    if (chars.length === 0 || chars.length > total) return false;
    const used = new Map<string, number>();
    for (const ch of chars) {
      const n = (used.get(ch) ?? 0) + 1;
      if (n > (available.get(ch) ?? 0)) return false;
      used.set(ch, n);
    }
    return true;
  };
}
