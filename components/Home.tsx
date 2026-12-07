"use client";

import type { StoredResult } from "@/lib/client/storage";
import { formatDateTr } from "@/lib/game/date";
import { DayCountdown } from "./DayCountdown";
import { Leaderboard } from "./Leaderboard";
import { ShareButton } from "./ShareButton";

interface Props {
  today: string | null;
  nickname: string;
  result: StoredResult | null;
  starting: boolean;
  error: string | null;
  refreshKey: number;
  onPlay: () => void;
  onSettings: () => void;
  onRollover: () => void;
}

export function Home({ today, nickname, result, starting, error, refreshKey, onPlay, onSettings, onRollover }: Props) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-8 px-4 pt-6 pb-12">
      <header className="flex items-center justify-between">
        <p className="text-muted">
          Merhaba, <span className="font-semibold text-ink">{nickname}</span>
        </p>
        <button
          type="button"
          onClick={onSettings}
          className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-turquoise"
        >
          Ayarlar
        </button>
      </header>

      <section className="flex flex-col items-center text-center">
        <h1 className="text-4xl font-extrabold tracking-tight">Kelime Zinciri</h1>
        <p className="mt-1 text-muted">{today ? formatDateTr(today) : " "}</p>

        {/* Günün harfleri, oyun başlayana kadar ters çevrili */}
        <div className="mt-6 flex justify-center gap-1.5" aria-hidden>
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i} className="tile tile-blank block aspect-square w-[min(11vw,3rem)] rounded-lg" />
          ))}
        </div>

        {result ? (
          <div className="mt-6 w-full rounded-2xl border border-line bg-surface p-5">
            <p className="text-muted">Bugünkü sonucun</p>
            <p className="mt-1 leading-none">
              <span className="tabular text-5xl font-extrabold text-cobalt">{result.score}</span>
              <span className="ml-1.5 text-muted">puan</span>
            </p>
            <p className="mt-2">
              {result.wordCount} kelime{result.rank ? `, ${result.total} oyuncu arasında ${result.rank}.` : ""}
            </p>
            <ShareButton className="mt-4 w-full" date={result.date} score={result.score} wordCount={result.wordCount} />
          </div>
        ) : (
          <>
            <p className="mt-5 max-w-xs text-pretty">
              7 harf, 60 saniye. Bu harflerle bulabildiğin kadar kelime yaz; uzun kelimeler çok daha fazla puan getirir.
            </p>
            <button
              type="button"
              onClick={onPlay}
              disabled={starting || !today}
              className="mt-6 h-16 w-full rounded-2xl bg-cobalt text-2xl font-extrabold text-surface transition active:scale-[0.98] disabled:opacity-60 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-turquoise"
            >
              {starting ? "Başlıyor…" : "Oyna"}
            </button>
            <p className="mt-2 text-sm text-muted">Süre, Oyna’ya bastığın anda başlar.</p>
          </>
        )}

        {error && (
          <p role="alert" className="mt-4 text-coral">
            {error}
          </p>
        )}

        <div className="mt-5">
          <DayCountdown onRollover={onRollover} />
        </div>
      </section>

      {today && <Leaderboard today={today} nickname={nickname} refreshKey={refreshKey} />}
    </main>
  );
}
