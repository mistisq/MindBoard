import { Chess, type Move } from "chess.js";
import { describe, names } from "../chess/game";
import { tactics } from "./analysis";

export function purpose(m: Move) {
  const motifs = tactics(m);
  if (m.san.endsWith("#")) return "delivers checkmate";
  if (motifs.includes("skewer"))
    return "sets up a skewer so a valuable target can be exposed";
  if (motifs.includes("pin"))
    return "pins a piece in front of a more valuable target";
  if (motifs.includes("discovered attack"))
    return "uncovers an attack from another piece";
  if (motifs.includes("fork")) return "attacks two or more pieces at once";
  if (m.captured || m.promotion || m.san.endsWith("+")) return describe(m);
  if (m.piece === "n" || m.piece === "b" || m.piece === "p") {
    const b = new Chess(m.after);
    const center = (["e4", "e5", "d4", "d5"] as const).filter((s) =>
      b.attackers(s, m.color).includes(m.to),
    );
    if (center.length) return "adds pressure on " + center.join(" and ");
    if (m.piece !== "p" && m.from[1] === (m.color === "w" ? "1" : "8"))
      return "develops the " + names[m.piece] + " off the back rank";
  }
  if (m.piece === "k" && motifs.includes("endgame") && !m.san.startsWith("O"))
    return "activates the king in the endgame";
  return describe(m);
}

export function clue(m: Move, stage: number) {
  if (stage === 3) return "Try " + m.san + ". It " + purpose(m) + ".";
  if (stage === 2)
    return "Consider the " + names[m.piece] + " on " + m.from + ".";
  if (m.promotion) return "Which passed pawn is closest to promotion?";
  if (m.san.endsWith("#"))
    return "The enemy king has very little room. Look for mate in one.";
  if (m.san.endsWith("+"))
    return "Look for a forcing check. What else could you attack at the same time?";
  if (m.captured) return "Check which enemy pieces you can take safely.";
  if (m.san.startsWith("O"))
    return "Think about king safety and activating a rook.";
  if (tactics(m).includes("pin"))
    return "Look for a piece lined up with a more valuable target behind it.";
  if ("de".includes(m.to[0]) || purpose(m).includes("pressure"))
    return "Look for a way to strengthen your control of the center.";
  return (
    "Look for a way to improve your position on the " +
    ("abcd".includes(m.to[0]) ? "queenside" : "kingside") +
    "."
  );
}
