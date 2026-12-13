import { courses } from "./learning";

// [stable source ID, zero-based learner move]. Each reference is one
// decision, reached by replaying the original line including its replies.
type Reference = [number, number];
const practice: Record<number, Reference[]> = {
  4: [
    [56, 0],
    [56, 1],
  ], // Italian continuation
  5: [
    [71, 1],
    [73, 1],
  ], // c4 pressure, development and recovering c4
  6: [
    [25, 0],
    [25, 1],
    [47, 0],
  ], // promotion races
  10: [
    [74, 0],
    [4, 1],
    [14, 2],
    [57, 1],
  ], // compare wings and clear f1/g1
  11: [], // no other en passant capture
  12: [
    [0, 0],
    [15, 0],
    [24, 0],
  ], // checking knight forks
  13: [[58, 1]], // recapture on d4
  14: [[60, 1]], // fianchetto
  50: [
    [4, 0],
    [4, 1],
    [57, 1],
  ], // open game and retreat under pawn attack
  51: [
    [4, 0],
    [52, 1],
    [66, 0],
  ], // e4, f-pawn gambit and defending e4 with Nc3
  52: [
    [4, 0],
    [55, 1],
    [57, 1],
  ], // open games, gambit tempo and knight retreat
  53: [
    [4, 0],
    [4, 1],
    [57, 0],
  ], // double king pawn knight play
  54: [
    [4, 0],
    [35, 0],
    [44, 0],
  ], // pressure on f7
  55: [
    [4, 1],
    [56, 1],
    [35, 0],
  ], // Italian development, central break, attack on f7
  56: [
    [4, 0],
    [4, 1],
    [55, 1],
  ], // Italian development and c3
  57: [
    [4, 0],
    [4, 1],
    [13, 3],
  ], // open game knight captures
  58: [
    [4, 1],
    [13, 2],
    [13, 3],
  ], // challenge e5 and recapture
  59: [
    [13, 2],
    [13, 3],
    [58, 1],
  ], // d4 exchange patterns
  60: [
    [14, 2],
    [59, 0],
    [61, 1],
  ], // fianchetto and contrasting Sicilian centers
  61: [
    [59, 0],
    [56, 0],
    [64, 0],
  ], // Sicilian center, c3 preparation and e5 advance
  62: [
    [64, 0],
    [61, 1],
    [56, 0],
  ], // e5 chains and c3 support
  63: [
    [4, 0],
    [65, 0],
    [70, 1],
  ], // e4, exchange on d5 and bishop development
  64: [
    [62, 1],
    [61, 1],
    [4, 0],
  ], // e4-e5 pawn chains
  65: [
    [4, 0],
    [66, 0],
    [71, 1],
  ], // e4 and developing Nc3 against central pressure
  66: [
    [4, 0],
    [69, 0],
    [64, 0],
  ], // build and advance a broad center
  67: [
    [70, 1],
    [73, 1],
    [5, 2],
  ], // e3 structures and queen pawn development
  68: [
    [14, 2],
    [60, 1],
    [5, 1],
  ], // fianchetto and c4 pressure
  69: [
    [5, 1],
    [5, 2],
    [66, 0],
  ], // central pawn duo supported by Nc3
  70: [
    [5, 2],
    [71, 1],
    [67, 1],
  ], // Nc3 and e3 in queen pawn structures
  71: [
    [5, 1],
    [5, 2],
    [69, 0],
  ], // developing behind c4 and d4
  72: [
    [5, 1],
    [14, 2],
    [60, 1],
  ], // c4 and flank development
  73: [
    [5, 1],
    [67, 1],
    [14, 2],
  ], // challenge d5, free the bishop, flank development
  74: [], // no other long castle
  75: [
    [76, 0],
    [8, 0],
    [9, 0],
    [79, 0],
  ], // king restriction
  76: [
    [75, 0],
    [79, 0],
    [8, 0],
    [9, 0],
  ],
  77: [
    [81, 0],
    [25, 1],
    [6, 1],
  ], // stop a passer
  78: [
    [82, 0],
    [80, 0],
    [76, 0],
    [84, 0],
  ], // support passed pawns
  79: [
    [9, 1],
    [8, 0],
    [9, 0],
    [75, 0],
  ], // restriction
  80: [
    [78, 0],
    [82, 0],
    [79, 0],
    [76, 0],
  ], // rook technique and king support
  81: [
    [77, 1],
    [25, 1],
    [6, 1],
  ], // stop a passer
  82: [
    [78, 0],
    [80, 0],
    [79, 0],
    [9, 1],
  ], // rook activity
  83: [
    [77, 1],
    [25, 0],
    [76, 0],
    [84, 0],
  ], // passed pawn races
  84: [
    [83, 0],
    [76, 0],
    [78, 0],
    [82, 0],
  ], // protecting and advancing passers
};

function task(source: number, step: number) {
  return { source, step, key: source + "." + step };
}

export function lessonTasks(id: number) {
  return [
    ...courses[id].steps.map((_, step) => task(id, step)),
    ...practice[id].map(([source, step]) => task(source, step)),
  ];
}
