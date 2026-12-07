import { connection } from "next/server";
import { getGameState } from "@/lib/server/game-store";
import { handle, json } from "@/lib/server/http";

/** GET /api/game/[id] → oyun durumu (sayfa yenilenince oyuna devam etmek için) */
export async function GET(request: Request, ctx: RouteContext<"/api/game/[id]">) {
  await connection();
  return handle(request, async () => {
    const { id } = await ctx.params;
    return json(await getGameState(id));
  });
}
