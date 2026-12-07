"use client";

import type { ReactNode } from "react";
import { useTheme } from "@/lib/client/use-theme";
import { GearIcon, MoonIcon, SunIcon } from "./Icons";

const iconButton =
  "grid size-11 place-items-center rounded-full text-ink transition hover:bg-line/60 active:scale-95";

export function ThemeToggle() {
  const { dark, toggle } = useTheme();
  return (
    <button
      type="button"
      onClick={toggle}
      className={iconButton}
      aria-label={dark ? "Açık temaya geç" : "Koyu temaya geç"}
      title={dark ? "Açık tema" : "Koyu tema"}
    >
      {dark ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}

interface Props {
  children?: ReactNode;
  onSettings?: () => void;
}

/** Üst çubuk: solda bağlama özel içerik, sağda tema ve ayarlar. */
export function TopBar({ children, onSettings }: Props) {
  return (
    <header className="flex min-h-11 items-center justify-between gap-2">
      <div className="min-w-0 flex-1">{children}</div>
      <div className="-mr-2 flex items-center">
        <ThemeToggle />
        {onSettings && (
          <button type="button" onClick={onSettings} className={iconButton} aria-label="Ayarlar" title="Ayarlar">
            <GearIcon />
          </button>
        )}
      </div>
    </header>
  );
}
