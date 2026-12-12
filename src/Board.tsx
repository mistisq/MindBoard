import { useState } from "react";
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
  score?: number;
  badge?: Grade;
  arrow?: string;
  threat?: string;
  board: Chess;
  flip: boolean;
  target?: string;
  play: (san: string) => void;
  locked: boolean;
}) {
  const [from, select] = useState<Square>();
  const [promotion, promote] = useState<Move[]>();
  const moves = from ? board.moves({ square: from, verbose: true }) : [];
  const last = board.history({ verbose: true }).at(-1);
  function click(square: Square) {
    if (locked) return;
    const choices = moves.filter((m) => m.to === square);
    if (choices.length > 1) promote(choices);
    else if (choices.length) play(choices[0].san);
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
        title="Evaluation from White’s perspective"
        aria-label={"White evaluation " + scoreText(score)}
      >
        <div
          style={{
            height: probability(score ?? 0) + "%",
            [flip ? "top" : "bottom"]: 0,
          }}
        />
      </div>
      <div className="board">
        {(flip ? [...SQUARES].reverse() : SQUARES).map((s, i) => {
          const p = board.get(s);
          const check =
            p?.type === "k" && p.color === board.turn() && board.inCheck();
          const legal = moves.some((m) => m.to === s);
          return (
            <button
              key={s}
              aria-label={s + (p ? " " + names[p.type] : "")}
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
                click(s);
              }}
            >
              {badge?.to === s && (
                <b className={"badge " + badge.label} title={badge.label}>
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
              <h3>Promote pawn</h3>
              {promotion.map((m) => (
                <button key={m.san} onClick={() => play(m.san)}>
                  {names[m.promotion!]}
                </button>
              ))}
              <button onClick={() => promote(undefined)}>Cancel</button>
            </article>
          </div>
        )}
      </div>
    </div>
  );
}
