import { useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import {
  dailySolve,
  localDay,
  secondsLeft,
  streaks,
  type DailySolve,
} from "../chess/daily";
import type { Language } from "./language";

const key = "mistichess.daily";
function read(): DailySolve[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (Array.isArray(data)) {
      const records = new Map<string, DailySolve>();
      for (const r of data) {
        if (
          typeof r?.id === "string" &&
          /^\d{4}-\d{2}-\d{2}$/.test(r.id) &&
          Number.isFinite(Date.parse(r.id)) &&
          Number.isSafeInteger(r.updatedAt) &&
          typeof r.counted === "boolean" &&
          typeof r.zone === "string"
        )
          records.set(r.id, r);
      }
      return [...records.values()];
    }
  } catch {
    /* Session only */
  }
  return [];
}

export function useDaily() {
  const [records, setRecords] = useState(read);
  const [error, setError] = useState(false);
  function finish({ day, archive }: { day: string; archive: boolean }) {
    const entry = dailySolve(day, new Date(), archive);
    const merged = new Map(records.map((r) => [r.id, r]));
    for (const saved of read())
      if (!merged.get(saved.id)?.counted) merged.set(saved.id, saved);
    if (!merged.get(day)?.counted) merged.set(day, entry);
    const next = [...merged.values()];
    setRecords(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setError(false);
    } catch {
      setError(true);
    }
  }
  return { records, error, finish };
}

export function DailyCard({
  progress,
  language,
  t,
  play,
  loading,
}: {
  progress: ReturnType<typeof useDaily>;
  language: Language;
  t: (key: string) => string;
  play: (day: string) => void;
  loading: boolean;
}) {
  const [now, setNow] = useState(() => new Date());
  const [month, setMonth] = useState<number>();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const tick = () => setNow(new Date());
    const timer = setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("focus", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("focus", tick);
    };
  }, []);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const formats = useMemo(
    () => ({
      month: new Intl.DateTimeFormat(language, {
        month: "long",
        year: "numeric",
        calendar: "gregory",
        timeZone,
      }),
      weekday: new Intl.DateTimeFormat(language, {
        weekday: "short",
        timeZone,
      }),
      day: new Intl.DateTimeFormat(language, {
        dateStyle: "long",
        calendar: "gregory",
        timeZone,
      }),
    }),
    [language, timeZone],
  );
  const today = localDay(now);
  const solved = useMemo(
    () => new Set(progress.records.map((r) => r.id)),
    [progress.records],
  );
  const { current, best } = streaks(progress.records, now);
  const seconds = secondsLeft(now);
  const countdown = [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  const thisMonth = now.getFullYear() * 12 + now.getMonth();
  const selected = Math.min(month ?? thisMonth, thisMonth);
  const date = (day: number) =>
    new Date(Math.floor(selected / 12), selected % 12, day, 12);
  const offset = (date(1).getDay() + 6) % 7;
  const days = new Date(
    Math.floor(selected / 12),
    (selected % 12) + 1,
    0,
  ).getDate();
  return (
    <article className="daily">
      <h2>
        <CalendarDays />
        {t("Daily puzzle")}{" "}
      </h2>
      <div>
        {t("Streak")} <b>{current}</b> · {t("Best streak")} <b>{best}</b>
      </div>
      <small>
        {t("New puzzle in")} <span role="timer">{countdown}</span>
      </small>
      <div className="row">
        <button
          className="primary"
          disabled={loading}
          onClick={() => play(localDay(new Date()))}
        >
          {solved.has(today) ? "✓ " + t("Solved today") : t("Play today")}
        </button>
        <button aria-expanded={open} onClick={() => setOpen(!open)}>
          {t("Calendar")}
        </button>
      </div>
      {progress.error && (
        <small role="alert">{t("Game storage unavailable.")}</small>
      )}
      {open && (
        <>
          <div className="month">
            <button
              aria-label={t("Previous month")}
              disabled={selected <= 12000}
              onClick={() => setMonth(selected - 1)}
            >
              <ChevronLeft />
            </button>
            <b>{formats.month.format(date(1))}</b>
            <button
              aria-label={t("Next month")}
              disabled={selected === thisMonth}
              onClick={() =>
                setMonth(selected + 1 === thisMonth ? undefined : selected + 1)
              }
            >
              <ChevronRight />
            </button>
          </div>
          <div className="days">
            {Array.from({ length: 7 }, (_, i) => (
              <small key={i}>
                {formats.weekday.format(date(1 - offset + i))}
              </small>
            ))}
            {Array.from({ length: days }, (_, i) => {
              const d = date(i + 1),
                id = localDay(d),
                done = solved.has(id);
              return (
                <button
                  key={id}
                  className={done ? "solved" : undefined}
                  style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
                  aria-current={id === today ? "date" : undefined}
                  aria-label={
                    formats.day.format(d) + (done ? " · " + t("Solved") : "")
                  }
                  disabled={loading || id > today}
                  onClick={() => play(id)}
                >
                  {i + 1}
                  {done && "✓"}
                </button>
              );
            })}
          </div>
          <small>{t("Past puzzles don’t change your streak.")}</small>
        </>
      )}
    </article>
  );
}
