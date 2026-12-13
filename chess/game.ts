import { Chess, DEFAULT_POSITION, type Move } from "chess.js";
export type Game = { start: string; moves: string[]; result?: string };
export const maxPlies = 600;
export const initial: Game = { start: DEFAULT_POSITION, moves: [] };
export function replay(game: Game) {
  return replayWithHistory(game).board;
}
export function replayWithHistory({ start, moves, result }: Game) {
  if (
    typeof start !== "string" ||
    !Array.isArray(moves) ||
    moves.length > maxPlies
  )
    throw Error("Bad game");
  if (result !== undefined && !["1-0", "0-1", "1/2-1/2"].includes(result))
    throw Error("Bad result");
  const b = new Chess(start);
  // chess.js accepts analysis positions where the indicated rook is absent.
  for (const color of ["w", "b"] as const) {
    const rank = color === "w" ? "1" : "8";
    const rights = b.getCastlingRights(color);
    const king = b.get(`e${rank}`);
    for (const wing of ["k", "q"] as const) {
      const rook = b.get(`${wing === "k" ? "h" : "a"}${rank}`);
      if (
        rights[wing] &&
        (king?.type !== "k" ||
          king.color !== color ||
          rook?.type !== "r" ||
          rook.color !== color)
      )
        throw Error("Impossible castling rights");
    }
    const pieces = b
      .board()
      .flat()
      .filter((p) => p?.color === color);
    if (pieces.length > 16 || pieces.filter((p) => p?.type === "p").length > 8)
      throw Error("Too many pieces");
  }
  if (
    b.isAttacked(
      b.findPiece({ color: b.turn() === "w" ? "b" : "w", type: "k" })[0],
      b.turn(),
    )
  )
    throw Error("Opponent already in check");
  const history: Move[] = [];
  for (const san of moves) {
    if (typeof san !== "string" || san === "--" || b.isGameOver())
      throw Error("Illegal move");
    const move = b.move(san, { strict: true });
    if (move.san !== san) throw Error("Illegal move");
    history.push(move);
  }
  const ending = b.isCheckmate()
    ? b.turn() === "w"
      ? "0-1"
      : "1-0"
    : b.isDraw()
      ? "1/2-1/2"
      : result;
  if (ending && ["1-0", "0-1", "1/2-1/2"].includes(ending))
    b.setHeader("Result", ending);
  return { board: b, history };
}
export function openMatch(game: Game) {
  return { game, ...replayWithHistory(game) };
}

export function advanceMatch(
  { game, history }: ReturnType<typeof openMatch>,
  san: string,
) {
  if (game.result || game.moves.length >= maxPlies)
    throw Error("Game finished");

  // A capture or pawn move makes every earlier position unreachable.
  // Replaying from just after it preserves all possible repetitions and
  // the FEN counters without mutating the board React is displaying.
  const last = history.findLastIndex((m) => m.piece === "p" || m.captured);
  const next = { ...game, moves: [...game.moves, san] };
  const tail = replayWithHistory({
    start: history[last]?.after ?? game.start,
    moves: next.moves.slice(last + 1),
  });
  return {
    game: next,
    board: tail.board,
    history: [...history, tail.history[tail.history.length - 1]],
  };
}

export function parseGame(input: string): Game {
  const raw = input.trim();
  if (!raw) throw Error();
  if (raw.split(" ")[0].split("/").length === 8) {
    const g = { start: new Chess(raw).fen(), moves: [] };
    replay(g);
    return g;
  }
  const b = new Chess();
  b.loadPgn(raw);
  const moves = b.history({ verbose: true });
  if (!moves.length && !b.getHeaders().FEN && !raw.includes('[Result "'))
    throw Error();
  const result = b.getHeaders().Result;
  const g = {
    start: moves[0]?.before ?? b.fen(),
    moves: moves.map((m) => m.san),
    result: result === "*" ? undefined : result,
  };
  replay(g);
  return g;
}
export const names = {
  p: "pawn",
  n: "knight",
  b: "bishop",
  k: "king",
  q: "queen",
  r: "rook",
};
export function describe(m: Move) {
  return m.san.endsWith("#")
    ? "delivers checkmate"
    : m.isKingsideCastle() || m.isQueensideCastle()
      ? "shelters the king and activates a rook"
      : m.promotion
        ? "promotes a pawn"
        : m.captured
          ? "captures a " +
            names[m.captured] +
            (m.san.endsWith("+") ? " with check" : "")
          : m.san.endsWith("+")
            ? "forces a response to check"
            : m.piece === "p" && "ed".includes(m.to[0])
              ? "claims central space"
              : m.piece === "k"
                ? "repositions the king"
                : `brings the ${names[m.piece]} to ${m.to}`;
}
