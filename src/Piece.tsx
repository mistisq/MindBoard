import { memo, useId } from "react";
import type { Color, PieceSymbol } from "chess.js";
import { PixelPiece } from "./PixelPiece";
import { defaultPieces } from "react-chessboard";

// Light, dark, outline and engraving colors.
const palettes = {
  Ivory: ["#fff6dc", "#51354a", "#322132", "#ffcb90"],
  Lagoon: ["#cefff4", "#14647a", "#102e47", "#8af2db"],
  Ruby: ["#ffefe9", "#9e243b", "#421127", "#ffb7b5"],
  Jade: ["#daffdd", "#176250", "#0a3229", "#aaf5bb"],
  Cobalt: ["#dfedff", "#234ba0", "#142653", "#92ceff"],
  Honey: ["#ffe596", "#754019", "#3b2118", "#ffd76c"],
  Orchid: ["#f7dcff", "#723e90", "#36134e", "#efadff"],
  Frost: ["#efffff", "#40687f", "#142d40", "#b2f7ff"],
  Ember: ["#ffd6a2", "#9d381e", "#492112", "#ffb166"],
  Onyx: ["#ffffff", "#232329", "#121217", "#ebebfa"],
  Mint: ["#abffeb", "#203341", "#112932", "#56e4c2"],
  Sakura: ["#ffcdda", "#5c254a", "#381531", "#ff8eb8"],
  Solar: ["#ffef78", "#27345e", "#101b38", "#ffda44"],
  Copper: ["#ffd2ac", "#65372e", "#382321", "#e49a76"],
} as const;
export const pieceSets = [
  "Staunton",
  "Neo",
  "Alpha",
  "Merida",
  "Maestro",
  "Minimalist",
  "Pixel / 8-Bit",
  "Outline",
  "Woodland",
  "Modern",
  "Classic",
  "Bold / Heavy",
] as const;
export const colorSets = Object.keys(palettes) as (keyof typeof palettes)[];
export const styles = [...pieceSets, ...colorSets] as const;
export type PieceStyle = (typeof styles)[number];

export function savedStyle(): PieceStyle {
  try {
    const value = localStorage.getItem("mistichess.pieces");
    return styles.find((style) => style === value) ?? "Staunton";
  } catch {
    return "Staunton";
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
    <path d="M12 35Q14 29 24 23L26 19L16 25Q11 26 9 20L17 11L18 5L23 9L28 5L29 10Q40 15 36 35Z" />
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
const geometric = {
  p: "M14 35L21 22L16 16V11L21 6H27L32 11V16L27 22L34 35Z",
  n: "M12 35L26 20L16 24L9 19L19 11V5L24 9L31 6V12L37 18V35Z",
  b: "M12 35L18 26L13 19L24 5L35 19L30 26L36 35Z",
  r: "M12 35L16 23L9 18V7H16V14H21V7H27V14H32V7H39V18L32 23L36 35Z",
  q: "M13 35L7 9L18 20L24 5L30 20L41 9L35 35Z",
  k: "M13 35L16 27L9 17L14 12L22 16V10H17V6H22V2H26V6H31V10H26V16L34 12L39 17L32 27L35 35Z",
} satisfies Record<PieceSymbol, string>;
const carved = {
  p: "M14 35Q23 28 20 22C11 19 16 7 24 5C32 7 37 19 28 22Q25 28 34 35Z",
  n: "M12 35Q14 25 27 20Q19 24 14 25L8 20Q13 16 17 11L20 4L25 10Q33 5 37 15Q32 15 38 23L35 24L38 35Z",
  b: "M12 35Q20 29 16 25Q7 18 21 11A4 4 0 1 1 27 11Q41 18 32 25Q28 29 36 35Z",
  r: "M11 35Q20 24 12 20L9 11L15 8L18 14L21 13V6H27V13L30 14L33 8L39 11L36 20Q28 24 37 35Z",
  q: "M12 35Q19 29 7 13Q19 26 15 9Q21 23 24 4Q27 23 33 9Q29 26 41 13Q29 29 36 35Z",
  k: "M12 35Q19 28 13 24Q3 17 14 12L22 16V10H18V6H22V3H26V6H30V10H26V16L34 12Q45 17 35 24Q29 28 36 35Z",
} satisfies Record<PieceSymbol, string>;
const marks = {
  p: "M19 26H29",
  b: "M28 14L23 20M17 26H31",
  n: "M19 15h.7M13 21h.3M29 14Q36 20 32 30",
  r: "M15 23H33M24 26V29",
  q: "M15 28Q24 25 33 28M22 23l2-3 2 3",
  k: "M24 17V24M15 28Q24 25 33 28M22 23l2-3 2 3",
};

const finishes = {
  Neo: ["#ffffff", "#524e4c", "#26252a", "#ada7a3"],
  Alpha: ["#ffffff", "#49484a", "#090909", "#e5e5e5"],
  Merida: ["#fffaf0", "#373636", "#171514", "#b5b1ad"],
  Maestro: ["#fffdfa", "#474442", "#161419", "#cccccc"],
  Minimalist: ["#ffffff", "#49494a", "#080808", "#e2e3e4"],
  Outline: ["#f4f7fa", "#202327", "#17191d", "#e7edf3"],
  Woodland: ["#ffdcac", "#a86236", "#623821", "#f9cd99"],
  Modern: ["#e8edf2", "#4b5260", "#202733", "#b4bdca"],
  Classic: ["#ead9b6", "#222321", "#24221d", "#ead9b6"],
  "Bold / Heavy": ["#ffffff", "#050506", "#080808", "#ffffff"],
} as const;
type Finish = keyof typeof finishes;
function isFinish(style: PieceStyle): style is Finish {
  return Object.hasOwn(finishes, style);
}

// The outline, crest and muzzle distinguish each knight even without color.
const knights: Record<Finish, string> = {
  Neo: "M11 35Q12 30 21 26L25 20L14 25Q7 26 7 20L17 10L19 4L24 9Q43 11 37 35Z",
  Alpha: "M12 35L25 21L13 26L7 21L18 10L18 4L25 9L33 12L38 20L37 35Z",
  Merida:
    "M11 35Q13 29 22 23L24 19L15 24L10 24L7 20L16 10L16 5L21 8L25 4L26 8Q42 9 38 35Z",
  Maestro:
    "M12 35Q25 26 23 19L14 25Q9 27 7 22L10 16L16 10L15 5L21 9L23 4L27 9Q43 14 36 35Z",
  Minimalist: "M12 35L24 21L15 25L8 19L19 9V4L28 10L34 13L39 23L36 35Z",
  Outline:
    "M12 35Q23 27 24 20L14 26L8 24L7 20L17 10L16 5L21 8L25 4L27 9Q43 13 37 35Z",
  Woodland:
    "M12 35Q13 31 21 25L24 19L15 24Q9 27 7 21L17 10L18 4L24 9Q41 12 37 35Z",
  Modern:
    "M11 35Q14 29 23 23L24 19L15 25L9 24L7 20L16 10L19 4L25 9Q42 15 37 35Z",
  Classic:
    "M11 35Q14 30 21 24L24 19L14 24L9 23L7 19L15 12L17 5L22 9L25 5L26 9Q42 9 37 35Z",
  "Bold / Heavy":
    "M11 35L22 25L24 20L14 25L9 24L7 20L17 10L17 5L22 9L26 5L27 10Q41 13 37 35Z",
};
function StyledPiece({
  style,
  type,
  white,
  id,
}: {
  style: Finish;
  type: PieceSymbol;
  white: boolean;
  id: string;
}) {
  const [light, dark, ink, detail] = finishes[style];
  const fill = white ? light : dark;
  const bold = style === "Bold / Heavy";
  const outline = style === "Outline";
  const minimal = style === "Minimalist";
  const angular = minimal || style === "Alpha" || style === "Modern";
  const ornate = style === "Classic" || style === "Merida";
  const shaded =
    style === "Neo" ||
    style === "Woodland" ||
    style === "Modern" ||
    style === "Maestro";
  const line = outline ? fill : white ? ink : detail;
  const border =
    !white && (bold || outline || style === "Classic") ? detail : ink;
  const body =
    type === "n" ? (
      <path d={knights[style]} />
    ) : angular ? (
      <path d={geometric[type]} />
    ) : ornate ? (
      <path d={carved[type]} />
    ) : (
      shapes[type]
    );
  const base = minimal
    ? "M9 35H39V43H9Z"
    : angular
      ? "M12 35H36L40 40V43H8V40Z"
      : ornate
        ? "M12 35H36L37 38L40 41V43H8V41L11 38Z"
        : "M12 35H36Q40 37 40 43H8Q8 37 12 35Z";
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 48"
      fill={fill}
      stroke={border}
      strokeWidth={bold ? 3 : shaded ? 1.25 : 1.8}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {shaded && (
        <defs>
          <linearGradient id={id} x1="0" x2="1" y1="0" y2=".25">
            <stop offset=".6" stopColor={fill} />
            <stop
              offset="1"
              stopColor={white && style !== "Woodland" ? "#b4b8bd" : ink}
            />
          </linearGradient>
        </defs>
      )}
      {outline && (
        <g strokeWidth="3.3" fill="none">
          {body}
          <path d={base} />
        </g>
      )}
      <g
        stroke={outline ? fill : border}
        fill={outline ? "none" : shaded ? `url(#${id})` : fill}
      >
        {body}
        <path d={base} />
      </g>
      {!minimal && (
        <g stroke={line} strokeWidth={bold ? 2.6 : 1.55} fill="none">
          <path d={type === "n" ? "M18 14l-1 1M11 20h.3" : marks[type]} />
          {(ornate || outline || bold) && <path d="M11 38H37" />}
          {type === "n" && (ornate || outline || bold) && (
            <path d="M26 10Q38 16 32 32" />
          )}
          {type === "n" && style === "Classic" && (
            <path
              d="M28 11Q39 15 35 33"
              strokeWidth="3"
              strokeDasharray="0.6 2.4"
            />
          )}
        </g>
      )}
      {outline && <path d="M13 32H35" stroke={line} fill="none" />}
    </svg>
  );
}
export const Piece = memo(function Piece({
  style,
  color,
  type,
}: {
  style: PieceStyle;
  color: Color;
  type: PieceSymbol;
}) {
  const polish = useId();
  const white = color === "w";
  if (style === "Staunton")
    return defaultPieces[color + type.toUpperCase()]({
      fill: white ? "#fff" : "#000",
    });
  if (style === "Pixel / 8-Bit")
    return <PixelPiece type={type} white={white} />;
  if (isFinish(style))
    return <StyledPiece style={style} type={type} white={white} id={polish} />;
  const [light, dark, ink, detail] = palettes[style];
  const fill = white ? light : dark;
  const angular = ["Onyx", "Mint", "Sakura", "Solar", "Copper"].includes(style);
  const ornate = ["Honey", "Orchid", "Frost", "Ember"].includes(style);
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      stroke={ink}
      strokeWidth="2.3"
      fill={fill}
      strokeLinejoin={angular ? "miter" : "round"}
      strokeLinecap="round"
    >
      <defs>
        <linearGradient id={polish} x2="85%" y2="100%">
          <stop stopColor={white ? "#fff" : detail} />
          <stop offset=".32" stopColor={fill} />
          <stop offset=".7" stopColor={fill} />
          <stop offset="1" stopColor={ink} stopOpacity=".85" />
        </linearGradient>
      </defs>
      <g fill={`url(#${polish})`}>
        {angular || ornate ? (
          <path d={(angular ? geometric : carved)[type]} />
        ) : (
          shapes[type]
        )}
        <path
          d={
            angular
              ? "M13 34H35L40 39V43H8V39Z"
              : ornate
                ? "M13 33H35Q41 35 36 38Q43 44 36 44H12Q5 44 12 38Q7 35 13 33Z"
                : "M13 34H35L39 40Q40 43 37 43H11Q8 43 9 40Z"
          }
        />
      </g>
      <path d="M15 36H32" stroke="#fff" strokeOpacity=".55" strokeWidth="1.3" />
      {ornate && <path d="M14 30H34" strokeWidth="3" />}
      <path
        d={marks[type] + "M15 38H33"}
        fill="none"
        stroke={white ? ink : detail}
        strokeWidth="2"
      />
    </svg>
  );
});
