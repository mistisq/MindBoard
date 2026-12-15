import type { Color, Move } from "chess.js";
import { marks, type Grade } from "../chess/analysis";
import { replayWithHistory } from "../chess/game";
import { positionKey } from "../chess/twin";
import { courses, openings } from "../chess/learning";

// Match the actual position, including castling rights and en passant.
// Many lessons begin several moves into a game.
const openingPositions = new Set(
  openings.flatMap((id) => {
    const { start, line } = courses[id];
    const { history } = replayWithHistory({ start, moves: line });
    return [
      positionKey(start),
      ...history.map((move) => positionKey(move.after)),
    ];
  }),
);
export function inBook(move: Pick<Move, "after">) {
  return openingPositions.has(positionKey(move.after));
}

export function reaction(
  label?: Grade["label"],
  book = false,
  grade?: Pick<Grade, "loss" | "swing">,
) {
  if (book) return "book";
  switch (label) {
    case "Blunder":
      return "shocked";
    case "Mistake":
      return "concerned";
    case "Inaccuracy":
      return "inaccurate";
    case "Great":
      return "great";
    case "Good":
      // Half the inaccuracy threshold, for the coach only.
      return grade && (grade.loss >= 25 || grade.swing >= 3)
        ? "curious"
        : "calm";
    case "Brilliant":
      return "brilliant";
    case "Best":
      return "best";
    default:
      return "calm";
  }
}

export function mateReaction(turn: Color, side: Color) {
  return turn === side ? "loss" : "win";
}
export type Mood = ReturnType<typeof reaction | typeof mateReaction>;
export const symbols: Record<Mood, string> = {
  calm: "",
  shocked: marks.Blunder,
  concerned: marks.Mistake,
  inaccurate: marks.Inaccuracy,
  great: marks.Great,
  curious: "?!",
  brilliant: marks.Brilliant,
  best: marks.Best,
  book: "📖",
  win: "#",
  loss: "#",
};

export function pose(mood: Mood) {
  if (mood === "great") return "brilliant";
  if (mood === "inaccurate") return "concerned";
  return mood;
}
