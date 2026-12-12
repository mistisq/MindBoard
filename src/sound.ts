// Short, damped resonances with a noisy attack mimic wood hitting the board.
let context: AudioContext | undefined;
let enabled = true;

export function unlockAudio() {
  if (!enabled || !window.AudioContext) return;
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume().catch(() => {});
  } catch {
    // Audio may be blocked by browser policy.
  }
}

export function enableSound(value: boolean) {
  enabled = value;
  if (value) unlockAudio();
}

function knock(
  audio: AudioContext,
  time: number,
  pitch: number,
  volume: number,
) {
  const buffer = audio.createBuffer(
    1,
    Math.ceil(audio.sampleRate * 0.14),
    audio.sampleRate,
  );
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    const t = i / audio.sampleRate;
    const phase = 2 * Math.PI * pitch * t;
    samples[i] =
      volume *
      Math.min(1, t * 1500) *
      (Math.sin(phase) * Math.exp(-48 * t) +
        0.5 * Math.sin(phase * 2.68) * Math.exp(-85 * t) +
        (Math.random() - 0.5) * Math.exp(-320 * t));
  }
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.connect(audio.destination);
  source.start(time);
}

export function playMove(san: string) {
  if (!enabled || !context || context.state !== "running") return;
  const time = context.currentTime;
  const capture = san.includes("x");
  knock(context, time, capture ? 255 : 380, capture ? 0.32 : 0.22);
  if (capture || san.startsWith("O-O")) knock(context, time + 0.055, 480, 0.16);
  if (san.endsWith("+") || san.endsWith("#"))
    knock(context, time + 0.12, 740, 0.12);
  if (san.endsWith("#")) knock(context, time + 0.22, 990, 0.12);
}
