import recording from "./pieces.wav?url";

// Six quarter-second clips of actual chess pieces, in pairs from light to firm.
const clipLength = 0.25;
let context: AudioContext | undefined;
let clips: Promise<AudioBuffer | undefined> | undefined;
let enabled = true;
let generation = 0;
const active = new Set<AudioBufferSourceNode>();

async function loadClips(audio: AudioContext) {
  const response = await fetch(recording);
  if (!response.ok) throw Error("Piece audio unavailable");
  const buffer = await audio.decodeAudioData(await response.arrayBuffer());
  // Emphasize the contact transient once at load time, with peak headroom
  // for the second hit of a capture or castle.
  const samples = buffer.getChannelData(0);
  const length = buffer.sampleRate * clipLength;
  const alpha = 1 - Math.exp((-2 * Math.PI * 1500) / buffer.sampleRate);
  for (let clip = 0; clip < 6; clip++) {
    const part = samples.subarray(clip * length, (clip + 1) * length);
    let low = 0,
      peak = 0;
    for (let i = 0; i < part.length; i++) {
      low += alpha * (part[i] - low);
      part[i] += 0.55 * (part[i] - low);
      peak = Math.max(peak, Math.abs(part[i]));
    }
    if (peak) for (let i = 0; i < part.length; i++) part[i] *= 0.94 / peak;
  }
  return buffer;
}

export function unlockAudio() {
  if (!enabled || !window.AudioContext) return;
  try {
    context ??= new AudioContext({ latencyHint: "interactive" });
    if (context.state === "suspended") void context.resume().catch(() => {});
    clips ??= loadClips(context).catch(() => {
      clips = undefined;
      return undefined;
    });
  } catch {
    // Audio may be blocked by browser policy.
  }
}

export function enableSound(value: boolean) {
  enabled = value;
  if (value) unlockAudio();
  else {
    generation++;
    for (const source of active) source.stop();
  }
}

export const clipsByEvent = {
  Move: "e4",
  Capture: "Nxd5",
  Castling: "O-O",
  Check: "Qh5+",
  Checkmate: "Qh7#",
};
export type SoundEvent = keyof typeof clipsByEvent;
export function soundEvent(san: string): SoundEvent {
  if (san.endsWith("#")) return "Checkmate";
  if (san.endsWith("+")) return "Check";
  if (san.startsWith("O-O")) return "Castling";
  return san.includes("x") ? "Capture" : "Move";
}
const cache = new Map<SoundEvent, Promise<AudioBuffer | undefined>>();
const key = (event: SoundEvent) => "mistichess.audio." + event;
export function customSound(event: SoundEvent) {
  try {
    return !!localStorage.getItem(key(event));
  } catch {
    return false;
  }
}
function loadCustom(audio: AudioContext, event: SoundEvent) {
  if (!cache.has(event)) {
    let data: string | null = null;
    try {
      data = localStorage.getItem(key(event));
    } catch {
      /* Use the stock sounds. */
    }
    cache.set(
      event,
      data
        ? decode(audio, data).catch(() => undefined)
        : Promise.resolve(undefined),
    );
  }
  return cache.get(event);
}
async function decode(audio: AudioContext, data: string) {
  const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
  const sound = await audio.decodeAudioData(bytes.buffer);
  if (sound.duration > 3) throw Error("Clip too long");
  return sound;
}
export type SoundClip = { data: string; sound: AudioBuffer };
export type SoundDraft = Partial<Record<SoundEvent, SoundClip | null>>;
export const soundEvents = Object.keys(clipsByEvent) as SoundEvent[];

export function saveSounds(draft: SoundDraft) {
  const changes = soundEvents.filter((event) => draft[event] !== undefined);
  const previous = new Map<string, string | null>();
  try {
    // Release space before writing replacements.
    for (const event of changes) {
      const id = key(event);
      previous.set(id, localStorage.getItem(id));
      localStorage.removeItem(id);
    }
    for (const event of changes) {
      const clip = draft[event];
      if (clip) localStorage.setItem(key(event), clip.data);
    }
  } catch (error) {
    for (const id of previous.keys()) localStorage.removeItem(id);
    for (const [id, data] of previous) if (data) localStorage.setItem(id, data);
    throw error;
  }
  for (const event of changes)
    cache.set(event, Promise.resolve(draft[event]?.sound));
}
export async function setCustomSound(event: SoundEvent, file?: File) {
  saveSounds({ [event]: file ? await readSound(file) : null });
}
export async function readSound(file: File): Promise<SoundClip> {
  if (file.size > 300000 || !file.size) throw Error("Invalid clip size");
  context ??= new AudioContext({ latencyHint: "interactive" });
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
  const sound = await decode(context, data);
  return { data, sound };
}

export async function playMove(
  san: string,
  dropped = false,
  preview?: SoundClip | null,
) {
  const audio = context;
  if (!enabled || !audio || !clips) return;
  const current = generation;
  const start = audio.currentTime;
  const custom =
    preview === undefined
      ? await loadCustom(audio, soundEvent(san))
      : preview?.sound;
  const buffer = custom ?? (await clips);
  if (!buffer || current !== generation || audio.currentTime > start + 0.3)
    return;

  const place = (clip: number, offset: number, volume: number) => {
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = custom ? 1 : 1.06 + Math.random() * 0.035;
    const gain = audio.createGain();
    gain.gain.value = volume;
    source.connect(gain).connect(audio.destination);
    source.onended = () => active.delete(source);
    active.add(source);
    // Web Audio measures duration in buffer seconds, independent of pitch.
    source.start(
      start + offset,
      clip * clipLength,
      custom?.duration ?? clipLength,
    );
  };

  // The piece is nearly settled by the last third of the eased slide.
  const landing =
    dropped || matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 0
      : 0.075;
  if (custom) {
    place(0, landing, 0.85);
    return;
  }
  const variant = Math.random() < 0.5 ? 0 : 1;
  const capture = san.includes("x");
  const check = /[+#]$/.test(san);
  const pawn = /^[a-h]/.test(san);
  if (capture) place(variant, Math.max(0, landing - 0.07), 0.46);
  const weight = capture || check ? 4 : pawn ? 0 : 2;
  place(
    weight + variant,
    capture ? Math.max(0.065, landing) : landing,
    san.endsWith("#") ? 1 : pawn && !capture && !check ? 0.77 : 0.91,
  );
  if (check) place(1, landing + 0.115, 0.48);
  if (san.endsWith("#")) place(5, landing + 0.23, 0.68);
  if (san.startsWith("O-O")) place(3 - variant, landing + 0.105, 0.73);
}

// Reuse the context unlocked by the board's pointer and keyboard handlers.
export function coachAudio() {
  return enabled ? context : undefined;
}
