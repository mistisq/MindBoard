import { MoveGuide } from "./MoveIcon";
import { BoardPicker } from "./Setup";
import type { Theme } from "./themes";
import { useRef, useState } from "react";
import {
  ArrowRightLeft,
  ArrowDownUp,
  Menu,
  ScanEye,
  History,
  ChartColumn,
  Plus,
  Palette,
  Settings,
  X,
} from "lucide-react";
import { Piece, styles, type PieceStyle } from "./Piece";

export function GameMenu({
  t,
  style,
  choose,
  theme,
  chooseTheme,
  newGame,
  flip,
  customize,
  settings,
  transfer,
  myGames,
  vision,
  profile,
}: {
  t: (key: string) => string;
  style: PieceStyle;
  theme: Theme;
  chooseTheme: (theme: Theme) => void;
  choose: (style: PieceStyle) => void;
  newGame: () => void;
  flip: () => void;
  customize: () => void;
  settings: () => void;
  transfer: () => void;
  vision: () => void;
  myGames: () => void;
  profile?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const actions = [
    [Plus, "New game", newGame],
    [ScanEye, "Board vision", vision],
    [History, "My games", myGames],
    ...(profile ? [[ChartColumn, "My profile", profile] as const] : []),
    [ArrowDownUp, "Flip board", flip],
    [ArrowRightLeft, "Import / Export", transfer],
    [Palette, "Themes", customize],
    [Settings, "Settings", settings],
  ] as const;
  return (
    <>
      <button
        title={t("Menu")}
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        <Menu />
      </button>
      <dialog
        onClose={() => setOpen(false)}
        className="gameMenu"
        ref={dialog}
        aria-label={t("Menu")}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        {open && (
          <article>
            <h2>
              {t("Menu")}
              <span className="spacer" />
              <button
                title={t("Close")}
                onClick={() => dialog.current?.close()}
              >
                <X />
              </button>
            </h2>
            <div className="menuActions">
              {actions.map(([Icon, key, action]) => (
                <button
                  key={key}
                  onClick={() => {
                    dialog.current?.close();
                    action();
                  }}
                >
                  <Icon />
                  {t(key)}
                </button>
              ))}
            </div>
            <MoveGuide t={t} />
            <BoardPicker theme={theme} choose={chooseTheme} t={t} />
            <h3>{t("Piece style")}</h3>
            <div className="pieceStyles">
              {styles.map((option) => (
                <button
                  key={option}
                  aria-pressed={style === option}
                  onClick={() => choose(option)}
                >
                  <span aria-hidden="true">
                    <Piece style={option} type="n" color="w" />
                    <Piece style={option} type="k" color="b" />
                  </span>
                  {t(option)}
                </button>
              ))}
            </div>
            <button className="primary" onClick={() => dialog.current?.close()}>
              {t("Back to board")}
            </button>
          </article>
        )}
      </dialog>
    </>
  );
}
