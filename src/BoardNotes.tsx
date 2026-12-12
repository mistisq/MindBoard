import {
  memo,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import { SQUARES, type Square } from "chess.js";
import { Pencil, Eraser, Check } from "lucide-react";

import type { Chess } from "chess.js";
import { point, arrowPaths } from "./arrows";

const colors = {
  Blue: "#306ceb",
  Green: "#169568",
  Red: "#d84332",
  Gold: "#eda324",
};
type Color = keyof typeof colors;
type Mark = { from: Square; to: Square; color?: Color };
type Stroke = { id: number; from: Square; bounds: DOMRect; color: Color };
function squareAt(e: PointerEvent, bounds: DOMRect, flip: boolean) {
  const col = Math.floor((8 * (e.clientX - bounds.left)) / bounds.width);
  const row = Math.floor((8 * (e.clientY - bounds.top)) / bounds.height);
  if (col < 0 || col >= 8 || row < 0 || row >= 8) return;
  const index = row * 8 + col;
  return SQUARES[flip ? 63 - index : index];
}
const Shape = memo(function Shape({
  mark,
  flip,
  board,
}: {
  mark: Mark;
  flip: boolean;
  board: Chess;
}) {
  const [x, y] = point(mark.from, flip);

  if (mark.from === mark.to)
    return (
      <g data-pin={mark.from} transform={`translate(${x} ${y})`}>
        <rect
          x="-.455"
          y="-.455"
          width=".91"
          height=".91"
          rx=".12"
          fill="#ffd24e"
          fillOpacity=".2"
          stroke="#ffd24e"
          strokeWidth=".065"
        />
        <circle
          cx="-.32"
          cy="-.32"
          r=".12"
          fill="#ffcf44"
          stroke="#683b12"
          strokeWidth=".035"
        />
      </g>
    );
  return (
    <>
      {arrowPaths(mark.from, mark.to, flip, board.get(mark.from)?.type).map(
        (path, i) => (
          <path
            key={i}
            data-arrow={i ? undefined : mark.from + mark.to}
            {...path}
            fill={colors[mark.color ?? "Blue"]}
            stroke="#ffffff"
            strokeWidth=".018"
            strokeLinejoin="round"
            opacity=".79"
          />
        ),
      )}
    </>
  );
});

// Only the overlay updates as a stroke crosses squares. The board is a stable child.
export function BoardNotes({
  children,
  board,
  flip,
  t,
  disabled,
  position,
}: {
  board: Chess;
  position: string;
  children: ReactNode;
  flip: boolean;
  t: (s: string) => string;
  disabled: boolean;
}) {
  const [drawing, setDrawing] = useState(false);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [preview, setPreview] = useState<Mark>();
  const active = useRef<Stroke | undefined>(undefined);
  const start = useRef<Square | undefined>(undefined);
  const [color, choose] = useState<Color>("Blue");
  const hold = useRef<
    { timer: number; x: number; y: number; id: number } | undefined
  >(undefined);
  const suppress = useRef(false);
  function stopHold() {
    window.clearTimeout(hold.current?.timer);
    hold.current = undefined;
  }
  useLayoutEffect(() => stopHold, []);
  function cancel() {
    stopHold();
    active.current = undefined;
    start.current = undefined;
    setPreview(undefined);
  }
  useLayoutEffect(() => {
    cancel();
    setDrawing(false);
    setMarks((previous) => (previous.length ? [] : previous));
  }, [position]);
  useLayoutEffect(() => {
    cancel();
  }, [flip]);
  function toggle(from: Square, to: Square, ink = color) {
    cancel();
    setMarks((list) => {
      const remaining = list.filter((m) => m.from !== from || m.to !== to);
      return remaining.length === list.length
        ? [...list, { from, to, color: ink }]
        : remaining;
    });
  }
  function begin(e: PointerEvent<HTMLDivElement>) {
    if (
      disabled ||
      !e.isPrimary ||
      active.current ||
      (e.button !== 2 && e.button !== 0)
    )
      return;
    const grid = e.currentTarget.querySelector(".board");
    if (!grid) return;
    const bounds = grid.getBoundingClientRect();
    const from = squareAt(e, bounds, flip);
    if (!from) return;
    const surface = e.currentTarget,
      id = e.pointerId;
    const ink = e.shiftKey
      ? "Green"
      : e.altKey
        ? "Red"
        : e.ctrlKey
          ? "Gold"
          : color;
    suppress.current = false;
    function draw(square: Square) {
      stopHold();
      suppress.current = true;
      surface.setPointerCapture(id);
      active.current = { id, bounds, from: square, color: ink };
      setPreview({ from: square, to: square, color: ink });
    }
    if (!drawing && e.button === 0) {
      if (e.pointerType === "touch")
        hold.current = {
          id,
          x: e.clientX,
          y: e.clientY,
          timer: window.setTimeout(() => draw(from), 420),
        };
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    draw(from);
  }
  return (
    <>
      <div
        className={drawing ? "noteSurface drawing" : "noteSurface"}
        onPointerDownCapture={begin}
        onPointerMoveCapture={(e) => {
          const h = hold.current;
          if (
            h?.id === e.pointerId &&
            Math.hypot(e.clientX - h.x, e.clientY - h.y) >= 5
          )
            stopHold();
          const s = active.current;
          if (!s || s.id !== e.pointerId) return;
          const to = squareAt(e, s.bounds, flip);
          if (to !== preview?.to)
            setPreview(to ? { from: s.from, to, color: s.color } : undefined);
        }}
        onPointerCancel={() => cancel()}
        onPointerUpCapture={(e) => {
          stopHold();
          const s = active.current;
          if (!s || s.id !== e.pointerId) return;
          const to = squareAt(e, s.bounds, flip);
          if (to) toggle(s.from, to, s.color);
          else cancel();
        }}
        onLostPointerCapture={(e) => {
          if (
            e.target === e.currentTarget &&
            active.current?.id === e.pointerId
          )
            cancel();
        }}
        onContextMenu={(e) => {
          if (!disabled) e.preventDefault();
        }}
        onClickCapture={(e) => {
          if (disabled) return;
          if (suppress.current && e.detail) {
            e.stopPropagation();
            return;
          }
          if (!drawing) {
            if (marks.length) setMarks([]);
            return;
          }
          e.stopPropagation();
          if (e.detail !== 0 || !(e.target instanceof HTMLButtonElement))
            return;
          const title = e.target.title;
          const square = SQUARES.find((s) => s === title);
          if (!square) return;
          if (!start.current && e.shiftKey) {
            start.current = square;
            setPreview({ from: square, to: square });
          } else toggle(start.current ?? square, square);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            cancel();
            setDrawing(false);
          }
        }}
      >
        {children}
        <svg className="notes" viewBox="0 0 8 8" aria-hidden="true">
          {marks.map((mark) => (
            <Shape
              board={board}
              key={mark.from + mark.to}
              mark={mark}
              flip={flip}
            />
          ))}
          {preview && (
            <g opacity=".65">
              <Shape board={board} mark={preview} flip={flip} />
            </g>
          )}
        </svg>
      </div>
      <div className="noteTools">
        <button
          disabled={disabled}
          aria-pressed={drawing}
          onClick={() => {
            cancel();
            setDrawing(!drawing);
          }}
        >
          {drawing ? <Check /> : <Pencil />}
          {t(drawing ? "Done" : "Draw arrows")}
        </button>
        {drawing && (
          <div className="inks">
            {(Object.keys(colors) as Color[]).map((c) => (
              <button
                key={c}
                aria-label={t(c)}
                aria-pressed={color === c}
                style={{ background: colors[c] }}
                onClick={() => choose(c)}
              />
            ))}
          </div>
        )}
        <span>
          {t(
            drawing || matchMedia("(pointer: coarse)").matches
              ? "Tap to pin · Drag for arrows"
              : "Right-click to pin · Right-drag for arrows",
          )}
        </span>
        <button
          disabled={!marks.length}
          title={t("Clear markings")}
          onClick={() => {
            cancel();
            setMarks([]);
          }}
        >
          <Eraser />
        </button>
      </div>
    </>
  );
}
