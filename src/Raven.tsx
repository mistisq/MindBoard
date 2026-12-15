import { pose, symbols, type Mood } from "./reaction";

// Each sheet contains four equal quadrants. Keep the uploaded JPEGs intact.
const portraits = {
  calm: ["neutral", "center"],
  shocked: ["moves", "left top"],
  brilliant: ["moves", "right top"],
  concerned: ["moves", "left bottom"],
  curious: ["moves", "right bottom"],
  best: ["results", "left top"],
  book: ["results", "right top"],
  win: ["results", "left bottom"],
  loss: ["results", "right bottom"],
} as const;

export function Raven({ mood = "calm" }: { mood?: Mood }) {
  const expression = pose(mood);
  const [sheet, position] = portraits[expression];
  return (
    <span
      className="raven"
      data-mood={expression}
      role="img"
      aria-label={`Raven ${symbols[mood]} ${mood}`}
      style={{
        backgroundImage: `url(/raven-${sheet}.jpg)`,
        backgroundPosition: position,
        backgroundSize: sheet === "neutral" ? "140%" : "200%",
      }}
    />
  );
}
