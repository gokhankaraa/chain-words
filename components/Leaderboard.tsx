"use client";

import { useEffect, useState } from "react";
import type { LeaderboardResponse } from "@/lib/api-types";
import { api, errorMessage } from "@/lib/client/api";
import { addDays } from "@/lib/game/date";
import { nicknameKey } from "@/lib/game/nickname";
import { RefreshIcon } from "./Icons";

type Tab = "today" | "yesterday";

interface MyStanding {
  rank: number | null;
  score: number;
  wordCount: number;
}

interface Props {
  today: string;
  nickname: string;
  /** Bugünkü sonucun; ilk 50'de değilsen tablonun altında gösterilir. */
  mine?: MyStanding | null;
  /** Değiştiğinde tablo yeniden yüklenir (ör. oyun bitince). */
  refreshKey?: number;
}

type Loaded = { key: string; data: LeaderboardResponse } | { key: string; error: string };

export function Leaderboard({ today, nickname, mine, refreshKey = 0 }: Props) {
  const [tab, setTab] = useState<Tab>("today");
  const [nonce, setNonce] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  const date = tab === "today" ? today : addDays(today, -1);
  const requestKey = `${date}#${refreshKey}#${nonce}`;

  useEffect(() => {
    let cancelled = false;
    api.leaderboard(date).then(
      (data) => !cancelled && setLoaded({ key: requestKey, data }),
      (err: unknown) =>
        !cancelled && setLoaded({ key: requestKey, error: errorMessage(err, "Sıralama yüklenemedi.") }),
    );
    return () => {
      cancelled = true;
    };
  }, [date, requestKey]);

  const current = loaded?.key === requestKey ? loaded : null;
  const myKey = nicknameKey(nickname);
  const entries = current && "data" in current ? current.data.entries : null;
  const listed = entries?.some((e) => nicknameKey(e.nickname) === myKey) ?? false;
  const showMine = tab === "today" && mine && mine.rank !== null && entries && !listed;

  return (
    <section aria-labelledby="lb-title">
      <div className="flex items-center justify-between gap-3">
        <h2 id="lb-title" className="font-sign text-[1.65rem] leading-none font-extrabold">
          Sıralama
        </h2>
        <div className="flex items-center gap-1">
          <div className="flex rounded-full bg-line/60 p-1" role="group" aria-label="Gün seç">
            {(["today", "yesterday"] as const).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={tab === t}
                onClick={() => setTab(t)}
                className="h-9 min-w-[4.5rem] rounded-full px-3 text-[0.95rem] font-semibold text-muted aria-pressed:bg-plate aria-pressed:text-plate-ink"
              >
                {t === "today" ? "Bugün" : "Dün"}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setNonce((n) => n + 1)}
            className="-mr-2 grid size-11 place-items-center rounded-full text-muted hover:text-ink"
            aria-label="Sıralamayı yenile"
            title="Yenile"
          >
            <RefreshIcon width={18} height={18} />
          </button>
        </div>
      </div>

      <div className="mt-3 min-h-40" aria-busy={!current}>
        {!current && (
          <ol aria-label="Yükleniyor" className="animate-pulse">
            {[0, 1, 2].map((i) => (
              <li key={i} className="flex h-12 items-center gap-3 border-b border-line">
                <span className="h-4 w-6 rounded bg-line" />
                <span className="h-4 flex-1 rounded bg-line" />
                <span className="h-4 w-10 rounded bg-line" />
              </li>
            ))}
          </ol>
        )}

        {current && "error" in current && (
          <div role="alert" className="py-4">
            <p className="text-pretty">{current.error}</p>
            <button
              type="button"
              onClick={() => setNonce((n) => n + 1)}
              className="mt-2 font-semibold text-plate underline underline-offset-4 dark:text-taxi"
            >
              Tekrar dene
            </button>
          </div>
        )}

        {entries && entries.length === 0 && (
          <p className="py-4 text-muted">
            {tab === "today" ? "Bugün henüz kimse oynamadı. İlk sıra boş." : "Dün kimse oynamamış."}
          </p>
        )}

        {entries && entries.length > 0 && (
          <ol aria-label={tab === "today" ? "Bugünün sıralaması" : "Dünün sıralaması"}>
            {entries.map((e) => (
              <Row key={e.nickname} {...e} me={nicknameKey(e.nickname) === myKey} />
            ))}
            {showMine && (
              <>
                <li aria-hidden className="py-1 text-center text-muted">
                  ⋮
                </li>
                <Row rank={mine.rank ?? 0} nickname={nickname} score={mine.score} wordCount={mine.wordCount} me />
              </>
            )}
          </ol>
        )}

        {current && "data" in current && current.data.total > current.data.entries.length && (
          <p className="mt-2 text-sm text-muted">Toplam {current.data.total} oyuncu; ilk 50 gösteriliyor.</p>
        )}
      </div>
    </section>
  );
}

interface RowProps {
  rank: number;
  nickname: string;
  score: number;
  wordCount: number;
  me: boolean;
}

function Row({ rank, nickname, score, wordCount, me }: RowProps) {
  return (
    <li
      aria-current={me ? "true" : undefined}
      className={
        "flex min-h-12 items-center gap-3 border-b border-line px-1 " +
        (me ? "-mx-2 rounded-lg border-transparent bg-taxi px-3 text-taxi-ink" : "")
      }
    >
      <span className={"tabular w-7 shrink-0 text-right font-sign text-xl font-bold " + (me ? "" : "text-muted")}>
        {rank}
      </span>
      <span className="min-w-0 flex-1 truncate text-[1.05rem] font-semibold">
        {nickname}
        {me && <span className="ml-2 text-sm font-medium">(sen)</span>}
      </span>
      <span className={"tabular text-sm " + (me ? "" : "text-muted")}>{wordCount} kelime</span>
      <span className="tabular w-12 text-right font-sign text-[1.35rem] font-extrabold">
        {score}
        <span className="sr-only"> puan</span>
      </span>
    </li>
  );
}
