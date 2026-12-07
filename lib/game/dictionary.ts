import { MAX_WORD_LENGTH, MIN_WORD_LENGTH } from "./constants";
import { isTurkishWord, normalizeWord } from "./turkish";

export interface Dictionary {
  /** Hızlı arama için. */
  readonly set: ReadonlySet<string>;
  /** Deterministik sırada (kod noktası sırası) kelimeler; günün harfleri bununla seçilir. */
  readonly list: readonly string[];
}

/**
 * Her satırda bir kelime olan metni sözlüğe çevirir. Normalize eder; Türk alfabesi dışı
 * karakter içeren ya da oyunda kullanılamayacak uzunluktaki kelimeleri atar.
 */
export function buildDictionary(text: string): Dictionary {
  const set = new Set<string>();
  for (const line of text.split(/\r?\n/)) {
    if (!line || line.startsWith("#")) continue;
    const word = normalizeWord(line);
    const length = Array.from(word).length;
    if (length < MIN_WORD_LENGTH || length > MAX_WORD_LENGTH) continue;
    if (!isTurkishWord(word)) continue;
    set.add(word);
  }
  const list = Array.from(set).sort();
  return { set, list };
}
