import { bands } from "./endless";

export function localDay(now: Date) {
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");
}

export function secondsLeft(now: Date) {
  const midnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
  );
  return Math.ceil((midnight.getTime() - now.getTime()) / 1000);
}

// FNV-1a over a fixed namespace and the local calendar key. Only starter
// chunks are guaranteed available on the first offline visit.
export function dailyPick(day: string) {
  let hash = 2166136261;
  for (const c of "MistiChess/daily/v1/" + day)
    hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  const count = bands.length - 1;
  return {
    band: (hash >>> 0) % count,
    index: Math.floor((hash >>> 0) / count),
  };
}

export type DailySolve = {
  id: string;
  updatedAt: number;
  counted: boolean;
  zone: string;
};
export function dailySolve(
  id: string,
  now: Date,
  archive: boolean,
): DailySolve {
  return {
    id,
    updatedAt: now.getTime(),
    counted: !archive && id === localDay(now),
    zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
}

function consecutive(
  last: DailySolve,
  day: string,
  time: number,
  zone: string,
) {
  const tomorrow = Date.parse(last.id) + 86400000;
  if (Date.parse(day) <= tomorrow) return true;
  // Eastbound travel can skip a date. Allow yesterday in the previous
  // zone too, but never award a point for the missing day.
  if (last.zone === zone) return false;
  try {
    const previousDay = new Intl.DateTimeFormat("sv-SE", {
      timeZone: last.zone,
    }).format(time);
    return Date.parse(previousDay) <= tomorrow;
  } catch {
    return false;
  }
}

export function streaks(records: DailySolve[], now: Date) {
  let current = 0,
    best = 0,
    last: DailySolve | undefined;
  for (const entry of records
    .filter((r) => r.counted)
    .sort((a, b) => a.id.localeCompare(b.id))) {
    current =
      last && consecutive(last, entry.id, entry.updatedAt, entry.zone)
        ? current + 1
        : 1;
    best = Math.max(current, best);
    last = entry;
  }
  if (
    last &&
    !consecutive(
      last,
      localDay(now),
      now.getTime(),
      Intl.DateTimeFormat().resolvedOptions().timeZone,
    )
  )
    current = 0;
  return { current, best };
}
