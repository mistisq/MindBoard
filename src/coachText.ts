import type { Move } from "chess.js";
import type { analyze } from "../chess/coach";
import { names } from "../chess/game";
import { blunderReason, type Grade } from "../chess/analysis";

type Translate = (key: string) => string;
export type Guidance = NonNullable<
  Awaited<ReturnType<typeof analyze>>["context"]
>;

export function motifText(motifs: string[], t: Translate) {
  return motifs
    .map((motif) => {
      const split = motif.lastIndexOf(" ");
      const prefix = motif.slice(0, split);
      return split > 0 && t(prefix) !== prefix
        ? t(prefix) + motif.slice(split)
        : t(motif);
    })
    .join(" · ");
}

export function practiceText(result: Grade, correct: boolean, t: Translate) {
  if (correct)
    return (
      result.san +
      " · " +
      t(result.label) +
      ". " +
      (motifText(result.motifs, t) || t("You found the target move."))
    );
  const reply =
    result.loss >= 100 && result.reply
      ? " " +
        t("Black can play") +
        " " +
        result.reply.pv.slice(0, 3).join(" ") +
        "."
      : "";
  return (
    result.san +
    " " +
    t("misses the exercise goal.") +
    reply +
    " " +
    t("Try again.")
  );
}

function idea(move: Move, t: Translate, description = "") {
  const translated = t(description);
  if (translated !== description) return translated;
  if (description.startsWith("adds pressure on "))
    return (
      t("adds pressure on") +
      " " +
      description.slice(17).replace(" and ", " " + t("and") + " ")
    );
  if (move.captured)
    return (
      t("capture") +
      " · " +
      t(names[move.captured]) +
      (move.san.endsWith("+") ? " " + t("with check") : "")
    );
  return t(names[move.piece]) + " " + move.from + " → " + move.to;
}

// Render local guidance from the same legal moves and search as the English coach.
export function guidanceText(
  context: Guidance,
  legal: Move[],
  last: Move | undefined,
  t: Translate,
) {
  const { stage, options, expected, action, previous } = context;
  const choice = legal.find((m) => m.san === (expected ?? options[0]?.san));
  if (action === "hint" && choice) {
    if (stage === 1) return t(context.nudge ?? "");
    if (stage === 2)
      return [
        t("Consider"),
        t(names[choice.piece]),
        t("on"),
        choice.from + ".",
      ].join(" ");
    const line =
      options.find((o) => o.san === choice.san)?.pv ?? context.teachingLine;
    return (
      t("Try") +
      " " +
      choice.san +
      " · " +
      idea(choice, t, context.expectedIdea) +
      "." +
      (line && line.length > 1
        ? " " + t("Line") + " · " + line.slice(0, 5).join(" ") + "."
        : "")
    );
  }
  const notes = [];
  if (last) {
    notes.push(last.san + " · " + idea(last, t, context.lastIdea) + ".");
    if (
      previous[0] &&
      last.san !== previous[0].san &&
      previous[0].score + (options[0]?.score ?? 0) >= 100
    )
      notes.push(
        t("Best line") + " · " + previous[0].pv.slice(0, 3).join(" ") + ".",
      );
  }
  notes.push(
    choice
      ? t("Try") +
          " " +
          choice.san +
          " · " +
          idea(choice, t, context.expectedIdea) +
          "."
      : t("The game is over."),
  );
  return notes.join(" ");
}

export function blunderText(row: Grade, t: Translate) {
  switch (blunderReason(row)) {
    case "AllowsMate":
      return t("Your opponent can force checkmate.");
    case "Hanging":
      return t("Your opponent can take an undefended piece.");
    case "MissedWin":
      return t("This lets your opponent escape a losing position.");
    default: {
      const tactic = row.reply?.motifs.find((m) =>
        ["fork", "pin", "skewer", "discovered attack"].includes(m),
      );
      return tactic
        ? t("Look for the tactic in the reply.") + " " + t(tactic) + "."
        : "";
    }
  }
}
