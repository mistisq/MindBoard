import {
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import { SQUARES, type Square } from "chess.js";
import { Pencil, Eraser, Check } from "lucide-react";

export function point(square: string, flip: boolean) {
  const col = square.charCodeAt(0) - 97,
    row = 8 - Number(square[1]);
  return flip ? [7.5 - col, 7.5 - row] : [col + 0.5, row + 0.5];
}

type Mark = { from: Square; to: Square };
type Stroke = { id: number; from: Square; bounds: DOMRect };
function squareAt(e: PointerEvent, bounds: DOMRect, flip: boolean) {
  const col = Math.floor((8 * (e.clientX - bounds.left)) / bounds.width);
  const row = Math.floor((8 * (e.clientY - bounds.top)) / bounds.height);
  if (col < 0 || col >= 8 || row < 0 || row >= 8) return;
  const index = row * 8 + col;
  return SQUARES[flip ? 63 - index : index];
}
function Shape({ mark, flip }: { mark: Mark; flip: boolean }) {
  const [x, y] = point(mark.from, flip);
  const [a, b] = point(mark.to, flip);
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
  const length = Math.hypot(a - x, b - y);
  return (
    <path
      data-arrow={mark.from + mark.to}
      transform={`translate(${x} ${y}) rotate(${(Math.atan2(b - y, a - x) * 180) / Math.PI})`}
      fill="#306ceb"
      stroke="#ffffff"
      strokeWidth=".023"
      strokeLinejoin="round"
      opacity=".9"
      d={`M0 -.09 H${length - 0.47} v-.14 L${length - 0.04} 0 l-.43 .23 v-.14 H0 a.09 .09 0 0 1 0 -.18Z`}
    />
  );
}

// Only the overlay updates as a stroke crosses squares. The board is a stable child.
export function BoardNotes({
  children,
  flip,
  t,
  disabled,
  position,
}: {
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
  function cancel() {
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
  function toggle(from: Square, to: Square) {
    cancel();
    setMarks((list) => {
      const remaining = list.filter((m) => m.from !== from || m.to !== to);
      return remaining.length === list.length
        ? [...list, { from, to }]
        : remaining;
    });
  }
  function begin(e: PointerEvent<HTMLDivElement>) {
    if (
      disabled ||
      !e.isPrimary ||
      active.current ||
      !(e.button === 2 || (drawing && e.button === 0))
    )
      return;
    const grid = e.currentTarget.querySelector(".board");
    if (!grid) return;
    const bounds = grid.getBoundingClientRect();
    const from = squareAt(e, bounds, flip);
    if (!from) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    active.current = { id: e.pointerId, bounds, from };
    setPreview({ from, to: from });
  }
  return (
    <>
      <div
        className={drawing ? "noteSurface drawing" : "noteSurface"}
        onPointerDownCapture={begin}
        onPointerMove={(e) => {
          const s = active.current;
          if (!s || s.id !== e.pointerId) return;
          const to = squareAt(e, s.bounds, flip);
          if (to !== preview?.to)
            setPreview(to ? { from: s.from, to } : undefined);
        }}
        onPointerUp={(e) => {
          const s = active.current;
          if (!s || s.id !== e.pointerId) return;
          const to = squareAt(e, s.bounds, flip);
          if (to) toggle(s.from, to);
          else cancel();
        }}
        onLostPointerCapture={(e) => {
          if (active.current?.id === e.pointerId) cancel();
        }}
        onContextMenu={(e) => {
          if (!disabled) e.preventDefault();
        }}
        onClickCapture={(e) => {
          if (!drawing || disabled) return;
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
            <Shape key={mark.from + mark.to} mark={mark} flip={flip} />
          ))}
          {preview && (
            <g opacity=".65">
              <Shape mark={preview} flip={flip} />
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
