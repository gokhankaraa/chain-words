import { finishGame } from "@/lib/server/game-store";
import { handle, json } from "@/lib/server/http";

/** POST /api/game/[id]/finish → { score, rank, ... } (tekrar çağrılabilir) */
export async function POST(request: Request, ctx: RouteContext<"/api/game/[id]/finish">) {
  return handle(request, async () => {
    const { id } = await ctx.params;
    return json(await finishGame(id));
  });
}
