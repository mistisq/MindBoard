import type { Move } from "chess.js";
import type { Grade } from "../chess/analysis";
import type { Task, analyze } from "../chess/coach";
import type { Game } from "../chess/game";
import type { Course, verifyAttempt } from "../chess/learning";

import type { Twin, TwinTurn } from "../chess/twin";
export type Inputs = {
  train: null;
  twin: TwinTurn & { moveTimeMs?: number };
  position: {
    fen: string;
    draw: boolean;
    depth: number;
    move?: Pick<Move, "before" | "san">;
  };
  practice: { game: Game; id: number; custom?: Course; san: string };
  analyze: { input: Task; custom?: Course; moveTimeMs?: number };
};
export type Outputs = {
  train: Twin;
  twin: { move: string };
  position: { score: number; last?: Grade };
  practice: Awaited<ReturnType<typeof verifyAttempt>>;
  analyze: {
    result: Awaited<ReturnType<typeof analyze>>;
    scores: { san: string; score: number }[][];
  };
};
export type Job = {
  [K in keyof Inputs]: { kind: K; data: Inputs[K] };
}[keyof Inputs];
