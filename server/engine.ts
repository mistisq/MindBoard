import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { searchPositions, review as analyzeGame } from "../chess/analysis";
import type { Chess } from "chess.js";
export { classify, tactics } from "../chess/analysis";
export function review(b: Chess) {
  return analyzeGame(b, evaluate);
}
// One isolated, single-threaded UCI session per analysis. Clear hash between positions.
export async function evaluate(
  fens: string[],
  depth = 6,
  count = 3,
  elo?: number,
) {
  const child = spawn(
    process.execPath,
    ["node_modules/stockfish/bin/stockfish-19-lite-single.js"],
    { stdio: ["pipe", "pipe", "ignore"] },
  );
  const lines = createInterface({ input: child.stdout })[
    Symbol.asyncIterator
  ]();
  const send = (s: string) => child.stdin.write(s + "\n");
  const timer = setTimeout(() => child.kill(), 45000);
  child.stdin.on("error", () => child.kill());
  try {
    return await searchPositions(
      fens,
      depth,
      count,
      send,
      async () => {
        const line = await lines.next();
        if (line.done) throw Error("Engine unavailable");
        return line.value;
      },
      elo,
    );
  } finally {
    clearTimeout(timer);
    child.kill();
  }
}
