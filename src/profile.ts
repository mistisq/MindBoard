import type { SavedGame } from "./archive";
import type { Grade } from "../chess/analysis";
import type { Cause } from "../chess/insights";

export type Period = "This week" | "This month";
export function summarize(
  records: SavedGame[],
  period: Period,
  now = new Date(),
) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(
    period === "This month" ? 1 : start.getDate() - ((start.getDay() + 6) % 7),
  );
  const groups = new Map<
    Cause | "Played too fast",
    { count: number; record: SavedGame; move: Grade }
  >();
  let games = 0,
    mistakes = 0,
    blunders = 0,
    pending = 0;
  for (const record of records) {
    const { learnerMoves, grades, date } = record;
    if (
      !learnerMoves ||
      !Object.keys(learnerMoves).length ||
      date < +start ||
      date > +now
    )
      continue;
    if (!grades.length) {
      pending++;
      continue;
    }
    games++;
    for (const move of grades) {
      if (
        move.color !== record.color ||
        !Object.hasOwn(learnerMoves, move.ply) ||
        !move.cause
      )
        continue;
      if (move.label === "Mistake") mistakes++;
      else if (move.label === "Blunder") blunders++;
      else continue;
      const keys: (Cause | "Played too fast")[] = [move.cause];
      if (move.playedTooFast) keys.push("Played too fast");
      for (const key of keys) {
        const group = groups.get(key);
        if (group) group.count++;
        else groups.set(key, { count: 1, record, move });
      }
    }
  }
  const speed = groups.get("Played too fast");
  groups.delete("Played too fast");
  const rows = [...groups].sort((a, b) => b[1].count - a[1].count);
  if (speed) rows.push(["Played too fast", speed]);
  return { games, mistakes, blunders, pending, rows };
}
