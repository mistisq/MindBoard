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
  {
    name: "Misti",
    animal: "owl",
    pitch: 1,
    feathers: "#c66a38",
    wings: "#a84e2c",
    book: "#52796b",
  },
  {
    name: "Luna",
    animal: "cat",
    pitch: 1.15,
    feathers: "#9274bc",
    wings: "#654890",
    book: "#518292",
  },
  {
    name: "Pip",
    animal: "frog",
    pitch: 1.32,
    feathers: "#53a79d",
    wings: "#337375",
    book: "#cf6745",
  },
  {
    name: "Maple",
    animal: "fox",
    pitch: 0.94,
    feathers: "#ec886f",
    wings: "#b84b51",
    book: "#647c49",
  },
  {
    name: "Atlas",
    animal: "bear",
    pitch: 0.76,
    feathers: "#688ec1",
    wings: "#385386",
    book: "#cb8c41",
  },
  {
    name: "Sunny",
    animal: "rabbit",
    pitch: 1.23,
    feathers: "#efb447",
    wings: "#cd7738",
    book: "#8170aa",
  },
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
  const owl = coach.animal === "owl";
  const shocked = mood === "shocked",
    happy = mood === "happy" || mood === "excited";
  return (
    <svg
      className="owl"
      data-mood={mood}
      data-coach={coach.name}
      data-animal={coach.animal}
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
        {owl ? (
          <>
            {" "}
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
          </>
        ) : (
          <>
            <g fill={coach.feathers}>
              <ellipse cx="77" cy="95" rx="41" ry="23" />
              {coach.animal === "rabbit" && (
                <>
                  <path d="M49 43C9 2 49 -17 66 36M88 36C105 -17 145 2 105 43" />
                  <path
                    stroke="#f7adb2"
                    strokeWidth="7"
                    d="M42 14L56 35M112 14L98 35"
                  />
                </>
              )}
              {coach.animal === "bear" &&
                [42, 112].map((x) => (
                  <g key={x}>
                    <circle cx={x} cy="30" r="18" />
                    <circle cx={x} cy="30" r="10" fill="#ffe4be" />
                  </g>
                ))}
              {coach.animal === "fox" ? (
                <>
                  <path d="M36 46L27 7L62 30Q77 24 92 30L127 7L118 46L133 63L77 93L21 63Z" />
                  <path
                    fill="#fff1d5"
                    stroke="none"
                    d="M25 63Q52 48 77 71Q102 48 129 63L77 91Z"
                  />
                  <path
                    fill="#543327"
                    d="M30 11L46 22L34 30ZM124 11L108 22L120 30Z"
                  />
                </>
              ) : coach.animal === "cat" ? (
                <>
                  <path d="M33 46L37 9L62 27Q77 23 92 27L117 9L121 46Q137 90 77 90Q17 90 33 46Z" />
                  <path
                    fill="#ffbac1"
                    stroke="none"
                    d="M41 35L42 19L55 30ZM113 35L112 19L99 30Z"
                  />
                  <path d="M46 65L19 61M46 70L21 76M108 65L135 61M108 70L133 76" />
                </>
              ) : coach.animal === "frog" ? (
                <>
                  <path d="M31 49C23 17 58 9 77 31C96 9 131 17 123 49C150 105 4 105 31 49Z" />
                  <ellipse
                    cx="77"
                    cy="71"
                    rx="40"
                    ry="15"
                    fill="#c8edb1"
                    stroke="none"
                  />
                </>
              ) : (
                <ellipse cx="77" cy="57" rx="46" ry="34" />
              )}
            </g>
            {coach.animal !== "frog" && (
              <ellipse
                cx="77"
                cy="72"
                rx="18"
                ry="13"
                fill="#fff1d5"
                stroke="none"
              />
            )}
            {coach.animal === "frog" && (
              <g fill="#fffefa">
                <circle cx="58" cy="42" r="16" />
                <circle cx="97" cy="42" r="16" />
              </g>
            )}
            <g fill="#fa9889" stroke="none">
              <ellipse cx="44" cy="61" rx="6" ry="3" />
              <ellipse cx="110" cy="61" rx="6" ry="3" />
            </g>
          </>
        )}
        <g
          transform={
            owl
              ? undefined
              : coach.animal === "frog"
                ? "translate(0 -14)"
                : "translate(0 -6)"
          }
        >
          {" "}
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
        </g>
        {!owl && coach.animal !== "frog" && (
          <path fill="#42251e" d="M72 65Q77 62 82 65L77 69Z" />
        )}
        {!owl ? (
          shocked ? (
            <ellipse
              className="gasp"
              fill="#7d3931"
              cx="77"
              cy="76"
              rx="6"
              ry="7"
            />
          ) : happy ? (
            <path fill="#ff9193" d="M67 71H87Q77 91 67 71Z" />
          ) : (
            <path
              fill="none"
              d={
                mood === "concerned"
                  ? "M69 77Q77 68 85 77"
                  : "M69 72Q77 80 85 72"
              }
            />
          )
        ) : shocked ? (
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
