// Generate a content-versioned cache of the production build only.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const hash = createHash("sha256");
const assets = {};
for (const entry of readdirSync("dist", {
  recursive: true,
  withFileTypes: true,
})) {
  if (!entry.isFile() || ["sw.js", "_headers", "404.html"].includes(entry.name))
    continue;
  const file = join(entry.parentPath, entry.name);
  const url = file.slice(4).replaceAll("\\", "/");
  const bytes = readFileSync(file);
  hash.update(url).update(bytes);
  assets[url] =
    url.startsWith("/stockfish/") ||
    url.startsWith("/voice-packs/") ||
    url.endsWith(".js") ||
    url.startsWith("/endless/")
      ? "sha256-" + createHash("sha256").update(bytes).digest("base64")
      : "";
}
const source = readFileSync("scripts/service-worker.js", "utf8");
const version = hash.update(source).digest("hex");
writeFileSync(
  "dist/sw.js",
  `const cacheName="mistichess-${version}", assets=${JSON.stringify(assets)};\n${source}`,
);
