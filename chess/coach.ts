import { clue, purpose } from "./explain";
import { replay, describe, type Game } from "./game";
import { courses } from "./learning";
import { review, tactics, type Search } from "./analysis";
export type Task = {
  game: Game;
  action: string;
  level?: number;
  stage?: number;
  course?: number;
  question?: string;
  wrong?: string;
};
export async function analyze(input: Task, evaluate: Search) {
  const {
    game,
    action,
    level = -1,
    stage = 1,
    course,
    question,
    wrong,
  } = input;
  const b = replay(game);
  if (!["play", "coach", "hint", "review"].includes(action)) throw Error();
  const legal = b.moves({ verbose: true });
  const history = b.history({ verbose: true });
  const last = history.at(-1);
  const task = Number.isInteger(course) ? courses[course!] : undefined;
  if (
    task &&
    (task.start !== game.start ||
      history.some((m, i) => task.line[i] !== m.san))
  )
    throw Error();
  const expected = task?.line[history.length];
  const mistake = legal.find((m) => m.san === wrong);

  if (action === "play") {
    if (![0, 1, 2].includes(level) || b.isGameOver())
      throw Error("Cannot play here");
    const [options] = await evaluate(
      [b.fen()],
      [2, 5, 9][level],
      level === 0 ? 6 : 1,
    );
    return {
      move: options[level === 0 ? history.length % options.length : 0].san,
    };
  }
  const report = action === "review" ? await review(b, evaluate) : undefined;
  const [options, previous = []] = report
    ? [[], []]
    : await evaluate([b.fen(), ...(last ? [last.before] : [])]);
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
    text = turning?.some((t) => t.loss >= 50)
      ? "Start with the largest swings below. Select a move to see the position before it."
      : "No major swings found in this quick review.";
  } else if (mistake && choice) {
    text =
      mistake.san +
      " " +
      describe(mistake) +
      ", but misses the lesson target. " +
      clue(choice, 1);
  } else if (hint && choice) {
    text = clue(choice, stage);
  } else {
    if (last) text = last.san + " " + purpose(last) + ". ";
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
    target: hint && stage === 3 ? choice?.to : undefined,
  };
}
