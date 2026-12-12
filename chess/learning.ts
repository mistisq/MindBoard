import { DEFAULT_POSITION } from "chess.js";
import { replay, type Game } from "./game";
export const courses = [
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
];
export function attempt(game: Game, id: number, san: string) {
  const { line } = courses[id];
  const n = game.moves.length;
  if (line[n] !== san) return null;
  const next = { ...game, moves: [...game.moves, ...line.slice(n, n + 2)] };
  replay(next);
  return next;
}
