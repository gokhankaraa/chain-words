import { connection } from "next/server";
import { addDays, dateKeyInIstanbul, isDateKey } from "@/lib/game/date";
import { getLeaderboard } from "@/lib/server/game-store";
import { handle, HttpError, json } from "@/lib/server/http";

/** GET /api/leaderboard?date=YYYY-MM-DD → o günün ilk 50 skoru (varsayılan: bugün) */
export async function GET(request: Request) {
  await connection();
  return handle(request, async () => {
    const today = dateKeyInIstanbul();
    const date = new URL(request.url).searchParams.get("date") ?? today;
    // Liderlik tabloları 3 gün saklanır; daha eskisi ya da gelecek tarih istenemez.
    if (!isDateKey(date) || date > today || date < addDays(today, -2)) {
      throw new HttpError(400, "BAD_DATE", "Geçersiz tarih.");
    }
    return json(await getLeaderboard(date));
  });
}
