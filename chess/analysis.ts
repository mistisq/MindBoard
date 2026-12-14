import { moveIdeas } from "./intent";
import { Chess, type Move, type Square } from "chess.js";
import { describe } from "../chess/game";

export function tactics(m: Move) {
  const b = new Chess(m.after),
    before = new Chess(m.before);
  const pieces = b
    .board()
    .flat()
    .filter((p) => p !== null);
  const motifs = new Set<string>();
  if (pieces.length <= 10) motifs.add("endgame");
  const targets = pieces.filter((p) => p.color !== m.color && p.type !== "p");
  const hits = targets.filter((p) =>
    b.attackers(p.square, m.color).includes(m.to),
  );
  if (hits.length >= 2) motifs.add("fork");
  for (const p of targets) {
    const old = before.attackers(p.square, m.color);
    if (
      b.attackers(p.square, m.color).some((s) => s !== m.to && !old.includes(s))
    )
      motifs.add("discovered attack");
  }
  const value = { k: 100, q: 9, r: 5, b: 3, n: 3, p: 1 };
  if ("brq".includes(m.piece))
    for (const h of hits) {
      b.remove(h.square);
      for (const t of targets)
        if (
          t !== h &&
          !hits.includes(t) &&
          b.attackers(t.square, m.color).includes(m.to)
        ) {
          if (value[t.type] > value[h.type]) motifs.add("pin");
          if (value[t.type] < value[h.type]) motifs.add("skewer");
        }
      b.put(h, h.square);
    }
  const enemy = b.turn();
  for (const p of pieces) {
    if (p.color !== m.color || p.type === "k") continue;
    if (!b.isAttacked(p.square, m.color)) {
      if (b.isAttacked(p.square, enemy)) motifs.add("hanging " + p.square);
      else if (p.square === m.to && p.type !== "p")
        motifs.add("undefended " + p.square);
    }
  }
  const king = b.findPiece({ type: "k", color: m.color })[0];
  const shield = pieces.filter(
    (p) =>
      p.color === m.color &&
      p.type === "p" &&
      Math.abs(p.square.charCodeAt(0) - king.charCodeAt(0)) <= 1 &&
      +p.square[1] === +king[1] + (m.color === "w" ? 1 : -1),
  );
  if (pieces.length > 10 && !shield.length) motifs.add("exposed king");
  const rank = m.color === "w" ? "1" : "8";
  if (
    pieces.length > 10 &&
    king[1] === rank &&
    "de".includes(king[0]) &&
    b.moveNumber() > 5
  )
    motifs.add("king still in the center");
  if (
    ["d4", "e4", "d5", "e5"].some(
      (s) => s === m.to || b.attackers(s as Square, m.color).includes(m.to),
    )
  )
    motifs.add("center control");
  const enemyKing = b.findPiece({ type: "k", color: enemy })[0];
  if (
    "rq".includes(m.piece) &&
    enemyKing[1] === m.to[1] &&
    m.to[1] === (enemy === "w" ? "1" : "8") &&
    b.inCheck()
  )
    motifs.add("back-rank check");
  return [...motifs];
}
export type Candidate = {
  san: string;
  score: number;
  idea: string;
  motifs: string[];
  pv: string[];
};
export type Search = (
  fens: string[],
  depth?: number,
  count?: number,
  elo?: number,
) => Promise<Candidate[][]>;

export async function searchPositions(
  fens: string[],
  depth: number,
  count: number,
  send: (s: string) => void,
  nextLine: () => Promise<string>,
  elo?: number,
  moveTimeMs?: number,
  onCandidates?: (options: Candidate[]) => void,
) {
  const result: Candidate[][] = [];
  send("uci");
  while (!(await nextLine()).startsWith("uciok")) {
    /* wait for Stockfish */
  }
  send("setoption name MultiPV value " + count);
  if (elo) {
    send("setoption name UCI_LimitStrength value true");
    send("setoption name UCI_Elo value " + Math.max(1320, elo));
  }
  for (const fen of fens) {
    const b = new Chess(fen);
    const options: Candidate[] = [];
    result.push(options);
    if (b.isGameOver()) continue;
    send("ucinewgame");
    send("position fen " + b.fen());
    send("go depth " + depth + (moveTimeMs ? " movetime " + moveTimeMs : ""));
    const choices = new Map<number, [string, number]>();
    let played: string;
    while (true) {
      const value = await nextLine();
      if (value.startsWith("bestmove")) {
        played = value.split(" ")[1];
        break;
      }
      const match = value.match(
        /multipv (\d+) score (cp|mate) (-?\d+).* pv (.+)/,
      );
      if (match) {
        const [, i, unit, n, line] = match;
        choices.set(+i, [
          line,
          unit === "cp" ? +n : Math.sign(+n) * (10000 - Math.abs(+n)),
        ]);
      }
    }
    for (const [line, score] of choices.values()) {
      const variation = new Chess(fen);
      const moves = line
        .trim()
        .split(/\s+/)
        .slice(0, 8)
        .map((uci) => variation.move(uci));
      const m = moves[0];
      options.push({
        san: m.san,
        score,
        idea: describe(m),
        motifs: tactics(m),
        pv: moves.map((x) => x.san),
      });
    }
    onCandidates?.(options.slice());
    // Limited strength may select a move outside the displayed MultiPV.
    if (elo && elo >= 1320) {
      const m = b.move(played);
      const selection = options.find((o) => o.san === m.san);
      options.splice(
        0,
        options.length,
        selection ?? {
          san: m.san,
          score: 0,
          idea: describe(m),
          motifs: tactics(m),
          pv: [m.san],
        },
      );
    }
    if (!options.length) throw Error("No engine result");
  }
  return result;
}

export const probability = (cp: number) => 100 / (1 + Math.exp(-cp / 270));
export const marks = {
  Brilliant: "!!",
  Great: "!",
  Best: "★",
  Good: "✓",
  Inaccuracy: "?!",
  Mistake: "?",
  Blunder: "??",
};
// Use the selected opponent as a rough skill proxy. The twin and unranked
// analysis use the middle threshold. A centipawn drop alone cannot prove a
// blunder when both lines are winning (or both are already lost).
export function classify(
  loss: number,
  swing = 0,
  level = 2,
  before?: number,
  after?: number,
) {
  const threshold = [25, 23, 21, 19, 17][level] ?? 21;
  const changesOutcome =
    before === undefined ||
    after === undefined ||
    after < -9000 ||
    (before >= -120 && after <= -160) ||
    (before >= 200 && after <= 60);
  if (changesOutcome && swing >= threshold) return "Blunder";
  if (loss >= 100 || swing >= 12) return "Mistake";
  if (loss >= 50 || swing >= 6) return "Inaccuracy";
  return "Good";
}
export function grade(
  m: Move,
  before: Candidate[],
  reply?: Candidate,
  ply = 1,
) {
  const best = before[0];
  const optimal = best.san === m.san || m.san.endsWith("#");
  const after = m.san.endsWith("#") ? 10000 : -(reply?.score ?? 0);
  // A forced mate is a separate outcome. Equivalent mating lines
  // should not be penalized for the difference in distance.
  const loss =
    optimal || (best.score > 9000 && after > 9000)
      ? 0
      : Math.max(0, best.score - after);
  const swing = !loss
    ? 0
    : Math.max(0, probability(best.score) - probability(after));
  const motifs = tactics(m);
  let label: keyof typeof marks = classify(loss, swing, 2, best.score, after);
  if (optimal) {
    const unique = before.length > 1 && best.score - before[1].score >= 150;
    const sacrifice =
      !m.captured &&
      "bnrq".includes(m.piece) &&
      motifs.includes("hanging " + m.to);
    label =
      unique && sacrifice && best.score >= 0
        ? "Brilliant"
        : unique
          ? "Great"
          : "Best";
  }
  if (!optimal && best.score > 9000 && after < 9000)
    motifs.push("missed forced mate");
  if (!optimal && best.san.includes("x") && !m.captured && loss >= 50)
    motifs.push("missed capture " + best.san);
  if (reply?.motifs.includes("back-rank check"))
    motifs.push("back-rank threat");
  if (reply?.san.endsWith("#")) motifs.push("allows mate " + reply.san);
  return {
    ply,
    san: m.san,
    color: m.color,
    loss,
    swing,
    label,
    best,
    reply,
    motifs,
    after,
    ideas: moveIdeas(m, reply),
    to: m.to,
  };
}
export type Grade = ReturnType<typeof grade> & import("./insights").Insight;
// Reuse the unrestricted search when the player changes difficulty.
export function gameGrade(row: Grade, level: number): Grade {
  if (!row.loss) return row;
  const label = classify(row.loss, row.swing, level, row.best.score, row.after);
  return label === row.label ? row : { ...row, label };
}

export function blunderReason(row: Grade) {
  if (row.after < -9000) return "AllowsMate";
  const captured = row.reply?.san.match(/x([a-h][1-8])/)?.[1];
  if (captured && row.motifs.includes("hanging " + captured)) return "Hanging";
  if (row.best.score >= 300 && row.after <= 60) return "MissedWin";
  return "Blunder";
}

export function accuracy(report: Grade[], color: string) {
  const rows = report.filter((r) => r.color === color);
  return rows.length
    ? Math.round(
        (100 * rows.reduce((s, r) => s + Math.exp(-r.swing / 25), 0)) /
          rows.length,
      ) + "%"
    : "–";
}
export async function review(b: Chess, evaluate: Search, depth = 6) {
  const moves = b.history({ verbose: true });
  const scores = await evaluate(
    [...moves.map((m) => m.before), b.fen()],
    depth,
    3,
  );
  if (b.isDraw()) scores[moves.length] = [];
  return moves.map((m, i) => grade(m, scores[i], scores[i + 1][0], i + 1));
}
