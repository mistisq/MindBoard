import { useState, useEffect } from "react";
import type { Chess, Move } from "chess.js";
import { type Grade } from "../chess/analysis";
import { runJob } from "./engine";

type Position = { board: Chess; depth: number; score?: number; last?: Grade };
export function usePosition(board: Chess, depth: number, m: Move | undefined) {
  const [result, set] = useState<Position>();
  useEffect(() => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      runJob(
        "position",
        {
          fen: board.fen(),
          draw: board.isDraw(),
          depth,
          move: m && { before: m.before, san: m.san },
        },
        ctrl.signal,
      )
        .then((result) => {
          if (!ctrl.signal.aborted) set({ board, depth, ...result });
        })
        .catch(() => {
          if (!ctrl.signal.aborted) set({ board, depth });
        });
    }, 40);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [board, depth, m]);
  return result?.board === board && result.depth === depth ? result : undefined;
}
export function scoreText(score?: number) {
  if (score === undefined) return "…";
  const sign = score > 0 ? "+" : score < 0 ? "−" : "";
  return (
    sign +
    (Math.abs(score) > 9000
      ? "M" + (10000 - Math.abs(score))
      : (Math.abs(score) / 100).toFixed(1))
  );
}
