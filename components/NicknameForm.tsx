"use client";

import { useId, useState, type FormEvent } from "react";
import { NICKNAME_MAX, NICKNAME_MIN, validateNickname } from "@/lib/game/nickname";

interface Props {
  initial?: string;
  submitLabel: string;
  /** Sunucudan dönen nickname hatası (ör. NICKNAME_BLOCKED). */
  serverError?: string;
  onSubmit: (nickname: string) => void;
}

export function NicknameForm({ initial = "", submitLabel, serverError, onSubmit }: Props) {
  const [value, setValue] = useState(initial);
  const [touched, setTouched] = useState(false);
  const id = useId();

  const check = validateNickname(value);
  const localError = touched && !check.ok ? check.message : null;
  const error = localError ?? (value === initial ? serverError : undefined) ?? null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (check.ok) onSubmit(check.nickname);
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      <div>
        <label htmlFor={`${id}-nick`} className="font-sign text-xl font-bold">
          Takma adın
        </label>
        <p id={`${id}-hint`} className="text-[0.95rem] text-muted">
          {NICKNAME_MIN}–{NICKNAME_MAX} karakter: harf, rakam ya da alt çizgi. Sıralamada bu ad görünür.
        </p>
      </div>
      <input
        id={`${id}-nick`}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        maxLength={32}
        autoComplete="nickname"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="go"
        aria-invalid={error ? true : undefined}
        aria-describedby={`${id}-hint${error ? ` ${id}-err` : ""}`}
        placeholder="ör. kelimeci_34"
        className={
          "h-14 w-full rounded-xl border-2 bg-surface px-4 text-xl font-semibold placeholder:font-normal placeholder:text-muted/70 focus-visible:outline-offset-2 " +
          (error ? "border-flag" : "border-line focus:border-plate")
        }
      />
      <p id={`${id}-err`} className="min-h-6 text-[0.95rem] font-medium text-flag" aria-live="polite">
        {error}
      </p>
      <button type="submit" className="btn-taxi h-14 w-full rounded-2xl font-sign text-[1.35rem] font-bold tracking-wide">
        {submitLabel}
      </button>
    </form>
  );
}
