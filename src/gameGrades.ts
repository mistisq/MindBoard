import { useEffect, useMemo, useState } from "react";
import type { Move } from "chess.js";
import { gameGrade, type Grade } from "../chess/analysis";
import { runJob } from "./engine";

type Entry = { move: Move; depth: number; grade: Grade };

// Keep badges independent of the coach's feedback pause. A quick reply can
// cancel usePosition before it finishes, especially in bullet. Fill any gaps
// one at a time, newest first, using the worker's unrestricted position cache.
export function useGameGrades(
  history: Move[],
  depth: number,
  level: number,
  enabled: boolean,
  pos: number,
  live?: Grade,
) {
  const [entries, setEntries] = useState<(Entry | undefined)[]>([]);
  useEffect(() => {
    if (!enabled) return;
    const ctrl = new AbortController();
    const rows = history.map((move, i) => {
      const old = entries[i];
      if (old?.move === move && old.depth === depth) return old;
      return undefined;
    });
    if (live && pos > 0)
      rows[pos - 1] = { move: history[pos - 1], depth, grade: live };
    function publish() {
      if (!ctrl.signal.aborted) setEntries(rows.slice());
    }
    publish();
    async function fill() {
      for (let i = history.length - 1; i >= 0; i--) {
        if (ctrl.signal.aborted) return;
        if (rows[i] || i === pos - 1) continue;
        const move = history[i];
        const { last } = await runJob(
          "position",
          {
            fen: move.after,
            draw: false,
            depth,
            move: { before: move.before, san: move.san },
          },
          ctrl.signal,
        );
        if (last) {
          rows[i] = { move, depth, grade: last };
          publish();
        }
      }
    }
    // Give the current position priority over older imported moves.
    if (live || !pos)
      void fill().catch(() => {
        /* Retry on the next position. */
      });
    return () => ctrl.abort();
  }, [history, depth, enabled, pos, live]);
  return useMemo(
    () =>
      history.map((move, i) => {
        const entry = entries[i];
        const row =
          i === pos - 1 && live
            ? live
            : entry?.move === move && entry.depth === depth
              ? entry.grade
              : undefined;
        return row && gameGrade(row, level);
      }),
    [history, entries, depth, level, pos, live],
  );
}
