import { animateMoves } from "./motion";
import { memo, useState, useLayoutEffect, useMemo, useRef } from "react";
import { Piece, type PieceStyle } from "./Piece";
import { SQUARES, Chess, type Square, type Move } from "chess.js";
import { names } from "../chess/game";
import { MoveIcon } from "./MoveIcon";
import { usePieceDrag } from "./drag";
import { probability, type Grade } from "../chess/analysis";
import { scoreText } from "./position";
import { arrowPaths } from "./arrows";
import { BoardNotes } from "./BoardNotes";
export const Board = memo(function Board({
  t,
  score,
  badge,
  wrong,
  arrow,
  threat,
  board,
  history,
  coordinates = true,
  pieceStyle,
  flip,
  target,
  play,
  locked,
  training,
}: {
  t: (key: string) => string;
  score?: number;
  badge?: Grade;
  wrong?: Square;
  arrow?: string;
  threat?: string;
  board: Chess;
  history: Move[];
  coordinates?: boolean;
  pieceStyle: PieceStyle;
  flip: boolean;
  target?: string;
  play: (san: string, dropped?: boolean) => void;
  locked: boolean;
  training?: {
    coordinates: boolean;
    marked: Square[];
    tap: (square: Square) => void;
  };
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
    if (training) return training.tap(square);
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
  const events = useRef(click);
  useLayoutEffect(() => {
    events.current = click;
  });
  const { handlers, ...dragEvents } = usePieceDrag(select, (s) =>
    click(s, true),
  );
  const field = (
    <div className="field">
      {!training && <Meter t={t} score={score} flip={flip} />}
      <div className="board" ref={grid} {...dragEvents}>
        {(flip ? [...SQUARES].reverse() : SQUARES).map((s, i) => {
          const p = display.get(s);
          const check =
            p?.type === "k" && p.color === display.turn() && display.inCheck();
          const legal = moves.some((m) => m.to === s);
          return (
            <Cell
              key={s}
              s={s}
              i={i}
              coordinates={training?.coordinates ?? coordinates}
              display={display}
              events={events}
              handlers={handlers}
              t={t}
              pieceStyle={pieceStyle}
              badge={badge?.to === s ? badge : undefined}
              wrong={wrong === s}
              movable={!locked && p?.color === board.turn()}
              className={[
                (i + Math.floor(i / 8)) % 2 ? "dark" : "light",
                last && (s === last.to || s === last.from) ? "last" : "",
                check ? "check" : "",
                wrong === s ? "wrong" : "",
                training?.marked.includes(s) || from === s || target === s
                  ? "picked"
                  : "",
                legal ? (p ? "capture" : "legal") : "",
              ].join(" ")}
            />
          );
        })}
        <svg className="arrows" viewBox="0 0 8 8" aria-hidden="true">
          {[arrow, threat].map((lan, i) => {
            if (!lan) return null;
            const from = SQUARES.find((s) => s === lan.slice(0, 2));
            if (!from) return null;
            return (
              <g key={i} fill={i ? "#cb4327" : "#15835c"}>
                {arrowPaths(
                  from,
                  lan.slice(2, 4),
                  flip,
                  display.get(from)?.type,
                ).map((path, j) => (
                  <path key={j} {...path} />
                ))}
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
              <button onClick={() => promote(undefined)}>{t("Cancel")}</button>
            </article>
          </div>
        )}
      </div>
    </div>
  );
  if (training) return field;
  return (
    <BoardNotes
      board={display}
      position={fen}
      flip={flip}
      t={t}
      disabled={!!promotion}
    >
      {field}
    </BoardNotes>
  );
});

type Translate = (key: string) => string;
const Meter = memo(function Meter({
  t,
  score,
  flip,
}: {
  t: Translate;
  score?: number;
  flip: boolean;
}) {
  return (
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
  );
});

type DragHandlers = ReturnType<typeof usePieceDrag>["handlers"];
const Cell = memo(function Cell({
  s,
  i,
  coordinates,
  display,
  events,
  handlers,
  className,
  t,
  movable,
  badge,
  wrong,
  pieceStyle,
}: {
  s: Square;
  i: number;
  coordinates: boolean;
  display: Chess;
  className: string;
  t: Translate;
  movable: boolean;
  badge?: Grade;
  wrong: boolean;
  pieceStyle: PieceStyle;
  events: React.RefObject<(s: Square) => void>;
  handlers: DragHandlers;
}) {
  const p = display.get(s);
  return (
    <button
      aria-label={s + (p ? " " + t(names[p.type]) : "")}
      data-square={s}
      title={coordinates ? s : undefined}
      className={className}
      onClick={() => events.current(s)}
    >
      {badge && <MoveIcon label={badge.label} title={t(badge.label)} />}
      {wrong && <MoveIcon retry label="Blunder" title={t("Retry")} />}
      {coordinates && i % 8 === 0 && <small>{s[1]}</small>}
      {coordinates && i >= 56 && <small className="file">{s[0]}</small>}
      {p && (
        <span
          className={movable ? "movable" : undefined}
          {...(movable ? handlers(s) : {})}
        >
          <Piece style={pieceStyle} color={p.color} type={p.type} />
        </span>
      )}
    </button>
  );
});
