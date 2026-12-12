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
