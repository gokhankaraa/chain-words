"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FinishResponse, GameStateResponse } from "@/lib/api-types";
import { ApiError, api, errorMessage } from "@/lib/client/api";
import { useNow } from "@/lib/client/clock";
import { MIN_WORD_LENGTH } from "@/lib/game/constants";
import { resolveKey } from "@/lib/game/keyboard";
import { toUpperTr } from "@/lib/game/turkish";
import { REJECTION_MESSAGES } from "@/lib/game/validate";
import { FoundWords } from "./FoundWords";
import { BackspaceIcon, ShuffleIcon } from "./Icons";
import { WordSlot, type Flash, type SlotLetter } from "./WordSlot";

interface Tile {
  id: number;
  letter: string;
}

interface Props {
  game: GameStateResponse;
  /** Sunucu saati ile istemci saati arasındaki fark (serverNow - Date.now()). */
  clockOffset: number;
  onFinished: (result: FinishResponse) => void;
}

function shuffled(tiles: Tile[]): Tile[] {
  const next = tiles.slice();
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  // Aynı sırayı geri vermemeye çalış; karıştırdığını görmek önemli.
  return next.every((t, i) => t.id === tiles[i].id) && tiles.length > 1 ? shuffled(tiles) : next;
}

const REJECT_CLEAR_MS = 520;

export function GameScreen({ game, clockOffset, onFinished }: Props) {
  const [tiles, setTiles] = useState<Tile[]>(() => game.letters.map((letter, id) => ({ id, letter })));
  const [selected, setSelected] = useState<number[]>([]);
  const [found, setFound] = useState(() => game.words.slice().reverse());
  const [score, setScore] = useState(game.score);
  const [pending, setPending] = useState(false);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [finishError, setFinishError] = useState<string | null>(null);
  const finishing = useRef(false);
  /** Geri bildirimlere sıra numarası verir; eski zamanlayıcılar yeni geri bildirimi silmesin. */
  const seq = useRef(0);

  const now = useNow(200);
  const deadline = game.startedAt + game.durationMs - clockOffset;
  const remaining = now === null ? game.startedAt + game.durationMs - game.serverNow : deadline - now;
  const timeUp = remaining <= 0;
  const locked = pending || timeUp;

  const letterOf = (id: number) => tiles.find((t) => t.id === id)?.letter ?? "";
  const slotLetters: SlotLetter[] = selected.map((id) => ({ id, letter: letterOf(id) }));
  const word = slotLetters.map((l) => l.letter).join("");

  const finish = useCallback(async () => {
    if (finishing.current) return;
    finishing.current = true;
    try {
      onFinished(await api.finish(game.gameId));
    } catch (err) {
      finishing.current = false;
      setFinishError(errorMessage(err, "Sonuç kaydedilemedi."));
    }
  }, [game.gameId, onFinished]);

  // Süre dolunca otomatik bitir (sunucu saatine göre hesaplanan son ana bir zamanlayıcı).
  useEffect(() => {
    const timer = setTimeout(() => void finish(), Math.max(0, deadline - Date.now()));
    return () => clearTimeout(timer);
  }, [deadline, finish]);

  /** Yanlış kelime: kelime sallanıp kırmızıya döner, karolar hemen serbest kalır. */
  const reject = useCallback((text: string, letters: SlotLetter[]) => {
    const key = ++seq.current;
    setSelected([]);
    setFlash({ kind: "bad", text, letters, key });
    setTimeout(() => {
      setFlash((f) => (f?.kind === "bad" && f.key === key ? { ...f, letters: [] } : f));
    }, REJECT_CLEAR_MS);
  }, []);

  const submit = useCallback(async () => {
    if (locked || selected.length === 0) return;
    const letters = slotLetters;
    if (selected.length < MIN_WORD_LENGTH) return reject(REJECTION_MESSAGES.TOO_SHORT, letters);
    if (found.some((f) => f.word === word)) return reject(REJECTION_MESSAGES.DUPLICATE, letters);

    setPending(true);
    try {
      const res = await api.word(game.gameId, word);
      setScore(res.totalScore);
      if (res.valid) {
        seq.current++;
        setFound((prev) => [{ word: res.word, points: res.points }, ...prev]);
        setSelected([]);
        setFlash({ kind: "ok", word: res.word, points: res.points, key: seq.current });
      } else if (res.reason === "TIME_UP") {
        void finish();
      } else {
        reject(REJECTION_MESSAGES[res.reason ?? "NOT_IN_LIST"], letters);
      }
    } catch (err) {
      if (err instanceof ApiError && err.code === "GAME_FINISHED") void finish();
      else reject(errorMessage(err, "Kelime gönderilemedi."), letters);
    } finally {
      setPending(false);
    }
  }, [locked, selected.length, slotLetters, found, word, game.gameId, reject, finish]);

  const pick = useCallback(
    (id: number) => {
      if (locked) return;
      setFlash(null);
      setSelected((prev) => (prev.includes(id) ? prev : [...prev, id]));
    },
    [locked],
  );

  const unpick = useCallback(
    (id: number) => {
      if (locked) return;
      setSelected((prev) => prev.filter((x) => x !== id));
    },
    [locked],
  );

  const backspace = useCallback(() => {
    if (locked) return;
    setSelected((prev) => prev.slice(0, -1));
  }, [locked]);

  const clear = useCallback(() => setSelected([]), []);

  const shuffle = useCallback(() => setTiles(shuffled), []);

  // Fiziksel klavye: harfler, Enter, Backspace, Escape.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
      if (e.target instanceof Element && e.target.closest("input, textarea, dialog")) return;
      if (e.key === "Enter") {
        e.preventDefault();
        void submit();
      } else if (e.key === "Backspace") {
        e.preventDefault();
        backspace();
      } else if (e.key === "Escape") {
        clear();
      } else {
        const free = tiles.filter((t) => !selected.includes(t.id));
        const letter = resolveKey(e.key, free.map((t) => t.letter));
        const tile = letter ? free.find((t) => t.letter === letter) : undefined;
        if (tile) {
          e.preventDefault();
          pick(tile.id);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [submit, backspace, clear, pick, tiles, selected]);

  const seconds = Math.min(game.durationMs / 1000, Math.max(0, Math.ceil(remaining / 1000)));
  const progress = Math.max(0, Math.min(1, remaining / game.durationMs));
  const urgent = seconds <= 10;

  return (
    <main className="safe-x safe-top safe-bottom mx-auto flex h-dvh w-full max-w-md flex-col">
      <h1 className="sr-only">Kelime Zinciri: oyun</h1>
      <header className="flex items-end justify-between">
        <p className="leading-none" aria-live="off">
          <span className="tabular font-sign text-5xl font-extrabold">{score}</span>
          <span className="ml-1.5 text-lg text-muted">puan</span>
        </p>
        <p
          role="timer"
          aria-label={`Kalan süre ${seconds} saniye`}
          className={
            "tabular font-sign text-5xl leading-none font-extrabold " +
            (urgent ? "text-flag " + (timeUp ? "" : "animate-tick") : "text-ink")
          }
        >
          {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
        </p>
      </header>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-line" aria-hidden>
        <div
          className={"h-full rounded-full transition-[width] duration-200 ease-linear " + (urgent ? "bg-flag" : "bg-plate")}
          style={{ width: `${progress * 100}%` }}
        />
      </div>

      <FoundWords words={found} latest={flash?.kind === "ok" ? flash.key : null} />

      <WordSlot letters={slotLetters} flash={flash} pending={pending} onRemove={unpick} />

      <div className="mt-3 flex flex-wrap justify-center gap-2.5" role="group" aria-label="Günün harfleri">
        {tiles.map((t) => {
          const used = selected.includes(t.id);
          const label = toUpperTr(t.letter);
          return (
            <button
              key={t.id}
              type="button"
              disabled={used || timeUp}
              onClick={() => pick(t.id)}
              aria-label={used ? `${label}, kullanıldı` : label}
              className={
                "flex aspect-square w-[calc((100%-3*0.625rem)/4)] max-w-[5.75rem] items-center justify-center rounded-[0.875rem] font-sign text-[2.6rem] leading-none font-bold select-none touch-manipulation transition-transform duration-75 " +
                (used
                  ? "border-2 border-dashed border-line text-muted/40"
                  : "plate active:translate-y-[0.18rem] disabled:opacity-60")
              }
            >
              {label}
            </button>
          );
        })}
      </div>

      {timeUp ? (
        <div className="mt-4 flex h-14 items-center justify-center text-center" role="status">
          {finishError ? (
            <p>
              <span className="text-flag">{finishError}</span>{" "}
              <button
                type="button"
                className="font-semibold text-plate underline underline-offset-4 dark:text-taxi"
                onClick={() => {
                  setFinishError(null);
                  void finish();
                }}
              >
                Tekrar dene
              </button>
            </p>
          ) : (
            <p className="font-sign text-2xl font-bold">Süre doldu. Sonucun kaydediliyor…</p>
          )}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-[1fr_1fr_1.35fr] gap-2.5">
          <button
            type="button"
            onClick={backspace}
            disabled={selected.length === 0 || locked}
            className="btn-quiet flex h-14 items-center justify-center gap-1.5 rounded-2xl font-semibold disabled:opacity-40"
          >
            <BackspaceIcon width={20} height={20} />
            Sil
          </button>
          <button
            type="button"
            onClick={shuffle}
            className="btn-quiet flex h-14 items-center justify-center gap-1.5 rounded-2xl font-semibold"
          >
            <ShuffleIcon width={20} height={20} />
            Karıştır
          </button>
          <button
            type="button"
            onClick={() => void submit()}
            disabled={selected.length === 0 || locked}
            className="btn-taxi h-14 rounded-2xl font-sign text-[1.45rem] font-bold tracking-wide"
          >
            Gönder
          </button>
        </div>
      )}
    </main>
  );
}
