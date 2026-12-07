import { toUpperTr } from "@/lib/game/turkish";

interface Props {
  /** En yenisi başta. */
  words: { word: string; points: number }[];
  /** Son kabul edilen kelimenin geri bildirim anahtarı; varsa ilk satır yeşil parlar. */
  latest: number | null;
}

export function FoundWords({ words, latest }: Props) {
  return (
    <section aria-labelledby="found-title" className="mt-4 flex min-h-0 flex-1 flex-col">
      <h2 id="found-title" className="text-[0.95rem] text-muted">
        {words.length === 0 ? "Bulduğun kelimeler burada birikecek." : `${words.length} kelime buldun`}
      </h2>
      <ul className="mt-1 grid min-h-0 flex-1 grid-cols-2 content-start gap-x-5 overflow-y-auto">
        {words.map((w, i) => (
          <li
            key={w.word}
            className={
              "flex items-baseline justify-between border-b border-line px-1 py-1.5 " +
              (i === 0 && latest !== null ? "animate-found" : "")
            }
          >
            <span className="font-sign text-[1.3rem] leading-tight font-bold tracking-wide">{toUpperTr(w.word)}</span>
            <span className="tabular text-sm font-medium text-muted">+{w.points}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
