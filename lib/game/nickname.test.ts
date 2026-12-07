import { describe, expect, it } from "vitest";
import { foldForFilter, isBlockedNickname, nicknameKey, validateNickname } from "./nickname";

describe("nickname doğrulama", () => {
  it("geçerli nickname'leri kabul eder (Türkçe harfler dahil)", () => {
    for (const n of ["ali", "Gökhan_34", "ŞİMŞEK", "ıspanak99", "a_b"]) {
      expect(validateNickname(n)).toMatchObject({ ok: true });
    }
  });

  it("uzunluk 3–16 olmalı", () => {
    expect(validateNickname("ab")).toMatchObject({ ok: false, error: "LENGTH" });
    expect(validateNickname("a".repeat(17))).toMatchObject({ ok: false, error: "LENGTH" });
    expect(validateNickname("ğğğğğğğğğğğğğğğğ")).toMatchObject({ ok: true }); // 16 harf
  });

  it("harf/rakam/alt çizgi dışını reddeder", () => {
    for (const n of ["ali veli", "ali-veli", "ali!", "émile", "😀😀😀"]) {
      expect(validateNickname(n)).toMatchObject({ ok: false, error: "CHARS" });
    }
  });

  it("büyük/küçük harf duyarsız anahtar Türkçe locale ile üretilir", () => {
    expect(nicknameKey("ALİ")).toBe(nicknameKey("ali"));
    expect(nicknameKey("ALI")).toBe("alı");
    expect(nicknameKey("ALI")).not.toBe(nicknameKey("ali"));
  });
});

describe("küfür filtresi", () => {
  it("listedeki kelimeleri içeren nickname'leri engeller", () => {
    expect(isBlockedNickname("orospu_cocugu")).toBe(true);
    expect(isBlockedNickname("SİKTİR")).toBe(true);
    expect(isBlockedNickname("s1kt1r")).toBe(true);
    expect(isBlockedNickname("siiiktir")).toBe(true);
    expect(isBlockedNickname("pezev3nk")).toBe(true);
  });

  it("kısa kökleri yalnızca tam parça olarak engeller", () => {
    expect(isBlockedNickname("aq")).toBe(true);
    expect(isBlockedNickname("kral_amk")).toBe(true);
    expect(isBlockedNickname("amk34")).toBe(true);
    expect(isBlockedNickname("Beşiktaş")).toBe(false);
    expect(isBlockedNickname("besiktas1903")).toBe(false);
    expect(isBlockedNickname("götürücü")).toBe(false);
    expect(isBlockedNickname("akvaryum")).toBe(false);
    expect(isBlockedNickname("kemal")).toBe(false);
  });

  it("filtre sadeleştirmesi", () => {
    expect(foldForFilter("Şİ1Ş_E")).toBe("sise");
  });

  it("validateNickname filtreyi uygular", () => {
    expect(validateNickname("pic_kurusu")).toMatchObject({ ok: false, error: "BLOCKED" });
  });
});
