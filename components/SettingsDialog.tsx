"use client";

import { useEffect, useRef } from "react";
import type { Theme } from "@/lib/client/theme";
import { useTheme } from "@/lib/client/use-theme";
import { NicknameForm } from "./NicknameForm";

const THEMES: { value: Theme; label: string }[] = [
  { value: "system", label: "Sistem" },
  { value: "light", label: "Açık" },
  { value: "dark", label: "Koyu" },
];

interface Props {
  nickname: string;
  onNickname: (nickname: string) => void;
  onClose: () => void;
}

export function SettingsDialog({ nickname, onNickname, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
      aria-labelledby="settings-title"
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-3xl bg-pavement p-0 text-ink backdrop:bg-black/50 sm:m-auto sm:max-w-md sm:rounded-3xl"
    >
      <div className="safe-x safe-bottom pt-5">
        <div className="flex items-center justify-between">
          <h2 id="settings-title" className="font-sign text-3xl font-extrabold">
            Ayarlar
          </h2>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            className="-mr-2 h-11 rounded-full px-3 font-semibold text-muted hover:text-ink"
          >
            Kapat
          </button>
        </div>

        <fieldset className="mt-5">
          <legend className="font-sign text-xl font-bold">Görünüm</legend>
          <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl bg-line/60 p-1">
            {THEMES.map((t) => (
              <label
                key={t.value}
                className="relative grid h-11 cursor-pointer place-items-center rounded-lg font-semibold has-checked:bg-plate has-checked:text-plate-ink has-focus-visible:outline-3 has-focus-visible:outline-focus"
              >
                <input
                  type="radio"
                  name="theme"
                  value={t.value}
                  checked={theme === t.value}
                  onChange={() => setTheme(t.value)}
                  className="sr-only"
                />
                {t.label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-7">
          <NicknameForm
            initial={nickname}
            submitLabel="Takma adı kaydet"
            onSubmit={(n) => {
              onNickname(n);
              ref.current?.close();
            }}
          />
          <p className="mt-3 text-sm text-muted text-pretty">
            Her takma ad günde bir kez oynayabilir. Adını değiştirmek bugünkü sonucunu silmez; o sonuç eski adınla
            sıralamada kalır.
          </p>
        </div>
      </div>
    </dialog>
  );
}
