import { useEffect, useRef, useState, type RefObject } from "react";
import { Volume2, VolumeX } from "lucide-react";

export function CoachVoice({
  message,
  language,
  pitch,
  paused,
  t,
}: {
  message: RefObject<HTMLDivElement | null>;
  language: string;
  pitch: number;
  paused: boolean;
  t: (key: string) => string;
}) {
  const [enabled, setEnabled] = useState(false);
  const [failed, setFailed] = useState(false);
  const last = useRef("");
  const current = useRef<SpeechSynthesisUtterance | null>(null);
  const supported =
    !!window.speechSynthesis && !!window.SpeechSynthesisUtterance;
  useEffect(
    () => () => {
      if (current.current) {
        current.current = null;
        window.speechSynthesis.cancel();
      }
    },
    [],
  );
  useEffect(() => {
    if (!supported) return;
    const text = enabled && !paused ? message.current?.innerText.trim() : "";
    const key = text ? JSON.stringify([language, pitch, text]) : "";
    if (last.current === key) return;
    last.current = key;
    const synth = window.speechSynthesis;
    if (current.current) {
      current.current = null;
      synth.cancel();
    }
    if (!text) return;
    const line = new SpeechSynthesisUtterance(text);
    line.lang = language;
    line.pitch = pitch;
    const voices = synth
      .getVoices()
      .filter((v) => v.lang.split(/[-_]/)[0] === language);
    line.voice = voices.find((v) => v.localService) ?? voices[0] ?? null;
    current.current = line;
    line.onend = () => {
      if (current.current === line) current.current = null;
    };
    line.onerror = () => {
      if (current.current === line) {
        current.current = null;
        setFailed(true);
        setEnabled(false);
      }
    };
    synth.speak(line);
  });
  return (
    <>
      <button
        type="button"
        title={t("Coach voice")}
        aria-pressed={enabled}
        disabled={!supported}
        onClick={() => {
          setFailed(false);
          setEnabled(!enabled);
        }}
      >
        {enabled ? <Volume2 /> : <VolumeX />}
        {t("Coach voice")}
      </button>
      {(!supported || failed) && (
        <small role="status">{t("Voice unavailable")}</small>
      )}
    </>
  );
}
