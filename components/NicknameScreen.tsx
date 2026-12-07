"use client";

import { GameIntro } from "./GameIntro";
import { NicknameForm } from "./NicknameForm";
import { StreetSign } from "./StreetSign";
import { TopBar } from "./TopBar";

interface Props {
  initial?: string;
  serverError?: string;
  onSubmit: (nickname: string) => void;
}

/** İlk ziyaret: takma ad seçimi. Sonraki ziyaretlerde bir daha sorulmaz. */
export function NicknameScreen({ initial, serverError, onSubmit }: Props) {
  return (
    <main className="safe-x safe-top safe-bottom mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <TopBar />
      <div className="mt-4">
        <StreetSign district="Her gün 7 harf" title="Kelime Zinciri" />
      </div>
      <div className="mt-6">
        <GameIntro showPoints={false} />
      </div>
      <div className="mt-auto pt-8">
        <NicknameForm initial={initial} submitLabel="Devam et" serverError={serverError} onSubmit={onSubmit} />
      </div>
    </main>
  );
}
