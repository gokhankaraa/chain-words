import { connection } from "next/server";
import type { DailyResponse } from "@/lib/api-types";
import { dateKeyInIstanbul } from "@/lib/game/date";
import { getDaily } from "@/lib/server/daily-store";
import { handle, json } from "@/lib/server/http";

/** GET /api/daily → { date, letters } (Türkiye saatine göre bugünün harfleri) */
export async function GET(request: Request) {
  await connection();
  return handle(request, async () => {
    const date = dateKeyInIstanbul();
    const daily = await getDaily(date);
    const body: DailyResponse = { date, letters: daily.letters, serverNow: Date.now() };
    return json(body);
  });
}
