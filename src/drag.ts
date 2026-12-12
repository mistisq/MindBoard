import { useRef, type PointerEvent } from "react";
import { SQUARES, type Square } from "chess.js";

type Drag = {
  id: number;
  x: number;
  y: number;
  moving: boolean;
  target?: HTMLElement;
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
    const target = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest<HTMLElement>(".board > button");
    if (target !== drag.target) {
      drag.target?.classList.remove("hovered");
      drag.target = target ?? undefined;
      drag.target?.classList.add("hovered");
    }
  }
  function finish(e: PointerEvent<HTMLSpanElement>, commit: boolean) {
    const drag = active.current;
    if (!drag || drag.id !== e.pointerId) return;
    active.current = undefined;
    if (!drag.moving) return;
    drag.target?.classList.remove("hovered");
    e.currentTarget.classList.remove("dragging");
    e.currentTarget.style.removeProperty("transform");
    suppressClick.current = commit;
    const to = SQUARES.find((s) => s === drag.target?.title);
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
        e.currentTarget.setPointerCapture(e.pointerId);
        active.current = {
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
