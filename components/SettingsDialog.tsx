"use client";

import { useEffect, useRef, useState } from "react";
import { applyTheme, readTheme, type Theme } from "@/lib/client/theme";
import { NicknameForm } from "./NicknameForm";

const THEMES: { value: Theme; label: string }[] = [
  { value: "system", label: "Sistem" },
  { value: "light", label: "Açık" },
  { value: "dark", label: "Koyu" },
];

export function SettingsDialog(props: { nickname: string; onNickname: (n: string) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [theme, setTheme] = useState<Theme>(readTheme);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={props.onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      className="m-auto w-[min(26rem,calc(100%-2rem))] rounded-2xl bg-glaze p-0 text-ink backdrop:bg-ink/40"
    >
      <div className="flex flex-col gap-6 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Ayarlar</h2>
          <button
            onClick={() => ref.current?.close()}
            className="rounded-lg px-2 py-1 text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-turquoise"
          >
            Kapat
          </button>
        </div>

        <fieldset>
          <legend className="mb-2 font-semibold">Tema</legend>
          <div className="grid grid-cols-3 rounded-xl border border-line p-1">
            {THEMES.map((t) => (
              <label
                key={t.value}
                className={
                  "cursor-pointer rounded-lg py-2 text-center text-sm font-medium has-focus-visible:outline-2 has-focus-visible:outline-turquoise " +
                  (theme === t.value ? "bg-cobalt text-surface" : "text-muted")
                }
              >
                <input
                  type="radio"
                  name="theme"
                  value={t.value}
                  checked={theme === t.value}
                  onChange={() => {
                    setTheme(t.value);
                    applyTheme(t.value);
                  }}
                  className="sr-only"
                />
                {t.label}
              </label>
            ))}
          </div>
        </fieldset>

        <NicknameForm
          initial={props.nickname}
          submitLabel="Nickname’i kaydet"
          onSubmit={(n) => {
            props.onNickname(n);
            ref.current?.close();
          }}
        />
        <p className="-mt-3 text-sm text-muted">
          Her nickname günde bir kez oynayabilir. Yeni nickname’in liderlik tablosunda ayrı bir oyuncu olarak görünür.
        </p>
      </div>
    </dialog>
  );
}
