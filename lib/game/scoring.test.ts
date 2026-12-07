import { describe, expect, it } from "vitest";
import { pointsForLength, pointsForWord, totalScore } from "./scoring";

describe("puan hesabı", () => {
  it.each([
    [1, 0],
    [2, 0],
    [3, 1],
    [4, 2],
    [5, 4],
    [6, 7],
    [7, 12],
  ])("%i harf = %i puan", (length, points) => {
    expect(pointsForLength(length)).toBe(points);
  });

  it("Türkçe harfleri tek harf sayar", () => {
    expect(pointsForWord("ışık")).toBe(2);
    expect(pointsForWord("çiçek")).toBe(4);
    expect(pointsForWord("şemsiye")).toBe(12);
  });

  it("toplam puanı hesaplar", () => {
    expect(totalScore(["kal", "kale", "kalem", "kalemi"])).toBe(1 + 2 + 4 + 7);
    expect(totalScore([])).toBe(0);
  });
});
