import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync, gunzipSync } from "node:zlib";
import assert from "node:assert/strict";
import { bands, themes, chunkPath, type Puzzle } from "../chess/endless";
import { replay } from "../chess/game";

const file = (band: number, theme: number) => "public" + chunkPath(band, theme);
const source = process.argv[2];
const perTheme = 350,
  starter = 50;
if (source) {
  mkdirSync("public/endless", { recursive: true });
  const groups = bands.slice(1).map(() => themes.map((): Puzzle[] => []));
  const positions = new Set<string>();
  for (const row of readFileSync(source, "utf8").split("\n").slice(1, 100001)) {
    const [id, fen, moves, r, dev, pop, plays, tags] = row.split(",");
    const rating = Number(r);
    if (!tags || +dev > 100 || +pop < 85 || +plays < 100) continue;
    const band = bands.findIndex(
      (min, i) => rating >= min && rating < bands[i + 1],
    );
    const theme = ["fork", "pin", "mate", "endgame"].findIndex((tag) =>
      tags.split(" ").includes(tag),
    );
    const group = groups[band]?.[theme];
    const uci = moves.split(" ");
    if (!group || group.length >= perTheme || uci.length > 8 || uci.length % 2)
      continue;
    const board = replay({ start: fen, moves: [] });
    // The first ply belongs to the opponent and establishes the diagram.
    const start = board.move(uci[0]).after;
    const key = start.split(" ").slice(0, 4).join(" ");
    if (positions.has(key)) continue;
    positions.add(key);
    const line = uci.slice(1).map((move) => board.move(move).san);
    group.push({ id, rating, theme, start, line });
  }
  groups.forEach((group, b) => {
    const write = (t: number, data: Puzzle[]) =>
      writeFileSync(file(b, t), gzipSync(JSON.stringify(data), { level: 9 }));
    write(
      -1,
      group.flatMap((rows) => rows.slice(0, starter)),
    );
    group.forEach((rows, t) => write(t, rows.slice(starter)));
  });
}

const ids = new Set<string>();
let bytes = 0,
  first = 0,
  raw = 0;
for (let b = 0; b < bands.length - 1; b++) {
  for (let t = -1; t < themes.length; t++) {
    const data = readFileSync(file(b, t));
    bytes += data.length;
    if (t === -1) first += data.length;
    const json = gunzipSync(data);
    raw += json.length;
    const puzzles: Puzzle[] = JSON.parse(json.toString());
    assert.equal(
      puzzles.length,
      t === -1 ? starter * themes.length : perTheme - starter,
    );
    for (const p of puzzles) {
      assert(/^[a-zA-Z0-9]{5}$/.test(p.id) && !ids.has(p.id));
      ids.add(p.id);
      assert(p.rating >= bands[b] && p.rating < bands[b + 1]);
      assert(themes[p.theme] && (t === -1 || p.theme === t));
      assert(p.line.length % 2 === 1);
      replay({ start: p.start, moves: p.line });
    }
  }
}
assert(bytes < 8000000);
console.log({ count: ids.size, bytes, first, raw });
