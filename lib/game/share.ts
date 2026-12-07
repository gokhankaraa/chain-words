import { formatDateTr } from "./date";

export const DEFAULT_SHARE_DOMAIN = "chainwords.gokhankaradev.com";

export interface ShareInput {
  date: string;
  score: number;
  wordCount: number;
  domain?: string;
}

/** "Kelime Zinciri 07.12.2026 – 34 puan, 15 kelime 🔥 chainwords.gokhankaradev.com" */
export function buildShareText({ date, score, wordCount, domain = DEFAULT_SHARE_DOMAIN }: ShareInput): string {
  const text = `Kelime Zinciri ${formatDateTr(date)} – ${score} puan, ${wordCount} kelime 🔥`;
  return domain ? `${text} ${domain}` : text;
}
