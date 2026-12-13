import { useRef, useState } from "react";
import {
  bands,
  chunkPath,
  initialStats,
  recordResult,
  selectPuzzle,
  themes,
  type Puzzle,
} from "../chess/endless";
import { replay } from "../chess/game";

const key = "mistichess.endless";
function readStats() {
  try {
    const value: typeof initialStats | null = JSON.parse(
      localStorage.getItem(key) ?? "null",
    );
    if (
      value?.id === initialStats.id &&
      [
        value.updatedAt,
        value.rating,
        value.solved,
        value.failed,
        value.streak,
      ].every((x) => Number.isSafeInteger(x) && x >= 0) &&
      value.rating >= 400 &&
      value.rating < 2700 &&
      Array.isArray(value.recent) &&
      value.recent.every((id: unknown) => typeof id === "string")
    )
      return value;
  } catch {
    /* Session only */
  }
  return initialStats;
}
type Filter = { band: number; theme: number };
async function load(
  filter: Filter,
  stats: typeof initialStats,
  signal: AbortSignal,
  current?: string,
) {
  const band =
    filter.band < 0
      ? bands.findIndex((_, i) => stats.rating < bands[i + 1])
      : filter.band;
  const theme =
    filter.theme < 0 ? Math.floor(Math.random() * themes.length) : filter.theme;
  async function chunk(index: number): Promise<Puzzle[]> {
    signal.throwIfAborted();
    try {
      const response = await fetch(chunkPath(band, index), { signal });
      if (!response.ok || !response.body) return [];
      const stream = response.body.pipeThrough(new DecompressionStream("gzip"));
      return await new Response(stream).json();
    } catch {
      signal.throwIfAborted();
      return [];
    }
  }
  const [starter, extra] = await Promise.all([chunk(-1), chunk(theme)]);
  const pool = [...starter, ...extra];
  let pick = selectPuzzle(
    pool.filter((p) => p.theme === theme),
    stats.rating,
    stats.recent,
    current,
  );
  if (!pick && filter.theme < 0) {
    pick = selectPuzzle(starter, stats.rating, stats.recent, current);
    if (!pick)
      for (const i of themes.keys()) {
        if (i === theme) continue;
        pick = selectPuzzle(
          await chunk(i),
          stats.rating,
          stats.recent,
          current,
        );
        if (pick) break;
      }
  }
  if (pick) {
    replay({ start: pick.start, moves: pick.line });
    return pick;
  }
  throw Error();
}

export function useEndless() {
  const [stats, setStats] = useState(readStats);
  const [puzzle, setPuzzle] = useState<Puzzle>();
  const [filter, setFilter] = useState({ band: -1, theme: -1 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const outcome = useRef<"failed" | "solved" | undefined>(undefined);
  function leave() {
    pending.current?.abort();
    setPuzzle(undefined);
    setLoading(false);
    setError(false);
  }
  async function next(start: (p: Puzzle) => void, options = filter) {
    pending.current?.abort();
    const ctrl = new AbortController();
    pending.current = ctrl;
    setLoading(true);
    setError(false);
    try {
      const p = await load(options, stats, ctrl.signal, puzzle?.id);
      if (ctrl.signal.aborted) return;
      outcome.current = undefined;
      setPuzzle(p);
      setFilter(options);
      start(p);
    } catch {
      if (!ctrl.signal.aborted) setError(true);
    } finally {
      if (!ctrl.signal.aborted) setLoading(false);
    }
  }
  function finish(success: boolean) {
    if (
      !puzzle ||
      outcome.current === "solved" ||
      (!success && outcome.current === "failed")
    )
      return;
    const record = recordResult(
      stats,
      puzzle,
      success,
      outcome.current === "failed",
    );
    outcome.current = success ? "solved" : "failed";
    setStats(record);
    try {
      localStorage.setItem(key, JSON.stringify(record));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }
  return {
    stats,
    puzzle,
    filter,
    loading,
    error,
    storageError,
    leave,
    next,
    finish,
  };
}

export function EndlessPanel({
  session,
  t,
  change,
  exit,
}: {
  session: ReturnType<typeof useEndless>;
  t: (key: string) => string;
  change: (options: Filter) => void;
  exit: () => void;
}) {
  const { puzzle, filter, stats, loading, error, storageError } = session;
  return (
    <>
      <div className="row puzzleModes">
        <button onClick={exit} aria-pressed={!puzzle}>
          {t("Classic")}
        </button>
        <button
          disabled={loading}
          aria-pressed={!!puzzle}
          onClick={() => change(filter)}
        >
          {t("Endless")}
        </button>
      </div>
      {loading && <small role="status">{t("Loading puzzle…")}</small>}
      {error && (
        <small role="alert">
          {t("No fresh puzzles available. Connect or change filters.")}
        </small>
      )}
      {puzzle && (
        <>
          <div className="row endless">
            <select
              aria-label={t("Puzzle theme")}
              disabled={loading}
              value={filter.theme}
              onChange={(e) => change({ ...filter, theme: +e.target.value })}
            >
              <option value={-1}>{t("All themes")}</option>
              {themes.map((name, i) => (
                <option key={name} value={i}>
                  {t(name)}
                </option>
              ))}
            </select>
            <select
              aria-label={t("Rating range")}
              disabled={loading}
              value={filter.band}
              onChange={(e) => change({ ...filter, band: +e.target.value })}
            >
              <option value={-1}>{t("Adaptive")}</option>
              {bands.slice(1).map((end, i) => (
                <option key={end} value={i}>
                  {bands[i]}–{end - 1}
                </option>
              ))}
            </select>
          </div>
          <strong>
            {t(themes[puzzle.theme])} · {puzzle.rating} · #{puzzle.id}
          </strong>
          <p role="status">
            {t("Puzzle rating")} {stats.rating} · {t("Streak")} {stats.streak}
            <br />
            {t("Solved")} {stats.solved} · {t("Failed")} {stats.failed}
          </p>
          {storageError && (
            <small role="alert">{t("Game storage unavailable.")}</small>
          )}
        </>
      )}
    </>
  );
}
