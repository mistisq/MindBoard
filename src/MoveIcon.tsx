import { ScanEye } from "lucide-react";
import type { Grade } from "../chess/analysis";

const paths = {
  Brilliant: "M7 4h10l5 6-10 11L2 10z M2 10h20 M12 4l-4 6 4 11 4-11z",
  Great: "M14 2 4 14h7l-1 8 10-13h-7z",
  Best: "m12 2 3 6.5 7 1-5 5 1.2 7-6.2-3.4-6.2 3.4 1.2-7-5-5 7-1z",
  Good: "m4 12 5 5L20 6",
  Inaccuracy: "M3 9q2-5 7-1l4 3q5 4 7-1M3 15q2-5 7-1l4 3q5 4 7-1",
  Mistake: "M12 3 22 21H2z M12 10v4m0 3v.1",
  Blunder: "M6 6l12 12M6 18 18 6",
};
export function MoveIcon({
  label,
  title,
}: {
  label: Grade["label"];
  title: string;
}) {
  return (
    <b className={"badge " + label} title={title} role="img" aria-label={title}>
      <svg
        viewBox="0 0 24 24"
        fill={label === "Best" || label === "Great" ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth={label === "Blunder" || label === "Good" ? 4 : 2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={paths[label]} />
      </svg>
    </b>
  );
}

const guide = [
  [
    "Brilliant",
    "A standout move that offers a piece but keeps a good position.",
  ],
  ["Great", "A move clearly stronger than the next choice."],
  ["Best", "The engine’s first choice or an immediate checkmate."],
  ["Good", "A sound alternative that gives up very little."],
  ["Inaccuracy", "A small slip that gives the opponent more options."],
  ["Mistake", "A clear setback, such as losing a pawn without compensation."],
  [
    "Blunder",
    "A serious error, like losing a queen or allowing forced mate. A red cross in practice also means try again.",
  ],
] as const;

export function MoveGuide({ t }: { t: (s: string) => string }) {
  return (
    <details className="guide">
      <summary>{t("Icon guide")}</summary>
      <div>
        <ScanEye aria-hidden="true" />
        <span>
          <strong>{t("Board vision")}</strong>
          <br />
          {t(
            "Train with timed rounds. Gold marks the target or your selections.",
          )}
        </span>
      </div>
      {guide.map(([label, text]) => (
        <div key={label}>
          <MoveIcon label={label} title={t(label)} />
          <span>
            <strong>{t(label)}</strong>
            <br />
            {t(text)}
          </span>
        </div>
      ))}
      <p>
        {t(
          "Green arrows suggest a move. Red arrows show a threat. Dots show legal moves and rings mark captures.",
        )}
      </p>
    </details>
  );
}
