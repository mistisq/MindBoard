import { describe, it, expect, vi, afterEach } from "vitest";
import { Chess } from "chess.js";
import {
  openMatch,
  advanceMatch,
  initial,
  replay,
  replayWithHistory,
  parseGame,
} from "../chess/game";
import {
  attempt,
  courses,
  lessonIds,
  openings,
  endgames,
  puzzleIds,
  verifyAttempt,
} from "../chess/learning";
import { classify, tactics, evaluate, review } from "../server/engine";
import { app } from "../server/api";
import { once } from "node:events";
afterEach(() => {
  vi.unstubAllEnvs();
});
describe("position integrity", () => {
  it("keeps the validated animation history in sync through castling", () => {
    const { board, history } = replayWithHistory({
      ...initial,
      moves: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "O-O"],
    });
    expect(history.map((move) => move.san)).toEqual(board.history());
    expect(history.at(-1)?.isKingsideCastle()).toBe(true);
    expect(history.at(-1)?.after).toBe(board.fen());
  });
  it("rejects illegal moves, broken input and moves after mate", () => {
    expect(() => replay({ ...initial, moves: ["e5"] })).toThrow();
    expect(() => parseGame("bad PGN")).toThrow();
    expect(() =>
      replay({ ...initial, moves: ["f3", "e5", "g4", "Qh4#", "a3"] }),
    ).toThrow();
  });
  it("round trips a custom starting position and promotion", () => {
    const c = courses[6];
    const b = replay({ start: c.start, moves: c.line });
    expect(replay(parseGame(b.pgn())).fen()).toEqual(b.fen());
    expect(parseGame(b.fen()).start).toEqual(b.fen());
  });
  it("advances live matches without replaying irreversible history", () => {
    const first = openMatch({ ...initial, moves: ["e4", "a6", "e5", "d5"] });
    const next = advanceMatch(first, "exd6");
    expect(next.board.history()).toEqual(["exd6"]);
    expect(next.history.at(-1)?.isEnPassant()).toBe(true);
    expect(next.history.map((move) => move.san)).toEqual(next.game.moves);
    expect(next.board.fen()).toBe(replay(next.game).fen());
    expect(first.board.history()).toEqual(first.game.moves);
    expect(() => advanceMatch(first, "--")).toThrow();
    expect(() => advanceMatch(first, "e5")).toThrow();
    expect(() => advanceMatch(first, "exd6+")).toThrow();
  });
  it("keeps repetition from the exact position after a pawn move", () => {
    let match = openMatch(initial);
    for (const san of [
      "e4",
      "e5",
      "Nf3",
      "Nf6",
      "Ng1",
      "Ng8",
      "Nf3",
      "Nf6",
      "Ng1",
      "Ng8",
    ])
      match = advanceMatch(match, san);
    expect(match.board.isThreefoldRepetition()).toBe(true);
    expect(() => advanceMatch(match, "d4")).toThrow();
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
    expect(c.steps).toHaveLength(Math.ceil(c.line.length / 2));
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
  expect([49, 50, 100, 200].map((x) => classify(x))).toEqual([
    "Good",
    "Inaccuracy",
    "Mistake",
    "Mistake",
  ]);
  const report = await review(replay(parseGame("1. f3 e5 2. g4 Qh4# 0-1")));
  expect(report[2].label).toBe("Blunder");
  expect(["Great", "Best"]).toContain(report[3].label);
});
it("serves local coaching, hints and review without a key", async () => {
  vi.stubEnv("CHESS_AI_API_KEY", "");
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
    const status = await fetch(
      "http://127.0.0.1:" + address.port + "/api/status",
    );
    expect(await status.json()).toEqual({ configured: false });
    for (const action of ["coach", "hint", "review"]) {
      const result = await call(action);
      expect(result.text).toBeTruthy();
      expect(result.notice).toBeUndefined();
      if (action === "review") expect(result.report[0].san).toBe("e4");
      if (action === "coach") expect(result.candidates).toHaveLength(3);
    }
  } finally {
    server.close();
  }
}, 15000);
it("blocks analysis-only null moves and phantom castling before search", () => {
  expect(() => replay({ ...initial, moves: ["--"] })).toThrow();
  expect(() => parseGame("4k3/8/8/8/8/8/8/4K3 w K - 0 1")).toThrow();
  expect(replay(parseGame(new Chess().pgn())).fen()).toBe(initial.start);
});

import { grade, accuracy, type Candidate, type Grade } from "../chess/analysis";
import { answer, key } from "../server/coach";

function candidate(san: string, score: number): Candidate {
  return { san, score, idea: "", motifs: [], pv: [san] };
}
it("measures swing from the mover's side and rewards a unique sacrifice", () => {
  const b = new Chess();
  const m = b.move("e4");
  const best = candidate("e4", 40);
  expect(grade(m, [best, candidate("d4", 20)]).label).toBe("Best");
  expect(grade(m, [best, candidate("d4", -180)]).label).toBe("Great");
  const black = b.move("f6");
  const error = grade(black, [candidate("e5", 0)], candidate("d4", 230));
  expect(error.loss).toBe(230);
  expect(error.swing).toBeGreaterThan(15);
  expect(accuracy([error], "b")).not.toBe("100%");
  expect(accuracy([error], "w")).toBe("–");
  const sacrifice = new Chess("6k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1").move(
    "Qd8+",
  );
  expect(tactics(sacrifice)).toContain("back-rank check");
  const offer = new Chess("6k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1").move("Qd6");
  expect(tactics(offer)).toContain("undefended d6");
  const offered = new Chess("6k1/4pppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1").move(
    "Qd6",
  );
  expect(tactics(offered)).toContain("hanging d6");
  expect(
    grade(offered, [candidate("Qd6", 250), candidate("Qd5", 0)]).label,
  ).toBe("Brilliant");
});
it("detects missed forced mates, captures and center control", () => {
  const move = new Chess().move("e4");
  expect(tactics(move)).toContain("center control");
  const b = new Chess("6k1/5ppp/8/8/8/8/6PP/R5K1 w - - 0 1");
  expect(
    grade(b.move("Ra2"), [candidate("Ra8#", 9999)], candidate("h6", 0)).motifs,
  ).toContain("missed forced mate");
  const missed = new Chess("4k3/8/8/8/8/4q3/8/4R1K1 w - - 0 1").move("Kh1");
  expect(
    grade(missed, [candidate("Rxe3+", 400)], candidate("Qxe1+", 500)).motifs,
  ).toContain("missed capture Rxe3+");
});
it("verifies a mate in three against real engine replies", async () => {
  let g: typeof initial = { start: courses[9].start, moves: [] };
  for (const san of ["Kf6", "Rh1", "Rh8#"]) {
    const result = await verifyAttempt(g, 9, san, evaluate);
    expect(result.next).toBeTruthy();
    g = result.next!;
  }
  expect(replay(g).isCheckmate()).toBe(true);
}, 15000);
it("keeps chat optional and contains provider failures", async () => {
  const env = {
    CHESS_AI_BASE_URL: "https://example.test/v1/",
    CHESS_AI_API_KEY: "fake-secret",
    CHESS_AI_MODEL: "test",
  };
  const call = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({
        choices: [{ message: { content: "Control the center." } }],
      }),
    )
    .mockRejectedValueOnce(Error("fake-secret"));
  vi.stubGlobal("fetch", call);
  try {
    const task = { action: "coach", game: initial, question: "Why e4?" };
    const search = async () => [[candidate("e4", 20)]];
    expect(key({})).toBeNull();
    await answer(task, search, {});
    await answer({ ...task, action: "hint" }, search, env);
    expect(call).not.toHaveBeenCalled();
    expect((await answer(task, search, env)).text).toBe("Control the center.");
    const [url, options] = call.mock.calls[0];
    expect(url).toBe("https://example.test/v1/chat/completions");
    expect(options.headers.Authorization).toBe("Bearer fake-secret");
    expect(JSON.parse(options.body).model).toBe("test");
    const fallback = await answer(task, search, env);
    expect(fallback.text).toContain("e4");
    expect(JSON.stringify(fallback)).not.toContain("fake-secret");
  } finally {
    vi.unstubAllGlobals();
  }
});

it("lists every lesson and puzzle once with a distinct title", () => {
  expect(puzzleIds).toHaveLength(42);
  expect(lessonIds).toHaveLength(43);
  expect([...puzzleIds, ...lessonIds].sort((a, b) => a - b)).toEqual(
    courses.map((_, i) => i),
  );
  expect(new Set(courses.map((c) => c.title)).size).toBe(courses.length);
  for (const c of courses)
    if (c.title.startsWith("Mate in"))
      expect(replay({ start: c.start, moves: c.line }).isCheckmate()).toBe(
        true,
      );
});
it.each([...lessonIds, ...puzzleIds.slice(7)])(
  "verifies every step of exercise %i with Stockfish",
  async (id) => {
    const course = courses[id];
    let game: typeof initial = { start: course.start, moves: [] };
    for (let i = 0; i < course.line.length; i += 2) {
      const { next } = await verifyAttempt(game, id, course.line[i], evaluate);
      expect(next?.moves).toEqual(course.line.slice(0, i + 2));
      if (!next) throw Error(course.title);
      game = next;
    }
  },
  15000,
);

import { displayTime, remaining, settle, startClock } from "../chess/clock";
import { analyze } from "../chess/coach";

describe("match clocks", () => {
  it("charges only the moving side and rejects moves at the deadline", () => {
    expect(startClock(0, 0)).toBeUndefined();
    const white = startClock(1, 100)!;
    const black = settle(white, 2100, true);
    expect(remaining(black, "w", 4100)).toBe(58000);
    expect(remaining(black, "b", 4100)).toBe(58000);
    expect(settle(black, 62100, true)).toMatchObject({
      turn: "b",
      b: 0,
      since: null,
    });
    expect(displayTime(1)).toBe("0:01");
    expect(displayTime(600000)).toBe("10:00");
  });
  it("keeps the paused balance", () => {
    const paused = settle(startClock(5, 0)!, 1300, false);
    expect(remaining(paused, "w", 600000)).toBe(298700);
  });
});
describe("computer decisions", () => {
  it("finishes a forced mate even on beginner", async () => {
    const game = { ...initial, moves: ["f3", "e5", "g4"] };
    expect(await analyze({ action: "play", level: 0, game }, vi.fn())).toEqual({
      move: "Qh4#",
    });
  });
  it("avoids an inferior forcing move and limits Master to 2400", async () => {
    const candidate = { idea: "", motifs: [], pv: [] };
    const search = vi.fn(async () => [
      [
        { ...candidate, san: "e4", score: 30 },
        { ...candidate, san: "d4", score: 10 },
      ],
    ]);
    await analyze({ action: "play", level: 4, game: initial }, search);
    expect(search).toHaveBeenCalledWith([initial.start], 14, 1, 2400);
    const game = { ...initial, moves: ["e4", "d5"] };
    search.mockResolvedValue([
      [
        { ...candidate, san: "Nc3", score: 50 },
        { ...candidate, san: "exd5", score: -150 },
      ],
    ]);
    expect(await analyze({ action: "play", level: 1, game }, search)).toEqual({
      move: "Nc3",
    });
  });
});

import { interfaceText, languages } from "../src/locales";
import { directTranslation, isLanguage, translate } from "../src/language";
import { englishKeys, missingKeys } from "../scripts/localeCoverage";

it("keeps Russian and English key sets identical without fallback", () => {
  expect(new Set(Object.keys(interfaceText.ru))).toEqual(englishKeys);
  expect(missingKeys("ru")).toEqual([]);
  for (const [key, value] of Object.entries(interfaceText.ru)) {
    expect(translate("ru", key), key).toBe(value);
  }
});

it.each(Object.keys(languages))(
  "covers all messages and preserves board references in %s",
  (code) => {
    if (!isLanguage(code)) throw Error(code);
    expect(missingKeys(code)).toEqual([]);
    const references = (text: string) =>
      text.match(/\{square\}|[a-h][1-8]/g)?.sort() ?? [];
    for (const key of englishKeys) {
      const value = directTranslation(code, key);
      expect(references(value ?? ""), key).toEqual(references(key));
    }
  },
);

it("keeps new interface translations aligned and falls back for missing text", () => {
  expect(Object.keys(languages)).toHaveLength(25);
  expect(isLanguage("constructor")).toBe(false);
  for (const [code, pack] of Object.entries(interfaceText)) {
    if (code !== "ru")
      expect(Object.keys(pack)).toEqual(Object.keys(interfaceText.it));
    expect(Object.values(pack).every(Boolean)).toBe(true);
    if (!isLanguage(code)) throw Error(code);
    expect(translate(code, "Play")).toBe(pack.Play);
    expect(translate(code, "white")).toBe(pack.White);
    expect(translate(code, "Unknown message")).toBe("Unknown message");
  }
});

import { createEvaluations } from "../src/evaluations";
import { pose, reaction, inBook, mateReaction } from "../src/reaction";
it("reuses previous positions at the same depth and retries failed searches", async () => {
  const run = createEvaluations();
  const search = vi.fn(async (fens: string[]) =>
    fens.map((san) => [{ san, score: 0, pv: [san], motifs: [], idea: "" }]),
  );
  await run(["A"], 8, search);
  const result = await run(["B", "A"], 8, search);
  expect(search).toHaveBeenLastCalledWith(["B"], 8, 3);
  expect(result.map((row) => row[0].san)).toEqual(["B", "A"]);
  await run(["A", "B"], 8, search);
  expect(search).toHaveBeenCalledTimes(2);
  await run(["A"], 10, search);
  expect(search).toHaveBeenLastCalledWith(["A"], 10, 3);
  search.mockRejectedValueOnce(Error("cancelled"));
  await expect(run(["C"], 8, search)).rejects.toThrow("cancelled");
  await run(["C"], 8, search);
  expect(search).toHaveBeenCalledTimes(5);
});
it("matches coach expressions to grades", () => {
  expect(reaction()).toBe("calm");
  expect(reaction("Blunder")).toBe("shocked");
  expect(reaction("Mistake")).toBe("concerned");
  expect(reaction("Best")).toBe("best");
  expect(reaction("Brilliant")).toBe("brilliant");
});

import { arrowPaths, point } from "../src/arrows";
describe("board annotations", () => {
  it("takes the long leg first in every knight direction and orientation", () => {
    for (const flip of [true, false]) {
      for (const to of ["b3", "b5", "c2", "c6", "e2", "e6", "f3", "f5"]) {
        const [path] = arrowPaths("d4", to, flip, "n");
        const [x, y] = point("d4", flip),
          [a, b] = point(to, flip);
        const angle =
          (Number(path.transform.match(/rotate\(([^)]+)\)/)?.[1]) * Math.PI) /
          180;
        const bend = Number(path.d.match(/L\.975 (-?2) /)?.[1]);
        expect(x + Math.cos(angle) - bend * Math.sin(angle)).toBeCloseTo(a);
        expect(y + Math.sin(angle) + bend * Math.cos(angle)).toBeCloseTo(b);
      }
    }
  });
  it("separates both castling paths and falls back to a straight shaft", () => {
    expect(arrowPaths("e8", "c8", true, "k")[1].transform).toContain(
      "translate(7.5",
    );
    expect(arrowPaths("e1", "g1", false, "k")).toHaveLength(2);
    expect(arrowPaths("e1", "f1", false, "k")).toHaveLength(1);
    expect(arrowPaths("a1", "b3", false)[0].d).not.toContain("V");
    expect(arrowPaths("b2", "e5", false, "b")[0].transform).toContain(
      "rotate(-45)",
    );
    expect(arrowPaths("a1", "a1", false)).toEqual([]);
  });
});
it("distinguishes risk from a forced back-rank loss", () => {
  expect([6, 12, 25].map((swing) => classify(0, swing))).toEqual([
    "Inaccuracy",
    "Mistake",
    "Blunder",
  ]);
  const b = new Chess("6k1/1p3ppp/8/8/8/8/6PP/R5K1 b - - 0 1");
  const m = b.move("b6");
  const reply = b.move("Ra8#");
  const g = grade(m, [candidate("h6", 0)], {
    ...candidate(reply.san, 9999),
    motifs: tactics(reply),
  });
  expect(g.motifs).toContain("back-rank threat");
  expect(g.label).toBe("Blunder");
  expect(pose(reaction("Inaccuracy"))).toBe("concerned");
});

import { causeOf, withInsights } from "../chess/insights";
import { summarize } from "../src/profile";
import type { SavedGame } from "../src/archive";

describe("experimental insights", () => {
  const candidate = (san: string, motifs: string[] = []) => ({
    san,
    score: 300,
    idea: "",
    pv: [san],
    motifs,
  });
  const row: Grade = grade(
    new Chess().move("e4"),
    [candidate("d4")],
    candidate("e5"),
  );
  it("requires a mistake or blunder and prioritizes a confirmed loss over geometry", () => {
    expect(causeOf({ ...row, label: "Inaccuracy" })).toBeUndefined();
    expect(causeOf(row)).toBe("Other");
    const hanging = {
      ...row,
      motifs: ["hanging e4"],
      best: candidate("Nf6+", ["fork"]),
    };
    expect(causeOf(hanging)).toBe("Fork");
    expect(causeOf({ ...hanging, reply: candidate("Nxe4+") })).toBe(
      "Hung piece",
    );
    expect(causeOf({ ...hanging, reply: candidate("Qh4#") })).toBe(
      "Ignored reply",
    );
    expect(causeOf({ ...row, reply: candidate("Bb4", ["pin"]) })).toBe("Pin");
    expect(
      causeOf({ ...row, label: "Mistake", best: candidate("Bxf7+") }),
    ).toBe("Missed check");
    expect(causeOf({ ...row, best: candidate("Bxf7") })).toBe("Missed capture");
  });
  it("counts active time across pauses and uses strict speed cutoffs", () => {
    const paused = settle(startClock(5, 0)!, 400, false);
    const next = settle({ ...paused, since: 10000 }, 10599, true);
    const elapsed = paused.turnBalance - next.w;
    expect(elapsed).toBe(999);
    expect(next.turnBalance).toBe(300000);
    for (const [minutes, ms, fast] of [
      [5, elapsed, true],
      [5, 1000, false],
      [1, 500, false],
      [10, 1999, true],
      [0, null, false],
    ] as const) {
      expect(withInsights([row], { 1: ms }, minutes)[0].playedTooFast).toBe(
        fast,
      );
    }
    expect(withInsights([row], {}, 1)[0].playedTooFast).toBe(false);
  });
  it("counts only submitted moves, separates speed and respects local calendar boundaries", () => {
    const now = new Date(2026, 11, 13, 12);
    const record: SavedGame = {
      date: +new Date(2026, 11, 7),
      level: 0,
      minutes: 5,
      color: "w",
      pgn: "",
      result: "*",
      depth: 6,
      id: 1,
      learnerMoves: { 1: 200 },
      grades: withInsights(
        [row, { ...row, color: "b", ply: 2 }, { ...row, ply: 3 }],
        { 1: 200 },
        5,
      ),
    };
    const games = [
      record,
      { ...record, learnerMoves: undefined },
      { ...record, grades: [] },
      { ...record, date: record.date - 1 },
      { ...record, date: +new Date(2026, 10, 30) },
    ];
    const planned: SavedGame = {
      ...record,
      minutes: 0,
      learnerMoves: undefined,
      intents: { 1: "Development", 2: "Development", 3: "Trade" },
    };
    expect(
      summarize(
        [
          planned,
          { ...planned, minutes: 1 },
          { ...planned, date: record.date - 1 },
          record,
        ],
        "This week",
        now,
      ),
    ).toMatchObject({ explained: 2, matched: 1 });
    const week = summarize(games, "This week", now);
    expect(week).toMatchObject({
      games: 1,
      pending: 1,
      blunders: 1,
      mistakes: 0,
    });
    expect(week.rows.map(([key, g]) => [key, g.count])).toEqual([
      ["Other", 1],
      ["Played too fast", 1],
    ]);
    expect(summarize(games, "This month", now).blunders).toBe(2);
  });
});

import { moveIdeas } from "../chess/intent";

describe("move plans", () => {
  it("allows multiple plans and respects lost castling rights", () => {
    const board = new Chess();
    expect(moveIdeas(board.move("Nf3"))).toEqual([
      "Development",
      "Prepare castling",
    ]);
    expect(moveIdeas(board.move("Nf6"))).toEqual([
      "Development",
      "Prepare castling",
    ]);
    const noRights = new Chess(new Chess().fen().replace("KQkq", "-"));
    expect(moveIdeas(noRights.move("Nf3"))).toEqual(["Development"]);
    expect(moveIdeas(new Chess().move("a3"))).toEqual(["Other"]);
  });
  it("distinguishes a Stockfish recapture from a free capture", () => {
    const board = new Chess();
    board.move("e4");
    board.move("d5");
    const capture = board.move("exd5");
    expect(moveIdeas(capture, candidate("Qxd5", 0))).toContain("Trade");
    expect(moveIdeas(capture, candidate("Nf6", 0))).not.toContain("Trade");
  });
  it("recognizes an escape and a threat against the queen", () => {
    const board = new Chess();
    for (const san of ["e4", "d5", "exd5", "Qxd5"]) board.move(san);
    expect(moveIdeas(board.move("Nc3"))).toContain("Threat");
    expect(moveIdeas(board.move("Qa5"))).toContain("Defense");
  });
});

import { positionKey, trainTwin, twinMove } from "../chess/twin";

describe("history twin", () => {
  const record = {
    color: "w" as const,
    pgn: "1. e4 e5 1/2-1/2",
    result: "1/2-1/2",
    level: 2,
    grades: [],
  };
  it("counts learner moves only and samples their frequencies without searching", async () => {
    const twin = trainTwin([
      record,
      record,
      { ...record, pgn: "1. d4 d5 1/2-1/2" },
      { ...record, submittedPlies: [] },
      { ...record, pgn: "broken" },
      { ...record, result: "*" },
    ]);
    expect(twin.games).toBe(3);
    expect(twin.elo).toBe(1400);
    expect(twin.table.size).toBe(1);
    const fen = initial.start.replace("0 1", "4 3");
    const row = twin.table.get(positionKey(fen));
    expect(row?.get("e4")).toBe(2);
    expect(positionKey(fen.replace("KQkq", "-"))).not.toBe(positionKey(fen));
    const search = vi.fn();
    const turn = { fen, row, elo: twin.elo };
    expect(await twinMove(turn, search, () => 0.32)).toBe("d4");
    expect(await twinMove(turn, search, () => 0.34)).toBe("e4");
    expect(search).not.toHaveBeenCalled();
  });
  it("uses only marked black plies and estimates performance from the player's side", () => {
    const twin = trainTwin([
      {
        ...record,
        color: "b",
        learnerMoves: { 2: null },
        result: "0-1",
        pgn: "1. e4 e5 2. Nf3 Nc6 0-1",
      },
    ]);
    expect(twin.elo).toBeGreaterThan(1400);
    expect([...twin.table.values()]).toEqual([new Map([["e5", 1]])]);
  });
  it("recreates the leading cause only on matching lines at the observed rate", async () => {
    const board = new Chess();
    board.move("e4");
    board.move("d5");
    const fen = board.fen();
    const best = {
      san: "exd5",
      score: 100,
      motifs: [],
      pv: ["exd5"],
      idea: "",
    };
    const other = { ...best, san: "h3", score: -100, pv: ["h3", "e6"] };
    const missed = grade(board.move("h3"), [best], { ...best, san: "e6" }, 3);
    const correct = grade(new Chess(fen).move("exd5"), [best], undefined, 3);
    const records = [missed, correct].map((g) => ({
      ...record,
      pgn: "1. e4 d5 2. " + g.san + " 1/2-1/2",
      submittedPlies: [3],
      grades: [g, g, g],
    }));
    const { weakness, elo } = trainTwin(records);
    expect(weakness).toEqual({ cause: "Missed capture", probability: 0.5 });
    const search = vi.fn(async () => ({
      selected: best,
      options: [best, other],
    }));
    expect(await twinMove({ fen, weakness, elo }, search, () => 0.49)).toBe(
      "h3",
    );
    expect(search).toHaveBeenCalledWith(8, 8, 1400);
    expect(await twinMove({ fen, weakness, elo }, search, () => 0.5)).toBe(
      "exd5",
    );
    expect(
      await twinMove(
        { fen, weakness: { cause: "Pin", probability: 1 }, elo },
        search,
      ),
    ).toBe("exd5");
  });
});

import { lessonTasks } from "../chess/lessonTasks";

it("keeps Adventure and Mastery lessons and supplementary tasks separate", () => {
  expect([...openings, ...endgames].sort((a, b) => a - b)).toEqual(lessonIds);
  const adventure = new Set(
    openings.flatMap(lessonTasks).map((task) => task.key),
  );
  expect(
    endgames.flatMap(lessonTasks).filter((task) => adventure.has(task.key)),
  ).toEqual([]);
});
import { solve, readProgress } from "../src/lessonProgress";

it("uses distinct original positions and only the documented gaps", () => {
  const gaps: number[] = [];
  for (const id of lessonIds) {
    const tasks = lessonTasks(id);
    if (tasks.length < 5) gaps.push(id);
    expect(tasks.length).toBeLessThanOrEqual(5);
    const positions = tasks.map(({ source, step }) => {
      const { start, line } = courses[source];
      const board = replay({ start, moves: line.slice(0, step * 2) });
      expect(board.moves()).toContain(line[step * 2]);
      return board.fen().split(" ").slice(0, 4).join(" ");
    });
    expect(new Set(positions).size, courses[id].title).toBe(tasks.length);
  }
  expect(gaps).toEqual([11, 14, 74, 81]);
});

it("counts a task once and ignores stale or malformed progress", () => {
  const first = solve({}, 4, "4.0");
  expect(solve({ 4: first }, 4, "4.0")).toBe(first);
  vi.stubGlobal("localStorage", {
    getItem: (key: string) =>
      key.endsWith(".4")
        ? JSON.stringify({ ...first, solved: ["4.0", "4.0", "unknown"] })
        : "{",
  });
  try {
    expect(readProgress()).toEqual({ 4: first });
  } finally {
    vi.unstubAllGlobals();
  }
});

import {
  initialStats,
  recordResult,
  selectPuzzle,
  updateRating,
} from "../chess/endless";
it("adjusts puzzle rating by expectation and keeps it in the playable range", () => {
  expect(updateRating(1200, 1200, true)).toBe(1216);
  expect(updateRating(1200, 1200, false)).toBe(1184);
  expect(updateRating(1200, 1800, true)).toBeGreaterThan(1216);
  expect(updateRating(2000, 400, true)).toBe(2001);
  expect(updateRating(400, 400, false)).toBe(400);
  expect(updateRating(2699, 2699, true)).toBe(2699);
});
it("excludes recent solves and current puzzle even when the pool runs out", () => {
  const p = { id: "one", rating: 1200, theme: 0, start: "", line: [] };
  const other = { ...p, id: "two" };
  expect(selectPuzzle([p, other], 1200, ["one"])).toBe(other);
  expect(selectPuzzle([p, other], 1200, ["one"], "two")).toBeUndefined();
  const failed = recordResult({ ...initialStats, streak: 3 }, p, false);
  const retry = recordResult(failed, p, true, true);
  expect(retry).toMatchObject({
    streak: 0,
    failed: 1,
    solved: 0,
    rating: 1184,
    recent: ["one"],
  });
  const full = {
    ...retry,
    recent: Array.from({ length: 100 }, (_, i) => String(i)),
  };
  const solved = recordResult(full, other, true);
  expect(solved.recent).toHaveLength(100);
  expect(solved.recent[0]).toBe("1");
  expect(solved.recent.at(-1)).toBe("two");
});

import {
  dailyPick,
  dailySolve,
  localDay,
  secondsLeft,
  streaks,
} from "../chess/daily";

describe("daily puzzles", () => {
  const solve = (now: Date) => dailySolve(localDay(now), now, false);
  it("keeps the seeded pick until local midnight and pins a known starter", () => {
    const morning = new Date(2026, 11, 12);
    const late = new Date(2026, 11, 12, 23, 59, 59, 999);
    const next = new Date(+late + 1);
    expect(localDay(late)).toBe("2026-12-12");
    expect(dailyPick(localDay(morning))).toEqual({ band: 0, index: 411877530 });
    expect(dailyPick(localDay(late))).toEqual(dailyPick(localDay(morning)));
    expect(secondsLeft(late)).toBe(1);
    expect(localDay(next)).toBe("2026-12-13");
    expect(dailyPick(localDay(next))).not.toEqual(dailyPick(localDay(late)));
    expect(dailySolve(localDay(late), next, false).counted).toBe(false);
  });
  it("keeps yesterday through today, resets after a missed date and excludes archive solves", () => {
    const date = (day: number) => new Date(2024, 1, day, 12);
    const records = [solve(date(28)), solve(date(29))];
    expect(streaks(records, date(30))).toEqual({ current: 2, best: 2 });
    records.push(dailySolve(localDay(date(30)), date(31), true));
    expect(streaks(records, date(31))).toEqual({ current: 0, best: 2 });
    records.push(solve(date(31)));
    expect(streaks(records, date(31))).toEqual({ current: 1, best: 2 });
  });
  it("handles 23 and 25 hour days and an eastbound date jump followed by a return", () => {
    vi.stubEnv("TZ", "America/Los_Angeles");
    expect(secondsLeft(new Date(2026, 2, 8))).toBe(23 * 3600);
    expect(secondsLeft(new Date(2026, 10, 1))).toBe(25 * 3600);
    const first = solve(new Date("2026-12-02T06:00Z"));
    const arrival = new Date("2026-12-02T16:00Z");
    expect(first.id).toBe("2026-12-01");
    vi.stubEnv("TZ", "Asia/Tokyo");
    expect(localDay(arrival)).toBe("2026-12-03");
    expect(streaks([first], arrival).current).toBe(1);
    expect(streaks([first], new Date("2026-12-04T16:00Z")).current).toBe(0);
    const second = solve(arrival);
    vi.stubEnv("TZ", "America/Los_Angeles");
    expect(streaks([first, second], arrival)).toEqual({ current: 2, best: 2 });
  });
});

import * as vision from "../chess/vision";

describe("board vision", () => {
  it("uses matching prompts, distinct choices and standard square colors", () => {
    const first = () => 0;
    expect(vision.question("Find the square", "n", first).answers).toEqual([
      "a8",
    ]);
    const name = vision.question("Name the square", "n", first);
    expect(new Set(name.choices).size).toBe(4);
    expect(name.choices).toContain(name.square);
    expect(vision.question("Square color", "n", first).answers).toEqual([
      "Light",
    ]);
    expect(vision.question("Square color", "n", () => 56 / 64).answers).toEqual(
      ["Dark"],
    );
  });
  it("generates exact destinations for each piece on a bare board", () => {
    for (const piece of vision.pieces) {
      const q = vision.question("Piece moves", piece, () => 0);
      expect(q.board.get("a8")?.type).toBe(piece);
      expect(q.answers).toHaveLength({ n: 2, b: 7, r: 14, q: 21 }[piece]);
      expect(q.answers).not.toContain(q.square);
      if (piece === "n") expect(q.answers.sort()).toEqual(["b6", "c7"]);
    }
  });
  it("asks about the visible queen and both attacked and safe empty squares", () => {
    const memory = vision.question("Blindfold-lite", "n", () => 0);
    expect(memory.board.get(memory.square)).toEqual({ type: "q", color: "w" });
    expect(memory.answers).toEqual([memory.square]);
    for (const attacked of [true, false]) {
      const values = [0.3, 0.4, 0.8, attacked ? 0 : 0.9];
      const q = vision.question(
        "Blindfold-lite",
        "n",
        () => values.shift() ?? 0,
      );
      expect(q.board.get(q.square)).toBeUndefined();
      expect(q.board.isAttacked(q.square, "w")).toBe(attacked);
      expect(q.answers).toEqual([attacked ? "Yes" : "No"]);
    }
  });
  it("scores complete unordered answers once and rounds accuracy", () => {
    const start = { correct: 0, attempts: 0 };
    expect(vision.accuracy(start)).toBe(0);
    const expected: vision.Answer[] = ["a1", "b2"];
    const good = vision.scoreAnswer(start, expected, ["b2", "a1"]);
    const partial = vision.scoreAnswer(good, expected, ["a1"]);
    const extra = vision.scoreAnswer(partial, expected, [...expected, "c3"]);
    expect(extra).toEqual({ correct: 1, attempts: 3 });
    expect(vision.accuracy(extra)).toBe(33);
  });
});

import { gameGrade, blunderReason } from "../chess/analysis";
describe("consequence-based game grades", () => {
  const move = new Chess().move("e4");
  const score = (before: number, after: number) =>
    grade(move, [candidate("d4", before)], candidate("e5", -after));
  it("requires a real change in the outcome, including a lost win", () => {
    expect(score(1000, 700).label).not.toBe("Blunder");
    expect(score(-700, -1200).label).not.toBe("Blunder");
    expect(score(9999, 700).label).not.toBe("Blunder");
    expect(score(0, -350).label).toBe("Blunder");
    expect(score(400, 0).label).toBe("Blunder");
    expect(blunderReason(score(400, 0))).toBe("MissedWin");
    expect(blunderReason(score(0, -9998))).toBe("AllowsMate");
  });
  it("adjusts close calls by skill without changing engine scores", () => {
    const row = score(0, -230);
    expect(gameGrade(row, 0).label).toBe("Mistake");
    expect(gameGrade(row, 4).label).toBe("Blunder");
    expect(gameGrade(row, 4).swing).toBe(row.swing);
    expect(gameGrade(score(0, -9999), 0).label).toBe("Blunder");
  });
  it("requires a matching capture before announcing a hanging piece", () => {
    const row = score(0, -500);
    const hanging = { ...row, motifs: ["hanging e4"] };
    expect(blunderReason(hanging)).toBe("Blunder");
    expect(blunderReason({ ...hanging, reply: candidate("Nxe4", 500) })).toBe(
      "Hanging",
    );
  });
});

it("recognizes opening positions and checkmate from the player's side", () => {
  const { history } = replayWithHistory(parseGame("1. e4 e5 2. Ke2 *"));
  expect(inBook(history[1])).toBe(true);
  expect(inBook(history[2])).toBe(false);
  expect(
    inBook(
      replayWithHistory(parseGame("1. e4 e5 2. Nf3 Nc6 3. Bb5 *")).history[4],
    ),
  ).toBe(true);
  expect(reaction("Best", true)).toBe("book");
  expect(mateReaction("w", "b")).toBe("win");
  expect(mateReaction("b", "b")).toBe("loss");
});

it("shares raven poses and reserves the thinking pose for borderline moves", () => {
  expect(pose(reaction("Great"))).toBe("brilliant");
  expect(pose(reaction("Mistake"))).toBe(pose(reaction("Inaccuracy")));
  expect(reaction("Good", false, { loss: 24, swing: 2.9 })).toBe("calm");
  expect(reaction("Good", false, { loss: 25, swing: 2 })).toBe("curious");
  expect(reaction("Good", false, { loss: 22, swing: 3 })).toBe("curious");
});

import { basics } from "../chess/beginner";

it("teaches all six pieces with distinct progress keys and legal moves", () => {
  expect(new Set(basics.map((item) => item.key)).size).toBe(basics.length);
  expect(new Set(basics.map((item) => item.piece)).size).toBe(6);
  for (const lesson of basics) {
    const { board, history } = replayWithHistory({
      start: lesson.start,
      moves: [lesson.san],
    });
    expect(history[0].piece, lesson.title).toBe(lesson.piece);
    expect(board.isStalemate()).toBe(lesson.key === "draw");
    expect(board.isCheckmate()).toBe(lesson.key === "mate");
  }
});
