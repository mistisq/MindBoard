import type { Color } from "chess.js";

export const controls = [
  { name: "Unlimited", minutes: 0 },
  { name: "Bullet", minutes: 1 },
  { name: "Blitz", minutes: 5 },
  { name: "Rapid", minutes: 10 },
] as const;

export type Clock = Record<Color, number> & {
  turn: Color;
  turnBalance: number;
  since: number | null;
};

export function startClock(minutes: number, now: number): Clock | undefined {
  const ms = minutes * 60000;
  return ms
    ? { w: ms, b: ms, turn: "w", turnBalance: ms, since: now }
    : undefined;
}
export function remaining(clock: Clock, color: Color, now: number) {
  const elapsed =
    clock.since !== null && color === clock.turn
      ? Math.max(0, now - clock.since)
      : 0;
  return Math.max(0, clock[color] - elapsed);
}
export function settle(clock: Clock, now: number, move: boolean): Clock {
  const left = remaining(clock, clock.turn, now);
  const switchTurn = move && left > 0;
  return {
    ...clock,
    turnBalance: switchTurn
      ? clock[clock.turn === "w" ? "b" : "w"]
      : clock.turnBalance,
    [clock.turn]: left,
    turn: switchTurn ? (clock.turn === "w" ? "b" : "w") : clock.turn,
    since: switchTurn ? now : null,
  };
}
export function displayTime(ms: number) {
  const seconds = Math.ceil(ms / 1000);
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}
