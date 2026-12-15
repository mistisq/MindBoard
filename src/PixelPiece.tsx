import type { PieceSymbol } from "chess.js";

// The grid shares the standard square viewport. Each step is a single pixel.
const sprites = {
  p: "M5 12V10H6V8H5V7H4V4H5V3H6V2H10V3H11V4H12V7H11V8H10V10H11V12Z",
  n: "M4 12V11H5V10H6V9H7V8H5V9H2V8H1V6H2V5H3V4H4V3H5V1H6V2H8V1H9V2H11V3H12V4H13V6H14V12Z",
  b: "M4 12V11H5V10H6V9H5V8H4V5H5V4H6V3H7V1H9V3H10V4H11V5H12V8H11V9H10V10H11V11H12V12Z",
  r: "M4 12V10H5V7H4V6H3V5H2V2H5V4H7V2H9V4H11V2H14V5H13V6H12V7H11V10H12V12Z",
  q: "M4 12V9H3V7H2V5H1V3H3V5H4V6H5V5H6V4H7V1H9V4H10V5H11V6H12V5H13V3H15V5H14V7H13V9H12V12Z",
  k: "M4 12V10H3V9H2V6H3V5H6V6H7V4H5V3H7V1H9V3H11V4H9V6H10V5H13V6H14V9H13V10H12V12Z",
} satisfies Record<PieceSymbol, string>;
const details = {
  p: "M5 8H11V9H5Z",
  n: "M5 5H6V6H5ZM9 4H10V5H11V7H12V12H11V7H10V5H9Z",
  b: "M9 4H10V5H9V6H8V7H7V6H8V5H9ZM5 9H11V10H5Z",
  r: "M4 6H12V7H4ZM5 10H11V11H5Z",
  q: "M4 9H12V10H4ZM7 6H9V8H7Z",
  k: "M4 9H12V10H4ZM7 6H9V9H7Z",
};
export function PixelPiece({
  type,
  white,
}: {
  type: PieceSymbol;
  white: boolean;
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      shapeRendering="crispEdges"
      fill={white ? "#fff" : "#424348"}
      stroke="#08090b"
      strokeWidth="1"
    >
      <path d={sprites[type]} />
      <path
        d={details[type]}
        stroke="none"
        fill={white ? "#22232b" : "#bfc0c8"}
      />
      <path d="M3 12H13V13H14V15H2V13H3Z" />
      <path d="M3 14H13" stroke={white ? "#b4b6bd" : "#222329"} />
    </svg>
  );
}
