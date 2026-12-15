import { pose, symbols, type Mood } from "./reaction";

function Wing({ raised = false, mirror = false }) {
  return (
    <g
      transform={
        mirror ? `translate(${raised ? 146 : 134} 0) scale(-1 1)` : undefined
      }
      fill="#303946"
    >
      {raised ? (
        <>
          <path d="M54 59Q28 76 9 8Q3 22 22 47L3 24Q0 39 21 59L4 46Q5 60 23 71L7 65Q11 79 30 82L13 81Q22 94 37 91L24 96Q39 105 53 86" />
          <path
            fill="#242b35"
            d="M53 60Q41 64 28 39Q25 47 33 58L24 52Q24 62 34 68L22 65Q23 73 37 77L27 78Q39 91 55 78"
          />
        </>
      ) : (
        <>
          <path d="M47 49Q29 47 22 92L26 88 18 118 37 103Q58 73 47 49Z" />
          <path
            fill="#242b35"
            d="M23 91Q32 85 38 74Q26 97 43 86L32 105 18 118Z"
          />
        </>
      )}
    </g>
  );
}

export function Raven({ mood: reaction = "calm" }: { mood?: Mood }) {
  const mood = pose(reaction);
  const win = mood === "win",
    shock = mood === "shocked",
    reading = mood === "book";
  const wide = shock || mood === "loss" || mood === "best";
  const tilt = mood === "concerned" ? 9 : mood === "curious" ? -9 : 0;
  return (
    <svg
      className="raven"
      data-mood={mood}
      viewBox="0 0 160 150"
      role="img"
      aria-label={`Raven ${symbols[reaction]} ${mood}`}
      stroke="#10151b"
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path
        d="M50 83L29 134Q46 139 54 124L50 133Q71 135 82 96Z"
        fill="#181e26"
      />
      {[51, 81].map((x) => (
        <path
          key={x}
          transform={`translate(${x} 0)`}
          d="M0 111L-3 133Q-16 134 -15 142Q-10 137 -5 140L-6 146L1 140 12 143Q12 138 4 134L5 111Z"
          fill="#505968"
        />
      ))}
      <path
        d="M40 44Q15 82 48 120L52 117 57 121 64 108 75 121 81 117 85 120Q114 79 93 44Z"
        fill="#252c36"
      />
      <path fill="#151b22" stroke="none" d="M43 85Q58 105 85 85Q65 122 43 85" />
      <Wing raised={win} />
      {!shock && mood !== "best" && (
        <Wing raised={win || mood === "brilliant"} mirror />
      )}
      <g transform={`rotate(${tilt} 66 34)`}>
        <path
          d="M35 49L40 36 36 38Q41 33 43 24Q49 5 66 6Q86 6 90 27L96 38 92 36 98 55 90 51Q89 67 82 70L83 63 66 80 50 63 52 70Q44 63 43 50L36 55"
          stroke="#505c6b"
          fill="#212730"
        />
        <path
          fill="#10151b"
          d="M43 26Q54 17 66 27Q78 17 89 26L85 39 79 41 84 51 76 47 76 58 72 54 66 64 60 54 56 58 56 47 48 51 53 41 47 39Z"
        />
        {[0, 1].map((i) => (
          <g key={i} transform={i ? "translate(132 0) scale(-1 1)" : undefined}>
            {win ? (
              <path
                d="M48 31Q53 23 58 31"
                fill="none"
                stroke="#29ce9c"
                strokeWidth="3"
              />
            ) : (
              <>
                <ellipse
                  cx="54"
                  cy={reading ? 34 : 30}
                  rx={wide ? 5.8 : 5}
                  ry={wide ? 7 : 4.8}
                  fill="#26c89a"
                />
                <circle cx="54" cy={reading ? 36 : 30} r={shock ? 1.2 : 2.4} />
                {!wide && (
                  <path
                    d={mood === "concerned" ? "M46 29L60 25" : "M46 25L60 30"}
                    strokeWidth="4"
                  />
                )}
              </>
            )}
          </g>
        ))}
        {(shock || win) && <path d="M54 39L66 55 78 39Z" fill="#495462" />}
        <path
          d="M55 40Q59 31 62 32Q66 24 70 32Q74 31 77 40Q70 39 66 47Q62 39 55 40Z"
          fill="#566170"
        />
      </g>
      {shock && (
        <path
          d="M95 73Q124 50 91 20Q88 7 71 6L80 12 70 11 86 24Q86 49 95 73Z"
          fill="#343f50"
        />
      )}
      {mood === "best" && (
        <path
          d="M92 53Q105 73 136 42L129 52 141 47Q122 82 96 78"
          fill="#303946"
        />
      )}
      {mood === "concerned" && (
        <path
          d="M23 96Q29 70 68 77L99 87 73 86Q80 94 62 91Q63 99 50 96Q35 107 23 96Z"
          fill="#303946"
        />
      )}
      {mood === "curious" && (
        <path
          d="M26 91Q22 79 44 62L57 40Q63 46 57 55Q78 49 78 58L62 61Q74 63 66 68L58 70Q38 105 26 91Z"
          fill="#303946"
        />
      )}
      {mood === "loss" && (
        <path
          d="M24 88Q29 60 96 52L85 61 99 57Q87 70 70 71L91 69Q83 81 63 82L77 83Q46 102 24 88Z"
          fill="#303946"
        />
      )}
      {reading && (
        <g>
          <path fill="#fff5dd" d="M28 57Q47 58 66 72Q82 57 104 57V83H28Z" />
          <path fill="#465160" d="M24 60L66 74 108 60 103 94 66 106 29 94Z" />
          <path d="M66 74V105M25 65L66 79 107 65" fill="none" />
          <path fill="#26c89a" d="M73 70L81 67 84 91 79 87 75 93Z" />
          {[0, 1].map((i) => (
            <path
              key={i}
              transform={i ? "translate(132 0) scale(-1 1)" : undefined}
              fill="#303946"
              d="M23 96Q14 73 49 76L36 81 53 80Q53 91 23 96Z"
            />
          ))}
        </g>
      )}
      <g fill="#e6edf5">
        <path d="M99 128C111 108 85 85 116 74L123 70 123 76 129 78 141 90 140 96 135 98 126 93Q115 96 112 86C111 104 137 106 131 128Z" />
        <path
          fill="#859ba6"
          stroke="none"
          d="M104 127C111 111 94 94 112 80 101 96 116 112 111 127M123 82Q128 81 129 86Q124 86 123 82"
        />
        <rect x="99" y="128" width="33" height="5" rx="2" />
        <path d="M101 133H130Q131 137 135 139V142H96V139Q100 137 101 133M96 142H135V147H96Z" />
      </g>
      {symbols[reaction] && (
        <text
          x={win || mood === "brilliant" ? 114 : 126}
          y="33"
          textAnchor="middle"
          fontSize="27"
          fontWeight="900"
          stroke="none"
          fill={
            shock || mood === "loss" ? "#ff847f" : tilt ? "#ffc06b" : "#26c89a"
          }
        >
          {symbols[reaction]}
        </text>
      )}
    </svg>
  );
}
