import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { buildDictionary, type Dictionary } from "@/lib/game/dictionary";

// Modül seviyesinde tek kopya: her soğuk başlatmada bir kez okunur.
let dictionary: Dictionary | null = null;

export function getDictionary(): Dictionary {
  if (!dictionary) {
    const file = path.join(process.cwd(), "data", "words_tr.txt");
    dictionary = buildDictionary(readFileSync(file, "utf8"));
  }
  return dictionary;
}
