import { useEffect, useState } from "react";
import { Timer, ArrowRight } from "lucide-react";
import { parseGame, type Game } from "../chess/game";
import type { Cause } from "../chess/insights";
import { listGames, type SavedGame } from "./archive";
import { summarize, type Period } from "./profile";
import { Owl, type coaches } from "./Owl";

const tips: Record<Cause | "Played too fast", string> = {
  "Hung piece": "Before moving, check which pieces will lose their defender.",
  "Missed check":
    "List your legal checks and calculate the strongest reply to each.",
  "Missed capture":
    "Look for captures and count the recaptures on that square.",
  Fork: "Look for squares where one piece could attack two targets.",
  Pin: "Trace lines from bishops, rooks and queens through pieces to the king.",
  "Ignored reply":
    "Before committing, find your opponent’s strongest check or capture.",
  "Played too fast":
    "When time allows, pause to look for a threat before you move.",
  Other: "Replay the best line and compare the resulting position with yours.",
};

export function MyProfile({
  mentor,
  t,
  language,
  review,
  experimental,
  explain,
}: {
  mentor: (typeof coaches)[number];
  t: (key: string) => string;
  language: string;
  experimental: boolean;
  explain: boolean;
  review: (record: SavedGame, game: Game, pos: number) => void;
}) {
  const [period, setPeriod] = useState<Period>("This week");
  const [games, setGames] = useState<SavedGame[]>();
  const [error, fail] = useState("");
  const [selection, select] = useState<keyof typeof tips>();
  useEffect(() => {
    let active = true;
    function load() {
      listGames()
        .then((data) => {
          if (active) setGames(data);
        })
        .catch(() => fail("Game storage unavailable."));
    }
    load();
    window.addEventListener("mistichess:grades", load);
    return () => {
      active = false;
      window.removeEventListener("mistichess:grades", load);
    };
  }, []);
  const {
    rows,
    explained,
    matched,
    mistakes,
    blunders,
    games: count,
    pending,
  } = summarize(games ?? [], period);
  const current = rows.find(([key]) => key === selection) ?? rows[0];
  return (
    <>
      <div className="periods">
        {(["This week", "This month"] as const).map((key) => (
          <button
            key={key}
            aria-pressed={key === period}
            onClick={() => {
              setPeriod(key);
              select(undefined);
            }}
          >
            {t(key)}
          </button>
        ))}
      </div>
      {error && <p role="alert">{t(error)}</p>}
      {!games && !error && <p>{t("Loading…")}</p>}
      {games && (explain || explained > 0) && (
        <p className="intentStats">
          <strong>{t("Explain your move")}</strong>
          <br />
          {explained ? (
            <>
              {t("Intent matches")} · {matched}/{explained} (
              {Math.round((100 * matched) / explained)}%)
            </>
          ) : (
            t(
              "Finish an untimed game and wait for analysis to see intent matches.",
            )
          )}
        </p>
      )}
      {experimental && games && (
        <p>
          {t("Games")} {count} · {t("Mistakes")} {mistakes} · {t("Blunders")}{" "}
          {blunders}
        </p>
      )}
      {experimental && !!pending && (
        <p>
          {t("Awaiting analysis")} · {pending}
        </p>
      )}
      {experimental && games && !current && (
        <p>
          {t(
            count
              ? "No mistakes or blunders in this period."
              : "Finish a game with Experimental enabled to see your results.",
          )}
        </p>
      )}
      {experimental && current && (
        <div className="profileGrid">
          <section>
            <h3>{t("Top causes")}</h3>
            {rows.map(([key, { count }]) => {
              const speed = key === "Played too fast";
              return (
                <button
                  className="causeRow"
                  key={key}
                  aria-pressed={key === current[0]}
                  onClick={() => select(key)}
                >
                  <span>
                    {speed && <Timer size={16} />} {t(key)}
                  </span>
                  {speed ? (
                    <span />
                  ) : (
                    <span className="track">
                      <span
                        style={{
                          width: (100 * count) / rows[0][1].count + "%",
                        }}
                      />
                    </span>
                  )}
                  <b>{count}</b>
                </button>
              );
            })}
          </section>
          <section>
            <h3>
              <Owl coach={mentor} /> {t(current[0])}
            </h3>
            <b>{t("Practice tip")}</b>
            <p>{t(tips[current[0]])}</p>
            <hr />
            <b>
              {t("Review")} ·{" "}
              {new Date(current[1].record.date).toLocaleDateString(language)}
            </b>
            <p>
              {current[1].move.san} · {t(current[1].move.label)}
            </p>
            <button
              className="primary"
              onClick={() => {
                const { record, move } = current[1];
                try {
                  review(record, parseGame(record.pgn), move.ply - 1);
                } catch {
                  fail("Invalid PGN or FEN. Check the position and moves.");
                }
              }}
            >
              {t("View turning point")} <ArrowRight />
            </button>
          </section>
        </div>
      )}
    </>
  );
}
