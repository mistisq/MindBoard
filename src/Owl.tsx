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
export const Owl = memo(function Owl({ mood = "calm" }: { mood?: Mood }) {
  const shocked = mood === "shocked",
    happy = mood === "happy" || mood === "excited";
  return (
    <svg
      className="owl"
      data-mood={mood}
      key={mood}
      viewBox="0 0 150 132"
      aria-hidden="true"
    >
      <ellipse cx="81" cy="119" rx="54" ry="5" fill="#da8a53" opacity=".18" />
      <g fill="#eeaa46">
        <path id="star" d="M19 36q0 10 8 11-8 0-8 11-1-10-9-11 8-1 9-11" />
        <use href="#star" x="114" y="23" />
        <use href="#star" x="99" y="-33" />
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
          fill="#c66a38"
        />
        <ellipse cx="77" cy="81" rx="32" ry="29" fill="#ffe2ae" />
        <path
          fill="#a84e2c"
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
        {happy ? (
          <path
            d="M46 59Q56 42 66 59M89 59Q99 42 109 59"
            strokeWidth="5"
            fill="none"
          />
        ) : (
          <>
            <g fill="#36261d" stroke="none">
              <circle cx="59" cy="56" r={shocked ? 5 : 9} />
              <circle cx="96" cy="56" r={shocked ? 5 : 9} />
            </g>
            <g fill="white" stroke="none">
              <circle cx="62" cy="52" r={shocked ? 1.6 : 3} />
              <circle cx="99" cy="52" r={shocked ? 1.6 : 3} />
            </g>
          </>
        )}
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
        {mood === "concerned" && (
          <path
            d="M43 40l22-10M90 30l22 10M70 79q7-9 15 0"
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
          <path d="M64 69Q77 73 90 69Q77 95 64 69Z" fill="#ffae34" />
        ) : (
          <path fill="#ffae34" d="M71 69l6-4 7 4-7 8z" />
        )}
        {mood === "excited" && (
          <g fill="#ffcb44" strokeWidth="1.8">
            <path d="M19 55l4 10 10 2-10 5-4 10-4-10-10-5 10-2zM130 15l3 9 10 3-10 4-3 9-4-9-9-4 9-3z" />
          </g>
        )}
        <path fill="#52796b" d="M23 88l55 10 54-10-5 24-49 9-50-9z" />
        <path
          fill="#fffae9"
          d="M28 84q29-4 50 12 22-16 49-12l-4 22q-23-2-45 9-21-11-46-9z"
        />
        <path d="M78 96v18" fill="none" />
      </g>
    </svg>
  );
});
