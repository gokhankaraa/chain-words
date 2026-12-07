"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import type { AlreadyPlayedResponse, FinishResponse, GameStateResponse } from "@/lib/api-types";
import { ApiError, api, errorMessage } from "@/lib/client/api";
import { resultFromFinish, resultFromStanding, storage, type StoredResult } from "@/lib/client/storage";
import { syncThemeClass } from "@/lib/client/theme";
import { GameScreen } from "./GameScreen";
import { HomeScreen } from "./HomeScreen";
import { NicknameScreen } from "./NicknameScreen";
import { Notice } from "./Notice";
import { ResultScreen } from "./ResultScreen";
import { SettingsDialog } from "./SettingsDialog";
import { StreetSign } from "./StreetSign";
import { TopBar } from "./TopBar";

type View =
  | { name: "boot" }
  | { name: "bootError"; message: string }
  | { name: "nickname"; error?: string }
  | { name: "home" }
  | { name: "playing"; game: GameStateResponse; clockOffset: number }
  | { name: "result"; result: StoredResult; fresh: boolean };

/** Süresi dolmak üzere olan bir oyuna geri dönmeye değmez; bitirilir. */
const RESUME_MIN_MS = 1000;

/** Uygulamanın ekran akışı: takma ad → ana ekran → oyun → sonuç. */
export function GameApp() {
  const [view, setView] = useState<View>({ name: "boot" });
  const [nickname, setNickname] = useState("");
  const [today, setToday] = useState<string | null>(null);
  const [result, setResult] = useState<StoredResult | null>(null);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Geliştirme modunda React <html> sınıfını sıfırlayabilir; temayı yeniden uygula.
  useLayoutEffect(() => syncThemeClass(), []);

  const showFinished = useCallback((res: FinishResponse) => {
    const stored = resultFromFinish(res);
    storage.setResult(stored);
    storage.setActiveGame(null);
    setResult(stored);
    setRefreshKey((k) => k + 1);
    setView({ name: "result", result: stored, fresh: true });
  }, []);

  /** Açılış: günün tarihi, kayıtlı takma ad ve yarım kalmış oyun. */
  const boot = useCallback(
    async (isCancelled: () => boolean = () => false) => {
      const saved = storage.getNickname();
      let date: string;
      try {
        date = (await api.daily()).date;
      } catch (err) {
        if (isCancelled()) return;
        // Takma ad seçimi sunucusuz yapılabilir; hata ana ekrana geçerken tekrar denenir.
        if (!saved) setView({ name: "nickname" });
        else setView({ name: "bootError", message: errorMessage(err, "Günün oyunu yüklenemedi.") });
        return;
      }
      if (isCancelled()) return;
      setToday(date);
      if (!saved) return setView({ name: "nickname" });

      setNickname(saved);
      setResult(storage.getResult(date, saved));

      const active = storage.getActiveGame();
      if (active) {
        try {
          if (active.date !== date) {
            // Dünden kalan oyun: sessizce kapat.
            await api.finish(active.gameId).catch(() => undefined);
            storage.setActiveGame(null);
          } else {
            const game = await api.game(active.gameId);
            if (isCancelled()) return;
            const left = game.startedAt + game.durationMs - game.serverNow;
            if (!game.finished && left > RESUME_MIN_MS) {
              return setView({ name: "playing", game, clockOffset: game.serverNow - Date.now() });
            }
            const finished = await api.finish(active.gameId);
            if (isCancelled()) return;
            return showFinished(finished);
          }
        } catch (err) {
          if (isCancelled()) return;
          if (err instanceof ApiError && err.status === 404) {
            storage.setActiveGame(null);
          } else {
            return setView({ name: "bootError", message: errorMessage(err, "Oyunun yüklenemedi.") });
          }
        }
      }
      if (!isCancelled()) setView({ name: "home" });
    },
    [showFinished],
  );

  useEffect(() => {
    let cancelled = false;
    // Ayrı bir görev olarak başlat: durum güncellemeleri yalnızca istekler döndükten sonra olur.
    const task = setTimeout(() => void boot(() => cancelled), 0);
    return () => {
      cancelled = true;
      clearTimeout(task);
    };
  }, [boot]);

  const retryBoot = () => {
    setView({ name: "boot" });
    void boot();
  };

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
          const stored = resultFromStanding(body.date, nickname, body.standing);
          storage.setResult(stored);
          setResult(stored);
          setRefreshKey((k) => k + 1);
        } else {
          setError("Bu takma adla bugün zaten oynandı.");
        }
      } else if (err instanceof ApiError && err.code.startsWith("NICKNAME_")) {
        setView({ name: "nickname", error: err.message });
      } else {
        setError(errorMessage(err, "Oyun başlatılamadı."));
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
      if (!today) {
        setView({ name: "boot" });
        void boot();
        return;
      }
      setResult(storage.getResult(today, n));
      setView({ name: "home" });
    },
    [today, boot],
  );

  const dayChanged = useCallback(async () => {
    try {
      const date = (await api.daily()).date;
      setToday(date);
      setResult(storage.getResult(date, nickname));
      setRefreshKey((k) => k + 1);
      setView((v) => (v.name === "result" ? { name: "home" } : v));
    } catch {}
  }, [nickname]);

  const settings = settingsOpen && (
    <SettingsDialog nickname={nickname} onNickname={saveNickname} onClose={() => setSettingsOpen(false)} />
  );

  switch (view.name) {
    case "boot":
    case "bootError":
      return (
        <main className="safe-x safe-top safe-bottom mx-auto flex min-h-dvh w-full max-w-md flex-col">
          <TopBar />
          <div className="mt-4">
            <StreetSign district="Her gün 7 harf" title="Kelime Zinciri" />
          </div>
          <div className="mt-8" aria-live="polite">
            {view.name === "boot" ? (
              <p className="text-center text-muted">Yükleniyor…</p>
            ) : (
              <Notice message={view.message} onRetry={retryBoot} />
            )}
          </div>
        </main>
      );

    case "nickname":
      return <NicknameScreen initial={nickname} serverError={view.error} onSubmit={saveNickname} />;

    case "playing":
      return <GameScreen game={view.game} clockOffset={view.clockOffset} onFinished={showFinished} />;

    case "result":
      return (
        <>
          <ResultScreen
            result={view.result}
            today={today ?? view.result.date}
            fresh={view.fresh}
            refreshKey={refreshKey}
            onHome={() => setView({ name: "home" })}
            onSettings={() => setSettingsOpen(true)}
            onDayChange={dayChanged}
          />
          {settings}
        </>
      );

    case "home":
      return (
        <>
          <HomeScreen
            today={today ?? ""}
            nickname={nickname}
            result={result}
            starting={starting}
            error={error}
            refreshKey={refreshKey}
            onPlay={() => void play()}
            onShowResult={() => result && setView({ name: "result", result, fresh: false })}
            onSettings={() => setSettingsOpen(true)}
            onDayChange={dayChanged}
          />
          {settings}
        </>
      );
  }
}
