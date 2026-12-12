import type { PieceSymbol } from "chess.js";

export function point(square: string, flip: boolean) {
  const col = square.charCodeAt(0) - 97,
    row = 8 - Number(square[1]);
  return flip ? [7.5 - col, 7.5 - row] : [col + 0.5, row + 0.5];
}

// Work in square units with the final segment pointing right. A knight
// travels the long leg first. One filled outline avoids a darker elbow.
export function arrowPaths(
  from: string,
  to: string,
  flip: boolean,
  piece?: PieceSymbol,
) {
  if (from === to) return [];
  const [x, y] = point(from, flip),
    [a, b] = point(to, flip);
  const dx = a - x,
    dy = b - y;
  const knight = piece === "n" && Math.abs(dx * dy) === 2;
  const castle =
    piece === "k" && /^e[18]$/.test(from) && !dy && Math.abs(dx) === 2;
  function path(x: number, y: number, dx: number, dy: number, offset = 0) {
    const vertical = knight && Math.abs(dy) === 1;
    const angle = knight
      ? vertical
        ? Math.sign(dy) * 90
        : dx > 0
          ? 0
          : 180
      : (Math.atan2(dy, dx) * 180) / Math.PI;
    const bend = knight
      ? vertical
        ? -dx * Math.sign(dy)
        : dy * Math.sign(dx)
      : 0;
    const length = knight ? 1 : Math.hypot(dx, dy);
    const sign = Math.sign(bend);
    const d = bend
      ? `M-.085 0 V${bend + sign * 0.085} H.55 l.04 ${sign * 0.145} L.975 ${bend} l-.385 ${-sign * 0.23} L.55 ${bend - sign * 0.085} H.085 V0 a.085 .085 0 0 0 -.17 0Z`
      : `M0 -.085 H${length - 0.45} l.04 -.145 L${length - 0.025} 0 l-.385 .23 l-.04 -.145 H0 a.085 .085 0 0 1 0 -.17Z`;
    return { transform: `translate(${x} ${y + offset}) rotate(${angle})`, d };
  }
  if (!castle) return [path(x, y, dx, dy)];
  const rook = point((to[0] === "g" ? "h" : "a") + to[1], flip)[0];
  return [path(x, y, dx, dy, -0.15), path(rook, y, x + dx / 2 - rook, 0, 0.15)];
}
