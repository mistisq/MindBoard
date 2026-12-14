import type { Grade } from "../chess/analysis";

const speakers = ["Misti", "Luna", "Pip", "Maple", "Atlas", "Sunny"] as const;
export type Speaker = (typeof speakers)[number];
export function isSpeaker(name: string): name is Speaker {
  return speakers.some((s) => s === name);
}
export type Reaction =
  | Grade["label"]
  | "AllowsMate"
  | "Hanging"
  | "MissedWin"
  | "Retry"
  | "Explain"
  | "Hint"
  | "Fork"
  | "Castle"
  | "Check"
  | "Mate";
export function explanation(san: string, motifs: string[]): Reaction {
  if (san.endsWith("#")) return "Mate";
  if (motifs.includes("fork")) return "Fork";
  if (san.endsWith("+")) return "Check";
  if (san.startsWith("O-O")) return "Castle";
  return "Explain";
}

export type Inventory = Partial<Record<Speaker, string>>;
const root = "/voice-packs/";

// Production voices must already be installed. Never go to the network on
// a cache miss. Development uses Vite's local files without a service worker.
async function asset(name: string) {
  const path = root + name;
  const response = import.meta.env.DEV
    ? await fetch(path)
    : await caches.match(path);
  if (!response?.ok) throw Error("Missing voice pack");
  return response;
}

export async function inventory(language: string): Promise<Inventory> {
  if (language !== "en" && language !== "ru") return {};
  if (!import.meta.env.DEV) {
    if (!navigator.serviceWorker || !window.caches) return {};
    await navigator.serviceWorker.ready;
  }
  const index = await (await asset("index.json")).json();
  const options: Inventory = {};
  for (const speaker of speakers) {
    const file = index[language]?.[speaker];
    if (
      typeof file === "string" &&
      /^[a-zA-Z0-9-]+\.bin$/.test(file) &&
      (import.meta.env.DEV || (await caches.match(root + file)))
    )
      options[speaker] = file;
  }
  return options;
}

type Clip = { text: string; ogg: [number, number]; mp3: [number, number] };
type Pack = { bytes: ArrayBuffer; events: Partial<Record<Reaction, Clip[]>> };
export async function loadPack(file: string): Promise<Pack> {
  const bytes = await (await asset(file)).arrayBuffer();
  const end = new Uint8Array(bytes).indexOf(10);
  if (end < 0) throw Error("Invalid voice pack");
  return {
    events: JSON.parse(new TextDecoder().decode(bytes.slice(0, end))),
    bytes: bytes.slice(end + 1),
  };
}

export function variant(count: number, previous: number | undefined) {
  if (previous === undefined || previous >= count || count <= 1)
    return Math.floor(Math.random() * count);
  return (previous + 1 + Math.floor(Math.random() * (count - 1))) % count;
}

export async function decodeClip(
  audio: Pick<AudioContext, "decodeAudioData">,
  pack: Pack,
  reaction: Reaction,
  previous?: number,
) {
  const clips = pack.events[reaction];
  if (!clips?.length) throw Error("Missing reaction");
  const index = variant(clips.length, previous);
  const { text, ogg, mp3 } = clips[index];
  const buffer = await audio
    .decodeAudioData(pack.bytes.slice(...ogg))
    .catch(() => audio.decodeAudioData(pack.bytes.slice(...mp3)));
  return { buffer, text, index };
}

export type Preferences = {
  enabled: boolean;
  volume: number;
  speed: number;
  choices: Record<string, string>;
};
export const storageKey = "mistichess.voices";
export function preferences(): Preferences {
  const initial = { enabled: true, volume: 0.8, speed: 1, choices: {} };
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    if (
      value &&
      typeof value.enabled === "boolean" &&
      typeof value.volume === "number" &&
      value.volume >= 0 &&
      value.volume <= 1 &&
      typeof value.speed === "number" &&
      value.speed >= 0.75 &&
      value.speed <= 1.4 &&
      value.choices &&
      typeof value.choices === "object" &&
      Object.values(value.choices).every((v) => typeof v === "string")
    )
      return value;
  } catch {
    // Storage can be blocked or contain an older format.
  }
  return initial;
}
