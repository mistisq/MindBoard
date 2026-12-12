// Generate a content-versioned cache of the production build only.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const hash = createHash("sha256");
const urls = [];
for (const entry of readdirSync("dist", {
  recursive: true,
  withFileTypes: true,
})) {
  if (!entry.isFile() || entry.name === "sw.js") continue;
  const file = join(entry.parentPath, entry.name);
  const url = file.slice(4).replaceAll("\\", "/");
  hash.update(url).update(readFileSync(file));
  urls.push(url);
}
const source = readFileSync("scripts/service-worker.js", "utf8");
const version = hash.update(source).digest("hex");
writeFileSync(
  "dist/sw.js",
  `const cacheName="mistichess-${version}", urls=${JSON.stringify(urls)};\n${source}`,
);
