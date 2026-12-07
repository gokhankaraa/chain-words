"use client";

import type { StoredResult } from "@/lib/client/storage";
import { DayCountdown } from "./DayCountdown";
import { GameIntro } from "./GameIntro";
import { Leaderboard } from "./Leaderboard";
import { Notice } from "./Notice";
import { rankSentence } from "./ResultScreen";
import { ShareButton } from "./ShareButton";
import { StreetSign } from "./StreetSign";
import { TopBar } from "./TopBar";

interface Props {
  today: string;
  nickname: string;
  /** Bugün oynandıysa sonucu; "Oyna" yerine gösterilir. */
  result: StoredResult | null;
  starting: boolean;
  error: string | null;
  refreshKey: number;
  onPlay: () => void;
  onShowResult: () => void;
  onSettings: () => void;
  onDayChange: () => void;
}

export function HomeScreen(props: Props) {
  const { today, nickname, result, starting, error, refreshKey, onPlay, onShowResult, onSettings, onDayChange } = props;

  return (
    <>
      <main className="safe-x safe-top mx-auto w-full max-w-md pb-48">
        <TopBar onSettings={onSettings}>
          <p className="truncate text-muted">
            Merhaba, <span className="font-semibold text-ink">{nickname}</span>
          </p>
        </TopBar>

        <div className="mt-4">
          <StreetSign district="Her gün 7 harf" title="Kelime Zinciri" />
        </div>

        <div className="mt-6">
          <GameIntro />
        </div>

        {result && (
          <section aria-labelledby="today-title" className="mt-7 border-l-4 border-taxi pl-4">
            <h2 id="today-title" className="font-sign text-[1.65rem] leading-tight font-extrabold">
              Bugün oynadın
            </h2>
            <p className="mt-1 text-[1.15rem] leading-snug">
              <span className="font-sign text-[1.6rem] font-extrabold">{result.score} puan</span>, {result.wordCount}{" "}
              kelime. {rankSentence(result.rank, result.total)}
            </p>
            {result.words.length > 0 && (
              <button
                type="button"
                onClick={onShowResult}
                className="mt-1 h-11 font-semibold text-plate underline underline-offset-4 dark:text-taxi"
              >
                Kelimelerini ve sonucunu gör
              </button>
            )}
          </section>
        )}

        {error && (
          <div className="mt-6">
            <Notice message={error} onRetry={result ? undefined : onPlay} />
          </div>
        )}

        <div className="mt-9">
          <Leaderboard
            today={today}
            nickname={nickname}
            mine={result && result.date === today ? result : null}
            refreshKey={refreshKey}
          />
        </div>
      </main>

      {/* Başparmak hizasında sabit eylem alanı. */}
      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-pavement/95 backdrop-blur-sm">
        <div className="safe-x safe-bottom mx-auto w-full max-w-md pt-3">
          <DayCountdown onDayChange={onDayChange} />
          {result ? (
            <ShareButton date={result.date} score={result.score} wordCount={result.wordCount} className="mt-2.5" />
          ) : (
            <button
              type="button"
              onClick={onPlay}
              disabled={starting}
              aria-describedby="play-hint"
              className="btn-taxi mt-2.5 h-16 w-full rounded-2xl font-sign text-[2rem] font-extrabold tracking-wide"
            >
              {starting ? "Hazırlanıyor…" : "Oyna"}
            </button>
          )}
          {!result && (
            <p id="play-hint" className="sr-only">
              Oyuna başlayınca 60 saniyelik süre hemen başlar.
            </p>
          )}
        </div>
      </div>
    </>
  );
}
