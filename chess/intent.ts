import { Chess, type Move } from "chess.js";
import type { Candidate } from "./analysis";

export const intents = [
  "Development",
  "Attack",
  "Defense",
  "Trade",
  "Threat",
  "Prepare castling",
  "Other",
] as const;
export type Intent = (typeof intents)[number];
export type Choices = Partial<Record<number, Intent>>;

// A single move can serve several plans. The engine's strongest reply
// distinguishes a likely exchange from simply taking a loose piece.
export function moveIdeas(move: Move, reply?: Candidate): Intent[] {
  const before = new Chess(move.before);
  const after = new Chess(move.after);
  const { from, to, color, piece, captured } = move;
  const enemy = after.turn();
  const rank = color === "w" ? "1" : "8";
  const ideas = new Set<Intent>();
  if (
    before.inCheck() ||
    (before.isAttacked(from, enemy) && !after.isAttacked(to, enemy))
  )
    ideas.add("Defense");
  if (captured) {
    if (reply?.san.includes("x" + to)) ideas.add("Trade");
    ideas.add("Attack");
  }
  if (after.inCheck()) ideas.add("Attack");
  if ("nb".includes(piece) && from[1] === rank && to[1] !== rank)
    ideas.add("Development");
  // Opening the diagonal for a bishop still on its home square.
  if (
    piece === "p" &&
    from[1] === (color === "w" ? "2" : "7") &&
    before
      .attackers(from, color)
      .some(
        (s) =>
          s[1] === rank && "cf".includes(s[0]) && before.get(s)?.type === "b",
      )
  )
    ideas.add("Development");
  const rights = after.getCastlingRights(color);
  if (
    from[1] === rank &&
    ((rights.k &&
      "fg".includes(from[0]) &&
      !(to[1] === rank && "fg".includes(to[0]))) ||
      (rights.q &&
        "bcd".includes(from[0]) &&
        !(to[1] === rank && "bcd".includes(to[0]))))
  )
    ideas.add("Prepare castling");

  for (const p of after.board().flat()) {
    if (!p || p.type === "k" || p.square === to) continue;
    const old = before.attackers(p.square, color);
    const newAttack = after
      .attackers(p.square, color)
      .some((s) => !old.includes(s === to ? from : s));
    if (p.color === color) {
      if (
        before.isAttacked(p.square, enemy) &&
        (newAttack || !after.isAttacked(p.square, enemy))
      )
        ideas.add("Defense");
    } else if (newAttack) {
      ideas.add("Attack");
      if (!after.isAttacked(p.square, enemy) || "qr".includes(p.type))
        ideas.add("Threat");
    }
  }
  if (to[1] === (color === "w" ? "7" : "2") && piece === "p")
    ideas.add("Threat");
  return ideas.size ? [...ideas] : ["Other"];
}
