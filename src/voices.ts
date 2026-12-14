// The coach model already supplies pitch. Prefer familiar installed voices
// for each register, with quality taking precedence over a name match.
export const profiles = {
  Luna: { prefer: /samantha|milena|zira/i, rate: 0.94, volume: 0.88 },
  Pip: { prefer: /fred|pavel|eddy/i, rate: 1.12, volume: 0.8 },
  Maple: { prefer: /karen|irina|victoria/i, rate: 1, volume: 0.95 },
  Atlas: { prefer: /daniel|david|yuri/i, rate: 0.87, volume: 1 },
  Sunny: { prefer: /ava|katya|tessa/i, rate: 1.06, volume: 0.9 },
};
export type Speaker = keyof typeof profiles;

export function isSpeaker(name: string): name is Speaker {
  return Object.hasOwn(profiles, name);
}

export function localVoices(synth: Pick<SpeechSynthesis, "getVoices">) {
  return synth.getVoices().filter((v) => v.localService && v.name && v.lang);
}

export function selectVoice(
  voices: SpeechSynthesisVoice[],
  language: string,
  speaker: Speaker,
  uri?: string,
) {
  const local = voices.filter((v) => v.localService);
  const base = (lang: string) => lang.toLowerCase().split(/[-_]/)[0];
  const matches = local.filter((v) => base(v.lang) === base(language));
  function score(v: SpeechSynthesisVoice) {
    return (
      (/enhanced|premium|natural|neural/i.test(v.name) ? 8 : 0) -
      (/espeak|compact|robot/i.test(v.name) ? 8 : 0) +
      (profiles[speaker].prefer.test(v.name) ? 4 : 0) +
      Number(v.default)
    );
  }
  return (
    local.find((v) => uri && v.voiceURI === uri) ??
    matches.sort((a, b) => score(b) - score(a))[0] ??
    local.find((v) => v.default) ??
    local[0]
  );
}

// One short sentence keeps even slow voices under Chrome's usual cutoff.
export function shortLine(text: string) {
  const first = text.trim().split(/(?<=[.!?。！？])\s+/u)[0];
  if (first.length <= 90) return first;
  return (
    first
      .slice(0, 90)
      .replace(/\s+\S*$/, "")
      .trimEnd() + "…"
  );
}

export type Preferences = {
  enabled: boolean;
  volume: number;
  speed: number;
  choices: Record<string, string>;
};
export const storageKey = "mistichess.voices";
export function preferences(): Preferences {
  const initial = { enabled: false, volume: 0.8, speed: 1, choices: {} };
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
