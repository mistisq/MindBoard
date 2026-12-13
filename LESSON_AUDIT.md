# Lesson and puzzle audit

Run `npx tsx scripts/validateLessons.ts` from the repository root.
Each learner decision counts once. The validator replays every original line with chess.js, including automatic replies. It compares positions without move counters within each lesson.

- 137 original decisions across 85 courses
- 39 of 43 lessons with five tasks
- 126 reused decisions
- 10 remaining slots

## TODO

| Lesson | Available | Missing |
| --- | --- | --- |
| En passant | 1 | 4 |
| Kingside fianchetto | 4 | 1 |
| Long castling | 1 | 4 |
| Bishop blockade | 4 | 1 |

## Original moves outside the engine threshold

Stockfish 19 Lite, depth 12, one principal variation. A move qualifies if it is the first choice, mates immediately or leaves a score of at least +300 centipawns for the mover. This is a search estimate. Original teaching moves remain playable even when flagged. Illegal lines, duplicate positions and unconfirmed reuse fail the command.

38 flagged decisions. Scores are from the learner's perspective after the stored move.

| Course | Step | Stored | Engine | Score (cp) |
| --- | --- | --- | --- | --- |
| Absolute pin | 1 | Bb5 | Bc4 | 1 |
| Italian Game | 3 | Bc4 | d4 | 8 |
| Queen’s Gambit | 1 | d4 | e4 | 25 |
| Pawn endgame | 1 | c8=Q | Kc5 | 5 |
| Kingside castling | 1 | O-O | d3 | -89 |
| En passant | 1 | exd6 | Kd2 | -2 |
| Kingside fianchetto | 1 | Nf3 | e4 | 26 |
| Kingside fianchetto | 2 | g3 | d4 | 14 |
| Bishop fork | 1 | Be6+ | Bxg4 | 0 |
| Remove the guard | 1 | Bxc6 | Nxe5 | -775 |
| Block the check | 1 | Be3 | Kf1 | 1 |
| Countercheck | 1 | Be4+ | Be2 | 0 |
| Spanish pressure | 1 | Bb5 | d4 | 30 |
| Vienna Game | 1 | Nc3 | Nf3 | 20 |
| Vienna Game | 2 | f4 | Nf3 | -8 |
| King’s Gambit | 1 | f4 | Nf3 | -55 |
| Four Knights | 1 | Nc3 | d4 | 37 |
| Four Knights | 2 | Bb5 | d4 | 16 |
| Bishop’s Opening | 1 | Bc4 | Nf3 | 11 |
| Bishop’s Opening | 2 | d3 | Nc3 | 7 |
| Evans Gambit | 1 | b4 | c3 | -29 |
| Closed Sicilian | 1 | g3 | Nf3 | 2 |
| Alapin Variation | 1 | c3 | Nf3 | 13 |
| French Advance | 1 | e5 | Nc3 | 29 |
| French Exchange | 1 | exd5 | Nc3 | 15 |
| French Exchange | 2 | Bd3 | Nf3 | 17 |
| Caro-Kann Advance | 2 | Nf3 | c4 | 40 |
| Pirc center | 2 | Be3 | Nf3 | 65 |
| London System | 1 | Bf4 | c4 | 15 |
| Catalan bishop | 1 | g3 | Nc3 | 32 |
| Catalan bishop | 2 | Bg2 | Nf3 | 18 |
| King’s Indian center | 2 | Nf3 | Be2 | 64 |
| Nimzo-Indian pin | 1 | e3 | Nf3 | 18 |
| Slav development | 1 | Nf3 | Nc3 | 26 |
| English Opening | 1 | Nc3 | e3 | 16 |
| English Opening | 2 | g3 | Nf3 | 1 |
| Réti challenge | 1 | c4 | d4 | -13 |
| Catch the passer | 1 | Kd3 | Kd4 | 1 |
