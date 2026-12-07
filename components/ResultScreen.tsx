"use client";

import type { StoredResult } from "@/lib/client/storage";
import { formatDateTr } from "@/lib/game/date";
import { toUpperTr } from "@/lib/game/turkish";
import { DayCountdown } from "./DayCountdown";
import { ArrowLeftIcon } from "./Icons";
import { Leaderboard } from "./Leaderboard";
import { ShareButton } from "./ShareButton";
import { TopBar } from "./TopBar";

/** "12 oyuncu arasında 3." */
export function rankSentence(rank: number | null, total: number): string {
  if (rank === null) return "Sıralaman henüz hesaplanmadı.";
  return `${total} oyuncu arasında ${rank}.`;
}

interface Props {
  result: StoredResult;
  today: string;
  /** Oyun az önce mi bitti? */
  fresh: boolean;
  refreshKey: number;
  onHome: () => void;
  onSettings: () => void;
  onDayChange: () => void;
}

export function ResultScreen({ result, today, fresh, refreshKey, onHome, onSettings, onDayChange }: Props) {
  const { score, wordCount, words, rank, total, nickname, date } = result;

  return (
    <main className="safe-x safe-top mx-auto w-full max-w-md pb-[max(env(safe-area-inset-bottom),1.5rem)]">
      <TopBar onSettings={onSettings}>
        <button type="button" onClick={onHome} className="-ml-2 flex h-11 items-center gap-1.5 rounded-full px-2 font-semibold">
          <ArrowLeftIcon width={20} height={20} />
          Ana ekran
        </button>
      </TopBar>

      <h1 className="mt-5 text-center font-sign text-[1.65rem] font-extrabold">
        {fresh ? "Süre doldu" : "Bugünkü sonucun"}
      </h1>
      <p className="text-center text-muted">{formatDateTr(date)}</p>

      <div className="plate plate-rivets mx-auto mt-4 w-fit min-w-60 px-12 pt-3 pb-4 text-center">
        <p className="truncate font-sign text-lg font-semibold">{nickname}</p>
        <div className="mx-[-2.45rem] mt-1.5 mb-2 h-[0.13rem] bg-plate-ink" aria-hidden />
        <p className="font-sign leading-none font-extrabold">
          <span className="tabular text-[4.5rem]">{score}</span>{" "}
          <span className="text-[2rem] tracking-wide">{toUpperTr("puan")}</span>
        </p>
      </div>

      <p className="mt-5 text-center text-[1.2rem] leading-snug">
        <span className="font-semibold">{wordCount} kelime.</span> {rankSentence(rank, total)}
      </p>

      <ShareButton date={date} score={score} wordCount={wordCount} className="mt-5" />

      {words.length > 0 ? (
        <section aria-labelledby="words-title" className="mt-8">
          <h2 id="words-title" className="font-sign text-[1.65rem] font-extrabold">
            Bulduğun kelimeler
          </h2>
          <ul className="mt-2 grid grid-cols-2 gap-x-5">
            {words.map((w) => (
              <li key={w.word} className="flex items-baseline justify-between border-b border-line px-1 py-1.5">
                <span className="font-sign text-[1.3rem] font-bold tracking-wide">{toUpperTr(w.word)}</span>
                <span className="tabular text-sm font-medium text-muted">+{w.points}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        fresh && (
          <p className="mt-8 text-center text-muted text-pretty">
            Bu sefer kelime çıkmadı. Yarın yeni harflerle tekrar dene.
          </p>
        )
      )}

      <div className="mt-9">
        <Leaderboard
          today={today}
          nickname={nickname}
          mine={date === today ? { rank, score, wordCount } : null}
          refreshKey={refreshKey}
        />
      </div>

      <div className="mt-8">
        <DayCountdown onDayChange={onDayChange} />
      </div>
      <button type="button" onClick={onHome} className="btn-quiet mt-4 h-14 w-full rounded-2xl font-semibold">
        Ana ekrana dön
      </button>
    </main>
  );
}
