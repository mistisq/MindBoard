import { Chess } from "chess.js";
import { describe } from "../chess/game";
import { tactics, type Search } from "../chess/analysis";
import { answer, key, type Config } from "../server/gemini";
interface Env extends Config {
  LIMIT?: RateLimit;
}

// Scores come from browser Stockfish. Reconstruct every move and motif on the server.
function verifiedSearch(rows: { san: string; score: number }[][]): Search {
  return async (fens, _depth, count = 3) => {
    if (!Array.isArray(rows) || rows.length !== fens.length) throw Error();
    return fens.map((fen, i) => {
      const board = new Chess(fen);
      const row = rows[i];
      if (
        !Array.isArray(row) ||
        row.length > count ||
        (!row.length && !board.isGameOver())
      )
        throw Error();
      return row.map(({ san, score }) => {
        if (
          typeof san !== "string" ||
          san === "--" ||
          !Number.isInteger(score) ||
          Math.abs(score) > 100000
        )
          throw Error();
        const move = board.move(san, { strict: true });
        if (move.san !== san) throw Error();
        board.undo();
        return {
          san,
          score,
          pv: [san],
          idea: describe(move),
          motifs: tactics(move),
        };
      });
    });
  };
}
export async function handle(request: Request, env: Env) {
  const path = new URL(request.url).pathname;
  if (path === "/api/status" && request.method === "GET")
    return Response.json({ configured: !!key(env) });
  if (path !== "/api/chess" || request.method !== "POST")
    return new Response("Not found", { status: 404 });
  if (
    env.LIMIT &&
    !(
      await env.LIMIT.limit({
        key: request.headers.get("CF-Connecting-IP") ?? "local",
      })
    ).success
  )
    return new Response("Busy", { status: 429 });
  try {
    const raw = await request.text();
    if (raw.length > 65536) return new Response("Too large", { status: 413 });
    const input = JSON.parse(raw);
    if (!["coach", "hint", "review"].includes(input.action)) throw Error();
    const result = await answer(input, verifiedSearch(input.scores), env);
    return Response.json(result);
  } catch {
    return Response.json({ error: "Invalid chess request" }, { status: 400 });
  }
}
export default { fetch: handle } satisfies ExportedHandler<Env>;

// Older uploads registered this Durable Object. Preserve its export on upgrades
// without provisioning a new namespace or starting any containers.
export class ChessServer {
  async fetch() {
    return new Response("Engine moved to the browser", { status: 410 });
  }
}
