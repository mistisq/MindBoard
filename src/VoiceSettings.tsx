import { memo, useEffect, useEffectEvent, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import {
  localVoices,
  preferences,
  profiles,
  selectVoice,
  shortLine,
  storageKey,
  type Preferences,
  type Speaker,
} from "./voices";

export const VoiceSettings = memo(function VoiceSettings({
  speaker,
  pitch,
  language,
  line,
  position,
  paused,
  t,
}: {
  speaker: Speaker;
  pitch: number;
  language: string;
  line: string;
  position: string;
  paused: boolean;
  t: (key: string) => string;
}) {
  const [settings, setSettings] = useState(preferences);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const [failed, setFailed] = useState(false);
  const current = useRef<SpeechSynthesisUtterance | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const synth = window.speechSynthesis;
  const key = speaker + "." + language;
  const choice = settings.choices[key];
  const voice = selectVoice(voices, language, speaker, choice);
  const active = settings.enabled && !paused && settings.volume > 0 && !!voice;

  function stop() {
    clearTimeout(timer.current);
    if (current.current) {
      current.current = null;
      synth.cancel();
      setSpeaking(false);
    }
  }
  useEffect(() => {
    if (!synth || !window.SpeechSynthesisUtterance) return;
    function refresh() {
      try {
        setVoices(localVoices(synth));
      } catch {
        setVoices([]);
      }
    }
    refresh();
    synth.addEventListener?.("voiceschanged", refresh);
    window.addEventListener("pagehide", stop);
    document.addEventListener("visibilitychange", stop);
    return () => {
      stop();
      synth.removeEventListener?.("voiceschanged", refresh);
      window.removeEventListener("pagehide", stop);
      document.removeEventListener("visibilitychange", stop);
    };
  }, [synth]);

  function update(patch: Partial<Preferences>) {
    stop();
    const next = { ...settings, ...patch };
    setSettings(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      /* Keep the session settings when storage is blocked. */
    }
  }

  function speak(text: string) {
    if (!active || document.hidden) return;
    const profile = profiles[speaker];
    setFailed(false);
    try {
      if (current.current) stop();
      else synth.cancel();
      clearTimeout(timer.current);
      const utterance = new SpeechSynthesisUtterance(shortLine(text));
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.pitch = pitch;
      utterance.rate = settings.speed * profile.rate;
      utterance.volume = settings.volume * profile.volume;
      current.current = utterance;
      utterance.onstart = () => {
        if (current.current === utterance) setSpeaking(true);
      };
      const finish = (error: boolean) => {
        if (current.current !== utterance) return;
        clearTimeout(timer.current);
        current.current = null;
        setSpeaking(false);
        setFailed(error);
      };
      utterance.onend = () => finish(false);
      utterance.onerror = () => finish(true);
      // Some engines drop the end event on interruption.
      timer.current = window.setTimeout(stop, 15000);
      synth.speak(utterance);
    } catch {
      stop();
      setFailed(true);
    }
  }

  const play = useEffectEvent(speak);
  const previous = useRef(line);
  useEffect(() => {
    stop();
    const changed = previous.current !== line;
    previous.current = line;
    if (
      !changed ||
      !active ||
      !line ||
      navigator.userActivation?.hasBeenActive === false
    )
      return;
    // Leave room for the final piece impact. Fast moves cancel this timer.
    timer.current = window.setTimeout(() => play(line), 560);
    return stop;
  }, [line, position, active]);

  if (!voice) return null;
  return (
    <section
      className="voiceSettings"
      data-speaking={speaking}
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
            onClick={() =>
              speak(line || t("Ask for a hint or try a move on the board."))
            }
          >
            {t("Test voice")}
          </button>
          <label>
            {t("Voice")} · {speaker}
            <select
              value={voice.voiceURI === choice ? choice : ""}
              onChange={(e) =>
                update({
                  choices: { ...settings.choices, [key]: e.target.value },
                })
              }
            >
              <option value="">{t("Automatic")}</option>
              {voices.map((v, i) => (
                <option key={i} value={v.voiceURI}>
                  {v.name} · {v.lang}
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
