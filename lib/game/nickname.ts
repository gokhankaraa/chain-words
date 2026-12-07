import { BLOCKED_SUBSTRINGS, BLOCKED_TOKENS } from "../blocked-words";
import { toLowerTr } from "./turkish";

export const NICKNAME_MIN = 3;
export const NICKNAME_MAX = 16;

/** Harf (Türkçe harfler dahil), rakam ve alt çizgi. */
const NICKNAME_CHARS = /^[A-Za-z0-9_çğıöşüÇĞİÖŞÜ]+$/u;

export type NicknameError = "LENGTH" | "CHARS" | "BLOCKED";

export type NicknameResult =
  | { ok: true; nickname: string; key: string }
  | { ok: false; error: NicknameError; message: string };

const MESSAGES: Record<NicknameError, string> = {
  LENGTH: `Nickname ${NICKNAME_MIN}–${NICKNAME_MAX} karakter olmalı.`,
  CHARS: "Sadece harf, rakam ve alt çizgi (_) kullanabilirsin.",
  BLOCKED: "Bu nickname uygun değil, başka bir tane dene.",
};

/**
 * Büyük/küçük harf duyarsız benzersizlik anahtarı. Türkçe locale ile:
 * "ALİ", "Ali", "ali" aynı kişidir; "ALI" (→ "alı") ise farklıdır.
 */
export function nicknameKey(nickname: string): string {
  return toLowerTr(nickname.normalize("NFC").trim());
}

const ASCII_FOLD: Record<string, string> = {
  ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u",
  "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "8": "b", "9": "g",
};

/** Filtre karşılaştırması için sadeleştirme (bkz. lib/blocked-words.ts). */
export function foldForFilter(text: string): string {
  return toLowerTr(text.normalize("NFC"))
    .replace(/[çğıöşü0-9]/g, (c) => ASCII_FOLD[c] ?? c)
    .replace(/[^a-z]/g, "")
    .replace(/(.)\1+/g, "$1");
}

const foldedSubstrings = BLOCKED_SUBSTRINGS.map(foldForFilter).filter(Boolean);
const foldedTokens = new Set(BLOCKED_TOKENS.map(foldForFilter).filter(Boolean));

export function isBlockedNickname(nickname: string): boolean {
  const folded = foldForFilter(nickname);
  if (foldedSubstrings.some((bad) => folded.includes(bad))) return true;
  const tokens = toLowerTr(nickname).split(/[_0-9]+/).map(foldForFilter).filter(Boolean);
  return tokens.some((t) => foldedTokens.has(t)) || foldedTokens.has(folded);
}

export function validateNickname(raw: string): NicknameResult {
  const nickname = raw.normalize("NFC").trim();
  const length = Array.from(nickname).length;
  const fail = (error: NicknameError): NicknameResult => ({ ok: false, error, message: MESSAGES[error] });

  if (length < NICKNAME_MIN || length > NICKNAME_MAX) return fail("LENGTH");
  if (!NICKNAME_CHARS.test(nickname)) return fail("CHARS");
  if (isBlockedNickname(nickname)) return fail("BLOCKED");
  return { ok: true, nickname, key: nicknameKey(nickname) };
}
