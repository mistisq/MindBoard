import { gameGrade } from "../chess/analysis";
import { withInsights } from "../chess/insights";
import { reviewText } from "../chess/coach";
import type { Game } from "../chess/game";
import { saveGame, saveGrades, type Details, type SavedGame } from "./archive";
import { request } from "./engine";

type Review = { text: string; report: SavedGame["grades"] };
type Entry = {
  details: Details;
  id: Promise<IDBValidKey>;
  depth: number;
  review?: Promise<Review>;
};

// Share the worker job with Review if it opens while grading is in progress.
// Each finished match has its own identity even when the moves are identical.
const entries = new WeakMap<Game, Entry>();

export function archiveMatch(
  game: Game,
  details: Details,
  depth: number,
  onError: () => void,
) {
  if (entries.has(game)) return;
  const id = saveGame(game, details, depth);
  entries.set(game, { id, depth, details });
  id.catch(onError);
  if (game.moves.length) {
    // Opening the saved PGN retries interrupted or unavailable analysis.
    void reviewGame(game, depth, new AbortController().signal, onError).catch(
      () => {},
    );
  }
}

export function restoreReview(game: Game, record: SavedGame) {
  const { grades, depth, id } = record;
  const entry: Entry = { id: Promise.resolve(id), depth, details: record };
  if (
    grades.length === game.moves.length &&
    grades.every(
      (grade, i) => grade.ply === i + 1 && grade.san === game.moves[i],
    )
  ) {
    entry.review = Promise.resolve({
      text: reviewText(grades),
      report: grades.map((row) => gameGrade(row, record.level)),
    });
  }
  entries.set(game, entry);
}

export async function reviewGame(
  game: Game,
  depth: number,
  signal: AbortSignal,
  onError: () => void,
  live?: Details,
) {
  const entry = entries.get(game);
  if (entry?.depth === depth && entry.review) return entry.review;
  const job = request({ action: "review", game, depth }, signal).then(
    ({ text, report }) => {
      if (!report) throw Error("Missing review");
      const details = entry?.details ?? live;
      if (details) report = report.map((row) => gameGrade(row, details.level));
      if (details?.learnerMoves)
        return {
          text,
          report: withInsights(report, details.learnerMoves, details.minutes),
        };
      return { text, report };
    },
  );
  if (entry) {
    entry.depth = depth;
    entry.review = job;
    job.then(
      ({ report }) => {
        if (entry.review === job)
          void entry.id
            .then((id) => saveGrades(id, depth, report))
            .then(() => window.dispatchEvent(new Event("mistichess:grades")))
            .catch(onError);
      },
      () => {
        if (entry.review === job) entry.review = undefined;
      },
    );
  }
  return job;
}
