import { describe, it, expect, vi, afterEach } from "vitest";
import { Chess } from "chess.js";
import { initial, replay, parseGame } from "../chess/game";
import { attempt, courses } from "../chess/learning";
import { classify, tactics, evaluate, review } from "../server/engine";
import { app } from "../server/api";
import { once } from "node:events";
const generateContent = vi.hoisted(() => vi.fn());
vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = { generateContent };
  },
}));
afterEach(() => {
  vi.unstubAllEnvs();
  generateContent.mockReset();
});
describe("position integrity", () => {
  it("rejects illegal moves, broken input and moves after mate", () => {
    expect(() => replay({ ...initial, moves: ["e5"] })).toThrow();
    expect(() => parseGame("bad PGN")).toThrow();
    expect(() =>
      replay({ ...initial, moves: ["f3", "e5", "g4", "Qh4#", "a3"] }),
    ).toThrow();
  });
  it("round trips a custom starting position and promotion", () => {
    const c = courses.at(-1)!;
    const b = replay({ start: c.start, moves: c.line });
    expect(replay(parseGame(b.pgn())).fen()).toEqual(b.fen());
    expect(parseGame(b.fen()).start).toEqual(b.fen());
  });
  it("preserves draws by repetition", () => {
    expect(
      replay({
        ...initial,
        moves: Array(2).fill(["Nf3", "Nf6", "Ng1", "Ng8"]).flat(),
      }).isThreefoldRepetition(),
    ).toBe(true);
  });
});
it("rejects incorrect attempts and completes each course with its scripted replies", () => {
  courses.forEach((c, i) => {
    let game = { start: c.start, moves: [] as string[] };
    expect(attempt(game, i, "bad")).toBeNull();
    for (let j = 0; j < c.line.length; j += 2)
      game = attempt(game, i, c.line[j])!;
    expect(game.moves).toEqual(c.line);
  });
});
it("identifies the featured motifs", () => {
  ["fork", "pin", "skewer", "discovered attack"].forEach((name, i) => {
    const c = courses[i];
    expect(tactics(new Chess(c.start).move(c.line[0]))).toContain(name);
  });
});
it("returns repeatable legal choices", async () => {
  const [a, b] = await evaluate([initial.start, initial.start]);
  expect(a).toEqual(b);
  expect(new Chess().moves()).toContain(a[0].san);
});
it("grades losses and detects a missed mate threat", async () => {
  expect([49, 50, 100, 200].map(classify)).toEqual([
    "Good",
    "Inaccuracy",
    "Mistake",
    "Blunder",
  ]);
  const report = await review(replay(parseGame("1. f3 e5 2. g4 Qh4# 0-1")));
  expect(report[2].label).toBe("Blunder");
  expect(report[3].label).toBe("Good");
});
it("grounds all Gemini tasks in replayed data, and returns safe fallback on failure", async () => {
  vi.stubEnv("GEMINI_API_KEY", "fake-key");
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string") throw Error();
  try {
    const game = { ...initial, moves: ["e4"] };
    const call = (action: string) =>
      fetch("http://127.0.0.1:" + address.port + "/api/chess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ game, action, stage: 1 }),
      }).then((r) => r.json());
    generateContent.mockResolvedValue({ text: "Verified." });
    for (const action of ["coach", "hint", "review"]) {
      expect((await call(action)).text).toEqual("Verified.");
      const data = JSON.parse(generateContent.mock.lastCall![0].contents);
      expect(data.fen).toBe(replay(game).fen());
      expect(data.history).toEqual(["e4"]);
      expect(data.legal).toContain("e5");
      expect(action === "review" ? data.turning : data.options).toHaveLength(
        action === "review" ? 1 : 2,
      );
    }
    generateContent.mockRejectedValue(Error("fake-key"));
    expect((await call("coach")).notice).toContain("unavailable");
  } finally {
    server.close();
  }
}, 15000);
it("blocks analysis-only null moves and phantom castling before search", () => {
  expect(() => replay({ ...initial, moves: ["--"] })).toThrow();
  expect(() => parseGame("4k3/8/8/8/8/8/8/4K3 w K - 0 1")).toThrow();
  expect(replay(parseGame(new Chess().pgn())).fen()).toBe(initial.start);
});
