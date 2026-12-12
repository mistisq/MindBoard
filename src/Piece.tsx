import { memo } from "react";
import type { Color, PieceSymbol } from "chess.js";
import { defaultPieces } from "react-chessboard";

export const styles = ["Classic", "Ivory", "Lagoon"] as const;
export type PieceStyle = (typeof styles)[number];

export function savedStyle(): PieceStyle {
  try {
    const value = localStorage.getItem("mistichess.pieces");
    return styles.find((style) => style === value) ?? "Classic";
  } catch {
    return "Classic";
  }
}

// Hand-drawn silhouettes share a pedestal and contrasting engraved details.
const shapes = {
  p: <path d="M16 34Q22 29 21 22A8 8 0 1 1 27 22Q26 29 32 34Z" />,
  b: (
    <>
      <circle cx="24" cy="7" r="3" />
      <path d="M17 26Q9 19 24 9Q39 19 31 26L35 35H13Z" />
    </>
  ),
  n: (
    <path d="M13 35Q14 29 25 23L26 19L17 24L10 21L18 12L19 6L24 10L30 7L29 12Q39 17 35 35Z" />
  ),
  r: (
    <path d="M10 9H16V15H21V9H27V15H32V9H38V19L33 23V30L36 35H12L15 30V23L10 19Z" />
  ),
  q: (
    <>
      <path d="M15 28L8 14L18 21L24 9L30 21L40 14L33 28L35 35H13Z" />
      {[
        [8, 13],
        [24, 8],
        [40, 13],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="3" />
      ))}
    </>
  ),
  k: (
    <>
      <path d="M22 14V10H18V6H22V3H26V6H30V10H26V14Z" />
      <path d="M15 28C3 16 15 10 24 17C33 10 45 16 33 28L35 35H13Z" />
    </>
  ),
};
const marks = {
  p: "M19 26H29",
  b: "M28 14L23 20M17 26H31",
  n: "M20 15H21M30 16Q36 21 32 30",
  r: "M15 23H33M24 26V29",
  q: "M15 28H33",
  k: "M24 17V24M15 28H33",
};

export const Piece = memo(function Piece({
  style,
  color,
  type,
}: {
  style: PieceStyle;
  color: Color;
  type: PieceSymbol;
}) {
  const white = color === "w";
  if (style === "Classic")
    return defaultPieces[color + type.toUpperCase()]({
      fill: white ? "#fffdfa" : "#252321",
    });
  const blue = style === "Lagoon";
  const ink = blue ? "#102e47" : "#322132";
  const fill = white
    ? blue
      ? "#cefff4"
      : "#fff6dc"
    : blue
      ? "#14647a"
      : "#51354a";
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      stroke={ink}
      strokeWidth="2.3"
      fill={fill}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {shapes[type]}
      <path d="M13 34H35L39 40Q40 43 37 43H11Q8 43 9 40Z" />
      <path
        d={marks[type] + "M15 38H33"}
        fill="none"
        stroke={white ? ink : blue ? "#8af2db" : "#ffcb90"}
        strokeWidth="2"
      />
    </svg>
  );
});
