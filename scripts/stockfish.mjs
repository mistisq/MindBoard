import { mkdirSync, copyFileSync } from "node:fs";
const directory = "public/stockfish";
mkdirSync(directory, { recursive: true });
for (const ext of ["js", "wasm"]) {
  const file = "stockfish-19-lite-single." + ext;
  copyFileSync("node_modules/stockfish/bin/" + file, directory + "/" + file);
}
copyFileSync("node_modules/stockfish/Copying.txt", directory + "/Copying.txt");
