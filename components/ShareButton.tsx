"use client";

import { useState } from "react";
import { buildShareText, DEFAULT_SHARE_DOMAIN } from "@/lib/game/share";

const DOMAIN = process.env.NEXT_PUBLIC_SHARE_DOMAIN ?? DEFAULT_SHARE_DOMAIN;

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Güvenli olmayan bağlamda (http) Clipboard API yok: eski yöntem.
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

export function ShareButton(props: { date: string; score: number; wordCount: number; className?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const text = buildShareText({ date: props.date, score: props.score, wordCount: props.wordCount, domain: DOMAIN });

  return (
    <button
      type="button"
      onClick={async () => {
        setState((await copy(text)) ? "copied" : "failed");
        setTimeout(() => setState("idle"), 2000);
      }}
      className={
        "h-12 rounded-xl bg-cobalt px-5 font-semibold text-surface transition active:scale-[0.98] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-turquoise " +
        (props.className ?? "")
      }
    >
      <span aria-live="polite">
        {state === "copied" ? "Panoya kopyalandı" : state === "failed" ? "Kopyalanamadı" : "Sonucu paylaş"}
      </span>
    </button>
  );
}
