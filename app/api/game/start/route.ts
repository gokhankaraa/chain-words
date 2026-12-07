import { startGame } from "@/lib/server/game-store";
import { handle, json, readJson } from "@/lib/server/http";

/** POST /api/game/start  { nickname } → oyun durumu; bugün oynandıysa 409 */
export async function POST(request: Request) {
  return handle(request, async () => {
    const { nickname } = await readJson<{ nickname: string }>(request);
    return json(await startGame(nickname), { status: 201 });
  });
}
