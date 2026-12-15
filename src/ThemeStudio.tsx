import { useEffect, useRef, useState } from "react";
import { Chess, SQUARES } from "chess.js";
import { ArrowLeft, Play, Upload, RotateCcw } from "lucide-react";
import { Piece, pieceSets, colorSets, type PieceStyle } from "./Piece";
import { boards, themes, type Theme } from "./themes";
import {
  soundEvents,
  customSound,
  clipsByEvent,
  playMove,
  readSound,
  saveSounds,
  type SoundDraft,
  type SoundEvent,
} from "./sound";

const initialBoard = new Chess();
const tabs = ["Boards", "Pieces", "Sounds"] as const;
type Appearance = {
  theme: Theme;
  pieceStyle: PieceStyle;
  coordinates: boolean;
};
type Translate = (text: string) => string;

function Preview({
  value,
  flip,
  t,
}: {
  value: Appearance;
  flip: boolean;
  t: Translate;
}) {
  const { theme, pieceStyle, coordinates } = value;
  const squares = flip ? [...SQUARES].reverse() : SQUARES;
  return (
    <div className="themePreview">
      <div className="sampleBoard" aria-hidden="true">
        {squares.map((square, i) => {
          const piece = initialBoard.get(square);
          return (
            <div
              key={square}
              style={{
                backgroundColor: boards[theme][(i + Math.floor(i / 8)) % 2],
              }}
            >
              {coordinates && (
                <>
                  {i < 8 && <small className="north">{square[0]}</small>}
                  {i >= 56 && <small className="south">{square[0]}</small>}
                  {i % 8 === 0 && <small className="west">{square[1]}</small>}
                  {i % 8 === 7 && <small className="east">{square[1]}</small>}
                </>
              )}
              {piece && (
                <span key={pieceStyle}>
                  <Piece
                    style={pieceStyle}
                    color={piece.color}
                    type={piece.type}
                  />
                </span>
              )}
            </div>
          );
        })}
      </div>
      <div aria-live="polite">
        {t("Preview")} · {t(theme)} · {t(pieceStyle)}
      </div>
    </div>
  );
}

export function ThemeStudio({
  initial,
  close,
  apply,
  flip,
  t,
  enabled,
  toggleSound,
}: {
  initial: Appearance;
  close: () => void;
  apply: (value: Appearance) => void;
  flip: boolean;
  t: Translate;
  enabled: boolean;
  toggleSound: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [tab, select] = useState<(typeof tabs)[number]>("Boards");
  const [value, set] = useState(initial);
  const [draft, edit] = useState<SoundDraft>({});
  const [busy, wait] = useState(false);
  const [error, fail] = useState("");
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const message = t(
    "Cannot save sound. Try a short audio file or check browser storage.",
  );
  async function upload(event: SoundEvent, file: File) {
    wait(true);
    fail("");
    try {
      const clip = await readSound(file);
      edit((prev) => ({ ...prev, [event]: clip }));
      if (dialog.current?.open) await playMove(clipsByEvent[event], true, clip);
    } catch {
      fail(message);
    } finally {
      wait(false);
    }
  }
  function pieceButton(name: PieceStyle) {
    return (
      <button
        key={name}
        aria-pressed={value.pieceStyle === name}
        onClick={() => set({ ...value, pieceStyle: name })}
      >
        <span className="knights">
          <Piece style={name} color="w" type="n" />
          <Piece style={name} color="b" type="n" />
        </span>
        {t(name)}
      </button>
    );
  }
  function commit() {
    try {
      saveSounds(draft);
    } catch {
      fail(message);
      return;
    }
    apply(value);
  }
  return (
    <dialog
      className="studio"
      aria-label={t("Themes")}
      ref={dialog}
      onCancel={close}
    >
      <div className="studioTop">
        <div>
          <strong>
            <img src="/raven.jpg" alt="" />
            MistiChess
          </strong>
          <span>{t("Themes")}</span>
          <button onClick={close}>
            <ArrowLeft />
            {t("Back to Game")}
          </button>
        </div>
      </div>
      <div className="studioBody">
        <Preview value={value} flip={flip} t={t} />
        <div className="themePanel">
          <div className="themeTabs">
            {tabs.map((name) => (
              <button
                key={name}
                aria-pressed={tab === name}
                onClick={() => select(name)}
              >
                {t(name)}
              </button>
            ))}
          </div>
          <div className="themeOptions" key={tab}>
            {tab === "Sounds" ? (
              <>
                <div className="soundIntro">
                  <span>{t("Custom sounds")} · ≤ 300 KB · ≤ 3 s</span>
                  <button onClick={toggleSound}>
                    {t(enabled ? "Sound on" : "Enable sound")}
                  </button>
                </div>
                {soundEvents.map((event) => {
                  const custom =
                    draft[event] === undefined
                      ? customSound(event)
                      : !!draft[event];
                  return (
                    <div className="eventSound" key={event}>
                      <div>
                        {t(event)}
                        <small>{t(custom ? "Custom" : "Stock")}</small>
                      </div>
                      <button
                        disabled={!enabled || busy}
                        title={t("Preview") + " · " + t(event)}
                        onClick={() =>
                          void playMove(clipsByEvent[event], true, draft[event])
                        }
                      >
                        <Play />
                      </button>
                      <label>
                        <Upload />
                        {t("Upload")}
                        <input
                          aria-label={t(event)}
                          disabled={busy}
                          type="file"
                          accept="audio/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            if (file) void upload(event, file);
                          }}
                        />
                      </label>
                      <button
                        disabled={!custom || busy}
                        title={t("Reset") + " · " + t(event)}
                        onClick={() => {
                          edit({ ...draft, [event]: null });
                          fail("");
                        }}
                      >
                        <RotateCcw />
                      </button>
                    </div>
                  );
                })}
              </>
            ) : (
              <>
                <div className="themeIntro">
                  {t(
                    tab === "Boards"
                      ? "Select a board style"
                      : "Select a piece style",
                  )}
                </div>
                <div className="themeGrid">
                  {tab === "Boards"
                    ? themes.map((name) => {
                        const [light, dark] = boards[name];
                        return (
                          <button
                            key={name}
                            aria-pressed={value.theme === name}
                            onClick={() => set({ ...value, theme: name })}
                          >
                            <span
                              style={{
                                background: `conic-gradient(${light} 25%, ${dark} 0 50%, ${light} 0 75%, ${dark} 0)`,
                              }}
                            />
                            {t(name)}
                          </button>
                        );
                      })
                    : pieceSets.map(pieceButton)}
                </div>
                {tab === "Pieces" && (
                  <details
                    className="moreColors"
                    open={colorSets.some((name) => name === initial.pieceStyle)}
                  >
                    <summary>{t("Additional colors")}</summary>
                    <div className="themeGrid">
                      {colorSets.map(pieceButton)}
                    </div>
                  </details>
                )}
              </>
            )}
          </div>
          {error && <div role="alert">{error}</div>}
          <div className="themeFooter">
            <label>
              <input
                type="checkbox"
                checked={value.coordinates}
                onChange={(e) =>
                  set({ ...value, coordinates: e.target.checked })
                }
              />
              {t("Coordinates")}
            </label>
            <button
              disabled={busy}
              onClick={() => {
                set(initial);
                edit({});
                fail("");
              }}
            >
              {t("Reset")}
            </button>
            <button disabled={busy} onClick={commit}>
              {t("Apply")}
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
