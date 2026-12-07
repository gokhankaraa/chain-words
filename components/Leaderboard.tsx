"use client";

import { useEffect, useState } from "react";
import type { LeaderboardResponse } from "@/lib/api-types";
import { ApiError, api } from "@/lib/client/api";
import { addDays } from "@/lib/game/date";
import { nicknameKey } from "@/lib/game/nickname";

type Tab = "today" | "yesterday";

/** Bugünün/dünün ilk 50'si. Kendi satırın vurgulanır. */
export function Leaderboard({ today, nickname, refreshKey = 0 }: { today: string; nickname: string; refreshKey?: number }) {
  const [tab, setTab] = useState<Tab>("today");
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const date = tab === "today" ? today : addDays(today, -1);
  const myKey = nicknameKey(nickname);

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    api.leaderboard(date).then(
      (res) => {
        if (cancelled) return;
        setData(res);
        setError(null);
      },
      (err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : "Liderlik tablosu yüklenemedi.");
      },
    );
    return () => {
      cancelled = true;
    };
  }, [date, refreshKey, attempt]);

  const shown = data?.date === date ? data : null;

  return (
    <section aria-labelledby="leaderboard-title" className="w-full">
      <div className="mb-3 flex items-end justify-between gap-3">
        <h2 id="leaderboard-title" className="text-xl font-bold">
          Liderlik tablosu
        </h2>
        <div role="tablist" aria-label="Gün" className="flex rounded-lg border border-line p-0.5 text-sm">
          {(["today", "yesterday"] as const).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={
                "rounded-md px-3 py-1.5 font-medium transition focus-visible:outline-2 focus-visible:outline-turquoise " +
                (tab === t ? "bg-cobalt text-surface" : "text-muted hover:text-ink")
              }
            >
              {t === "today" ? "Bugün" : "Dün"}
            </button>
          ))}
        </div>
      </div>

      {error && !shown ? (
        <div className="rounded-xl border border-line p-4 text-sm">
          <p>{error}</p>
          <button className="mt-2 font-semibold text-cobalt underline" onClick={() => setAttempt((n) => n + 1)}>
            Tekrar dene
          </button>
        </div>
      ) : !shown ? (
        <p className="py-6 text-center text-sm text-muted">Yükleniyor…</p>
      ) : shown.entries.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">
          {tab === "today" ? "Bugün henüz kimse oynamadı. İlk skor senin olabilir." : "Dün kimse oynamamış."}
        </p>
      ) : (
        <>
          <ol className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {shown.entries.map((e) => {
              const mine = nicknameKey(e.nickname) === myKey;
              return (
                <li
                  key={e.nickname}
                  aria-current={mine ? "true" : undefined}
                  className={
                    "grid grid-cols-[2.25rem_1fr_auto] items-center gap-2 px-3 py-2.5 " +
                    (mine ? "bg-turquoise/15 font-semibold" : "")
                  }
                >
                  <span className={"tabular text-right " + (e.rank <= 3 ? "font-bold text-cobalt" : "text-muted")}>
                    {e.rank}.
                  </span>
                  <span className="truncate">
                    {e.nickname}
                    {mine && <span className="ml-1.5 text-xs font-medium text-turquoise">(sen)</span>}
                    <span className="ml-2 text-xs font-normal text-muted">{e.wordCount} kelime</span>
                  </span>
                  <span className="tabular text-lg font-bold">{e.score}</span>
                </li>
              );
            })}
          </ol>
          {shown.total > shown.entries.length && (
            <p className="mt-2 text-center text-xs text-muted">Toplam {shown.total} oyuncu</p>
          )}
        </>
      )}
    </section>
  );
}
