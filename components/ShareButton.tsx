"use client";

import { useRef, useState } from "react";
import { buildShareText } from "@/lib/game/share";

/** Panoya kopyalar; https olmayan bağlamlarda (ör. LAN üzerinden http) eski yönteme düşer. */
async function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {}
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.top = "0";
  area.style.left = "0";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  area.setSelectionRange(0, text.length);
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {}
  area.remove();
  return ok;
}

interface Props {
  date: string;
  score: number;
  wordCount: number;
  className?: string;
}

export function ShareButton({ date, score, wordCount, className = "" }: Props) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const text = buildShareText({ date, score, wordCount, domain: process.env.NEXT_PUBLIC_SHARE_DOMAIN });

  const share = async () => {
    const ok = await copyText(text);
    setState(ok ? "copied" : "failed");
    if (timer.current) clearTimeout(timer.current);
    if (ok) timer.current = setTimeout(() => setState("idle"), 2200);
  };

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => void share()}
        className="btn-taxi h-14 w-full rounded-2xl font-sign text-[1.35rem] font-bold tracking-wide"
      >
        {state === "copied" ? "Kopyalandı" : "Sonucu paylaş"}
      </button>
      <p role="status" className="sr-only">
        {state === "copied" ? "Sonuç metni panoya kopyalandı." : ""}
      </p>
      {state === "failed" && (
        <div className="mt-3">
          <label htmlFor="share-text" className="text-sm text-muted">
            Kopyalanamadı. Metni seçip kendin kopyala:
          </label>
          <input
            id="share-text"
            readOnly
            value={text}
            onFocus={(e) => e.currentTarget.select()}
            className="mt-1 w-full rounded-lg border-2 border-line bg-surface px-3 py-2 text-sm"
          />
        </div>
      )}
    </div>
  );
}
