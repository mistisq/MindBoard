export const bands = [400, 1100, 1500, 1900, 2700];
export const themes = ["Fork", "Pin", "Checkmate", "Endgame"];
export type Puzzle = {
  id: string;
  rating: number;
  theme: number;
  start: string;
  line: string[];
};
export const chunkPath = (band: number, theme: number) =>
  `/endless/${band}-${theme < 0 ? "first" : theme}.bin`;

export function updateRating(
  rating: number,
  opponent: number,
  solved: boolean,
) {
  const expected = 1 / (1 + 10 ** ((opponent - rating) / 400));
  const delta = Math.max(
    1,
    Math.round(32 * Math.abs(Number(solved) - expected)),
  );
  return Math.max(400, Math.min(2699, rating + (solved ? delta : -delta)));
}

export function selectPuzzle(
  pool: Puzzle[],
  rating: number,
  recent: string[],
  current?: string,
) {
  const excluded = new Set([...recent, current]);
  const distance = (p: Puzzle) => Math.abs(p.rating - rating);
  const choices = pool
    .filter((p) => !excluded.has(p.id))
    .sort((a, b) => distance(a) - distance(b))
    .slice(0, 10);
  return choices[Math.floor(Math.random() * choices.length)];
}

export const initialStats = {
  id: "endless",
  updatedAt: 0,
  rating: 1200,
  solved: 0,
  failed: 0,
  streak: 0,
  recent: [] as string[],
};
export function recordResult(
  stats: typeof initialStats,
  puzzle: Puzzle,
  success: boolean,
  alreadyFailed = false,
) {
  const recent = success
    ? [...stats.recent, puzzle.id].slice(-100)
    : stats.recent;
  if (alreadyFailed) return { ...stats, recent, updatedAt: Date.now() };
  return {
    ...stats,
    updatedAt: Date.now(),
    recent,
    rating: updateRating(stats.rating, puzzle.rating, success),
    solved: stats.solved + Number(success),
    failed: stats.failed + Number(!success),
    streak: success ? stats.streak + 1 : 0,
  };
}
