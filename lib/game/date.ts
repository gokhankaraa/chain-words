/**
 * Oyun günü Türkiye saatine göre belirlenir: gün değişimi Europe/Istanbul'da 00:00.
 * Tarihler "YYYY-MM-DD" biçiminde anahtar olarak taşınır.
 */

export const GAME_TIME_ZONE = "Europe/Istanbul";

const DATE_KEY = /^(\d{4})-(\d{2})-(\d{2})$/;

const keyFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: GAME_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const partsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: GAME_TIME_ZONE,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

/** Verilen anın İstanbul'daki tarihi (varsayılan: şimdi). */
export function dateKeyInIstanbul(at: Date | number = Date.now()): string {
  return keyFormatter.format(typeof at === "number" ? new Date(at) : at);
}

export function isDateKey(value: string): boolean {
  const m = DATE_KEY.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}

function parseKey(dateKey: string): [number, number, number] {
  const m = DATE_KEY.exec(dateKey);
  if (!m) throw new Error(`Geçersiz tarih: ${dateKey}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

/** Tarih anahtarına gün ekler/çıkarır. */
export function addDays(dateKey: string, days: number): string {
  const [y, m, d] = parseKey(dateKey);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

/** "2026-12-07" → "07.12.2026" */
export function formatDateTr(dateKey: string): string {
  const [y, m, d] = parseKey(dateKey);
  return `${String(d).padStart(2, "0")}.${String(m).padStart(2, "0")}.${y}`;
}

/** İstanbul'un verilen andaki UTC farkı (ms). */
function zoneOffsetMs(at: number): number {
  const parts = Object.fromEntries(
    partsFormatter.formatToParts(new Date(at)).map((p) => [p.type, p.value]),
  );
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  );
  return asUtc - Math.floor(at / 1000) * 1000;
}

/** O günün İstanbul saatiyle 00:00'ının UTC zaman damgası (ms). */
export function dayStartMs(dateKey: string): number {
  const [y, m, d] = parseKey(dateKey);
  const utcMidnight = Date.UTC(y, m - 1, d);
  let start = utcMidnight - zoneOffsetMs(utcMidnight);
  // Saat dilimi farkı o gün değiştiyse bir kez düzelt.
  start = utcMidnight - zoneOffsetMs(start);
  return start;
}

/** Bir sonraki İstanbul gece yarısına kalan süre (ms). */
export function msUntilNextDay(now: number = Date.now()): number {
  const tomorrow = addDays(dateKeyInIstanbul(now), 1);
  return dayStartMs(tomorrow) - now;
}
