import { searchPositions, type Search } from "../chess/analysis";
import { analyze, type Task } from "../chess/coach";

// Each request owns its worker so a takeback can interrupt an active search.
function browserSearch(signal: AbortSignal): Search {
  return async (fens, depth = 6, count = 2) => {
    signal.throwIfAborted();
    const worker = new Worker("/stockfish/stockfish-19-lite-single.js");
    const lines: string[] = [];
    let wake: (() => void) | undefined;
    let failed = false;
    const stop = () => {
      failed = true;
      wake?.();
    };
    worker.onerror = stop;
    worker.onmessage = ({ data }) => {
      lines.push(data);
      wake?.();
    };
    signal.addEventListener("abort", stop);
    const timer = setTimeout(stop, 45000);
    try {
      return await searchPositions(
        fens,
        depth,
        count,
        (s) => worker.postMessage(s),
        async () => {
          if (!lines.length && !failed)
            await new Promise<void>((resolve) => {
              wake = resolve;
            });
          if (failed) throw Error("Stockfish stopped");
          return lines.shift()!;
        },
      );
    } finally {
      clearTimeout(timer);
      signal.removeEventListener("abort", stop);
      worker.terminate();
    }
  };
}
export async function request(input: Task, signal: AbortSignal) {
  const search = browserSearch(signal);
  let scores: { san: string; score: number }[][] = [];
  const { context, ...local } = await analyze(input, async (...args) => {
    const rows = await search(...args);
    scores = rows.map((row) => row.map(({ san, score }) => ({ san, score })));
    return rows;
  });
  if (!context) return local;
  try {
    const res = await fetch("/api/chess", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...input, scores }),
      signal,
    });
    if (!res.ok) throw Error();
    const data = await res.json();
    if (typeof data.text !== "string") throw Error();
    return { ...local, text: data.text, notice: data.notice };
  } catch {
    signal.throwIfAborted();
    return { ...local, notice: "Gemini is offline. Showing local analysis." };
  }
}
