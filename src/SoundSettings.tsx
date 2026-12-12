import { useState } from "react";
import {
  clipsByEvent,
  customSound,
  playMove,
  setCustomSound,
  type SoundEvent,
} from "./sound";

export function SoundSettings({
  t,
  enabled,
}: {
  t: (s: string) => string;
  enabled: boolean;
}) {
  const [event, select] = useState<SoundEvent>("Move");
  const [busy, wait] = useState(false);
  const [error, fail] = useState("");
  const [custom, setCustom] = useState(() => customSound(event));
  async function change(file?: File) {
    wait(true);
    fail("");
    try {
      await setCustomSound(event, file);
      setCustom(customSound(event));
      await playMove(clipsByEvent[event], true);
    } catch {
      fail(
        t(
          "Cannot save sound. Try a short audio file or check browser storage.",
        ),
      );
    } finally {
      wait(false);
    }
  }
  return (
    <details className="sounds">
      <summary>{t("Custom sounds")}</summary>
      <fieldset disabled={busy}>
        <div className="row">
          <select
            aria-label={t("Sound event")}
            value={event}
            onChange={(e) => {
              const next = Object.keys(clipsByEvent).find(
                (key): key is SoundEvent => key === e.target.value,
              );
              if (next) {
                select(next);
                setCustom(customSound(next));
                fail("");
              }
            }}
          >
            {Object.keys(clipsByEvent).map((key) => (
              <option key={key} value={key}>
                {t(key)}
              </option>
            ))}
          </select>
          <button
            disabled={!enabled}
            onClick={() => void playMove(clipsByEvent[event], true)}
          >
            {t("Preview")}
          </button>
          <button disabled={!custom} onClick={() => void change()}>
            {t("Reset")}
          </button>
        </div>
        <label>
          {custom ? t("Custom") : t("Stock")} · ≤ 300 KB · ≤ 3 s
          <input
            type="file"
            accept="audio/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void change(file);
            }}
          />
        </label>
        {error && <p role="alert">{error}</p>}
      </fieldset>
    </details>
  );
}
