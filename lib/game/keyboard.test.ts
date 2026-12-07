import { describe, expect, it } from "vitest";
import { resolveKey } from "./keyboard";

describe("klavye eşlemesi", () => {
  it("Türkçe küçük harfe çevirir (I → ı, İ → i)", () => {
    expect(resolveKey("I", ["ı", "k"])).toBe("ı");
    expect(resolveKey("İ", ["i", "k"])).toBe("i");
    expect(resolveKey("K", ["k"])).toBe("k");
  });

  it("boşta olmayan harf için null döner", () => {
    expect(resolveKey("z", ["a", "b"])).toBeNull();
    expect(resolveKey("Enter", ["e"])).toBeNull();
  });

  it("Türkçe klavyesi olmayanlar için yedek harfi dener", () => {
    expect(resolveKey("i", ["ı", "k"])).toBe("ı");
    expect(resolveKey("s", ["ş"])).toBe("ş");
    expect(resolveKey("i", ["i", "ı"])).toBe("i"); // önce birebir eşleşme
  });
});
