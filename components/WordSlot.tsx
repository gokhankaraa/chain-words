import { toUpperTr } from "@/lib/game/turkish";

export interface SlotLetter {
  id: number;
  letter: string;
}

export type Flash =
  | { kind: "ok"; word: string; points: number; key: number }
  | { kind: "bad"; text: string; letters: SlotLetter[]; key: number };

interface Props {
  letters: SlotLetter[];
  flash: Flash | null;
  pending: boolean;
  onRemove: (id: number) => void;
}

const chipSize = "grid h-14 w-11 place-items-center font-sign text-[1.95rem] leading-none font-bold";

/** Yazılmakta olan kelime: küçük beyaz levhalar. Doğruysa yeşil, yanlışsa kırmızı ve sarsıntı. */
export function WordSlot({ letters, flash, pending, onRemove }: Props) {
  let content;
  if (letters.length > 0) {
    content = (
      <div className={"flex gap-1.5 " + (pending ? "opacity-60" : "")}>
        {letters.map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={() => onRemove(l.id)}
            aria-label={`${toUpperTr(l.letter)} harfini çıkar`}
            className={"chip " + chipSize}
          >
            {toUpperTr(l.letter)}
          </button>
        ))}
      </div>
    );
  } else if (flash?.kind === "bad" && flash.letters.length > 0) {
    content = (
      <div key={flash.key} className="animate-shake flex gap-1.5" aria-hidden>
        {flash.letters.map((l) => (
          <span key={l.id} className={"chip chip-bad " + chipSize}>
            {toUpperTr(l.letter)}
          </span>
        ))}
      </div>
    );
  } else if (flash?.kind === "ok") {
    content = (
      <div key={flash.key} className="animate-accepted flex gap-1.5" aria-hidden>
        {Array.from(flash.word).map((letter, i) => (
          <span key={i} className={"chip chip-ok " + chipSize}>
            {toUpperTr(letter)}
          </span>
        ))}
      </div>
    );
  } else {
    content = <p className="text-[1.05rem] text-muted">Harflere dokun ya da klavyeden yaz</p>;
  }

  return (
    <div className="relative mt-3">
      <div className="flex h-16 items-center justify-center">{content}</div>
      {flash?.kind === "ok" && (
        <span
          key={flash.key}
          aria-hidden
          className="animate-rise pointer-events-none absolute -top-4 right-2 font-sign text-[2.1rem] font-extrabold text-tram"
        >
          +{flash.points}
        </span>
      )}
      <p role="status" className="mt-1 min-h-6 text-center font-semibold">
        {flash?.kind === "bad" && <span className="text-flag">{flash.text}</span>}
        {flash?.kind === "ok" && (
          <span className="sr-only">
            {toUpperTr(flash.word)} kabul edildi, {flash.points} puan.
          </span>
        )}
      </p>
    </div>
  );
}
