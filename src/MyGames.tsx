import { useEffect, useState } from "react";
import { controls } from "../chess/clock";
import { parseGame, type Game } from "../chess/game";
import { clearGames, gameLimit, listGames, type SavedGame } from "./archive";

export function MyGames({
  t,
  language,
  levels,
  review,
}: {
  t: (key: string) => string;
  language: string;
  levels: string[];
  review: (record: SavedGame, game: Game) => void;
}) {
  const [games, setGames] = useState<SavedGame[]>();
  const [confirming, confirm] = useState(false);
  const [error, fail] = useState("");
  useEffect(() => {
    listGames()
      .then(setGames)
      .catch(() => fail("Game storage unavailable."));
  }, []);
  async function clear() {
    try {
      await clearGames();
      setGames([]);
      fail("");
    } catch {
      fail("Game storage unavailable.");
    }
    confirm(false);
  }
  const format = new Intl.DateTimeFormat(language, {
    dateStyle: "medium",
    timeStyle: "short",
  });
  return (
    <>
      <p>
        {t("Saved on this device")} · {games?.length ?? "…"}/{gameLimit}
      </p>
      {error && <p role="alert">{t(error)}</p>}
      {games?.length === 0 && <p>{t("No finished games yet.")}</p>}
      {games &&
        games.length > 0 &&
        (confirming ? (
          <>
            <p>{t("Delete all saved games?")}</p>
            <div className="row">
              <button onClick={() => confirm(false)}>{t("Cancel")}</button>
              <button className="primary" onClick={clear}>
                {t("Clear all")}
              </button>
            </div>
          </>
        ) : (
          <button onClick={() => confirm(true)}>{t("Clear all")}</button>
        ))}
      {games?.map((record) => (
        <button
          className="point savedGame"
          key={record.id}
          onClick={() => {
            try {
              review(record, parseGame(record.pgn));
            } catch {
              fail("Invalid PGN or FEN. Check the position and moves.");
            }
          }}
        >
          <b>
            {record.result} · {format.format(record.date)}
          </b>
          {t(record.color === "w" ? "White" : "Black")} · {levels[record.level]}{" "}
          ·{" "}
          {t(
            controls.find((c) => c.minutes === record.minutes)?.name ??
              (record.minutes ? record.minutes + " + 0" : "Unlimited"),
          )}
        </button>
      ))}
    </>
  );
}
