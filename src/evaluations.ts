import type { Candidate, Search } from "../chess/analysis";

// Only for the board's unrestricted three-line analysis. Bot strength and
// clock-limited searches must always go through their own engine request.
export function createEvaluations() {
  const cache = new Map<string, Candidate[]>();
  return async (fens: string[], depth: number, search: Search) => {
    const key = (fen: string) => depth + " " + fen;
    const missing = [...new Set(fens.filter((fen) => !cache.has(key(fen))))];
    if (missing.length) {
      const results = await search(missing, depth, 3);
      missing.forEach((fen, i) => cache.set(key(fen), results[i]));
    }
    const rows = fens.map((fen) => {
      const id = key(fen);
      const row = cache.get(id);
      if (!row) throw Error("Missing evaluation");
      cache.delete(id);
      cache.set(id, row);
      return row;
    });
    while (cache.size > 64) {
      const oldest = cache.keys().next();
      if (oldest.done) break;
      cache.delete(oldest.value);
    }
    return rows;
  };
}
