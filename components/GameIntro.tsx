import { LETTER_COUNT, MIN_WORD_LENGTH } from "@/lib/game/constants";
import { pointsForLength } from "@/lib/game/scoring";

const LENGTHS = Array.from({ length: LETTER_COUNT - MIN_WORD_LENGTH + 1 }, (_, i) => MIN_WORD_LENGTH + i);

/** Kısa kural metni ve puan tablosu; ana ekranda ve ilk ziyarette gösterilir. */
export function GameIntro({ showPoints = true }: { showPoints?: boolean }) {
  return (
    <div>
      <p className="text-[1.15rem] leading-snug text-pretty">
        Herkese aynı 7 harf. 60 saniyede bu harflerle yazabildiğin kadar Türkçe kelime yaz; her harfi verildiği
        kadar kullanabilirsin.
      </p>
      <p className="mt-2.5 text-[0.95rem] text-pretty text-muted">
        Sözlükteki yalın kelimeler ve fiil kökleri geçerlidir (kedi, gel); ekli haller (kediler, evde, geldi)
        sayılmaz.
      </p>
      {showPoints && (
        <dl className="mt-5 grid grid-cols-5 border-y-2 border-line text-center" aria-label="Harf sayısına göre puanlar">
          {LENGTHS.map((len) => (
            <div key={len} className="py-2">
              <dt className="text-sm text-muted">{len} harf</dt>
              <dd className="font-sign text-[1.7rem] leading-tight font-extrabold">
                {pointsForLength(len)}
                <span className="sr-only"> puan</span>
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
