import { memo } from "react";
import type { Grade } from "../chess/analysis";

export function reaction(label?: Grade["label"]) {
  switch (label) {
    case "Blunder":
      return "shocked";
    case "Inaccuracy":
      return "curious";
    case "Mistake":
      return "concerned";
    case "Great":
    case "Brilliant":
    case "Best":
      return "excited";
    case "Good":
      return "happy";
    default:
      return "calm";
  }
}
type Mood = ReturnType<typeof reaction>;
export const coaches = [
  { name: "Misti", feathers: "#c66a38", wings: "#a84e2c", book: "#52796b" },
  { name: "Luna", feathers: "#9274bc", wings: "#654890", book: "#518292" },
  { name: "Pip", feathers: "#53a79d", wings: "#337375", book: "#cf6745" },
  { name: "Maple", feathers: "#ec886f", wings: "#b84b51", book: "#647c49" },
  { name: "Atlas", feathers: "#688ec1", wings: "#385386", book: "#cb8c41" },
  { name: "Sunny", feathers: "#efb447", wings: "#cd7738", book: "#8170aa" },
];
export function savedCoach() {
  try {
    return (
      coaches.find(
        (c) => c.name === localStorage.getItem("mistichess.coach"),
      ) ?? coaches[0]
    );
  } catch {
    return coaches[0];
  }
}
export const Owl = memo(function Owl({
  mood = "calm",
  coach = coaches[0],
}: {
  mood?: Mood;
  coach?: (typeof coaches)[number];
}) {
  const shocked = mood === "shocked",
    happy = mood === "happy" || mood === "excited";
  return (
    <svg
      className="owl"
      data-mood={mood}
      data-coach={coach.name}
      key={mood}
      viewBox="0 0 150 132"
      aria-hidden="true"
    >
      <ellipse cx="81" cy="119" rx="54" ry="5" fill="#da8a53" opacity=".18" />
      <g fill="#eeaa46">
        <path d="M19 36q0 10 8 11-8 0-8 11-1-10-9-11 8-1 9-11" />
        <path
          d="M19 36q0 10 8 11-8 0-8 11-1-10-9-11 8-1 9-11"
          transform="translate(114 23)"
        />
        <path
          d="M19 36q0 10 8 11-8 0-8 11-1-10-9-11 8-1 9-11"
          transform="translate(99 -33)"
        />
        <circle cx="34" cy="22" r="2.5" />
        <circle cx="143" cy="45" r="2" />
      </g>
      <g
        stroke="#543327"
        strokeWidth="3"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path
          d="M41 55Q29 34 36 14L59 26Q78 19 97 26L118 14Q124 33 115 54L119 80Q118 112 79 112T36 79Z"
          fill={coach.feathers}
        />
        <ellipse cx="77" cy="81" rx="32" ry="29" fill="#ffe2ae" />
        <path
          fill={coach.wings}
          d="M38 66Q21 80 30 98Q48 97 51 73M116 66Q135 80 124 98Q107 97 104 73"
        />
        <path
          fill="#fff4d7"
          stroke="none"
          d="M77 42C50 15 21 59 52 74Q77 91 104 74C134 59 107 15 77 42"
        />
        <g fill="none" strokeWidth="4">
          <circle cx="56" cy="56" r="20" />
          <circle cx="99" cy="56" r="20" />
          <path d="M76 55h3M36 53l-5-3m88 3 5-3" />
        </g>
        {coach.name === "Luna" && (
          <path fill="#ffe384" d="M85 12A12 12 0 1 0 89 29Q73 28 85 12Z" />
        )}
        {coach.name === "Pip" && (
          <path
            fill="#9bd56e"
            d="M77 27Q54 28 55 10Q72 8 77 27Q79 5 99 8Q98 26 77 27Z"
          />
        )}
        {coach.name === "Maple" && (
          <g fill="#fa919b">
            <path d="M45 23Q23 2 27 34L45 27Q68 42 61 11Z" />
            <circle cx="45" cy="25" r="6" fill="#ffda77" />
          </g>
        )}
        {coach.name === "Atlas" && (
          <path
            fill="#344d72"
            d="M47 24L77 6L108 24L77 34ZM104 25V39L101 45H107L104 39"
          />
        )}
        {coach.name === "Sunny" && (
          <path fill="#ffdc62" d="M60 29L56 9L69 19L77 4L85 19L98 9L94 29Z" />
        )}
        {[59, 96].map((x, i) => (
          <g key={x} transform={`translate(${x} 56)`}>
            {shocked && <circle r="13" fill="#fffdf6" strokeWidth="2" />}
            <circle
              r={shocked ? 5 : happy || mood === "concerned" ? 11 : 9}
              fill="#36231e"
              stroke="none"
            />
            <circle
              cx={shocked ? 1 : 4}
              cy={shocked ? -2 : -4}
              r={shocked ? 1.6 : 3.4}
              fill="white"
              stroke="none"
            />
            <g transform={i ? "scale(-1 1)" : undefined}>
              {happy && (
                <path fill="#fff4d3" strokeWidth="2" d="M-12 8Q0 4 10 11" />
              )}
              {mood === "concerned" && (
                <>
                  <path d="M-12 -5Q-3 -6 6 -13" fill="none" />
                  <path
                    d="M-12 11Q-10 6 6 10"
                    stroke="#95c8d5"
                    strokeWidth="5"
                    fill="none"
                  />
                  <circle cx="-9" cy="9" r="1.5" fill="white" stroke="none" />
                </>
              )}
            </g>
          </g>
        ))}
        {shocked && (
          <path
            d="M43 30Q51 21 63 26M92 26Q104 21 112 30M126 38l13-7m-11 16 15 2M27 39l-12-8"
            fill="none"
            strokeWidth="4"
          />
        )}
        {mood === "curious" && (
          <path
            d="M41 31Q52 20 66 30M91 36l18 -1"
            fill="none"
            strokeWidth="4"
          />
        )}
        {shocked ? (
          <g className="gasp">
            <ellipse
              cx="77"
              cy="79"
              rx="10"
              ry="14"
              fill="#61232a"
              stroke="#ec8b22"
              strokeWidth="4"
            />
            <path
              fill="#ff9291"
              stroke="none"
              d="M70 86Q77 78 84 86Q77 96 70 86"
            />
          </g>
        ) : happy ? (
          <>
            <path d="M70 70Q77 88 85 70Z" fill="#ff8a82" />
            <path d="M70 70Q77 58 85 70L77 74Z" fill="#ffae34" />
          </>
        ) : mood === "concerned" ? (
          <path d="M71 75Q77 56 84 75Q77 69 71 75Z" fill="#ffae34" />
        ) : (
          <path fill="#ffae34" d="M71 69l6-4 7 4-7 8z" />
        )}
        {mood === "excited" && (
          <g fill="#ffcb44" strokeWidth="1.8">
            <path d="M19 55l4 10 10 2-10 5-4 10-4-10-10-5 10-2zM130 15l3 9 10 3-10 4-3 9-4-9-9-4 9-3z" />
          </g>
        )}
        <path fill={coach.book} d="M23 88l55 10 54-10-5 24-49 9-50-9z" />
        <path
          fill="#fffae9"
          d="M28 84q29-4 50 12 22-16 49-12l-4 22q-23-2-45 9-21-11-46-9z"
        />
        <path d="M78 96v18" fill="none" />
      </g>
    </svg>
  );
});
