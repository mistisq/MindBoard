import type { Mode } from "../chess/vision";

export function bestScore(mode: Mode, seconds: number, score = 0) {
  const id = "mistichess.vision." + mode + "." + seconds;
  try {
    const raw = localStorage.getItem(id);
    let record: unknown;
    try {
      record = raw && JSON.parse(raw);
    } catch {
      // A new high score can replace a damaged record.
    }
    const best: number =
      typeof record === "object" &&
      record !== null &&
      "id" in record &&
      record.id === id &&
      "updatedAt" in record &&
      Number.isFinite(record.updatedAt) &&
      "score" in record &&
      typeof record.score === "number" &&
      Number.isSafeInteger(record.score) &&
      record.score > 0
        ? record.score
        : 0;
    if (score > best)
      localStorage.setItem(
        id,
        JSON.stringify({ id, updatedAt: Date.now(), mode, seconds, score }),
      );
    return { value: Math.max(score, best), saved: true };
  } catch {
    return { value: score, saved: false };
  }
}
