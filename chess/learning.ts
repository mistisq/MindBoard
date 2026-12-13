import { newLessons } from "./lessons";
import { newPuzzles } from "./puzzles";
import { grade } from "./analysis";
import { DEFAULT_POSITION } from "chess.js";
import { replay, type Game } from "./game";
const original = [
  {
    title: "Royal fork",
    start: "4k3/7q/8/8/4N3/8/8/6K1 w - - 0 1",
    line: ["Nf6+", "Kd8", "Nxh7"],
    steps: [
      "Check the king and attack the queen at once.",
      "The king has moved. Collect the other target.",
    ],
    why: "A checking fork buys time because Black must answer the check first.",
  },
  {
    title: "Absolute pin",
    start: "4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1",
    line: ["Bb5"],
    steps: ["Line up a bishop with the knight and king."],
    why: "The knight cannot leave c6 because that would expose its king.",
  },
  {
    title: "Rook skewer",
    start: "8/8/8/2k4q/8/8/8/R5K1 w - - 0 1",
    line: ["Ra5+", "Kb6", "Rxh5"],
    steps: [
      "Check along the rank occupied by the queen.",
      "Follow the open rank to take the queen.",
    ],
    why: "Checking the king forces it to uncover the queen.",
  },
  {
    title: "Discovered attack",
    start: "4q3/8/8/7k/4N3/8/8/4R1K1 w - - 0 1",
    line: ["Nf6+", "Kg5", "Rxe8"],
    steps: [
      "Move the knight to check the king and uncover the rook.",
      "Take the exposed queen.",
    ],
    why: "Moving the knight clears the e-file for the rook.",
  },
  {
    title: "Italian Game",
    start: DEFAULT_POSITION,
    line: ["e4", "e5", "Nf3", "Nc6", "Bc4"],
    steps: [
      "Occupy the center with your king’s pawn. Advance it two squares.",
      "Develop your kingside knight to attack e5.",
      "Develop your bishop toward the vulnerable f7 pawn.",
    ],
    why: "Both minor pieces are active and the path to kingside castling is clear.",
  },
  {
    title: "Queen’s Gambit",
    start: DEFAULT_POSITION,
    line: ["d4", "d5", "c4", "e6", "Nc3"],
    steps: [
      "Advance the queen’s pawn two squares.",
      "Offer the c-pawn to challenge Black’s central pawn.",
      "Develop the queenside knight toward d5.",
    ],
    why: "Pressure on d5 makes it harder for Black to hold the center.",
  },
  {
    title: "Pawn endgame",
    start: "8/2P5/2K5/8/8/8/7p/5k2 w - - 0 1",
    line: ["c8=Q", "Kg1", "Qg4+"],
    steps: [
      "Promote your passed pawn to the most powerful piece.",
      "Check along the g-file from the fourth rank to bring the queen closer.",
    ],
    why: "Checking from g4 gains time against the h-pawn’s promotion threat.",
  },
  {
    title: "Mate in 1 · Back rank",
    start: "6k1/5ppp/8/8/8/8/6PP/R5K1 w - - 0 1",
    line: ["Ra8#"],
    steps: ["Find a check the king cannot escape."],
    why: "The pawns block every escape from the back rank.",
  },
  {
    title: "Mate in 2 · Rook endgame",
    start: "7k/8/5K2/8/8/8/8/R7 w - - 0 1",
    line: ["Kf7", "Kh7", "Rh1#"],
    steps: [
      "Use the king to take away the g-file.",
      "Deliver mate along the edge.",
    ],
    why: "The king covers the escape squares while the rook checks.",
  },
  {
    title: "Mate in 3 · Rook endgame",
    start: "7k/8/8/4K3/8/8/8/R7 w - - 0 1",
    line: ["Kf6", "Kg8", "Rh1", "Kf8", "Rh8#"],
    steps: [
      "Approach the corner on the diagonal.",
      "Cut off the h-file.",
      "Finish on the eighth rank.",
    ],
    why: "Restricting the king before checking keeps it on the edge.",
  },
  {
    title: "Kingside castling",
    start:
      "r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4",
    line: ["O-O"],
    steps: ["Move your king two squares toward the h1 rook."],
    why: "The king shelters behind three pawns and the rook enters play on f1.",
  },
  {
    title: "En passant",
    start: "4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2",
    line: ["exd6"],
    steps: [
      "Black just played d7–d5. Capture as if the pawn had stopped on d6.",
    ],
    why: "En passant is available only on the very next move after the double advance.",
  },
  {
    title: "Knight promotion",
    start: "8/q1P1k3/8/8/8/7P/7K/8 w - - 0 1",
    line: ["c8=N+", "Kd7", "Nxa7"],
    steps: [
      "Promote with check and attack the queen on a7 at the same time.",
      "Complete the fork by taking the queen.",
    ],
    why: "Only a knight on c8 attacks both e7 and a7.",
  },
  {
    title: "Scotch Game",
    start: DEFAULT_POSITION,
    line: ["e4", "e5", "Nf3", "Nc6", "d4", "exd4", "Nxd4"],
    steps: [
      "Claim the center with e4.",
      "Develop your kingside knight to attack e5.",
      "Challenge e5 with a two-square push of your d-pawn.",
      "Recapture on d4 with your knight.",
    ],
    why: "Your knight occupies the center and both bishops have open diagonals.",
  },
  {
    title: "Kingside fianchetto",
    start: DEFAULT_POSITION,
    line: ["Nf3", "d5", "g3", "Nf6", "Bg2"],
    steps: [
      "Control e5 by developing the g1 knight toward the center.",
      "Make room for the bishop by moving the g-pawn one square.",
      "Place your bishop on the long diagonal from g2 to a8.",
    ],
    why: "Once the knight leaves f3, the bishop will put pressure on d5.",
  },
];
// Keep the original IDs stable for saved links and coach requests.
export const courses = [...original, ...newPuzzles, ...newLessons];
export const puzzleIds = [
  0,
  1,
  2,
  3,
  7,
  8,
  9,
  ...newPuzzles.map((_, i) => original.length + i),
];
export const lessonIds = [
  4,
  5,
  6,
  10,
  11,
  12,
  13,
  14,
  ...newLessons.map((_, i) => original.length + newPuzzles.length + i),
];
// Use the same ten-piece endgame cutoff as the positional explainer.
export const endgames = lessonIds.filter(
  (id) => courses[id].start.split(" ")[0].replace(/[^a-z]/gi, "").length <= 10,
);
export const openings = lessonIds.filter((id) => !endgames.includes(id));
export const orderedLessons = [...openings, ...endgames];

export type Course = (typeof courses)[number];
export function attempt(
  game: Game,
  id: number,
  san: string,
  { line } = courses[id],
) {
  const n = game.moves.length;
  if (line[n] !== san) return null;
  const next = { ...game, moves: [...game.moves, ...line.slice(n, n + 2)] };
  replay(next);
  return next;
}

// For motif exercises the specified pattern is the goal, even if another
// move evaluates similarly. Mate drills accept any proven finish in budget.
export async function verifyAttempt(
  game: Game,
  id: number,
  san: string,
  search: import("./analysis").Search,
  custom?: Course,
) {
  const course = custom ?? courses[id];
  const n = game.moves.length;
  const position = replay(game);
  const move = position.move(san, { strict: true });
  const mate = course.title.startsWith("Mate in");
  const scripted = attempt(game, id, san, course);
  const [before, after] = await search(
    [move.before, move.after],
    mate ? 10 : 6,
    3,
  );
  const reply = after[0];
  const result = grade(move, before, reply);
  let next = scripted;
  if (mate) {
    const remaining = (course.line.length - n - 1) / 2;
    if (position.isCheckmate()) next = { ...game, moves: [...game.moves, san] };
    else if (reply && reply.score <= -10000 + remaining) {
      next = { ...game, moves: [...game.moves, san, reply.san] };
      replay(next);
    } else next = null;
  }
  return { next, result };
}
