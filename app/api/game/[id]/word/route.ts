import { submitWord } from "@/lib/server/game-store";
import { handle, json, readJson } from "@/lib/server/http";

/** POST /api/game/[id]/word  { word } → { valid, reason?, points, totalScore } */
export async function POST(request: Request, ctx: RouteContext<"/api/game/[id]/word">) {
  return handle(request, async () => {
    const { id } = await ctx.params;
    const { word } = await readJson<{ word: string }>(request);
    return json(await submitWord(id, word));
  });
}
