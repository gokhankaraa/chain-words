#!/usr/bin/env node
/**
 * Ham bir Türkçe kelime listesini oyunun beklediği biçime getirir:
 * her satırda bir kelime, Türkçe küçük harf, tekrarsız, sıralı.
 *
 * Kullanım:
 *   node scripts/clean-wordlist.mjs <girdi> [--out data/words_tr.txt] [--min 3] [--max 7]
 *                                   [--exclude yasakli.txt] [--keep-proper]
 *
 * Desteklenen girdi satırları:
 *   kelime                      düz liste
 *   kelime 12345                frekans listesi (ör. hermitdave/FrequencyWords)
 *   kelime [P:Noun]             Zemberek sözlüğü (köşeli parantezli öznitelikler atılır)
 *
 * Ayıklananlar:
 *   - boş satırlar ve # ile başlayan yorumlar
 *   - özel isimler: büyük harfle başlayan satırlar (--keep-proper ile kapatılır)
 *   - birden çok kelimeden oluşan girdiler ("ad koymak")
 *   - Türk alfabesi dışı karakter içerenler (q, w, x, rakam, tire, kesme işareti...)
 *   - --min'den kısa / --max'tan uzun kelimeler (oyunda 7 harf var, daha uzunu yazılamaz)
 *   - --exclude dosyasındaki kelimeler (küfür, istenmeyen kelimeler vb.)
 */
import { readFileSync, writeFileSync } from "node:fs";

const TURKISH_WORD = /^[abcçdefgğhıijklmnoöprsştuüvyz]+$/u;
const CIRCUMFLEX = { "â": "a", "î": "i", "û": "u" };

function parseArgs(argv) {
  const opts = { out: "data/words_tr.txt", min: 3, max: 7, exclude: null, keepProper: false, input: null };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--out") opts.out = argv[++i];
    else if (arg === "--min") opts.min = Number(argv[++i]);
    else if (arg === "--max") opts.max = Number(argv[++i]);
    else if (arg === "--exclude") opts.exclude = argv[++i];
    else if (arg === "--keep-proper") opts.keepProper = true;
    else if (arg === "-h" || arg === "--help") opts.help = true;
    else if (!opts.input) opts.input = arg;
    else throw new Error(`Bilinmeyen argüman: ${arg}`);
  }
  return opts;
}

export function normalize(word) {
  return word
    .normalize("NFC")
    .trim()
    .toLocaleLowerCase("tr-TR")
    .replace(/[âîû]/g, (c) => CIRCUMFLEX[c]);
}

/** Bir satırdan kelimeyi çıkarır; uygun değilse null. */
export function extractWord(line, { keepProper = false } = {}) {
  let text = line.replace(/\[.*$/, "").trim(); // Zemberek öznitelikleri
  if (!text || text.startsWith("#")) return null;
  const parts = text.split(/\s+/);
  if (parts.length > 1) {
    // "kelime 1234" frekans listesi → ilk parça; aksi halde çok kelimeli ifade → at.
    if (parts.length === 2 && /^\d+$/.test(parts[1])) text = parts[0];
    else return null;
  }
  if (!keepProper && text[0] !== text[0].toLocaleLowerCase("tr-TR")) return null;
  return normalize(text);
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || !opts.input) {
    console.log(readFileSync(new URL(import.meta.url), "utf8").split("*/")[0]);
    process.exit(opts.input ? 0 : 1);
  }

  const excluded = new Set(
    opts.exclude
      ? readFileSync(opts.exclude, "utf8").split(/\r?\n/).map(normalize).filter(Boolean)
      : [],
  );

  const stats = { lines: 0, kept: 0, proper: 0, chars: 0, length: 0, excluded: 0 };
  const words = new Set();

  for (const line of readFileSync(opts.input, "utf8").split(/\r?\n/)) {
    if (!line.trim()) continue;
    stats.lines++;
    const word = extractWord(line, opts);
    if (word === null) {
      stats.proper++;
      continue;
    }
    if (!TURKISH_WORD.test(word)) {
      stats.chars++;
      continue;
    }
    const len = Array.from(word).length;
    if (len < opts.min || len > opts.max) {
      stats.length++;
      continue;
    }
    if (excluded.has(word)) {
      stats.excluded++;
      continue;
    }
    words.add(word);
  }

  const sorted = [...words].sort((a, b) => a.localeCompare(b, "tr"));
  writeFileSync(opts.out, sorted.join("\n") + "\n");
  stats.kept = sorted.length;

  console.log(`Okunan satır:              ${stats.lines}`);
  console.log(`Özel isim / çok kelimeli:  ${stats.proper}`);
  console.log(`Alfabe dışı karakter:      ${stats.chars}`);
  console.log(`Uzunluk dışı (${opts.min}–${opts.max}):       ${stats.length}`);
  console.log(`Hariç tutulan:             ${stats.excluded}`);
  console.log(`Yazılan (tekrarsız):       ${stats.kept} → ${opts.out}`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
