/**
 * Türkçe metin yardımcıları. Tüm büyük/küçük harf dönüşümleri tr-TR locale ile yapılır;
 * böylece I ↔ ı ve İ ↔ i doğru eşlenir ("IŞIK" → "ışık", "İSTANBUL" → "istanbul").
 */

export const LOCALE = "tr-TR";

/** Türk alfabesinin 29 harfi (q, w, x yok). */
export const TURKISH_ALPHABET = "abcçdefgğhıijklmnoöprsştuüvyz";

export const VOWELS: ReadonlySet<string> = new Set(["a", "e", "ı", "i", "o", "ö", "u", "ü"]);

const TURKISH_WORD = /^[abcçdefgğhıijklmnoöprsştuüvyz]+$/u;

// Şapkalı harfler oyunda düz harf sayılır: "kâr" → "kar", "hâlâ" → "hala".
const CIRCUMFLEX: Record<string, string> = { "â": "a", "î": "i", "û": "u" };

export function toLowerTr(text: string): string {
  return text.toLocaleLowerCase(LOCALE);
}

export function toUpperTr(text: string): string {
  return text.toLocaleUpperCase(LOCALE);
}

/**
 * Kullanıcının yazdığı ya da listeden okunan bir kelimeyi karşılaştırılabilir hale getirir:
 * Unicode NFC (ayrık "I + nokta" → "İ"), kırpma, Türkçe küçük harf, şapkasız harf.
 */
export function normalizeWord(input: string): string {
  return toLowerTr(input.normalize("NFC").trim()).replace(/[âîû]/g, (c) => CIRCUMFLEX[c]);
}

/** Yalnızca Türk alfabesindeki küçük harflerden oluşuyor mu? (normalize edilmiş kelime bekler) */
export function isTurkishWord(word: string): boolean {
  return TURKISH_WORD.test(word);
}

export function isVowel(letter: string): boolean {
  return VOWELS.has(letter);
}

export function countVowels(letters: Iterable<string>): number {
  let count = 0;
  for (const letter of letters) if (VOWELS.has(letter)) count++;
  return count;
}

/** Bir kelimeyi harflerine böler. (Türkçe harflerin hepsi tek kod noktasıdır.) */
export function splitLetters(word: string): string[] {
  return Array.from(word);
}
