import { animateMoves } from "./motion";
import { memo, useState, useLayoutEffect, useMemo, useRef } from "react";
import { Piece, type PieceStyle } from "./Piece";
import { SQUARES, Chess, type Square, type Move } from "chess.js";
import { names } from "../chess/game";
import { MoveIcon } from "./MoveIcon";
import { usePieceDrag } from "./drag";
import { probability, type Grade } from "../chess/analysis";
import { scoreText } from "./position";
import { BoardNotes, point } from "./BoardNotes";
export const Board = memo(function Board({
  t,
  score,
  badge,
  wrong,
  arrow,
  threat,
  board,
  history,
  pieceStyle,
  flip,
  target,
  play,
  locked,
}: {
  t: (key: string) => string;
  score?: number;
  badge?: Grade;
  wrong?: Square;
  arrow?: string;
  threat?: string;
  board: Chess;
  history: Move[];
  pieceStyle: PieceStyle;
  flip: boolean;
  target?: string;
  play: (san: string, dropped?: boolean) => void;
  locked: boolean;
}) {
  const [from, select] = useState<Square>();
  const [promotion, promote] = useState<Move[]>();
  const moves = useMemo(
    () => (from ? board.moves({ square: from, verbose: true }) : []),
    [board, from],
  );
  const grid = useRef<HTMLDivElement>(null);
  const previous = useRef(board.fen());
  // Show the legal attempt immediately, even while the engine grades it.
  const [attempt, setAttempt] = useState<Move>();
  const dropped = useRef<Move | undefined>(undefined);
  const pending =
    locked && attempt?.before === board.fen() ? attempt : undefined;
  const display = useMemo(
    () => (pending ? new Chess(pending.after) : board),
    [board, pending],
  );
  const last = pending ?? history.at(-1);
  const fen = display.fen();
  useLayoutEffect(() => {
    if (attempt && !pending) setAttempt(undefined);
  }, [attempt, pending]);
  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = fen;

    if (before === fen) return;
    const drop = dropped.current;
    dropped.current = undefined;
    select(undefined);
    promote(undefined);
    const moves = pending ? [pending] : history.slice(-2);
    const start = moves.findIndex((move) => move.before === before);
    if (start >= 0 && grid.current)
      return animateMoves(
        grid.current,
        moves.slice(start),
        flip,
        drop?.before === before ? drop.san : undefined,
      );
  }, [fen, flip, history, pending]);
  function commit(move: Move, drag = false) {
    dropped.current = drag ? move : undefined;
    setAttempt(move);
    play(move.san, drag);
  }
  function click(square: Square, drag = false) {
    if (locked) return;
    const choices = moves.filter((m) => m.to === square);
    if (choices.length > 1) promote(choices);
    else if (choices.length) {
      commit(choices[0], drag);
    }
    select(
      !choices.length &&
        from !== square &&
        board.get(square)?.color === board.turn()
        ? square
        : undefined,
    );
  }
  const { handlers, ...dragEvents } = usePieceDrag(select, (s) =>
    click(s, true),
  );
  return (
    <BoardNotes position={fen} flip={flip} t={t} disabled={!!promotion}>
      <div className="field">
        <div
          className="meter"
          title={t("Evaluation from White’s perspective")}
          aria-label={t("White evaluation") + " " + scoreText(score)}
        >
          <div
            style={{
              transform: `scaleY(${probability(score ?? 0) / 100})`,
              transformOrigin: flip ? "top" : "bottom",
              [flip ? "top" : "bottom"]: 0,
            }}
          />
        </div>
        <div className="board" ref={grid} {...dragEvents}>
          {(flip ? [...SQUARES].reverse() : SQUARES).map((s, i) => {
            const p = display.get(s);
            const check =
              p?.type === "k" &&
              p.color === display.turn() &&
              display.inCheck();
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
                  wrong === s ? "wrong" : "",
                  from === s || target === s ? "picked" : "",
                  legal ? (p ? "capture" : "legal") : "",
                ].join(" ")}
                onClick={() => click(s)}
              >
                {badge?.to === s && (
                  <MoveIcon label={badge.label} title={t(badge.label)} />
                )}
                {wrong === s && <MoveIcon label="Blunder" title={t("Retry")} />}
                {i % 8 === 0 && <small>{s[1]}</small>}
                {i >= 56 && <small className="file">{s[0]}</small>}
                {p && (
                  <span
                    className={
                      !locked && p.color === board.turn()
                        ? "movable"
                        : undefined
                    }
                    {...(!locked && p.color === board.turn()
                      ? handlers(s)
                      : {})}
                  >
                    <Piece style={pieceStyle} color={p.color} type={p.type} />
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
            <div
              className="veil promotion"
              role="dialog"
              aria-label={t("Promote pawn")}
              onKeyDown={(e) => {
                if (e.key === "Escape") promote(undefined);
              }}
            >
              <article>
                <h3>{t("Promote pawn")}</h3>
                <div className="choices">
                  {[...promotion].reverse().map((m, i) => (
                    <button
                      autoFocus={i === 0}
                      key={m.san}
                      aria-label={t(names[m.promotion!])}
                      onClick={() => {
                        promote(undefined);
                        commit(m);
                      }}
                    >
                      <Piece
                        style={pieceStyle}
                        color={m.color}
                        type={m.promotion!}
                      />
                    </button>
                  ))}
                </div>
                <button onClick={() => promote(undefined)}>
                  {t("Cancel")}
                </button>
              </article>
            </div>
          )}
        </div>
      </div>
    </BoardNotes>
  );
});
