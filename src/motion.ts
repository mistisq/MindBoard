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
  // The board is an inline-size container. A square is one eighth
  // of its width, so the browser can resolve slides without forcing layout.
  const unit = (flip ? -1 : 1) * 12.5;
  function slide(from: string, to: string, delay: number) {
    const piece = grid.querySelector<HTMLElement>(
      `button[data-square="${to}"] > span`,
    );
    if (!piece) return;

    const x = (from.charCodeAt(0) - to.charCodeAt(0)) * unit;
    const y = (+to[1] - +from[1]) * unit;
    piece.classList.add("sliding");
    animations.push(
      piece.animate(
        [
          { transform: `translate3d(${x}cqw, ${y}cqw, 0)` },
          { transform: "translate3d(0,0,0)" },
        ],
        {
          duration: Math.min(
            155,
            85 + (12 * Math.hypot(x, y)) / Math.abs(unit),
          ),
          delay,
          easing: "cubic-bezier(.22,.65,.28,1)",
          fill: "backwards",
        },
      ),
    );
    const animation = animations[animations.length - 1];
    animation.onfinish = animation.oncancel = () =>
      piece.classList.remove("sliding");
  }
  moves.forEach((move, index) => {
    const delay = dropped ? 0 : index * 120;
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
