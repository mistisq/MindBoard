import { useRef, type PointerEvent } from "react";
import { SQUARES, type Square } from "chess.js";

type Drag = {
  id: number;
  x: number;
  y: number;
  moving: boolean;
  target?: HTMLElement;
  grid: HTMLElement;
  bounds: DOMRect;
};

// Keep pointer tracking outside React so a drag doesn't redraw all 64 squares.
export function usePieceDrag(
  select: (s: Square) => void,
  drop: (s: Square) => void,
) {
  const active = useRef<Drag | undefined>(undefined);
  const suppressClick = useRef(false);
  function track(e: PointerEvent<HTMLSpanElement>, square: Square) {
    const drag = active.current;
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moving) {
      if (Math.hypot(dx, dy) < 5) return;
      drag.moving = true;
      select(square);
      e.currentTarget.classList.add("dragging");
    }
    e.currentTarget.style.transform = `translate3d(${dx}px,${dy}px,0)`;
    // Avoid a synchronous hit test after writing the transform on every event.
    const { left, top, width, height } = drag.bounds;
    const col = Math.floor((8 * (e.clientX - left)) / width);
    const row = Math.floor((8 * (e.clientY - top)) / height);
    const cell =
      col >= 0 && col < 8 && row >= 0 && row < 8
        ? drag.grid.children[row * 8 + col]
        : undefined;
    const target = cell instanceof HTMLButtonElement ? cell : undefined;
    if (target !== drag.target) {
      drag.target?.classList.remove("hovered");
      drag.target = target;
      drag.target?.classList.add("hovered");
    }
  }
  function finish(e: PointerEvent<HTMLSpanElement>, commit: boolean) {
    const drag = active.current;
    if (!drag || drag.id !== e.pointerId) return;
    active.current = undefined;
    if (!drag.moving) return;
    // Recheck once on release in case the board moved during the drag.
    const target = commit
      ? document
          .elementFromPoint(e.clientX, e.clientY)
          ?.closest<HTMLButtonElement>(".board > button")
      : undefined;
    drag.target?.classList.remove("hovered");
    e.currentTarget.classList.remove("dragging");
    e.currentTarget.style.removeProperty("transform");
    suppressClick.current = commit;
    const to = SQUARES.find((s) => s === target?.title);
    if (commit && to) drop(to);
  }
  return {
    onPointerDownCapture: () => {
      suppressClick.current = false;
    },
    onClickCapture: (e: React.MouseEvent) => {
      if (suppressClick.current && e.detail) e.stopPropagation();
      suppressClick.current = false;
    },
    handlers: (square: Square) => ({
      onPointerDown: (e: PointerEvent<HTMLSpanElement>) => {
        if (!e.isPrimary || e.button !== 0) return;
        const grid = e.currentTarget.closest<HTMLElement>(".board");
        if (!grid) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        active.current = {
          grid,
          bounds: grid.getBoundingClientRect(),
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          moving: false,
        };
      },
      onPointerMove: (e: PointerEvent<HTMLSpanElement>) => track(e, square),
      onPointerUp: (e: PointerEvent<HTMLSpanElement>) => finish(e, true),
      onLostPointerCapture: (e: PointerEvent<HTMLSpanElement>) =>
        finish(e, false),
    }),
  };
}
