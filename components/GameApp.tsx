"use client";

import { useCallback, useEffect, useState } from "react";
import type { AlreadyPlayedResponse, FinishResponse, GameStateResponse } from "@/lib/api-types";
import { ApiError, api } from "@/lib/client/api";
import { storage, type StoredResult } from "@/lib/client/storage";
import { dateKeyInIstanbul } from "@/lib/game/date";
import { GameBoard } from "./GameBoard";
import { Home } from "./Home";
import { NicknameForm } from "./NicknameForm";
import { ResultView } from "./ResultView";
import { SettingsDialog } from "./SettingsDialog";

type View =
  | { name: "boot" }
  | { name: "nickname"; error?: string }
  | { name: "home" }
  | { name: "playing"; game: GameStateResponse; clockOffset: number }
  | { name: "result"; result: StoredResult };

const toStored = (r: FinishResponse): StoredResult => ({
  date: r.date,
  nickname: r.nickname,
  score: r.score,
  wordCount: r.wordCount,
  rank: r.rank,
  total: r.total,
  words: r.words,
});

/** Uygulamanın ekran akışı: nickname → ana ekran → oyun → sonuç. */
export function GameApp() {
  const [view, setView] = useState<View>({ name: "boot" });
  const [nickname, setNickname] = useState("");
  const [today, setToday] = useState<string | null>(null);
  const [result, setResult] = useState<StoredResult | null>(null);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadToday = useCallback(async () => {
    try {
      const daily = await api.daily();
      setToday(daily.date);
      return daily.date;
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Günün harfleri yüklenemedi.");
      const fallback = dateKeyInIstanbul();
      setToday(fallback);
      return fallback;
    }
  }, []);

  const handleFinished = useCallback((res: FinishResponse) => {
    const stored = toStored(res);
    storage.setResult(stored);
    storage.setActiveGame(null);
    setResult(stored);
    setRefreshKey((k) => k + 1);
    setView({ name: "result", result: stored });
  }, []);

  // Açılış: nickname, günün tarihi ve yarım kalmış bir oyun var mı?
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const date = await loadToday();
      const saved = storage.getNickname();
      if (cancelled) return;
      if (!saved) return setView({ name: "nickname" });

      setNickname(saved);
      setResult(storage.getResult(date, saved));

      const active = storage.getActiveGame();
      if (active) {
        try {
          const game = await api.game(active.gameId);
          const offset = game.serverNow - Date.now();
          if (!game.finished && game.serverNow < game.startedAt + game.durationMs) {
            if (!cancelled) setView({ name: "playing", game, clockOffset: offset });
            return;
          }
          const finished = await api.finish(active.gameId);
          if (!cancelled) handleFinished(finished);
          return;
        } catch {
          storage.setActiveGame(null);
        }
      }
      if (!cancelled) setView({ name: "home" });
    })();
    return () => {
      cancelled = true;
    };
  }, [loadToday, handleFinished]);

  const play = useCallback(async () => {
    setStarting(true);
    setError(null);
    try {
      const game = await api.start(nickname);
      storage.setActiveGame({ gameId: game.gameId, date: game.date });
      setView({ name: "playing", game, clockOffset: game.serverNow - Date.now() });
    } catch (err) {
      if (err instanceof ApiError && err.code === "ALREADY_PLAYED") {
        const body = err.body as unknown as AlreadyPlayedResponse;
        if (body.standing) {
          const stored: StoredResult = { date: body.date, nickname, words: [], ...body.standing };
          storage.setResult(stored);
          setResult(stored);
        } else {
          setError("Bu nickname ile bugün zaten oynandı.");
        }
      } else if (err instanceof ApiError && err.code.startsWith("NICKNAME_")) {
        setView({ name: "nickname", error: err.message });
      } else {
        setError(err instanceof ApiError ? err.message : "Oyun başlatılamadı.");
      }
    } finally {
      setStarting(false);
    }
  }, [nickname]);

  const saveNickname = useCallback(
    (n: string) => {
      storage.setNickname(n);
      setNickname(n);
      setError(null);
      setResult(today ? storage.getResult(today, n) : null);
      setView({ name: "home" });
    },
    [today],
  );

  const rollover = useCallback(async () => {
    const date = await loadToday();
    setResult(storage.getResult(date, nickname));
    setRefreshKey((k) => k + 1);
  }, [loadToday, nickname]);

  switch (view.name) {
    case "boot":
      return (
        <main className="grid min-h-dvh place-items-center">
          <p className="text-muted">Yükleniyor…</p>
        </main>
      );

    case "nickname":
      return (
        <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-8 px-4 py-10">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight">Kelime Zinciri</h1>
            <p className="mt-3 text-lg text-pretty">
              Her gün herkese aynı 7 harf. 60 saniyede bu harflerle bulabildiğin kadar Türkçe kelime bul.
            </p>
          </div>
          <NicknameForm initial={nickname} submitLabel="Devam et" serverError={view.error} onSubmit={saveNickname} />
        </main>
      );

    case "playing":
      return <GameBoard game={view.game} clockOffset={view.clockOffset} onFinished={handleFinished} />;

    case "result":
      return <ResultView result={view.result} today={today ?? view.result.date} onHome={() => setView({ name: "home" })} />;

    case "home":
      return (
        <>
          <Home
            today={today}
            nickname={nickname}
            result={result}
            starting={starting}
            error={error}
            refreshKey={refreshKey}
            onPlay={play}
            onSettings={() => setSettingsOpen(true)}
            onRollover={rollover}
          />
          {settingsOpen && (
            <SettingsDialog nickname={nickname} onNickname={saveNickname} onClose={() => setSettingsOpen(false)} />
          )}
        </>
      );
  }
}
