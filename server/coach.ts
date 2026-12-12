import { askPosition, type Provider } from "./openai";
import { analyze, type Task } from "../chess/coach";
import type { Search } from "../chess/analysis";

export type Config = Provider;
export function key(env: Config) {
  return env.CHESS_AI_API_KEY?.trim() || null;
}

export async function answer(input: Task, evaluate: Search, env: Config) {
  const { context, ...result } = await analyze(input, evaluate);
  if (!context?.question?.trim() || input.action !== "coach" || !key(env))
    return result;
  try {
    return { ...result, text: await askPosition(env, context) };
  } catch {
    return { ...result, notice: "Coach unavailable. Showing local analysis." };
  }
}
