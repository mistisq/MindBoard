import { Chess, type Move } from "chess.js";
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
  return [...motifs];
}
export type Candidate = {
  san: string;
  score: number;
  idea: string;
  motifs: string[];
};
export type Search = (
  fens: string[],
  depth?: number,
  count?: number,
) => Promise<Candidate[][]>;
export async function searchPositions(
  fens: string[],
  depth: number,
  count: number,
  send: (s: string) => void,
  nextLine: () => Promise<string>,
) {
  const result: Candidate[][] = [];

  send("uci");
  for (const fen of fens) {
    const b = new Chess(fen);
    const options: Candidate[] = [];
    result.push(options);
    if (b.isGameOver()) continue;
    send("ucinewgame");
    send("setoption name MultiPV value " + count);
    send("position fen " + b.fen());
    send("go depth " + depth);
    const choices = new Map<number, [string, number]>();
    while (true) {
      const value = await nextLine();
      if (value.startsWith("bestmove")) break;
      const match = value.match(
        /multipv (\d+) score (cp|mate) (-?\d+).* pv (\w+)/,
      );
      if (match) {
        const [, i, unit, n, uci] = match;
        choices.set(+i, [
          uci,
          unit === "cp" ? +n : Math.sign(+n) * (10000 - Math.abs(+n)),
        ]);
      }
    }
    for (const [uci, score] of choices.values()) {
      const m = b.move(uci);
      options.push({
        san: m.san,
        score,
        idea: describe(m),
        motifs: tactics(m),
      });
      b.undo();
    }
    if (!options.length) throw Error("No engine result");
  }
  return result;
}
export function classify(loss: number) {
  return loss >= 200
    ? "Blunder"
    : loss >= 100
      ? "Mistake"
      : loss >= 50
        ? "Inaccuracy"
        : "Good";
}
export async function review(b: Chess, evaluate: Search) {
  const moves = b.history({ verbose: true });
  const scores = await evaluate([...moves.map((m) => m.before), b.fen()], 5, 1);
  return moves.map((m, i) => {
    const best = scores[i][0];
    const after = scores[i + 1][0];
    const loss =
      best.san === m.san
        ? 0
        : Math.max(
            0,
            best.score + (after?.score ?? (m.san.endsWith("#") ? -10000 : 0)),
          );
    return {
      ply: i + 1,
      san: m.san,
      loss,
      label: classify(loss),
      best,
      reply: after,
      motifs: tactics(m),
    };
  });
}
