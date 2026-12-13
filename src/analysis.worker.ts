import { trainTwin, twinMove } from "../chess/twin";
import { listGames } from "./archive";
import { Chess } from "chess.js";
import { verifyAttempt } from "../chess/learning";
import { createEvaluations } from "./evaluations";
import type { Job, Outputs } from "./jobs";

import {
  grade,
  searchPositions,
  type Candidate,
  type Search,
} from "../chess/analysis";
import { analyze } from "../chess/coach";

// Each request owns its worker so a takeback can interrupt an active search.
function browserSearch(
  signal: AbortSignal,
  moveTimeMs?: number,
  onCandidates?: (options: Candidate[]) => void,
): Search {
  return async (fens, depth = 6, count = 3, elo?: number) => {
    signal.throwIfAborted();
    const worker = new Worker("/stockfish/stockfish-19-lite-single.js");
    const lines: string[] = [];
    let wake: (() => void) | undefined;
    let failed = false;
    const stop = () => {
      failed = true;
      wake?.();
    };
    worker.onerror = () => {
      if (!signal.aborted) self.postMessage("engine-load-error");
      stop();
    };
    let timer = setTimeout(stop, 45000);
    worker.onmessage = ({ data }) => {
      if (data.startsWith("bestmove")) {
        clearTimeout(timer);
        timer = setTimeout(stop, 45000);
      }
      lines.push(data);
      wake?.();
    };
    signal.addEventListener("abort", stop);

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
        elo,
        moveTimeMs,
        onCandidates,
      );
    } finally {
      clearTimeout(timer);
      signal.removeEventListener("abort", stop);
      worker.terminate();
    }
  };
}

const evaluate = createEvaluations();
async function run(
  job: Job,
  signal: AbortSignal,
): Promise<Outputs[keyof Outputs]> {
  switch (job.kind) {
    case "train":
      return trainTwin(await listGames());
    case "twin": {
      const move = await twinMove(job.data, async (depth, count, elo) => {
        let options: Candidate[] = [];
        const search = browserSearch(signal, job.data.moveTimeMs, (rows) => {
          options = rows;
        });
        const [[selected]] = await search([job.data.fen], depth, count, elo);
        return { selected, options };
      });
      return { move };
    }
    case "position": {
      const { fen, depth, move, draw } = job.data;
      const board = new Chess(fen);
      const [now, previous] = await evaluate(
        [fen, ...(move ? [move.before] : [])],
        depth,
        browserSearch(signal),
      );
      const best = draw ? undefined : now[0];
      const score =
        (board.isCheckmate() ? -10000 : (best?.score ?? 0)) *
        (board.turn() === "w" ? 1 : -1);
      return {
        score,
        last: move
          ? grade(new Chess(move.before).move(move.san), previous, best)
          : undefined,
      };
    }
    case "practice": {
      const { game, id, san } = job.data;
      return verifyAttempt(
        game,
        id,
        san,
        browserSearch(signal),
        job.data.custom,
      );
    }
    case "analyze": {
      const search = browserSearch(signal, job.data.moveTimeMs);
      let scores: Outputs["analyze"]["scores"] = [];
      const result = await analyze(
        job.data.input,
        async (...args) => {
          const rows = await search(...args);
          if (job.data.input.question)
            scores = rows.map((row) =>
              row.map(({ san, score }) => ({ san, score })),
            );
          return rows;
        },
        job.data.custom,
      );
      return { result, scores };
    }
  }
}

// A private port carries cancellation and a single completed response per job.
self.onmessage = ({ data, ports: [port] }: MessageEvent<Job>) => {
  const controller = new AbortController();
  port.onmessage = () => controller.abort();
  run(data, controller.signal)
    .then(
      (value) => port.postMessage(value),
      () => port.postMessage(null),
    )
    .finally(() => port.close());
};
