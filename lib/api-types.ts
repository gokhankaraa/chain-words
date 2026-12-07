import type { WordRejection } from "./game/validate";

/** API istek/yanıt tipleri; istemci ve sunucu ortak kullanır. */

export interface DailyResponse {
  date: string;
  letters: string[];
  serverNow: number;
}

export interface GameStateResponse {
  gameId: string;
  nickname: string;
  date: string;
  letters: string[];
  startedAt: number;
  serverNow: number;
  durationMs: number;
  score: number;
  words: { word: string; points: number }[];
  finished: boolean;
}

export interface WordResponse {
  valid: boolean;
  word: string;
  reason?: WordRejection;
  points: number;
  totalScore: number;
}

export interface Standing {
  score: number;
  rank: number | null;
  total: number;
  wordCount: number;
}

export interface FinishResponse extends Standing {
  date: string;
  nickname: string;
  words: { word: string; points: number }[];
}

export interface AlreadyPlayedResponse {
  error: "ALREADY_PLAYED";
  message: string;
  date: string;
  standing: Standing | null;
}

export interface LeaderboardEntry {
  rank: number;
  nickname: string;
  score: number;
  wordCount: number;
}

export interface LeaderboardResponse {
  date: string;
  total: number;
  entries: LeaderboardEntry[];
}

export interface ApiErrorBody {
  error: string;
  message: string;
}
