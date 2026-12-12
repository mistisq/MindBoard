import { useState, useEffect } from "react";
import type { Chess } from "chess.js";
import { grade, type Grade } from "../chess/analysis";
import { browserSearch } from "./engine";

type Position = { board: Chess; depth: number; score?: number; last?: Grade };
export function usePosition(board: Chess, depth: number) {
  const [result, set] = useState<Position>();
  useEffect(() => {
    const ctrl = new AbortController();
    const m = board.history({ verbose: true }).at(-1);
    browserSearch(ctrl.signal)(
      [board.fen(), ...(m ? [m.before] : [])],
      depth,
      3,
    )
      .then(([now, previous]) => {
        if (ctrl.signal.aborted) return;
        const best = board.isDraw() ? undefined : now[0];
        const score =
          (board.isCheckmate() ? -10000 : (best?.score ?? 0)) *
          (board.turn() === "w" ? 1 : -1);
        set({
          board,
          depth,
          score,
          last: m ? grade(m, previous, best) : undefined,
        });
      })
      .catch(() => {
        if (!ctrl.signal.aborted) set({ board, depth });
      });
    return () => ctrl.abort();
  }, [board, depth]);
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
