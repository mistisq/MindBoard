const pieces = new Map([
  [400, "pawn"],
  [900, "knight"],
  [1400, "bishop"],
  [1900, "rook"],
  [2400, "queen"],
]);
export function BotIcon({ elo }: { elo?: number }) {
  const piece = pieces.get(elo ?? 0);
  if (!piece) return <img src="/bot.svg" alt="" />;
  const ivory = "#ddf3e2";
  return (
    <svg
      aria-hidden="true"
      className="botIcon"
      data-piece={piece}
      viewBox="0 0 100 100"
    >
      <rect width="100" height="100" rx="15" fill="#272e2c" />
      <g fill="none" stroke="#4ca371" strokeWidth="5">
        {piece === "bishop" && <path d="M0 67L100 27M0 77L100 37" />}
        {(piece === "rook" || piece === "queen") && (
          <path
            d={
              "M16 40H84M16 48H84M16 56H84" +
              (piece === "queen" ? "M16 64H84" : "")
            }
          />
        )}
      </g>
      <g
        fill="#76bb8d"
        stroke="#0c1b13"
        strokeWidth="2.3"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path fill={ivory} d="M30 80Q26 82 29 88Q50 94 71 88Q74 82 70 80Z" />
        <path d="M37 68C36 74 26 74 30 82Q50 88 70 82C74 74 64 74 63 68Z" />
        {piece !== "knight" && (
          <path
            fill={piece === "pawn" ? ivory : "#76bb8d"}
            d="M42 34Q45 55 37 68H63Q55 55 58 34Z"
          />
        )}
        {piece === "pawn" && (
          <>
            <path d="M44 34Q30 41 50 41T56 34Z" />
            <circle cx="50" cy="25" r="11" />
            <path
              fill={ivory}
              d="M74 21l2 4 5 1-4 3 1 5-4-3-5 3 1-5-4-3 5-1Z"
            />
          </>
        )}
        {piece === "knight" && (
          <>
            <path
              fill={ivory}
              d="M39 66Q27 66 30 62C38 49 17 19 50 13L65 15Q64 20 60 21Z"
            />
            <path d="M37 68C43 54 25 35 45 20Q45 13 51 9L53 18Q62 18 65 26L76 37Q78 49 66 46L56 41C57 50 71 53 64 68Z" />
            <path fill={ivory} d="M67 46Q63 40 73 34L76 37Q79 48 67 46Z" />
            <path
              fill="none"
              d="M44 31Q43 43 56 41M71 40l1 1M46 54l6 4 6-4v5l-6 4-6-4Z"
            />
            <circle cx="57" cy="26" r="1.4" />
          </>
        )}
        {piece === "bishop" && (
          <>
            <path d="M44 40Q33 29 50 13L55 19L50 27Q50 31 53 29L58 22Q65 32 56 40Z" />
            <circle cx="50" cy="12" r="3.5" />
          </>
        )}
        {piece === "rook" && (
          <path d="M40 39L36 32L35 16H42V22H47V16H53V22H58V16H65L64 32L60 39ZM36 32Q50 34 64 32" />
        )}
        {piece === "queen" && (
          <>
            <circle cx="50" cy="12" r="3" />
            <circle cx="50" cy="25" r="10" />
            <path d="M42 40L37 18L45 23L50 17L55 23L63 18L58 40ZM41 32Q50 34 59 32" />
          </>
        )}
        {piece !== "pawn" && piece !== "knight" && (
          <path
            fill={ivory}
            d="M40 38Q50 40 60 38Q66 42 60 43Q50 45 40 43Q34 42 40 38Z"
          />
        )}
        <path
          fill={ivory}
          d="M37 66Q50 69 63 66Q68 67 64 71Q50 74 36 71Q32 67 37 66Z"
        />
      </g>
    </svg>
  );
}
