import { describe, expect, it } from "vitest";
import { addDays, dateKeyInIstanbul, dayStartMs, formatDateTr, isDateKey, msUntilNextDay } from "./date";

describe("İstanbul günü", () => {
  it("gün Türkiye saatiyle 00:00'da değişir (UTC 21:00)", () => {
    expect(dateKeyInIstanbul(Date.parse("2026-12-07T20:59:59Z"))).toBe("2026-12-07");
    expect(dateKeyInIstanbul(Date.parse("2026-12-07T21:00:00Z"))).toBe("2026-12-08");
  });

  it("günün başlangıcını UTC olarak verir", () => {
    expect(dayStartMs("2026-12-08")).toBe(Date.parse("2026-12-07T21:00:00Z"));
  });

  it("gece yarısına kalan süreyi hesaplar", () => {
    expect(msUntilNextDay(Date.parse("2026-12-07T20:59:00Z"))).toBe(60_000);
    expect(msUntilNextDay(Date.parse("2026-12-07T21:00:00Z"))).toBe(24 * 3600 * 1000);
  });

  it("gün ekler, ay/yıl sınırını aşar", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("tarih biçimini doğrular", () => {
    expect(isDateKey("2026-12-07")).toBe(true);
    expect(isDateKey("2026-02-30")).toBe(false);
    expect(isDateKey("07.12.2026")).toBe(false);
  });

  it("Türkçe tarih biçimi", () => {
    expect(formatDateTr("2026-12-07")).toBe("07.12.2026");
  });
});
