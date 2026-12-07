"use client";

import { useEffect, useRef } from "react";
import { useNow } from "@/lib/client/clock";
import { msUntilNextDay } from "@/lib/game/date";

const pad = (n: number) => String(n).padStart(2, "0");

function format(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(total / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
}

interface Props {
  /** İstanbul'da gün değiştiğinde bir kez çağrılır. */
  onDayChange?: () => void;
}

/** "Yeni harfler 04:12:33 sonra" — İstanbul gece yarısına geri sayım. */
export function DayCountdown({ onDayChange }: Props) {
  const now = useNow(1000);
  const left = now === null ? null : msUntilNextDay(now);
  const lastLeft = useRef<number | null>(null);

  // Kalan süre aniden büyürse gün değişmiştir.
  useEffect(() => {
    if (left === null) return;
    const prev = lastLeft.current;
    lastLeft.current = left;
    if (prev !== null && left > prev + 60_000) onDayChange?.();
  }, [left, onDayChange]);

  return (
    <p className="text-center text-[0.95rem] text-muted">
      Yeni harfler{" "}
      <span className="tabular font-sign text-lg font-bold text-ink">{left === null ? "--:--:--" : format(left)}</span>{" "}
      sonra
    </p>
  );
}
