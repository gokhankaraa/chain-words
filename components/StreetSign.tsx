import { toUpperTr } from "@/lib/game/turkish";

interface Props {
  /** Levhanın üst bandındaki küçük yazı (sokak levhalarındaki semt adı gibi). */
  district: string;
  title: string;
  /** Sayfanın ana başlığı mı (h1)? */
  heading?: boolean;
  size?: "lg" | "md";
}

/** İstanbul sokak levhası biçiminde başlık: üstte küçük bant, beyaz çizgi, altta büyük ad. */
export function StreetSign({ district, title, heading = true, size = "lg" }: Props) {
  const Title = heading ? "h1" : "p";
  return (
    <div className="plate plate-rivets px-9 pt-3.5 pb-4 text-center select-none">
      <p className="font-sign text-[0.95rem] font-semibold tracking-wide">{district}</p>
      <div className="mx-[-1.45rem] mt-1.5 mb-2 h-[0.13rem] bg-plate-ink" aria-hidden />
      <Title
        aria-label={title}
        className={
          "font-sign leading-[0.95] font-extrabold tracking-[0.04em] " +
          (size === "lg" ? "text-[2.6rem]" : "text-[2rem]")
        }
      >
        {toUpperTr(title)}
      </Title>
    </div>
  );
}
