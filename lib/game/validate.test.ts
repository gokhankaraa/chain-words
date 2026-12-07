import { describe, expect, it } from "vitest";
import { buildDictionary } from "./dictionary";
import { buildShareText } from "./share";
import { checkWord } from "./validate";

const dictionary = buildDictionary(["kalem", "kale", "emir", "ışık", "mera", "ekmek"].join("\n"));
const ctx = { letters: ["k", "a", "l", "e", "m", "i", "r"], dictionary: dictionary.set, found: [] as string[] };

describe("kelime doğrulama", () => {
  it("geçerli kelimeyi kabul edip puanlar", () => {
    expect(checkWord("KALEM", ctx)).toEqual({ ok: true, word: "kalem", points: 4 });
    expect(checkWord(" Emir ", ctx)).toEqual({ ok: true, word: "emir", points: 2 });
  });

  it("ret nedenlerini doğru sırayla verir", () => {
    expect(checkWord("ka", ctx)).toMatchObject({ ok: false, reason: "TOO_SHORT" });
    expect(checkWord("ka1", ctx)).toMatchObject({ ok: false, reason: "INVALID_CHARS" });
    expect(checkWord("ekmek", ctx)).toMatchObject({ ok: false, reason: "LETTERS" });
    expect(checkWord("lira", ctx)).toMatchObject({ ok: false, reason: "NOT_IN_LIST" });
    expect(checkWord("kale", { ...ctx, found: ["kale"] })).toMatchObject({ ok: false, reason: "DUPLICATE" });
    expect(checkWord("KALE", { ...ctx, found: new Set(["kale"]) })).toMatchObject({ reason: "DUPLICATE" });
  });

  it("I harfini Türkçe küçültür (I → ı)", () => {
    const c = { ...ctx, letters: ["ı", "ş", "ı", "k", "a", "b", "c"] };
    expect(checkWord("IŞIK", c)).toEqual({ ok: true, word: "ışık", points: 2 });
  });
});

describe("sözlük yükleme", () => {
  it("normalize eder, filtreler ve tekrarları atar", () => {
    const dict = buildDictionary("Kalem\nKALEM\nab\ntaxi\nkâr\nİğne\n# yorum\n\nkalemlik\n");
    expect(dict.list).toEqual(["iğne", "kalem", "kar"].sort());
    expect(dict.set.has("iğne")).toBe(true);
  });
});

describe("paylaşım metni", () => {
  it("istenen biçimde üretilir", () => {
    expect(buildShareText({ date: "2026-12-07", score: 34, wordCount: 15 })).toBe(
      "Kelime Zinciri 07.12.2026 – 34 puan, 15 kelime 🔥 chainwords.gokhankaradev.com",
    );
  });
});
