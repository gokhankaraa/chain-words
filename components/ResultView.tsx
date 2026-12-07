"use client";

import type { StoredResult } from "@/lib/client/storage";
import { formatDateTr } from "@/lib/game/date";
import { toUpperTr } from "@/lib/game/turkish";
import { Leaderboard } from "./Leaderboard";
import { ShareButton } from "./ShareButton";

function rankText(r: StoredResult) {
  if (!r.rank) return "Sıralaman hesaplanamadı.";
  return `${r.total} oyuncu arasında ${r.rank}. sıradasın.`;
}

/** Oyun bittikten sonraki tam ekran sonuç. */
export function ResultView({ result, today, onHome }: { result: StoredResult; today: string; onHome: () => void }) {
  const sorted = [...result.words].sort((a, b) => b.points - a.points || a.word.localeCompare(b.word, "tr"));

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-8 px-4 pt-10 pb-12">
      <section className="text-center">
        <p className="text-muted">Kelime Zinciri, {formatDateTr(result.date)}</p>
        <p className="mt-3 leading-none">
          <span className="tabular text-7xl font-extrabold text-cobalt">{result.score}</span>
          <span className="ml-2 text-xl text-muted">puan</span>
        </p>
        <p className="mt-3 text-lg">
          {result.wordCount} kelime buldun. {rankText(result)}
        </p>
        <div className="mt-6 grid grid-cols-2 gap-2.5">
          <ShareButton date={result.date} score={result.score} wordCount={result.wordCount} />
          <button
            type="button"
            onClick={onHome}
            className="h-12 rounded-xl border-2 border-line font-semibold focus-visible:outline-3 focus-visible:outline-turquoise"
          >
            Ana sayfa
          </button>
        </div>
      </section>

      {sorted.length > 0 && (
        <section aria-labelledby="words-title">
          <h2 id="words-title" className="mb-3 text-xl font-bold">
            Kelimelerin
          </h2>
          <ul className="flex flex-wrap gap-1.5">
            {sorted.map((w) => (
              <li key={w.word} className="rounded-lg border border-line bg-surface px-2.5 py-1 text-sm font-medium">
                {toUpperTr(w.word)}
                <span className="ml-1 text-xs text-muted">{w.points}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {result.date === today && <Leaderboard today={today} nickname={result.nickname} />}
    </main>
  );
}
