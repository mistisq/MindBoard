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

export async function playMove(san: string, dropped = false) {
  const audio = context;
  if (!enabled || !audio || !clips) return;
  const current = generation;
  const start = audio.currentTime;
  const buffer = await clips;
  if (!buffer || current !== generation || audio.currentTime > start + 0.3)
    return;

  const place = (clip: number, offset: number, volume: number) => {
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = 0.975 + Math.random() * 0.05;
    const gain = audio.createGain();
    gain.gain.value = volume;
    source.connect(gain).connect(audio.destination);
    source.onended = () => active.delete(source);
    active.add(source);
    // Web Audio measures duration in buffer seconds, independent of pitch.
    source.start(start + offset, clip * clipLength, clipLength);
  };

  // The piece is nearly settled by the last third of the eased slide.
  const landing =
    dropped || matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 0
      : 0.075;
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
  if (san.startsWith("O-O")) place(3 - variant, landing + 0.105, 0.73);
}
