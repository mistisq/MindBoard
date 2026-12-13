import { useEffect, useRef, useState } from "react";
import { ScanEye, X } from "lucide-react";
import type { Square } from "chess.js";
import { names } from "../chess/game";
import {
  accuracy,
  emptyBoard,
  modes,
  pieces,
  question,
  scoreAnswer,
  type Answer,
  type Question,
  type Mode,
} from "../chess/vision";
import { Board } from "./Board";
import type { PieceStyle } from "./Piece";
import { bestScore } from "./visionScores";

const sides = ["White", "Black", "Random side"] as const;
const blank = emptyBoard();
const initial = { correct: 0, attempts: 0 };

export function Vision({
  t,
  pieceStyle,
  close,
}: {
  t: (key: string) => string;
  pieceStyle: PieceStyle;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<Mode>(modes[0]);
  const [seconds, setSeconds] = useState(30);
  const [side, setSide] = useState<(typeof sides)[number]>("White");
  const [piece, setPiece] = useState<(typeof pieces)[number]>("n");
  const [coordinates, setCoordinates] = useState(true);
  const [flip, setFlip] = useState(false);
  const [current, setCurrent] = useState<Question>();
  const [marked, setMarked] = useState<Square[]>([]);
  const [score, setScore] = useState(initial);
  const [best, setBest] = useState(() => bestScore(mode, seconds));
  const [feedback, setFeedback] = useState("");
  const [now, tick] = useState(0);
  const [deadline, setDeadline] = useState(0);
  const [hideAt, setHideAt] = useState(0);
  const memorizing = now < hideAt;
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  useEffect(() => {
    if (!deadline) return;
    const timer = setInterval(() => {
      const time = performance.now();
      tick((previous) =>
        Math.ceil((deadline - previous) / 1000) !==
          Math.ceil((deadline - time) / 1000) ||
        (previous < hideAt && time >= hideAt)
          ? time
          : previous,
      );
      if (time >= deadline) {
        setDeadline(0);
        setBest(bestScore(mode, seconds, score.correct));
      }
    }, 100);
    return () => clearInterval(timer);
  }, [deadline, hideAt, mode, seconds, score]);

  function next(time: number) {
    setCurrent(question(mode, piece));
    setMarked([]);
    tick(time);
    setHideAt(mode === "Blindfold-lite" ? time + 3000 : 0);
  }
  function start() {
    const time = performance.now();
    setFlip(
      mode === "Find the square" &&
        (side === "Black" || (side === "Random side" && Math.random() < 0.5)),
    );
    setDeadline(time + seconds * 1000);
    setScore(initial);
    setFeedback("");
    next(time);
  }
  function submit(selected: Answer[]) {
    const time = performance.now();
    if (!current || memorizing || time >= deadline) return;
    const result = scoreAnswer(score, current.answers, selected);
    setFeedback(result.correct > score.correct ? "Correct!" : "Incorrect");
    setScore(result);
    next(time);
  }
  function tap(square: Square) {
    if (!current || current.choices || memorizing) return;
    if (mode !== "Piece moves") return submit([square]);
    if (square !== current.square)
      setMarked(
        marked.includes(square)
          ? marked.filter((s) => s !== square)
          : [...marked, square],
      );
  }
  function configure(value: Mode, duration: number) {
    setMode(value);
    setSeconds(duration);
    setCurrent(undefined);
    setBest(bestScore(value, duration));
  }
  const stats = (
    <div className="visionStats">
      <div>
        {t("Score")}
        <strong>
          {score.correct}/{score.attempts}
        </strong>
      </div>
      <div>
        {t("Accuracy")}
        <strong>{accuracy(score)}%</strong>
      </div>
      <div>
        {t("Personal best")}
        <strong>{best.value}</strong>
      </div>
    </div>
  );
  return (
    <dialog
      className="gameMenu vision"
      ref={dialog}
      onClose={close}
      aria-label={t("Board vision")}
    >
      <article>
        <h2>
          <ScanEye />
          {t("Board vision")}
          <span className="spacer" />
          <button title={t("Close")} onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </h2>
        {deadline && current ? (
          <>
            {stats}
            <div className="visionPrompt">
              <strong aria-live="polite">
                {memorizing
                  ? t("Remember the position")
                  : t(current.prompt).replace("{square}", current.square)}
              </strong>
              <b>
                {Math.max(0, Math.ceil((deadline - now) / 1000))} {t("sec")}
              </b>
            </div>
            <Board
              t={t}
              board={
                mode === "Blindfold-lite" && !memorizing ? blank : current.board
              }
              flip={flip}
              history={[]}
              pieceStyle={pieceStyle}
              locked
              play={() => {}}
              training={{
                coordinates: mode !== "Find the square" || coordinates,
                marked: mode === "Name the square" ? [current.square] : marked,
                tap,
              }}
            />
            <div className="visionAnswers">
              {mode === "Find the square" && (
                <strong>{t(flip ? "Black" : "White")}</strong>
              )}
              {mode === "Piece moves" && (
                <button
                  className="primary"
                  disabled={!marked.length}
                  onClick={() => submit(marked)}
                >
                  {t("Check answer")} · {marked.length}
                </button>
              )}
              {!memorizing &&
                current.choices?.map((choice) => (
                  <button key={choice} onClick={() => submit([choice])}>
                    {t(choice)}
                  </button>
                ))}
            </div>
            <div
              role="status"
              className={feedback === "Incorrect" ? "miss" : ""}
            >
              {feedback && t(feedback)}
            </div>
          </>
        ) : (
          <>
            {current && (
              <>
                <h3>{t("Time’s up!")}</h3>
                {stats}
              </>
            )}
            <label>
              {t("Training mode")}
              <select
                value={mode}
                onChange={(e) =>
                  configure(modes[e.target.selectedIndex], seconds)
                }
              >
                {modes.map((m) => (
                  <option key={m} value={m}>
                    {t(m)}
                  </option>
                ))}
              </select>
            </label>
            <div className="visionAnswers">
              {[30, 60].map((n) => (
                <button
                  key={n}
                  aria-pressed={seconds === n}
                  onClick={() => configure(mode, n)}
                >
                  {n} {t("sec")}
                </button>
              ))}
            </div>
            {mode === "Find the square" && (
              <>
                <label>
                  {t("View from")}
                  <select
                    value={side}
                    onChange={(e) => setSide(sides[e.target.selectedIndex])}
                  >
                    {sides.map((s) => (
                      <option value={s} key={s}>
                        {t(s)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={coordinates}
                    onChange={(e) => setCoordinates(e.target.checked)}
                  />
                  {t("Show coordinates")}
                </label>
              </>
            )}
            {mode === "Piece moves" && (
              <label>
                {t("Chess piece")}
                <select
                  value={piece}
                  onChange={(e) => setPiece(pieces[e.target.selectedIndex])}
                >
                  {pieces.map((p) => (
                    <option key={p} value={p}>
                      {t(names[p])}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {!current && (
              <p>
                {t("Personal best")} · {best.value}
              </p>
            )}
            {!best.saved && <p>{t("Local scores unavailable.")}</p>}
            <button className="primary" onClick={start}>
              {t("Start round")}
            </button>
          </>
        )}
      </article>
    </dialog>
  );
}
