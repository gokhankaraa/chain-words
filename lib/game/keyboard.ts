import { toLowerTr } from "./turkish";

/**
 * Türkçe Q klavyesi olmayanlar için yedek eşleme: tuş harfi günün harflerinde boşta yoksa
 * Türkçe karşılığı denenir (US klavyede "i" → "ı", "s" → "ş" ...).
 */
const FALLBACK: Record<string, string> = { c: "ç", g: "ğ", i: "ı", o: "ö", s: "ş", u: "ü" };

/**
 * Basılan tuşu, boşta olan karolardan birinin harfine çevirir; uygun karo yoksa null.
 * @param free Henüz seçilmemiş karoların harfleri
 */
export function resolveKey(key: string, free: readonly string[]): string | null {
  if (Array.from(key).length !== 1) return null;
  const letter = toLowerTr(key);
  if (free.includes(letter)) return letter;
  const alt = FALLBACK[letter];
  return alt && free.includes(alt) ? alt : null;
}
