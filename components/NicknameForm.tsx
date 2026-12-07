"use client";

import { useState } from "react";
import { NICKNAME_MAX, validateNickname } from "@/lib/game/nickname";

interface Props {
  initial?: string;
  submitLabel: string;
  /** Sunucudan gelen hata (ör. engellenen nickname). */
  serverError?: string | null;
  onSubmit: (nickname: string) => void;
}

export function NicknameForm({ initial = "", submitLabel, serverError, onSubmit }: Props) {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const shownError = error ?? serverError ?? null;

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const check = validateNickname(value);
        if (!check.ok) setError(check.message);
        else onSubmit(check.nickname);
      }}
      className="flex flex-col gap-2"
    >
      <label htmlFor="nickname" className="font-semibold">
        Nickname
      </label>
      <input
        id="nickname"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setError(null);
        }}
        maxLength={NICKNAME_MAX}
        autoComplete="nickname"
        autoCapitalize="none"
        spellCheck={false}
        aria-invalid={shownError ? true : undefined}
        aria-describedby="nickname-help"
        className="h-13 rounded-xl border-2 border-line bg-surface px-4 text-lg outline-none focus:border-cobalt aria-invalid:border-coral"
      />
      <p id="nickname-help" className={"text-sm " + (shownError ? "text-coral" : "text-muted")}>
        {shownError ?? "3–16 karakter: harf, rakam ve alt çizgi. Liderlik tablosunda bu adla görünürsün."}
      </p>
      <button
        type="submit"
        className="mt-2 h-13 rounded-xl bg-cobalt text-lg font-bold text-surface transition active:scale-[0.98] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-turquoise"
      >
        {submitLabel}
      </button>
    </form>
  );
}
