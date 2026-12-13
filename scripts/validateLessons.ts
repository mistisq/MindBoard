import { lessonTasks } from "../chess/lessonTasks";
import { courses, lessonIds } from "../chess/learning";
import { replayWithHistory } from "../chess/game";
import { evaluate } from "../server/engine";

const positions = new Map<string, string>();
const accepted = new Set<string>();
const failures: string[] = [];
const rows: string[] = [];
let reused = 0;
let missing = 0;

// Replay every ply strictly, including automatic replies. Score only learner
// moves. The opponent's evaluation after the move has the opposite sign.
for (const [id, course] of courses.entries()) {
  try {
    const { history } = replayWithHistory({
      start: course.start,
      moves: course.line,
    });
    const tasks = history.filter((_, i) => i % 2 === 0);
    if (tasks.length !== course.steps.length)
      throw Error("Missing instructions");
    const results = await evaluate(
      tasks.flatMap((move) => [move.before, move.after]),
      12,
      1,
    );
    for (const [i, move] of tasks.entries()) {
      const key = id + "." + i;
      positions.set(key, move.before.split(" ").slice(0, 4).join(" "));
      const best = results[i * 2][0];
      const reply = results[i * 2 + 1][0];
      if (
        !best ||
        (!reply &&
          !replayWithHistory({
            start: move.after,
            moves: [],
          }).board.isGameOver())
      )
        throw Error("Missing engine result");
      if (
        best.san === move.san ||
        move.san.endsWith("#") ||
        (reply && reply.score <= -300)
      ) {
        accepted.add(key);
      } else {
        failures.push(
          `| ${course.title} | ${i + 1} | ${move.san} | ${best.san} | ${reply ? -reply.score : 0} |`,
        );
      }
    }
  } catch (error) {
    console.error(id, course.title, error);
    process.exitCode = 1;
  }
}

for (const id of lessonIds) {
  const tasks = lessonTasks(id);
  const seen = new Set<string>();
  if (tasks.length > 5) throw Error("Too many tasks in " + id);
  for (const { source, key } of tasks) {
    const fen = positions.get(key);
    if (!fen || seen.has(fen))
      throw Error("Missing or duplicate position in " + id + " at " + key);
    seen.add(fen);
    if (source !== id) {
      reused++;
      if (!accepted.has(key)) {
        console.error("Unconfirmed reuse", id, key);
        process.exitCode = 1;
      }
    }
  }
  if (tasks.length < 5) {
    missing += 5 - tasks.length;
    rows.push(
      `| ${courses[id].title} | ${tasks.length} | ${5 - tasks.length} |`,
    );
  }
}

console.log(`# Lesson and puzzle audit

Run \`npx tsx scripts/validateLessons.ts\` from the repository root.
Each learner decision counts once. The validator replays every original line with chess.js, including automatic replies. It compares positions without move counters within each lesson.

- ${positions.size} original decisions across ${courses.length} courses
- ${lessonIds.length - rows.length} of ${lessonIds.length} lessons with five tasks
- ${reused} reused decisions
- ${missing} remaining slots

## TODO

| Lesson | Available | Missing |
| --- | --- | --- |
${rows.join("\n")}

## Original moves outside the engine threshold

Stockfish 19 Lite, depth 12, one principal variation. A move qualifies if it is the first choice, mates immediately or leaves a score of at least +300 centipawns for the mover. This is a search estimate. Original teaching moves remain playable even when flagged. Illegal lines, duplicate positions and unconfirmed reuse fail the command.

${failures.length} flagged decisions. Scores are from the learner's perspective after the stored move.

| Course | Step | Stored | Engine | Score (cp) |
| --- | --- | --- | --- | --- |
${failures.join("\n")}`);
