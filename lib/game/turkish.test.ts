import { describe, expect, it } from "vitest";
import { countVowels, isTurkishWord, normalizeWord, toLowerTr, toUpperTr } from "./turkish";

describe("Türkçe büyük/küçük harf dönüşümü", () => {
  it("I → ı ve İ → i dönüşür", () => {
    expect(toLowerTr("IŞIK")).toBe("ışık");
    expect(toLowerTr("İSTANBUL")).toBe("istanbul");
    expect(toLowerTr("ILIK İNCİR")).toBe("ılık incir");
  });

  it("i → İ ve ı → I dönüşür", () => {
    expect(toUpperTr("istanbul")).toBe("İSTANBUL");
    expect(toUpperTr("ışık")).toBe("IŞIK");
    expect(toUpperTr("çğöşü")).toBe("ÇĞÖŞÜ");
  });

  it("varsayılan (İngilizce) dönüşümden farklıdır", () => {
    expect("I".toLowerCase()).toBe("i");
    expect(toLowerTr("I")).toBe("ı");
  });
});

describe("normalizeWord", () => {
  it("boşlukları kırpar ve Türkçe küçük harfe çevirir", () => {
    expect(normalizeWord("  KALEM ")).toBe("kalem");
    expect(normalizeWord("Işık")).toBe("ışık");
    expect(normalizeWord("İĞNE")).toBe("iğne");
  });

  it("ayrık yazılmış (NFD) 'İ' harfini birleştirir", () => {
    const decomposed = "İNCİR"; // I + birleşik üst nokta
    expect(normalizeWord(decomposed)).toBe("incir");
  });

  it("şapkalı harfleri düz harfe çevirir", () => {
    expect(normalizeWord("kâr")).toBe("kar");
    expect(normalizeWord("HÂLÂ")).toBe("hala");
    expect(normalizeWord("millî")).toBe("milli");
  });
});

describe("isTurkishWord", () => {
  it("Türk alfabesindeki harfleri kabul eder", () => {
    expect(isTurkishWord("çiğköfte")).toBe(true);
    expect(isTurkishWord("ışık")).toBe(true);
  });

  it("alfabe dışı karakterleri reddeder", () => {
    expect(isTurkishWord("taxi")).toBe(false);
    expect(isTurkishWord("wifi")).toBe(false);
    expect(isTurkishWord("ka-lem")).toBe(false);
    expect(isTurkishWord("kalem1")).toBe(false);
    expect(isTurkishWord("Kalem")).toBe(false);
  });
});

describe("countVowels", () => {
  it("sekiz Türkçe sesli harfi sayar", () => {
    expect(countVowels("aeıioöuü")).toBe(8);
    expect(countVowels(["k", "l", "m"])).toBe(0);
    expect(countVowels("kalem")).toBe(2);
  });
});
