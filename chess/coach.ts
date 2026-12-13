import { clue, purpose, explainMotifs } from "./explain";
import { replay, describe, type Game } from "./game";
import { courses } from "./learning";
import { grade, review, tactics, type Search } from "./analysis";
export const bots = [
  { name: "Beginner", style: "Curious", elo: 400, depth: 2 },
  { name: "Intermediate", style: "Adventurous", elo: 900, depth: 6 },
  { name: "Advanced", style: "Balanced", elo: 1400, depth: 9 },
  { name: "Expert", style: "Precise", elo: 1900, depth: 11 },
  { name: "Master", style: "Relentless", elo: 2400, depth: 14 },
];
export type Task = {
  game: Game;
  action: string;
  level?: number;
  depth?: number;
  stage?: number;
  course?: number;
  question?: string;
  wrong?: string;
};
export function reviewText(report: Awaited<ReturnType<typeof review>>) {
  return report.some((t) => t.loss >= 50)
    ? "Start with the largest swings below. Select a move to see the position before it."
    : "No major swings found in this quick review.";
}
export async function analyze(
  input: Task,
  evaluate: Search,
  custom?: import("./learning").Course,
) {
  const {
    game,
    action,
    level = -1,
    stage = 1,
    course,
    question,
    wrong,
  } = input;
  const depth =
    input.depth && [6, 8, 10, 12].includes(input.depth) ? input.depth : 8;
  const b = replay(game);
  if (!["play", "coach", "hint", "review"].includes(action)) throw Error();
  const legal = b.moves({ verbose: true });
  const history = b.history({ verbose: true });
  const last = history.at(-1);
  const task =
    custom ?? (Number.isInteger(course) ? courses[course!] : undefined);
  if (
    task &&
    (task.start !== game.start ||
      (!task.title.startsWith("Mate in") &&
        history.some((m, i) => task.line[i] !== m.san)))
  )
    throw Error();
  const expected = task?.title.startsWith("Mate in")
    ? undefined
    : task?.line[history.length];
  const mistake = legal.find((m) => m.san === wrong);

  if (action === "play") {
    const bot = bots[level];
    if (!bot || !Number.isInteger(level) || b.isGameOver())
      throw Error("Cannot play here");
    // Always finish a mate in one, even at the introductory levels.
    const mate = legal.find((move) => move.san.endsWith("#"));
    if (mate) return { move: mate.san };
    const [options] = await evaluate(
      [b.fen()],
      bot.depth,
      level === 0 ? 10 : level === 1 ? 3 : 1,
      level >= 2 ? bot.elo : undefined,
    );
    if (level === 1) {
      // Prefer forcing moves only if they stay within half a pawn of best.
      const best = options[0];
      const forcing = options.find(
        (o) => o.score >= best.score - 50 && /[x+]/.test(o.san),
      );
      return { move: (forcing ?? best).san };
    }
    const index = level === 0 ? (history.length * 3 + 4) % options.length : 0;
    return { move: options[index].san };
  }
  const report =
    action === "review" ? await review(b, evaluate, depth) : undefined;
  const [options, previous = []] = report
    ? [[], []]
    : await evaluate([b.fen(), ...(last ? [last.before] : [])], depth, 3);
  const choice = legal.find((m) => m.san === (expected || options[0]?.san));
  const turning = report
    ?.slice()
    .sort((a, b) => b.loss - a.loss)
    .slice(0, 5);
  const lastMotifs = last ? tactics(last) : [];
  const risk =
    previous[0] &&
    last?.san !== previous[0].san &&
    previous[0].score + (options[0]?.score ?? 0) >= 100;
  const hint = action === "hint";
  const alternative = legal.find((m) => m.san === options[1]?.san);
  let text = "";
  if (report) {
    text = reviewText(report);
  } else if (mistake && choice) {
    text =
      mistake.san +
      " " +
      describe(mistake) +
      ", but misses the lesson target. " +
      clue(choice, 1);
  } else if (hint && choice) {
    text = clue(choice, stage);
    if (stage === 3) {
      const line =
        options.find((x) => x.san === choice.san)?.pv ??
        task?.line.slice(history.length);
      if (line && line.length > 1)
        text += " Line: " + line.slice(0, 5).join(" ") + ".";
    }
  } else {
    if (last) {
      text = last.san + " " + purpose(last) + ". ";
      text += explainMotifs(grade(last, previous, options[0]).motifs);
      if (risk && options[0])
        text +=
          "The reply " +
          options[0].pv.slice(0, 3).join(" ") +
          " shows the danger. ";
    }
    if (risk)
      text +=
        "This loses ground compared with " +
        previous[0].san +
        ", which " +
        previous[0].idea +
        ". ";
    if (!choice || b.isGameOver()) text += "The game is over.";
    else {
      text += "Try " + choice.san + ". It " + purpose(choice) + ".";
      if (!task && alternative)
        text +=
          " Another candidate is " +
          alternative.san +
          ", which " +
          purpose(alternative) +
          ".";
    }
  }
  const context = {
    fen: b.fen(),
    legal: legal.map((m) => m.san),
    history: b.history(),
    result: b.getHeaders().Result,
    options,
    previous,
    lastMotifs,
    turning,
    task: task?.title,
    objective: task?.steps[Math.floor(history.length / 2)],
    expectedIdea: choice && purpose(choice),
    lastIdea: last && purpose(last),
    nudge: hint && choice ? clue(choice, 1) : undefined,
    teachingLine: task?.line.slice(history.length, history.length + 5),
    expected,
    mistake: mistake?.san,
    stage,
    action,
    question: typeof question === "string" ? question.slice(0, 400) : undefined,
  };
  return {
    context,
    text,
    report,
    target:
      hint && stage >= 2
        ? stage === 2
          ? choice?.from
          : choice?.to
        : undefined,
    arrow: mistake || (hint && stage < 3) ? undefined : choice?.lan,
    candidates: !task && (!hint || stage === 3) ? options : undefined,
  };
}
