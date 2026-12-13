import { Chess, SQUARES, type Square } from "chess.js";

export const modes = [
  "Find the square",
  "Name the square",
  "Square color",
  "Piece moves",
  "Blindfold-lite",
] as const;
export type Mode = (typeof modes)[number];
export const pieces = ["n", "b", "r", "q"] as const;
type Piece = (typeof pieces)[number];
export type Answer = Square | "Light" | "Dark" | "Yes" | "No";
export interface Question {
  board: Chess;
  square: Square;
  prompt: string;
  answers: Answer[];
  choices?: Answer[];
}

function pick<T>(items: readonly T[], random: () => number) {
  return items[Math.floor(random() * items.length)];
}

export function emptyBoard() {
  const board = new Chess();
  board.clear();
  return board;
}

function memoryQuestion(random: () => number): Question {
  const board = new Chess("7k/8/8/8/8/8/8/K7 w - - 0 1");
  // Avoid checking the king of the side that just moved.
  const square = pick(
    SQUARES.filter(
      (s) =>
        s !== "a1" &&
        s[0] !== "h" &&
        s[1] !== "8" &&
        s[0].charCodeAt(0) - 96 !== Number(s[1]),
    ),
    random,
  );
  board.put({ type: "q", color: "w" }, square);
  const vacant = () => SQUARES.filter((s) => !board.get(s));
  board.put(
    { type: "n", color: "w" },
    pick(
      vacant().filter((s) => s !== "f7" && s !== "g6"),
      random,
    ),
  );
  if (random() < 0.5)
    return {
      board,
      square,
      prompt: "Where was the white queen?",
      answers: [square],
    };
  const attacked = random() < 0.5;
  const target = pick(
    vacant().filter((s) => board.isAttacked(s, "w") === attacked),
    random,
  );
  return {
    board,
    square: target,
    prompt: "Did White attack {square}?",
    answers: [attacked ? "Yes" : "No"],
    choices: ["Yes", "No"],
  };
}

export function question(
  mode: Mode,
  piece: Piece,
  random = Math.random,
): Question {
  if (mode === "Blindfold-lite") return memoryQuestion(random);
  const board = emptyBoard();
  const square = pick(SQUARES, random);
  switch (mode) {
    case "Find the square":
      return { board, square, prompt: "Tap {square}", answers: [square] };
    case "Name the square": {
      const choices = [square];
      while (choices.length < 4) {
        const other = pick(
          SQUARES.filter((s) => !choices.includes(s)),
          random,
        );
        choices.splice(Math.floor(random() * (choices.length + 1)), 0, other);
      }
      return { board, square, prompt: mode, answers: [square], choices };
    }
    case "Square color":
      return {
        board,
        square,
        prompt: "What color is {square}?",
        answers: [board.squareColor(square) === "light" ? "Light" : "Dark"],
        choices: ["Light", "Dark"],
      };
    case "Piece moves":
      board.put({ type: piece, color: "w" }, square);
      return {
        board,
        square,
        prompt: "Mark every legal destination.",
        answers: board.moves({ square, verbose: true }).map((move) => move.to),
      };
  }
}

export interface Score {
  correct: number;
  attempts: number;
}
export function scoreAnswer(
  score: Score,
  expected: Answer[],
  selected: Answer[],
) {
  const correct =
    selected.length === expected.length &&
    expected.every((s) => selected.includes(s));
  return {
    correct: score.correct + Number(correct),
    attempts: score.attempts + 1,
  };
}
export function accuracy({ correct, attempts }: Score) {
  return attempts ? Math.round((100 * correct) / attempts) : 0;
}
