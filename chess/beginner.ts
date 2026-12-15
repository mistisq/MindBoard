import { DEFAULT_POSITION, type PieceSymbol } from "chess.js";

// Separate from numbered engine courses. These tasks teach a specific legal
// move, even when a stronger move is available.
export const beginnerId = -1;
type Lesson = {
  key: string;
  title: string;
  piece: PieceSymbol;
  start: string;
  rule: string;
  goal: string;
  san: string;
  why: string;
};

export const basics: Lesson[] = [
  {
    key: "board",
    title: "Meet the board",
    piece: "p",
    start: DEFAULT_POSITION,
    rule: "Put a light square on your right. Each side starts with eight pawns in front of two rooks, two knights, two bishops, a queen on her own color and a king. White goes first, then players take turns.",
    goal: "Find column e and row 2. Tap the pawn on e2, then tap e4 to move it two squares.",
    san: "e4",
    why: "You took space in the center and opened paths for your queen and bishop.",
  },
  {
    key: "pawn",
    title: "The pawn",
    piece: "p",
    start: "7k/8/8/3p4/4P3/8/8/4K3 w - - 0 1",
    rule: "A pawn moves forward one empty square, or two on its first move if both squares are clear. It captures one square diagonally forward. Black moves the other way.",
    goal: "Capture the black pawn on d5 with your pawn on e4.",
    san: "exd5",
    why: "A capture removes the other piece. Your pawn now occupies its square.",
  },
  {
    key: "rook",
    title: "The rook",
    piece: "r",
    start: "7k/8/3p4/8/8/8/3R4/4K3 w - - 0 1",
    rule: "A rook slides any distance along a row or column. It stops at the first piece. You can capture an opponent’s piece but cannot land on your own.",
    goal: "Slide the rook from d2 up the column to capture on d6.",
    san: "Rxd6",
    why: "A clear column lets a rook reach deep into the other side of the board.",
  },
  {
    key: "bishop",
    title: "The bishop",
    piece: "b",
    start: "6k1/8/7p/8/5p2/8/8/2B1K3 w - - 0 1",
    rule: "A bishop slides diagonally until blocked. It stays on the same color for the whole game.",
    goal: "Follow the diagonal from c1 and take the nearest pawn on f4.",
    san: "Bxf4",
    why: "The pawn on f4 blocked the path to h6. Now your bishop attacks h6.",
  },
  {
    key: "knight",
    title: "The knight",
    piece: "n",
    start: DEFAULT_POSITION,
    rule: "A knight moves in an L. Count two squares in one direction and one sideways. Only the knight can jump over other pieces.",
    goal: "Jump from g1 to f3, over your own pawns.",
    san: "Nf3",
    why: "The knight changes square color with every jump. From f3 it guards the central squares d4 and e5.",
  },
  {
    key: "queen",
    title: "The queen",
    piece: "q",
    start: "7k/8/8/6r1/8/8/3Q4/4K3 w - - 0 1",
    rule: "The queen combines the rook and bishop moves. She slides any distance horizontally, vertically or diagonally without jumping.",
    goal: "Use the diagonal from d2 to capture the rook on g5.",
    san: "Qxg5",
    why: "A queen is worth roughly nine pawns, a rook five, and a bishop or knight about three. Check whether a capture is safe before trading.",
  },
  {
    key: "king",
    title: "The king",
    piece: "k",
    start: "8/8/8/8/6k1/8/P3K3/8 w - - 0 1",
    rule: "The king moves one square in any direction. It cannot enter an attacked square. Two kings can never stand next to each other.",
    goal: "Move your king one square forward from e2 to e3.",
    san: "Ke3",
    why: "The black king guards f3, so e3 was safe and f3 was off limits.",
  },
  {
    key: "check",
    title: "Getting out of check",
    piece: "b",
    start: "4r2k/8/8/8/8/8/8/3BK3 w - - 0 1",
    rule: "Check means your king is under attack. You must move it to safety, capture the attacker or block the attack. A knight’s check cannot be blocked.",
    goal: "Block the rook’s attack by moving your bishop from d1 to e2.",
    san: "Be2",
    why: "The rook can no longer reach your king. Keep the bishop on this line while the king needs its protection.",
  },
  {
    key: "castle",
    title: "Castling",
    piece: "k",
    start: "4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1",
    rule: "Castle by moving the king two squares toward a rook. Neither piece may have moved. The path must be clear and the king cannot start in, pass through or land in check.",
    goal: "Move the king from e1 to g1. Watch what happens to the rook.",
    san: "O-O",
    why: "The rook lands beside the king on f1. On the queenside the king goes to c1 and the rook to d1.",
  },
  {
    key: "passant",
    title: "En passant",
    piece: "p",
    start: "7k/8/8/3pP3/8/8/8/4K3 w - d6 0 2",
    rule: "Black just moved a pawn two squares from d7 to d5, beside yours. On this turn only, you can capture it as if it had moved just one square.",
    goal: "Move your pawn from e5 to the empty square d6.",
    san: "exd6",
    why: "The pawn on d5 disappears. This special capture is called en passant.",
  },
  {
    key: "promotion",
    title: "Promotion",
    piece: "p",
    start: "7k/2P5/8/8/8/8/8/4K3 w - - 0 1",
    rule: "A pawn reaching the last row must become a queen, rook, bishop or knight. You can choose a piece even if you already have one.",
    goal: "Move from c7 to c8 and choose a queen.",
    san: "c8=Q+",
    why: "Your new queen attacks the black king along the last row. That’s check.",
  },
  {
    key: "draw",
    title: "Stalemate and draws",
    piece: "q",
    start: "7k/5K2/8/8/4Q3/8/8/8 w - - 0 1",
    rule: "If the player to move has no legal move and is not in check, the game is drawn by stalemate. A draw is also possible by agreement, repeated positions or insufficient material to mate.",
    goal: "Try a stalemate. Slide the queen from e4 to g6.",
    san: "Qg6",
    why: "Black cannot move to g8, g7 or h7, but h8 is safe. When you’re winning, watch out for stalemate.",
  },
  {
    key: "mate",
    title: "Your first checkmate",
    piece: "q",
    start: "7k/8/5K2/8/8/8/6Q1/8 w - - 0 1",
    rule: "Checkmate wins the game. The king is in check and no legal move can save it. The game ends before the king is captured.",
    goal: "Move the queen from g2 to g7. Your king will protect her.",
    san: "Qg7#",
    why: "The queen covers every escape and the king protects g7. Try a full opening next. Control the center, bring out knights and bishops, then castle.",
  },
];
