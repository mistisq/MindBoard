import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  X,
  Settings,
  Infinity as Unlimited,
  Zap,
  Timer,
  Hourglass,
  Shuffle,
  Plus,
} from "lucide-react";
import { controls } from "../chess/clock";
import { Piece, styles, type PieceStyle } from "./Piece";
import { boards, themes, type Theme } from "./themes";
import { languages } from "./locales";
import { isLanguage, type Language } from "./language";

const timeIcons = { Unlimited, Bullet: Zap, Blitz: Timer, Rapid: Hourglass };
function timeIcon(name: keyof typeof timeIcons) {
  const Icon = timeIcons[name];
  return <Icon aria-hidden />;
}
export function Languages({
  value,
  change,
  t,
}: {
  value: Language;
  change: (language: Language) => void;
  t: (key: string) => string;
}) {
  return (
    <select
      aria-label={t("Language")}
      value={value}
      onChange={(e) => isLanguage(e.target.value) && change(e.target.value)}
    >
      {Object.entries(languages).map(([code, name]) => (
        <option key={code} lang={code} value={code}>
          {name}
        </option>
      ))}
    </select>
  );
}

export function BoardPicker({
  theme,
  choose,
  t,
}: {
  theme: Theme;
  choose: (theme: Theme) => void;
  t: (key: string) => string;
}) {
  return (
    <label>
      {t("Board style")}
      <select value={theme} onChange={(e) => choose(e.target.value as Theme)}>
        {themes.map((name) => (
          <option key={name} value={name}>
            {t(name)}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Setup({
  visible,
  settings,
  coordinates,
  toggleCoordinates,
  sound,
  toggleSound,
  navigation,
  welcome,
  t,
  difficulty,
  languages,
  theme,
  chooseTheme,
  style,
  chooseStyle,
  close,
  start,
}: {
  visible: boolean;
  settings: () => void;
  coordinates: boolean;
  toggleCoordinates: () => void;
  sound: boolean;
  toggleSound: () => void;
  navigation: ReactNode;
  welcome: boolean;
  t: (key: string) => string;
  difficulty: ReactNode;
  languages: ReactNode;
  theme: Theme;
  chooseTheme: (theme: Theme) => void;
  style: PieceStyle;
  chooseStyle: (value: PieceStyle) => void;
  close: () => void;
  start: (color: "w" | "b", minutes: number) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (visible) ref.current?.showModal();
    else ref.current?.close();
  }, [visible]);
  const [minutes, setMinutes] = useState<number>(0);
  const [custom, setCustom] = useState(false);
  const [duration, setDuration] = useState("15");
  const invalid =
    custom &&
    (!Number.isInteger(Number(duration)) ||
      Number(duration) < 1 ||
      Number(duration) > 180);
  const back = ["r", "n", "b", "q", "k", "b", "n", "r"] as const;
  return (
    <dialog
      className="setup"
      aria-labelledby="setup-title"
      ref={ref}
      onCancel={close}
    >
      <div className="setupBar">
        <div className="brand">
          <img src="/raven.svg" alt="" />
          MistiChess
        </div>
        {languages}
        <button title={t("Close")} onClick={close}>
          <X />
        </button>
        {navigation}
      </div>
      <div className="setupBody">
        <div className="appearance">
          <div className="sample" aria-hidden="true">
            {Array.from({ length: 64 }, (_, i) => {
              const row = Math.floor(i / 8),
                file = i % 8;
              const type =
                row === 0 || row === 7
                  ? back[file]
                  : row === 1 || row === 6
                    ? "p"
                    : null;
              return (
                <span
                  key={i}
                  className={(row + file) % 2 ? "dark" : "light"}
                  style={{
                    background: boards[theme][(row + file) % 2],
                    color: boards[theme][1 - ((row + file) % 2)],
                  }}
                >
                  {coordinates && file === 0 && <small>{8 - row}</small>}
                  {coordinates && row === 7 && (
                    <small className="file">{"abcdefgh"[file]}</small>
                  )}
                  {type && (
                    <Piece
                      style={style}
                      color={row < 2 ? "b" : "w"}
                      type={type}
                    />
                  )}
                </span>
              );
            })}
          </div>
          <div className="pickers">
            <BoardPicker theme={theme} choose={chooseTheme} t={t} />
            <label>
              {t("Piece style")}
              <select
                value={style}
                onChange={(e) => chooseStyle(e.target.value as PieceStyle)}
              >
                {styles.map((s) => (
                  <option key={s} value={s}>
                    {t(s)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="preferences">
            <button
              role="switch"
              aria-checked={coordinates}
              onClick={toggleCoordinates}
            >
              {t("Coordinates")}
            </button>
            <button role="switch" aria-checked={sound} onClick={toggleSound}>
              {t("Sounds")}
            </button>
          </div>
        </div>
        <div className="setupOptions">
          <div className="welcomeRow">
            <h1 id="setup-title">{t(welcome ? "Welcome!" : "New game")}</h1>
            <button onClick={settings}>
              <Settings />
              {t("Settings")}
            </button>
          </div>
          <div className="opponent">
            {t("Opponent difficulty")}
            {difficulty}
          </div>
          <h3>{t("Time control")}</h3>
          <div className="times">
            {controls.map((c) => (
              <button
                key={c.name}
                aria-pressed={!custom && minutes === c.minutes}
                onClick={() => {
                  setCustom(false);
                  setMinutes(c.minutes);
                }}
              >
                <span>{t(c.name)}</span>
                {timeIcon(c.name)}
                <strong>{c.minutes ? c.minutes + " + 0" : "∞"}</strong>
              </button>
            ))}
          </div>
          <div className="customClock">
            {custom && (
              <label>
                <input
                  aria-label={t("Custom")}
                  type="number"
                  min="1"
                  max="180"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  aria-invalid={invalid}
                />{" "}
                min {invalid && "(1–180)"}
              </label>
            )}
            <button aria-pressed={custom} onClick={() => setCustom(!custom)}>
              <Plus />
              {t("Custom")}
            </button>
          </div>
          <p>
            {t(
              welcome
                ? "Choose a side to play."
                : "Choose your side. Starting replaces this match.",
            )}
          </p>
          <div className="sides">
            {(["w", "random", "b"] as const).map((color) => (
              <button
                key={color}
                disabled={invalid}
                onClick={() =>
                  start(
                    color === "random"
                      ? Math.random() < 0.5
                        ? "w"
                        : "b"
                      : color,
                    custom ? Number(duration) : minutes,
                  )
                }
              >
                {color === "random" ? (
                  <>
                    <Shuffle />
                    {t("Random side")}
                  </>
                ) : (
                  <>
                    <Piece style={style} color={color} type="k" />
                    {t(color === "w" ? "White" : "Black")}
                  </>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </dialog>
  );
}
