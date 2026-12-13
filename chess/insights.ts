import type { Grade } from "./analysis";

export type Cause =
  | "Hung piece"
  | "Missed check"
  | "Missed capture"
  | "Fork"
  | "Pin"
  | "Ignored reply"
  | "Other";
export type Insight = { cause?: Cause; playedTooFast?: boolean };
// Only moves submitted by the learner have entries. null means untimed.
export type LearnerMoves = Record<number, number | null>;

export function causeOf({
  label,
  san,
  motifs,
  best,
  reply,
}: Grade): Cause | undefined {
  if (label !== "Mistake" && label !== "Blunder") return;
  // Prefer evidence from the engine's actual refutation over an unrelated
  // geometric motif elsewhere on the board.
  if (reply?.san.endsWith("#")) return "Ignored reply";
  const captured = reply?.san.match(/x([a-h][1-8])/i)?.[1];
  if (captured && motifs.includes("hanging " + captured)) return "Hung piece";
  for (const motif of ["fork", "pin"] as const) {
    if (
      reply?.motifs.includes(motif) ||
      (best.motifs.includes(motif) && !motifs.includes(motif))
    )
      return motif === "fork" ? "Fork" : "Pin";
  }
  if (/[+#]$/.test(best.san) && !/[+#]$/.test(san)) return "Missed check";
  if (best.san.includes("x") && !san.includes("x")) return "Missed capture";
  if (captured || reply?.san.endsWith("+") || (reply && reply.score > 9000))
    return "Ignored reply";
  return "Other";
}

export function withInsights(
  report: Grade[],
  moves: LearnerMoves,
  minutes: number,
): Grade[] {
  const threshold =
    minutes === 1 ? 500 : minutes === 5 ? 1000 : minutes === 10 ? 2000 : 0;
  return report.map((row) => {
    const cause = causeOf(row);
    if (!cause) return row;
    const elapsed = moves[row.ply];
    const fast =
      typeof elapsed === "number" && elapsed >= 0 && elapsed < threshold;
    return { ...row, cause, playedTooFast: fast };
  });
}
