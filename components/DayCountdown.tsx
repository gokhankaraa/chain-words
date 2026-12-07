"use client";

import { useEffect, useState } from "react";
import { msUntilNextDay } from "@/lib/game/date";

function format(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

/** Türkiye saatiyle gece yarısına geri sayım. Süre dolunca onRollover çağrılır. */
export function DayCountdown({ onRollover }: { onRollover: () => void }) {
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    let fired = false;
    const tick = () => {
      const ms = msUntilNextDay();
      setRemaining(ms);
      if (ms <= 1000 && !fired) {
        fired = true;
        setTimeout(onRollover, 1500);
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [onRollover]);

  return (
    <p className="text-sm text-muted">
      Yeni harfler <span className="tabular font-semibold text-ink">{remaining === null ? "--:--:--" : format(remaining)}</span> sonra
    </p>
  );
}
