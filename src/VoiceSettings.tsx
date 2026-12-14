import { memo, useEffect, useEffectEvent, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { coachAudio } from "./sound";
import {
  decodeClip,
  inventory,
  isSpeaker,
  loadPack,
  preferences,
  storageKey,
  type Inventory,
  type Preferences,
  type Reaction,
  type Speaker,
} from "./voices";

export const VoiceSettings = memo(function VoiceSettings({
  speaker,
  language,
  line,
  position,
  paused,
  t,
}: {
  speaker: Speaker;
  language: string;
  line: Reaction | undefined;
  position: string;
  paused: boolean;
  t: (key: string) => string;
}) {
  const [settings, setSettings] = useState(preferences);
  const [options, setOptions] = useState<Inventory>({});
  const [caption, setCaption] = useState("");
  const [failed, setFailed] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const generation = useRef(0);
  const current = useRef<AudioBufferSourceNode | null>(null);
  const last = useRef<Partial<Record<Reaction, number>>>({});
  const pack = useRef<
    { file: string; data: ReturnType<typeof loadPack> } | undefined
  >(undefined);
  const key = speaker + "." + language;
  const saved = settings.choices[key];
  const choice = isSpeaker(saved) && options[saved] ? saved : "";
  const file = options[choice || speaker] ?? Object.values(options)[0];
  const active = settings.enabled && !paused && settings.volume > 0 && !!file;

  function stop() {
    generation.current++;
    clearTimeout(timer.current);
    if (current.current) {
      current.current.stop();
      current.current = null;
    }
    setCaption("");
  }
  useEffect(() => {
    if (!window.AudioContext) return;
    let mounted = true;
    inventory(language)
      .then((items) => {
        if (mounted) setOptions(items);
      })
      .catch(() => {});
    window.addEventListener("pagehide", stop);
    document.addEventListener("visibilitychange", stop);
    return () => {
      mounted = false;
      stop();
      window.removeEventListener("pagehide", stop);
      document.removeEventListener("visibilitychange", stop);
    };
  }, [language]);

  function update(patch: Partial<Preferences>) {
    stop();
    setFailed(false);
    const next = { ...settings, ...patch };
    setSettings(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      /* Session-only when storage is blocked. */
    }
  }

  async function speak(reaction: Reaction) {
    if (!active || document.hidden || !file) return;
    stop();
    const token = generation.current;
    setFailed(false);
    try {
      const audio = coachAudio();
      if (!audio) throw Error("Audio locked");
      if (audio.state === "suspended") await audio.resume();
      if (token !== generation.current) return;
      if (pack.current?.file !== file)
        pack.current = { file, data: loadPack(file) };
      const data = await pack.current.data;
      if (token !== generation.current) return;
      const clip = await decodeClip(
        audio,
        data,
        reaction,
        last.current[reaction],
      );
      if (token !== generation.current || audio.state !== "running") return;
      last.current[reaction] = clip.index;
      const source = audio.createBufferSource();
      const gain = audio.createGain();
      gain.gain.value = settings.volume;
      source.buffer = clip.buffer;
      source.playbackRate.value = settings.speed;
      source.connect(gain).connect(audio.destination);
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
        if (current.current === source) {
          current.current = null;
          setCaption("");
        }
      };
      source.start();
      current.current = source;
      setCaption(clip.text);
    } catch {
      if (token === generation.current) {
        pack.current = undefined;
        setFailed(true);
      }
    }
  }

  const play = useEffectEvent(speak);
  const previous = useRef({ line, position });
  useEffect(() => {
    stop();
    const changed =
      previous.current.line !== line || previous.current.position !== position;
    previous.current = { line, position };
    if (!active || !changed || !line) return;
    // Leave room for the final piece impact. Fast moves cancel this timer.
    timer.current = window.setTimeout(() => void play(line), 560);
    return stop;
  }, [line, position, active]);

  if (!file) return null;

  return (
    <section
      className="voiceSettings"
      data-speaking={!!caption}
      aria-label={t("Coach voice")}
    >
      <button
        type="button"
        title={t("Coach voice")}
        aria-pressed={settings.enabled}
        onClick={() => update({ enabled: !settings.enabled })}
      >
        {settings.enabled ? <Volume2 /> : <VolumeX />}
        {t("Coach voice")}
      </button>
      {settings.enabled && (
        <>
          <button
            type="button"
            disabled={!active}
            onClick={() => void speak(line ?? "Great")}
          >
            {t("Test voice")}
          </button>
          {caption && <span className="voiceCaption">{caption}</span>}
          <label>
            {t("Voice")} · {speaker}
            <select
              value={choice}
              onChange={(e) =>
                update({
                  choices: { ...settings.choices, [key]: e.target.value },
                })
              }
            >
              <option value="">{t("Automatic")}</option>
              {Object.keys(options).map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t("Volume")} · {Math.round(settings.volume * 100)}%
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.volume}
              onChange={(e) => update({ volume: e.target.valueAsNumber })}
            />
          </label>
          <label>
            {t("Speed")} · {settings.speed}×
            <input
              type="range"
              min="0.75"
              max="1.4"
              step="0.05"
              value={settings.speed}
              onChange={(e) => update({ speed: e.target.valueAsNumber })}
            />
          </label>
          {failed && <small role="status">{t("Voice unavailable")}</small>}
        </>
      )}
    </section>
  );
});
