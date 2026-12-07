import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { generateDailyPuzzle, DAILY_RULES } from "./daily";
import { buildDictionary } from "./dictionary";
import { createLetterChecker } from "./letters";
import { createRng, shuffle } from "./prng";
import { countVowels } from "./turkish";

const dictionary = buildDictionary(
  readFileSync(path.join(process.cwd(), "data", "words_tr.txt"), "utf8"),
);

describe("PRNG", () => {
  it("aynı seed aynı diziyi üretir", () => {
    const a = createRng("seed");
    const b = createRng("seed");
    const seqA = Array.from({ length: 10 }, a);
    const seqB = Array.from({ length: 10 }, b);
    expect(seqA).toEqual(seqB);
    seqA.forEach((n) => {
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(1);
    });
  });

  it("farklı seed farklı dizi üretir", () => {
    expect(createRng("2026-12-07")()).not.toBe(createRng("2026-12-08")());
  });

  it("karıştırma deterministiktir ve öğeleri korur", () => {
    const items = ["a", "b", "c", "d", "e", "f", "g"];
    const s1 = shuffle(items, createRng("x"));
    const s2 = shuffle(items, createRng("x"));
    expect(s1).toEqual(s2);
    expect([...s1].sort()).toEqual(items);
  });
});

describe("günün harfleri", () => {
  it("aynı tarih için her zaman aynı harfleri üretir", () => {
    const first = generateDailyPuzzle("2026-12-07", dictionary.list);
    const second = generateDailyPuzzle("2026-12-07", [...dictionary.list]);
    expect(second.letters).toEqual(first.letters);
    expect(second.attempt).toBe(first.attempt);
  });

  it("farklı günler farklı harfler üretir", () => {
    const days = ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05"];
    const sets = new Set(days.map((d) => generateDailyPuzzle(d, dictionary.list).letters.join("")));
    expect(sets.size).toBeGreaterThan(1);
  });

  it("7 harf, en az 2 sesli harf, en az 15 kelime ve bir 6+ harfli kelime", () => {
    for (let day = 1; day <= 31; day++) {
      const date = `2027-01-${String(day).padStart(2, "0")}`;
      const puzzle = generateDailyPuzzle(date, dictionary.list);
      expect(puzzle.letters).toHaveLength(7);
      expect(countVowels(puzzle.letters)).toBeGreaterThanOrEqual(2);
      expect(puzzle.relaxed).toBe(false);

      // Raporlanan sayıları bağımsız olarak doğrula.
      const fits = createLetterChecker(puzzle.letters);
      const playable = dictionary.list.filter(fits);
      expect(playable.length).toBe(puzzle.wordCount);
      expect(playable.length).toBeGreaterThanOrEqual(DAILY_RULES.minWords);
      expect(playable.some((w) => w.length >= 6)).toBe(true);
    }
  });

  it("koşul sağlanmazsa seed'i artırarak tekrar dener", () => {
    // Çok katı kurallar: hiçbir deneme sağlayamaz → tüm denemeler tüketilir, en iyi aday döner.
    const strict = { ...DAILY_RULES, minWords: 10_000, maxAttempts: 25 };
    const puzzle = generateDailyPuzzle("2026-12-07", dictionary.list, strict);
    expect(puzzle.relaxed).toBe(true);
    expect(puzzle.letters).toHaveLength(7);
    expect(generateDailyPuzzle("2026-12-07", dictionary.list, strict)).toEqual(puzzle);

    // Gevşek kurallarla ilk deneme yeterlidir.
    const loose = generateDailyPuzzle("2026-12-07", dictionary.list, { ...DAILY_RULES, minWords: 1 });
    expect(loose.attempt).toBe(0);
  });

  it("sözlük boşken de deterministik 7 harf döner", () => {
    const puzzle = generateDailyPuzzle("2026-12-07", []);
    expect(puzzle.letters).toHaveLength(7);
    expect(countVowels(puzzle.letters)).toBeGreaterThanOrEqual(2);
    expect(generateDailyPuzzle("2026-12-07", [])).toEqual(puzzle);
  });
});
