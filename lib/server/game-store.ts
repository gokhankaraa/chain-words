import "server-only";
import type { FinishResponse, GameStateResponse, LeaderboardResponse, Standing, WordResponse } from "@/lib/api-types";
import { GAME_DURATION_MS, GRACE_PERIOD_MS, LEADERBOARD_SIZE } from "@/lib/game/constants";
import { dateKeyInIstanbul, dayStartMs } from "@/lib/game/date";
import { validateNickname } from "@/lib/game/nickname";
import { pointsForWord } from "@/lib/game/scoring";
import { checkWord } from "@/lib/game/validate";
import { getDaily } from "./daily-store";
import { getDictionary } from "./dictionary";
import { HttpError } from "./http";
import { getRedis, keys, TTL } from "./redis";

/*
 * Liderlik tablosu skoru: puan * 1e8 + zaman bileşeni.
 * Zaman bileşeni = 99_999_999 - (o puana ulaşılan an - günün başlangıcı, ms).
 * Böylece eşit puanda o puana ÖNCE ulaşan üstte olur. En yüksek değer ~ (puan+1) * 1e8,
 * Number.MAX_SAFE_INTEGER'ın çok altında kalır.
 */
const SCORE_FACTOR = 100_000_000;

function tiebreak(date: string, at: number): number {
  const elapsed = Math.min(Math.max(at - dayStartMs(date), 0), SCORE_FACTOR - 1);
  return SCORE_FACTOR - 1 - elapsed;
}

const decodeScore = (composite: number) => Math.floor(composite / SCORE_FACTOR);

/**
 * Kelime ekleme (atomik). KEYS: game, leaderboard, leaderboardMeta
 * ARGV: word, points, tiebreak, leaderboardTtl
 * Dönüş: {durum, toplamPuan, kelimeSayısı} — durum: 1 eklendi, 0 tekrar, -1 bitmiş, -2 yok
 */
const ADD_WORD = `
if redis.call('EXISTS', KEYS[1]) == 0 then return {-2, 0, 0} end
local score = tonumber(redis.call('HGET', KEYS[1], 'score') or '0')
if redis.call('HEXISTS', KEYS[1], 'finishedAt') == 1 then return {-1, score, 0} end
local raw = redis.call('HGET', KEYS[1], 'words')
local words = {}
if raw and raw ~= '' and raw ~= '[]' then words = cjson.decode(raw) end
for i = 1, #words do
  if words[i] == ARGV[1] then return {0, score, #words} end
end
table.insert(words, ARGV[1])
score = redis.call('HINCRBY', KEYS[1], 'score', tonumber(ARGV[2]))
redis.call('HSET', KEYS[1], 'words', cjson.encode(words))
local nickname = redis.call('HGET', KEYS[1], 'nickname')
redis.call('ZADD', KEYS[2], 'GT', string.format('%.0f', score * ${SCORE_FACTOR} + tonumber(ARGV[3])), nickname)
redis.call('HSET', KEYS[3], nickname, #words)
redis.call('EXPIRE', KEYS[2], tonumber(ARGV[4]))
redis.call('EXPIRE', KEYS[3], tonumber(ARGV[4]))
return {1, score, #words}
`;

/**
 * Oyunu bitirme (atomik, idempotent). KEYS: game, leaderboard, leaderboardMeta
 * ARGV: nowMs, tiebreak, leaderboardTtl
 * Dönüş: {durum, puan, kelimeSayısı} — durum: 1 bitirildi, 0 zaten bitmişti, -2 yok
 */
const FINISH = `
if redis.call('EXISTS', KEYS[1]) == 0 then return {-2, 0, 0} end
local score = tonumber(redis.call('HGET', KEYS[1], 'score') or '0')
local raw = redis.call('HGET', KEYS[1], 'words')
local count = 0
if raw and raw ~= '' and raw ~= '[]' then count = #cjson.decode(raw) end
if redis.call('HSETNX', KEYS[1], 'finishedAt', ARGV[1]) == 0 then return {0, score, count} end
local nickname = redis.call('HGET', KEYS[1], 'nickname')
redis.call('ZADD', KEYS[2], 'GT', string.format('%.0f', score * ${SCORE_FACTOR} + tonumber(ARGV[2])), nickname)
redis.call('HSET', KEYS[3], nickname, count)
redis.call('EXPIRE', KEYS[2], tonumber(ARGV[3]))
redis.call('EXPIRE', KEYS[3], tonumber(ARGV[3]))
return {1, score, count}
`;

type Triple = [number, number, number];
type LuaScript = { exec(keys: string[], args: string[]): Promise<Triple> };

let scripts: { addWord: LuaScript; finish: LuaScript } | null = null;

function getScripts() {
  if (!scripts) {
    const redis = getRedis();
    scripts = {
      addWord: redis.createScript<Triple>(ADD_WORD),
      finish: redis.createScript<Triple>(FINISH),
    };
  }
  return scripts;
}

interface Game {
  id: string;
  nickname: string;
  nicknameKey: string;
  date: string;
  startedAt: number;
  score: number;
  words: string[];
  finishedAt: number | null;
}

/**
 * automaticDeserialization kapalıyken HGETALL düz dizi ([alan, değer, ...]) döner;
 * açıkken nesne. İkisini de string kayda çevir.
 */
function toRecord(raw: unknown): Record<string, string> | null {
  if (!raw) return null;
  if (Array.isArray(raw)) {
    const out: Record<string, string> = {};
    for (let i = 0; i + 1 < raw.length; i += 2) out[String(raw[i])] = String(raw[i + 1]);
    return out;
  }
  return Object.fromEntries(Object.entries(raw as object).map(([k, v]) => [k, String(v)]));
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function loadGame(id: string): Promise<Game> {
  if (!UUID.test(id)) throw new HttpError(404, "GAME_NOT_FOUND", "Oyun bulunamadı.");
  const hash = toRecord(await getRedis().hgetall(keys.game(id)));
  if (!hash || !hash.nickname) throw new HttpError(404, "GAME_NOT_FOUND", "Oyun bulunamadı ya da süresi geçti.");
  return {
    id,
    nickname: hash.nickname,
    nicknameKey: hash.nicknameKey,
    date: hash.date,
    startedAt: Number(hash.startedAt),
    score: Number(hash.score ?? 0),
    words: hash.words ? (JSON.parse(hash.words) as string[]) : [],
    finishedAt: hash.finishedAt ? Number(hash.finishedAt) : null,
  };
}

const withPoints = (words: string[]) => words.map((word) => ({ word, points: pointsForWord(word) }));

async function toState(game: Game): Promise<GameStateResponse> {
  const daily = await getDaily(game.date);
  return {
    gameId: game.id,
    nickname: game.nickname,
    date: game.date,
    letters: daily.letters,
    startedAt: game.startedAt,
    serverNow: Date.now(),
    durationMs: GAME_DURATION_MS,
    score: game.score,
    words: withPoints(game.words),
    finished: game.finishedAt !== null,
  };
}

/** Bir oyuncunun o günkü sıralaması (liderlik tablosunda yoksa null). */
export async function getStanding(date: string, nickname: string): Promise<Standing | null> {
  const pipe = getRedis().pipeline();
  pipe.zscore(keys.leaderboard(date), nickname);
  pipe.zrevrank(keys.leaderboard(date), nickname);
  pipe.zcard(keys.leaderboard(date));
  pipe.hget(keys.leaderboardMeta(date), nickname);
  const [composite, rank, total, wordCount] = (await pipe.exec()) as [
    string | number | null,
    number | null,
    number,
    string | number | null,
  ];
  if (composite === null || composite === undefined) return null;
  return {
    score: decodeScore(Number(composite)),
    rank: rank === null ? null : Number(rank) + 1,
    total: Number(total),
    wordCount: Number(wordCount ?? 0),
  };
}

export async function startGame(rawNickname: unknown) {
  const check = validateNickname(typeof rawNickname === "string" ? rawNickname : "");
  if (!check.ok) throw new HttpError(400, `NICKNAME_${check.error}`, check.message);

  const redis = getRedis();
  const now = Date.now();
  const date = dateKeyInIstanbul(now);
  const daily = await getDaily(date);
  const gameId = crypto.randomUUID();

  // Günde bir oyun: SET NX atomik olduğundan eşzamanlı iki istekte yalnızca biri kazanır.
  const claimed = await redis.set(
    keys.played(date, check.key),
    JSON.stringify({ gameId, nickname: check.nickname }),
    { nx: true, ex: TTL.played },
  );

  if (!claimed) {
    const played = await redis.get<string>(keys.played(date, check.key));
    const playedAs = played ? (JSON.parse(played) as { nickname: string }).nickname : check.nickname;
    throw new HttpError(409, "ALREADY_PLAYED", "Bu nickname ile bugün zaten oynandı.", {
      date,
      standing: await getStanding(date, playedAs),
    });
  }

  const gameKey = keys.game(gameId);
  await redis
    .pipeline()
    .hset(gameKey, {
      nickname: check.nickname,
      nicknameKey: check.key,
      date,
      startedAt: String(now),
      score: "0",
      words: "[]",
    })
    .expire(gameKey, TTL.game)
    .exec();

  const state: GameStateResponse = {
    gameId,
    nickname: check.nickname,
    date,
    letters: daily.letters,
    startedAt: now,
    serverNow: now,
    durationMs: GAME_DURATION_MS,
    score: 0,
    words: [],
    finished: false,
  };
  return state;
}

export async function getGameState(id: string): Promise<GameStateResponse> {
  return toState(await loadGame(id));
}

export async function submitWord(id: string, rawWord: unknown): Promise<WordResponse> {
  const game = await loadGame(id);
  const word = typeof rawWord === "string" ? rawWord.slice(0, 32) : "";
  const reject = (reason: WordResponse["reason"], normalized = word): WordResponse => ({
    valid: false,
    word: normalized,
    reason,
    points: 0,
    totalScore: game.score,
  });

  if (game.finishedAt !== null) throw new HttpError(409, "GAME_FINISHED", "Oyun bitti.");
  const now = Date.now();
  if (now > game.startedAt + GAME_DURATION_MS + GRACE_PERIOD_MS) return reject("TIME_UP");

  const daily = await getDaily(game.date);
  const check = checkWord(word, {
    letters: daily.letters,
    dictionary: getDictionary().set,
    found: game.words,
  });
  if (!check.ok) return reject(check.reason, check.word);

  const [status, total] = (await getScripts().addWord.exec(
      [keys.game(id), keys.leaderboard(game.date), keys.leaderboardMeta(game.date)],
      [check.word, String(check.points), String(tiebreak(game.date, now)), String(TTL.leaderboard)],
    )) as Triple;

  if (status === -2) throw new HttpError(404, "GAME_NOT_FOUND", "Oyun bulunamadı.");
  if (status === -1) throw new HttpError(409, "GAME_FINISHED", "Oyun bitti.");
  if (status === 0) return { ...reject("DUPLICATE", check.word), totalScore: Number(total) };
  return { valid: true, word: check.word, points: check.points, totalScore: Number(total) };
}

export async function finishGame(id: string): Promise<FinishResponse> {
  const game = await loadGame(id);
  const now = Date.now();
  // Süre dolduktan sonra gelen bitirme isteğinde zaman damgası oyunun bitiş anı olsun.
  const finishedAt = Math.min(now, game.startedAt + GAME_DURATION_MS);

  const [status, score, wordCount] = (await getScripts().finish.exec(
      [keys.game(id), keys.leaderboard(game.date), keys.leaderboardMeta(game.date)],
      [String(finishedAt), String(tiebreak(game.date, finishedAt)), String(TTL.leaderboard)],
    )) as Triple;
  if (status === -2) throw new HttpError(404, "GAME_NOT_FOUND", "Oyun bulunamadı.");

  // Bitirmeden hemen önce eklenmiş bir kelime kaçmasın diye son hali tekrar oku.
  const [final, standing] = await Promise.all([loadGame(id), getStanding(game.date, game.nickname)]);
  return {
    date: game.date,
    nickname: game.nickname,
    words: withPoints(final.words),
    score: Number(score),
    wordCount: Number(wordCount),
    rank: standing?.rank ?? null,
    total: standing?.total ?? 0,
  };
}

export async function getLeaderboard(date: string): Promise<LeaderboardResponse> {
  const redis = getRedis();
  const [flat, total] = await Promise.all([
    redis.zrange<string[]>(keys.leaderboard(date), 0, LEADERBOARD_SIZE - 1, { rev: true, withScores: true }),
    redis.zcard(keys.leaderboard(date)),
  ]);

  const rows: { nickname: string; composite: number }[] = [];
  for (let i = 0; i + 1 < flat.length; i += 2) rows.push({ nickname: String(flat[i]), composite: Number(flat[i + 1]) });

  // HMGET de ayarına göre dizi (sıralı değerler) ya da nesne dönebilir.
  const rawCounts: unknown = rows.length
    ? await redis.hmget(keys.leaderboardMeta(date), ...rows.map((r) => r.nickname))
    : null;
  const countOf = (nickname: string, i: number) =>
    Number((Array.isArray(rawCounts) ? rawCounts[i] : (rawCounts as Record<string, unknown> | null)?.[nickname]) ?? 0);

  return {
    date,
    total: Number(total),
    entries: rows.map((row, i) => ({
      rank: i + 1,
      nickname: row.nickname,
      score: decodeScore(row.composite),
      wordCount: countOf(row.nickname, i),
    })),
  };
}
