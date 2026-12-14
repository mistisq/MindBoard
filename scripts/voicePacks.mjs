// One optional cache entry per coach/language, with byte offsets for lazy decoding.
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { Buffer } from "node:buffer";

const output = "public/voice-packs";
mkdirSync(output, { recursive: true });
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const input = "voices/audio";
const lines = read("voices/lines.json");
const inventory = {};
const hash = (data) => createHash("sha256").update(data).digest("hex");
const manifest = existsSync(input + "/manifest.json")
  ? read(input + "/manifest.json")
  : {};
for (const lang of ["en", "ru"]) {
  inventory[lang] = {};
  for (const coach of Object.keys(read("voices/styles.json"))) {
    const events = {};
    const chunks = [];
    let offset = 0;
    for (const [event, translations] of Object.entries(lines)) {
      const variants = [];
      for (const [i, text] of translations[lang].entries()) {
        const key = lang + "/" + coach + "/" + event + "-" + i;
        const entry = manifest[key];
        if (
          !entry ||
          ![".ogg", ".mp3"].every((ext) => existsSync(input + "/" + key + ext))
        )
          continue;
        function add(ext) {
          const bytes = readFileSync(input + "/" + key + ext);
          if (hash(bytes) !== entry[ext])
            throw Error("Invalid clip: " + key + ext);
          const start = offset;
          chunks.push(bytes);
          offset += bytes.length;
          return [start, offset];
        }
        variants.push({ text, ogg: add(".ogg"), mp3: add(".mp3") });
      }
      if (variants.length) events[event] = variants;
    }
    if (!chunks.length) continue;
    const pack = Buffer.concat([
      Buffer.from(JSON.stringify(events) + "\n"),
      ...chunks,
    ]);
    const file = lang + "-" + coach + "-" + hash(pack).slice(0, 16) + ".bin";
    writeFileSync(output + "/" + file, pack);
    inventory[lang][coach] = file;
  }
}
const keep = new Set(Object.values(inventory).flatMap(Object.values));
for (const file of readdirSync(output)) {
  if (/^(en|ru)-[a-zA-Z]+-[a-f0-9]{16}\.bin$/.test(file) && !keep.has(file))
    unlinkSync(output + "/" + file);
}
writeFileSync(output + "/index.json", JSON.stringify(inventory));
