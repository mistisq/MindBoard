import { animateMoves } from "./motion";
import { useState, useLayoutEffect, useMemo, useRef } from "react";
import { defaultPieces } from "react-chessboard";
import { SQUARES, type Chess, type Square, type Move } from "chess.js";
import { names } from "../chess/game";
import { marks, probability, type Grade } from "../chess/analysis";
import { scoreText } from "./position";
function point(square: string, flip: boolean) {
  const index = SQUARES.indexOf(square as Square);
  const i = flip ? 63 - index : index;
  return [(i % 8) + 0.5, Math.floor(i / 8) + 0.5];
}
export function Board({
  t,
  score,
  badge,
  arrow,
  threat,
  board,
  flip,
  target,
  play,
  locked,
}: {
  t: (key: string) => string;
  score?: number;
  badge?: Grade;
  arrow?: string;
  threat?: string;
  board: Chess;
  flip: boolean;
  target?: string;
  play: (san: string, dropped?: boolean) => void;
  locked: boolean;
}) {
  const [from, select] = useState<Square>();
  const [promotion, promote] = useState<Move[]>();
  const moves = from ? board.moves({ square: from, verbose: true }) : [];
  const history = useMemo(() => board.history({ verbose: true }), [board]);
  const last = history.at(-1);
  const grid = useRef<HTMLDivElement>(null);
  const previous = useRef(board.fen());
  const dropped = useRef<string | undefined>(undefined);
  const fen = board.fen();
  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = fen;
    const drag = dropped.current;
    dropped.current = undefined;
    if (before === fen) return;
    select(undefined);
    promote(undefined);
    const moves = history.slice(-2);
    const start = moves.findIndex((move) => move.before === before);
    if (start >= 0 && grid.current)
      return animateMoves(grid.current, moves.slice(start), flip, drag);
  }, [fen, flip, history]);
  function click(square: Square, drag = false) {
    if (locked) return;
    const choices = moves.filter((m) => m.to === square);
    if (choices.length > 1) promote(choices);
    else if (choices.length) {
      dropped.current = drag ? choices[0].san : undefined;
      play(choices[0].san, drag);
    }
    select(
      !choices.length &&
        from !== square &&
        board.get(square)?.color === board.turn()
        ? square
        : undefined,
    );
  }
  return (
    <div className="field">
      <div
        className="meter"
        title={t("Evaluation from White’s perspective")}
        aria-label={t("White evaluation") + " " + scoreText(score)}
      >
        <div
          style={{
            height: probability(score ?? 0) + "%",
            [flip ? "top" : "bottom"]: 0,
          }}
        />
      </div>
      <div className="board" ref={grid}>
        {(flip ? [...SQUARES].reverse() : SQUARES).map((s, i) => {
          const p = board.get(s);
          const check =
            p?.type === "k" && p.color === board.turn() && board.inCheck();
          const legal = moves.some((m) => m.to === s);
          return (
            <button
              key={s}
              aria-label={s + (p ? " " + t(names[p.type]) : "")}
              title={s}
              className={[
                (i + Math.floor(i / 8)) % 2 ? "dark" : "light",
                last && (s === last.to || s === last.from) ? "last" : "",
                check ? "check" : "",
                from === s || target === s ? "picked" : "",
                legal ? (p ? "capture" : "legal") : "",
              ].join(" ")}
              onClick={() => click(s)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                click(s, true);
              }}
            >
              {badge?.to === s && (
                <b className={"badge " + badge.label} title={t(badge.label)}>
                  {marks[badge.label]}
                </b>
              )}
              {i % 8 === 0 && <small>{s[1]}</small>}
              {i >= 56 && <small className="file">{s[0]}</small>}
              {p && (
                <span
                  draggable={!locked && p.color === board.turn()}
                  onDragStart={(e) => {
                    select(s);
                    e.dataTransfer.setData("text/plain", s);
                  }}
                >
                  {defaultPieces[p.color + p.type.toUpperCase()]({
                    fill: p.color === "w" ? "#fffdfa" : "#252321",
                  })}
                </span>
              )}
            </button>
          );
        })}
        <svg className="arrows" viewBox="0 0 8 8" aria-hidden="true">
          {[arrow, threat].map((lan, i) => {
            if (!lan) return null;
            const [x, y] = point(lan.slice(0, 2), flip);
            const [a, b] = point(lan.slice(2, 4), flip);
            const length = Math.hypot(a - x, b - y);
            return (
              <g
                key={i}
                transform={`translate(${x} ${y}) rotate(${(Math.atan2(b - y, a - x) * 180) / Math.PI})`}
                fill={i ? "#cb4327" : "#15835c"}
                opacity=".83"
              >
                <path
                  d={`M0 -.082 H${length - 0.43} v-.14 L${length - 0.06} 0 l-.37 .222 v-.14 H0Z`}
                />
              </g>
            );
          })}
        </svg>
        {promotion && (
          <div className="veil">
            <article>
              <h3>{t("Promote pawn")}</h3>
              {promotion.map((m) => (
                <button key={m.san} onClick={() => play(m.san)}>
                  {t(names[m.promotion!])}
                </button>
              ))}
              <button onClick={() => promote(undefined)}>{t("Cancel")}</button>
            </article>
          </div>
        )}
      </div>
    </div>
  );
}
