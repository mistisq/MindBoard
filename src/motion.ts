import type { Move } from "chess.js";

// Only interpolate contiguous positions. A practice turn can include a reply.
export function animateMoves(
  grid: HTMLElement,
  moves: Move[],
  flip: boolean,
  dropped?: string,
) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const animations: Animation[] = [];
  const unit = ((flip ? -1 : 1) * grid.getBoundingClientRect().width) / 8;
  if (!unit) return;
  function slide(from: string, to: string, delay: number) {
    const piece = grid.querySelector<HTMLElement>(
      `button[title="${to}"] > span`,
    );
    if (!piece) return;

    const x = (from.charCodeAt(0) - to.charCodeAt(0)) * unit;
    const y = (+to[1] - +from[1]) * unit;
    animations.push(
      piece.animate(
        [
          { transform: `translate(${x}px, ${y}px)`, zIndex: 2 },
          { transform: "translate(0,0)", zIndex: 2 },
        ],
        {
          duration: Math.min(
            205,
            110 + (18 * Math.hypot(x, y)) / Math.abs(unit),
          ),
          delay,
          easing: "cubic-bezier(.22,.65,.28,1)",
          fill: "backwards",
        },
      ),
    );
  }
  moves.forEach((move, index) => {
    const delay = dropped ? 0 : index * 150;
    if (move.san !== dropped && moves[index + 1]?.to !== move.to)
      slide(move.from, move.to, delay);
    if (move.isKingsideCastle() || move.isQueensideCastle()) {
      const rank = move.from[1];
      slide(
        (move.isKingsideCastle() ? "h" : "a") + rank,
        (move.isKingsideCastle() ? "f" : "d") + rank,
        delay,
      );
    }
  });
  return () => animations.forEach((animation) => animation.cancel());
}
