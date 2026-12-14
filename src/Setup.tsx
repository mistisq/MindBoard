import { useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { BotIcon } from "./BotIcon";
import { controls } from "../chess/clock";
import { Piece, styles, type PieceStyle } from "./Piece";
import { boards, themes, type Theme } from "./themes";
import { languages } from "./locales";
import { isLanguage, type Language } from "./language";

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
    ref.current?.showModal();
  }, []);
  const [minutes, setMinutes] = useState<number>(0);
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
          <BotIcon elo={2400} />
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
                  style={{ background: boards[theme][(row + file) % 2] }}
                >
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
        </div>
        <div className="setupOptions">
          <h1 id="setup-title">{t(welcome ? "Welcome!" : "New game")}</h1>
          <div className="opponent">
            {t("Opponent difficulty")}
            {difficulty}
          </div>
          <h3>{t("Time control")}</h3>
          <div className="times">
            {controls.map((c) => (
              <button
                key={c.name}
                aria-pressed={minutes === c.minutes}
                onClick={() => setMinutes(c.minutes)}
              >
                {t(c.name)}
                <strong>{c.minutes ? c.minutes + " + 0" : "∞"}</strong>
              </button>
            ))}
          </div>
          <p>
            {t(
              welcome
                ? "Choose a side to play."
                : "Choose your side. Starting replaces this match.",
            )}
          </p>
          <div className="sides">
            {(["w", "b"] as const).map((color) => (
              <button key={color} onClick={() => start(color, minutes)}>
                <Piece style={style} color={color} type="k" />
                {t(color === "w" ? "White" : "Black")}
              </button>
            ))}
          </div>
        </div>
      </div>
    </dialog>
  );
}
