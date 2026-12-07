"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FinishResponse, GameStateResponse } from "@/lib/api-types";
import { ApiError, api } from "@/lib/client/api";
import { MIN_WORD_LENGTH } from "@/lib/game/constants";
import { resolveKey } from "@/lib/game/keyboard";
import { toUpperTr } from "@/lib/game/turkish";
import { REJECTION_MESSAGES } from "@/lib/game/validate";

interface Tile {
  id: number;
  letter: string;
}

interface Feedback {
  kind: "ok" | "bad";
  text: string;
  key: number;
}

interface Props {
  game: GameStateResponse;
  /** Sunucu saati ile istemci saati arasındaki fark (serverNow - Date.now()). */
  clockOffset: number;
  onFinished: (result: FinishResponse) => void;
}

function shuffleTiles(tiles: Tile[]): Tile[] {
  const next = tiles.slice();
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

export function GameBoard({ game, clockOffset, onFinished }: Props) {
  const [tiles, setTiles] = useState<Tile[]>(() => game.letters.map((letter, id) => ({ id, letter })));
  const [selected, setSelected] = useState<number[]>([]);
  const [found, setFound] = useState(game.words);
  const [score, setScore] = useState(game.score);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [rowState, setRowState] = useState<{ kind: "ok" | "bad"; key: number } | null>(null);
  const [remaining, setRemaining] = useState(() => game.startedAt + game.durationMs - (Date.now() + clockOffset));
  const [finishError, setFinishError] = useState<string | null>(null);
  const finishing = useRef(false);
  const autoFinished = useRef(false);
  const counter = useRef(0);

  const letterOf = useCallback((id: number) => tiles.find((t) => t.id === id)!.letter, [tiles]);
  const current = selected.map(letterOf).join("");
  const timeUp = remaining <= 0;

  const finish = useCallback(async () => {
    if (finishing.current) return;
    finishing.current = true;
    setFinishError(null);
    try {
      onFinished(await api.finish(game.gameId));
    } catch (err) {
      finishing.current = false;
      setFinishError(err instanceof ApiError ? err.message : "Sonuç kaydedilemedi.");
    }
  }, [game.gameId, onFinished]);

  // Geri sayım; sunucu saatine göre.
  useEffect(() => {
    const deadline = game.startedAt + game.durationMs - clockOffset;
    const tick = () => {
      const ms = deadline - Date.now();
      setRemaining(ms);
      // Süre dolunca bir kez otomatik bitir; hata olursa kullanıcı "Tekrar dene"ye basar.
      if (ms <= 0 && !autoFinished.current) {
        autoFinished.current = true;
        void finish();
      }
    };
    tick();
    const timer = setInterval(tick, 200);
    return () => clearInterval(timer);
  }, [game.startedAt, game.durationMs, clockOffset, finish]);

  const flash = useCallback((kind: "ok" | "bad", text: string) => {
    const key = ++counter.current;
    setFeedback({ kind, text, key });
    setRowState({ kind, key });
  }, []);

  const reject = useCallback(
    (text: string) => {
      flash("bad", text);
      const key = counter.current;
      setTimeout(() => {
        // Kullanıcı bu arada yazmaya devam etmediyse kelimeyi temizle.
        if (counter.current === key) setSelected([]);
      }, 420);
    },
    [flash],
  );

  const submit = useCallback(async () => {
    if (pending || timeUp || selected.length === 0) return;
    const word = current;
    if (selected.length < MIN_WORD_LENGTH) return reject(REJECTION_MESSAGES.TOO_SHORT);
    if (found.some((f) => f.word === word)) return reject(REJECTION_MESSAGES.DUPLICATE);

    setPending(true);
    try {
      const res = await api.word(game.gameId, word);
      setScore(res.totalScore);
      if (res.valid) {
        setFound((prev) => [{ word: res.word, points: res.points }, ...prev]);
        setSelected([]);
        flash("ok", `+${res.points}`);
      } else if (res.reason === "TIME_UP") {
        void finish();
      } else {
        reject(REJECTION_MESSAGES[res.reason ?? "NOT_IN_LIST"]);
      }
    } catch (err) {
      if (err instanceof ApiError && err.code === "GAME_FINISHED") void finish();
      else reject(err instanceof ApiError ? err.message : "Gönderilemedi");
    } finally {
      setPending(false);
    }
  }, [pending, timeUp, selected.length, current, found, game.gameId, flash, reject, finish]);

  const pick = useCallback(
    (id: number) => {
      if (pending || timeUp) return;
      counter.current++; // bekleyen "temizle" zamanlayıcısını iptal et
      setSelected((prev) => (prev.includes(id) ? prev : [...prev, id]));
    },
    [pending, timeUp],
  );

  const backspace = useCallback(() => {
    if (pending) return;
    counter.current++;
    setSelected((prev) => prev.slice(0, -1));
  }, [pending]);

  // Fiziksel klavye.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Enter") {
        e.preventDefault();
        void submit();
      } else if (e.key === "Backspace") {
        e.preventDefault();
        backspace();
      } else if (e.key === "Escape") {
        setSelected([]);
      } else {
        const free = tiles.filter((t) => !selected.includes(t.id));
        const letter = resolveKey(e.key, free.map((t) => t.letter));
        if (letter) pick(free.find((t) => t.letter === letter)!.id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [submit, backspace, pick, tiles, selected]);

  const seconds = Math.max(0, Math.ceil(remaining / 1000));
  const progress = Math.max(0, Math.min(1, remaining / game.durationMs));
  const urgent = seconds <= 10;

  return (
    <div className="mx-auto flex h-dvh w-full max-w-md flex-col px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-[max(env(safe-area-inset-bottom),1rem)]">
      {/* Üst bilgi: puan ve süre */}
      <header className="flex items-baseline justify-between">
        <p className="leading-none">
          <span className="tabular text-4xl font-extrabold">{score}</span>
          <span className="ml-1.5 text-muted">puan</span>
        </p>
        <p
          className={"tabular text-4xl leading-none font-extrabold " + (urgent ? "text-coral" : "text-cobalt")}
          aria-label={`Kalan süre ${seconds} saniye`}
        >
          {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
        </p>
      </header>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
        <div
          className={"h-full rounded-full transition-[width] duration-200 ease-linear " + (urgent ? "bg-coral" : "bg-cobalt")}
          style={{ width: `${progress * 100}%` }}
        />
      </div>

      {/* Bulunan kelimeler */}
      <section aria-label="Bulunan kelimeler" className="mt-4 min-h-0 flex-1 overflow-y-auto">
        <p className="mb-2 text-sm text-muted">
          {found.length === 0 ? "Bulduğun kelimeler burada birikecek." : `${found.length} kelime`}
        </p>
        <ul className="flex flex-wrap gap-1.5">
          {found.map((f, i) => (
            <li
              key={f.word}
              className={
                "rounded-lg border border-line bg-surface px-2.5 py-1 text-sm font-medium " +
                (i === 0 && rowState?.kind === "ok" ? "animate-glow border-turquoise" : "")
              }
            >
              {toUpperTr(f.word)}
              <span className="ml-1 text-xs text-muted">{f.points}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Yazılan kelime */}
      <div className="relative mt-3 flex h-16 items-center justify-center">
        {feedback && (
          <span
            key={feedback.key}
            role="status"
            className={
              "animate-rise pointer-events-none absolute -top-5 text-lg font-bold " +
              (feedback.kind === "ok" ? "text-turquoise" : "text-coral")
            }
          >
            {feedback.text}
          </span>
        )}
        <div
          key={rowState?.key ?? 0}
          onAnimationEnd={() => setRowState((r) => (r?.kind === "ok" ? null : r))}
          className={
            "flex min-w-40 items-center justify-center rounded-xl border-2 px-4 py-2 text-3xl font-extrabold tracking-[0.12em] " +
            (rowState?.kind === "bad"
              ? "animate-shake border-coral text-coral"
              : rowState?.kind === "ok"
                ? "animate-glow border-turquoise"
                : "border-transparent") +
            (pending ? " opacity-60" : "")
          }
          aria-live="polite"
        >
          {current ? toUpperTr(current) : <span className="text-lg font-medium tracking-normal text-muted">Harflere dokun</span>}
        </div>
      </div>

      {/* Harf karoları: 4 + 3, başparmak hizasında */}
      <div className="mt-4 flex flex-wrap justify-center gap-2.5" role="group" aria-label="Harfler">
        {tiles.map((t) => {
          const used = selected.includes(t.id);
          return (
            <button
              key={t.id}
              type="button"
              disabled={used || timeUp}
              onClick={() => pick(t.id)}
              aria-label={toUpperTr(t.letter)}
              className={
                "tile flex aspect-square w-[calc((100%-3*0.625rem)/4)] max-w-[5.5rem] items-center justify-center rounded-2xl text-4xl font-extrabold text-ink transition select-none " +
                "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-turquoise active:translate-y-0.5 " +
                (used ? "scale-90 opacity-25" : "")
              }
            >
              {toUpperTr(t.letter)}
            </button>
          );
        })}
      </div>

      {/* Eylemler */}
      <div className="mt-4 grid grid-cols-[1fr_1fr_1.4fr] gap-2.5">
        <button
          type="button"
          onClick={backspace}
          disabled={selected.length === 0 || timeUp}
          className="h-14 rounded-xl border-2 border-line font-semibold disabled:opacity-40 focus-visible:outline-3 focus-visible:outline-turquoise"
        >
          Sil
        </button>
        <button
          type="button"
          onClick={() => setTiles(shuffleTiles)}
          disabled={timeUp}
          className="h-14 rounded-xl border-2 border-line font-semibold disabled:opacity-40 focus-visible:outline-3 focus-visible:outline-turquoise"
        >
          Karıştır
        </button>
        <button
          type="button"
          onClick={() => void submit()}
          disabled={selected.length === 0 || pending || timeUp}
          className="h-14 rounded-xl bg-cobalt text-lg font-bold text-surface transition active:scale-[0.98] disabled:opacity-40 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-turquoise"
        >
          Gönder
        </button>
      </div>

      {timeUp && (
        <div className="mt-3 text-center text-sm" role="status">
          {finishError ? (
            <>
              <span className="text-coral">{finishError}</span>{" "}
              <button className="font-semibold text-cobalt underline" onClick={() => void finish()}>
                Tekrar dene
              </button>
            </>
          ) : (
            <span className="text-muted">Süre doldu, sonucun kaydediliyor…</span>
          )}
        </div>
      )}
    </div>
  );
}
