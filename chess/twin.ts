import { Chess, type Color } from "chess.js";
import { grade, tactics, type Candidate, type Grade } from "./analysis";
import { bots } from "./coach";
import { parseGame, replayWithHistory } from "./game";
import { causeOf, type Cause, type LearnerMoves } from "./insights";

export const minimumGames = 30;
export const twinLevel = bots.length;
type RecordData = {
  pgn: string;
  color: Color;
  result: string;
  level: number;
  grades: Grade[];
  submittedPlies?: number[];
  learnerMoves?: LearnerMoves;
};
type Frequencies = Map<string, number>;
export type Weakness = { cause: Cause; probability: number };
export type Twin = {
  games: number;
  elo: number;
  table: Map<string, Frequencies>;
  weakness?: Weakness;
};

// Keep turn, castling and legal en passant rights, discard both counters.
export function positionKey(fen: string) {
  return fen.split(" ", 4).join(" ");
}

export function trainTwin(records: RecordData[]): Twin {
  const table = new Map<string, Frequencies>();
  const counts = new Map<Cause, number>();
  let games = 0,
    rated = 0,
    points = 0,
    opposition = 0,
    graded = 0;
  for (const record of records) {
    const { color, grades, result, level, submittedPlies, learnerMoves } =
      record;
    if (!["1-0", "0-1", "1/2-1/2"].includes(result)) continue;
    let history;
    try {
      history = replayWithHistory(parseGame(record.pgn)).history;
    } catch {
      continue;
    }
    const submitted = submittedPlies ? new Set(submittedPlies) : undefined;
    let played = false;
    for (const [i, move] of history.entries()) {
      const ply = i + 1;
      if (move.color !== color) continue;
      if (
        submitted
          ? !submitted.has(ply)
          : learnerMoves && !Object.hasOwn(learnerMoves, ply)
      )
        continue;
      played = true;
      const key = positionKey(move.before);
      const row = table.get(key) ?? new Map<string, number>();
      row.set(move.san, (row.get(move.san) ?? 0) + 1);
      table.set(key, row);
      const g = grades[i];
      if (g?.ply !== ply || g.color !== color || g.san !== move.san) continue;
      graded++;
      if (g.label !== "Mistake" && g.label !== "Blunder") continue;
      const cause = g.cause ?? causeOf(g);
      if (cause && cause !== "Other")
        counts.set(cause, (counts.get(cause) ?? 0) + 1);
    }
    if (!played) continue;
    games++;
    if (bots[level]) {
      rated++;
      opposition += bots[level].elo;
      points +=
        result === "1/2-1/2"
          ? 0.5
          : result === (color === "w" ? "1-0" : "0-1")
            ? 1
            : 0;
    }
  }
  // One virtual draw keeps perfect and winless records finite.
  const score = (points + 0.5) / (rated + 1);
  const performance = rated
    ? opposition / rated + 400 * Math.log10(score / (1 - score))
    : 900;
  const elo = Math.round(Math.max(400, Math.min(3190, performance)));
  const top = [...counts].sort((a, b) => b[1] - a[1])[0];
  const weakness = top && { cause: top[0], probability: top[1] / graded };
  return { games, elo, weakness, table };
}

export function sampleMove(
  row: Frequencies | undefined,
  legal: string[],
  random = Math.random,
) {
  if (!row) return;
  const options = legal.filter((san) => row.has(san));
  let ticket =
    random() * options.reduce((total, san) => total + (row.get(san) ?? 0), 0);
  for (const san of options) {
    ticket -= row.get(san) ?? 0;
    if (ticket < 0) return san;
  }
}

// Score alternatives using the engine's PV reply and the same classifier as My profile.
export function typicalMiss(fen: string, options: Candidate[], cause: Cause) {
  for (const option of options.slice(1)) {
    const board = new Chess(fen);
    const move = board.move(option.san);
    const replySan = option.pv[1];
    const reply = replySan
      ? {
          san: replySan,
          score: -option.score,
          motifs: tactics(board.move(replySan)),
          idea: "",
          pv: option.pv.slice(1),
        }
      : undefined;
    if (!reply && !board.isGameOver()) continue;
    if (causeOf(grade(move, options, reply)) === cause) return move.san;
  }
}

export type TwinTurn = Pick<Twin, "elo" | "weakness"> & {
  fen: string;
  row?: Frequencies;
};
export type TwinSearch = (
  depth: number,
  count: number,
  elo?: number,
) => Promise<{ selected: Candidate; options: Candidate[] }>;

export async function twinMove(
  { fen, row, elo, weakness }: TwinTurn,
  search: TwinSearch,
  random = Math.random,
) {
  const board = new Chess(fen);
  if (board.isGameOver()) throw Error("Game finished");
  const known = sampleMove(row, board.moves(), random);
  if (known) return known;
  const miss = weakness && random() < weakness.probability;
  const limited = elo >= 1320;
  const depth = Math.round(Math.min(14, Math.max(2, elo / 180)));
  const { selected, options } = await search(
    depth,
    miss ? 8 : limited ? 1 : 4,
    limited ? elo : undefined,
  );
  if (miss) {
    const alternative = typicalMiss(fen, options, weakness.cause);
    if (alternative) return alternative;
  }
  // Below Stockfish's Elo floor use shallow search and increasingly varied choices.
  if (!limited && random() < (1320 - elo) / 1320) {
    return options[Math.floor(random() * Math.min(4, options.length))].san;
  }
  return selected.san;
}
