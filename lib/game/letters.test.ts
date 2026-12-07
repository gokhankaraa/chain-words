import { describe, expect, it } from "vitest";
import { canForm, createLetterChecker, letterCounts } from "./letters";

const LETTERS = ["k", "a", "l", "e", "m", "i", "r"];

describe("harf kullanım kontrolü", () => {
  it("verilen harflerle yazılabilen kelimeleri kabul eder", () => {
    expect(canForm("kalem", LETTERS)).toBe(true);
    expect(canForm("emir", LETTERS)).toBe(true);
    expect(canForm("kalemir", LETTERS)).toBe(true);
  });

  it("bir harfi verildiğinden fazla kullanmaya izin vermez", () => {
    expect(canForm("kale", ["k", "a", "l", "e"])).toBe(true);
    expect(canForm("ekmek", LETTERS)).toBe(false); // iki e, iki k
    expect(canForm("araba", LETTERS)).toBe(false);
  });

  it("harf iki kez verildiyse iki kez kullanılabilir", () => {
    expect(canForm("ekmek", ["e", "k", "m", "e", "k", "a", "r"])).toBe(true);
    expect(canForm("ekmekk", ["e", "k", "m", "e", "k", "a", "r"])).toBe(false);
  });

  it("listede olmayan harfi reddeder", () => {
    expect(canForm("kitap", LETTERS)).toBe(false);
  });

  it("ı ile i'yi, ö ile o'yu ayırt eder", () => {
    expect(canForm("kır", ["k", "i", "r"])).toBe(false);
    expect(canForm("kır", ["k", "ı", "r"])).toBe(true);
    expect(canForm("göl", ["g", "o", "l"])).toBe(false);
  });

  it("boş kelimeyi ve harf sayısından uzun kelimeyi reddeder", () => {
    expect(canForm("", LETTERS)).toBe(false);
    expect(canForm("kalemlik", LETTERS)).toBe(false);
  });

  it("denetleyici aynı harf setiyle tekrar tekrar kullanılabilir", () => {
    const fits = createLetterChecker(LETTERS);
    expect(["kal", "kale", "ekmek", "mera"].map(fits)).toEqual([true, true, false, true]);
  });

  it("harfleri sayar", () => {
    expect(letterCounts("ekmek")).toEqual(new Map([["e", 2], ["k", 2], ["m", 1]]));
  });
});
