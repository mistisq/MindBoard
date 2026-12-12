import { useMemo, useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Swords,
  Puzzle,
  BookOpen,
  ChartNoAxesColumn,
  Volume2,
  VolumeX,
  Settings,
  ChevronDown,
  Undo2,
  ArrowDownUp,
  Sparkles,
  Lightbulb,
  SendHorizontal,
  ListOrdered,
  ArrowRightLeft,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Plus,
  X,
  ChessKnight,
  Bot,
  UserRound,
  MessageCircleQuestion,
  History,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "./style.css";
import { Board } from "./Board";
import { Owl } from "./Owl";
import { initial, parseGame, replay, type Game } from "../chess/game";
import { attempt, courses } from "../chess/learning";
import type { review } from "../server/engine";

type Answer = {
  text?: string;
  notice?: string;
  target?: string;
  report?: Awaited<ReturnType<typeof review>>;
  move?: string;
};
async function request(data: object, signal?: AbortSignal): Promise<Answer> {
  const res = await fetch("/api/chess", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    signal,
  });
  const json = await res.json();
  if (!res.ok) throw Error(json.error);
  return json;
}
const tabs = ["Play", "Puzzles", "Lessons", "Review"];
const levels = ["Beginner", "Intermediate", "Advanced"];
function App() {
  const [mode, setMode] = useState(0),
    [id, setId] = useState(0);
  const [match, setMatch] = useState(initial),
    [practice, setPractice] = useState(initial);
  const [level, setLevel] = useState(1),
    [flip, setFlip] = useState(false);
  const [side, setSide] = useState("w"),
    [sound, setSound] = useState(true);
  const [modal, show] = useState(""),
    [input, edit] = useState(""),
    [error, fail] = useState("");
  const [ply, seek] = useState<number>(),
    [hint, setHint] = useState(0),
    [query, ask] = useState("");
  const [answer, respond] = useState<Answer>({}),
    [busy, wait] = useState(false),
    [retry, setRetry] = useState(0);
  const pending = useRef<AbortController | null>(null);
  const learning = mode === 1 || mode === 2;
  const course = courses[id];
  const game = learning ? practice : match;
  const n = game.moves.length,
    pos = ply ?? n;
  const current = {
    ...game,
    moves: game.moves.slice(0, pos),
    result: pos === n ? game.result : undefined,
  };
  const board = useMemo(() => replay(current), [game, pos]);
  const origin = replay({ start: game.start, moves: [] });
  const done = learning && n === course.line.length;
  const over = board.isGameOver() || !!current.result;
  const thinking = !mode && pos === n && !over && side !== board.turn();
  const step = Math.floor(n / 2);
  const status = board.isCheckmate()
    ? "Checkmate · " + (board.turn() === "w" ? "Black" : "White") + " wins"
    : board.isDraw()
      ? "Draw"
      : current.result
        ? "Result " + current.result
        : pos !== n || mode === 3
          ? "Move " + pos
          : done
            ? "Completed"
            : thinking
              ? "Thinking…"
              : board.inCheck()
                ? "In check"
                : "Your turn";
  function clear() {
    pending.current?.abort();
    wait(false);
    respond({});
    setHint(0);
    fail("");
    ask("");
  }
  function jump(p: number) {
    if (mode !== 3) clear();
    seek(p === n ? undefined : p);
  }
  function start(g = initial, color = "w") {
    clear();
    setMode(0);
    setMatch(g);
    seek(undefined);
    setSide(color);
    setFlip(color === "b");
    show("");
  }
  function navigate(m: number, index = m === 2 ? 4 : 0) {
    clear();
    seek(undefined);
    setMode(m);
    setId(index);
    setFlip(m === 0 && side === "b");
    if (m === 1 || m === 2)
      setPractice({ start: courses[index].start, moves: [] });
    if (m === 3 && match.moves.length) void coach("review", undefined, match);
  }
  async function coach(action: string, wrong?: string, g: Game = current) {
    pending.current?.abort();
    const ctrl = new AbortController();
    pending.current = ctrl;
    const stage = (hint % 3) + 1;
    if (action === "hint") setHint(stage);
    wait(true);
    ask("");
    respond(wrong ? { text: wrong + " misses the goal. Try again." } : {});
    try {
      const result = await request(
        {
          action,
          game: g,
          stage,
          wrong,
          course: learning && action !== "review" ? id : undefined,
          question: query,
        },
        ctrl.signal,
      );
      if (!ctrl.signal.aborted) respond(result);
    } catch {
      if (!ctrl.signal.aborted)
        respond({ text: "Could not analyze this position. Please retry." });
    } finally {
      if (!ctrl.signal.aborted) wait(false);
    }
  }
  function tick() {
    if (!sound || !window.AudioContext) return;
    const a = new AudioContext(),
      o = a.createOscillator(),
      v = a.createGain();
    o.frequency.value = 330;
    v.gain.setValueAtTime(0.075, a.currentTime);
    v.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.09);
    o.connect(v).connect(a.destination);
    o.start();
    o.stop(a.currentTime + 0.1);
    o.onended = () => void a.close();
  }
  useEffect(() => {
    if (!thinking) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const { move } = await request(
          { action: "play", level, game: match },
          ctrl.signal,
        );
        if (!ctrl.signal.aborted && move) {
          const next = { ...match, moves: [...match.moves, move] };
          replay(next);
          setMatch(next);
          clear();
          tick();
        }
      } catch {
        if (!ctrl.signal.aborted) fail("Opponent unavailable.");
      }
    }, 350);
    return () => {
      ctrl.abort();
      clearTimeout(timer);
    };
  }, [thinking, match, level, retry]);
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(".moves .activeMove");
    const scroll = el?.closest(".scroll");
    if (el && scroll) scroll.scrollTop = el.offsetTop - scroll.clientHeight / 2;
  }, [pos, mode]);
  function play(san: string) {
    if (thinking || over || mode === 3 || pos !== n || done) return;
    const next = learning
      ? attempt(game, id, san)
      : { ...game, moves: [...game.moves, san] };
    if (!next) {
      void coach("coach", san);
      return;
    }
    tick();
    clear();
    if (learning) setPractice(next);
    else setMatch(next);
  }
  function undo() {
    clear();
    seek(undefined);
    const count = learning
      ? n % 2
        ? 1
        : 2
      : replay(game).turn() === side
        ? 2
        : 1;
    const next = {
      ...game,
      moves: game.moves.slice(0, Math.max(0, n - count)),
      result: undefined,
    };
    if (learning) setPractice(next);
    else setMatch(next);
  }
  const piece = (color: string) => <span className={"disc " + color} />;
  const difficulty = (
    <label className="level">
      {levels[level]} <ChevronDown size={14} />
      <select
        aria-label="Difficulty"
        value={level}
        onChange={(e) => {
          setLevel(+e.target.value);
          fail("");
        }}
      >
        {levels.map((l, i) => (
          <option key={l} value={i}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
  const player = (top: boolean) => {
    const human = flip === (side === "b") ? !top : top;
    const color = flip === top ? "white" : "black";
    return (
      <div className="player">
        <div className={"avatar " + (human ? "human" : "")}>
          {human ? <UserRound /> : <Bot />}
        </div>
        <strong>
          {mode === 3
            ? color
            : human
              ? "You"
              : learning
                ? "Practice partner"
                : "MindBot"}
        </strong>
        {!human && !mode
          ? difficulty
          : mode !== 3 && (
              <span className="side">
                {piece(color)}
                {color}
              </span>
            )}
        <div className="spacer" />
        {top ? (
          <>
            <button
              title="Take back"
              disabled={!n || mode === 3}
              onClick={undo}
            >
              <Undo2 />
            </button>
            <button title="Flip board" onClick={() => setFlip(!flip)}>
              <ArrowDownUp />
            </button>
          </>
        ) : (
          <span className="turn" aria-live="polite">
            {status}
          </span>
        )}
      </div>
    );
  };
  const io = () => {
    edit("");
    fail("");
    show("Import / Export");
  };
  return (
    <>
      <header>
        <div className="bar">
          <div className="brand">
            <ChessKnight />
            Mindboard
          </div>
          <nav>
            {[Swords, Puzzle, BookOpen, ChartNoAxesColumn].map((Icon, i) => (
              <button
                key={i}
                className={mode === i ? "active" : ""}
                onClick={() => navigate(i)}
              >
                <Icon />
                {tabs[i]}
              </button>
            ))}
          </nav>
          <div className="actions">
            <button
              title={sound ? "Mute" : "Enable sound"}
              onClick={() => setSound(!sound)}
            >
              {sound ? <Volume2 /> : <VolumeX />}
            </button>
            <button title="Settings" onClick={() => show("Settings")}>
              <Settings />
            </button>
          </div>
        </div>
      </header>
      <main>
        <section>
          {player(true)}
          <Board
            key={board.fen() + mode + id}
            board={board}
            flip={flip}
            target={pos === n ? answer.target : undefined}
            play={play}
            locked={over || thinking || mode === 3 || pos !== n || done}
          />
          {player(false)}
          {error && !modal && (
            <button
              onClick={() => {
                fail("");
                setRetry(retry + 1);
              }}
            >
              {error} Retry
            </button>
          )}
        </section>
        <aside>
          {learning && (
            <article>
              <select
                className="course"
                aria-label="Exercise"
                value={id}
                onChange={(e) => navigate(mode, +e.target.value)}
              >
                {courses.map(
                  (c, i) =>
                    i < 4 === (mode === 1) && (
                      <option key={i} value={i}>
                        {c.title}
                      </option>
                    ),
                )}
              </select>
              <p>
                {done ? (
                  "Well played! " + course.why
                ) : (
                  <>
                    Step {step + 1} of {Math.ceil(course.line.length / 2)} ·{" "}
                    {course.steps[step]}
                  </>
                )}
              </p>
              <div className="row">
                <button onClick={() => navigate(mode, id)}>Retry</button>
                <button
                  className="primary"
                  onClick={() =>
                    navigate(
                      mode,
                      id === (mode === 1 ? 3 : 6)
                        ? mode === 1
                          ? 0
                          : 4
                        : id + 1,
                    )
                  }
                >
                  Next {mode === 1 ? "puzzle" : "lesson"}
                </button>
              </div>
            </article>
          )}
          <article className="coach">
            <h2>
              <Sparkles />
              {mode === 3 ? "Game review" : "AI Coach"}
            </h2>
            {!answer.text && !busy && !learning && mode === 0 && !n && <Owl />}
            <div
              className={!answer.text && !busy && !mode && !n ? "intro" : ""}
              aria-live="polite"
            >
              {answer.text ||
                (busy ? (
                  "Analyzing the position…"
                ) : mode === 3 ? (
                  "Play a game or import a PGN to review key moments."
                ) : learning ? (
                  "Ask for a hint or try a move on the board."
                ) : over ? (
                  "Game over. Review the turning points and find improvements."
                ) : thinking ? (
                  "Let’s see how MindBot responds."
                ) : n ? (
                  "Want to understand this position? Ask about a move or get a hint."
                ) : (
                  <>
                    Welcome! I’m your AI chess coach. I’ll help you understand
                    each move and improve your game.
                  </>
                ))}
              {answer.notice && <small>{answer.notice}</small>}
            </div>
            {mode !== 3 && (
              <>
                <div className="row">
                  <button
                    className="primary"
                    disabled={busy || thinking || over || done}
                    onClick={() => coach("hint")}
                  >
                    <Lightbulb />
                    {hint && hint < 3 ? "Next hint" : "Get a hint"}
                  </button>
                  <button
                    disabled={busy || thinking}
                    onClick={() => coach("coach")}
                  >
                    <MessageCircleQuestion />
                    Explain move
                  </button>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (query.trim()) void coach("coach");
                  }}
                >
                  <input
                    placeholder="Ask your coach…"
                    value={query}
                    maxLength={400}
                    onChange={(e) => ask(e.target.value)}
                  />
                  <button
                    title="Send question"
                    disabled={busy || thinking || !query.trim()}
                  >
                    <SendHorizontal />
                  </button>
                </form>
              </>
            )}
            {mode === 3 && n > 0 && !busy && !answer.report && (
              <button onClick={() => coach("review", undefined, game)}>
                Retry analysis
              </button>
            )}
          </article>
          <article className="history">
            <h2>
              <ListOrdered />
              {mode === 3 ? "Turning points" : "Move history"}
              <span className="spacer" />
              <button title="Import / Export" onClick={io}>
                <ArrowRightLeft />
              </button>
            </h2>
            <div className="scroll">
              {!n ? (
                <div className="empty">
                  <History />
                  Moves will appear here
                </div>
              ) : mode === 3 ? (
                <div>
                  {answer.report
                    ?.slice()
                    .sort((a, b) => b.loss - a.loss)
                    .map((t) => (
                      <button
                        className={
                          "point " + (pos === t.ply - 1 ? "activeMove" : "")
                        }
                        key={t.ply}
                        onClick={() => jump(t.ply - 1)}
                      >
                        <b>
                          {origin.moveNumber() +
                            Math.floor(
                              (t.ply - 1 + (origin.turn() === "b" ? 1 : 0)) / 2,
                            )}
                          {(t.ply % 2 === 1) === (origin.turn() === "w")
                            ? "."
                            : "..."}{" "}
                          {t.san} · {t.label}
                        </b>
                        {t.label === "Good"
                          ? t.motifs.join(", ")
                          : `Try ${t.best.san}. It ${t.best.idea}. ` +
                            (t.reply
                              ? "The move played allows " + t.reply.san + "."
                              : "")}
                      </button>
                    ))}
                </div>
              ) : (
                <div className="moves">
                  {game.moves.map((san, i) => {
                    const turn = origin;
                    const offset = turn.turn() === "b" ? 1 : 0;
                    const white = (i + offset) % 2 === 0;
                    return (
                      <div key={i} style={{ display: "contents" }}>
                        {(white || !i) && (
                          <span>
                            {turn.moveNumber() + Math.floor((i + offset) / 2)}.
                          </span>
                        )}
                        {!white && !i && <span>…</span>}
                        <button
                          onClick={() => jump(i + 1)}
                          className={i + 1 === pos ? "activeMove" : ""}
                        >
                          {san}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="controls">
              {[ChevronFirst, ChevronLeft, ChevronRight, ChevronLast].map(
                (Icon, i) => (
                  <button
                    key={i}
                    title={["Start", "Previous", "Next", "End"][i]}
                    disabled={i < 2 ? !pos : pos === n}
                    onClick={() => jump([0, pos - 1, pos + 1, n][i])}
                  >
                    <Icon />
                  </button>
                ),
              )}
            </div>
          </article>
          {!learning && (
            <button
              className="new"
              onClick={() => (over && !mode ? navigate(3) : show("New game"))}
            >
              {over && !mode ? (
                <>
                  <ChartNoAxesColumn />
                  Review game
                </>
              ) : (
                <>
                  <Plus />
                  New game
                </>
              )}
            </button>
          )}
        </aside>
      </main>
      {modal && (
        <div
          className="veil"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) show("");
          }}
        >
          <article role="dialog">
            <h2>
              {modal}
              <span className="spacer" />
              <button title="Close" onClick={() => show("")}>
                <X />
              </button>
            </h2>
            {modal === "Import / Export" ? (
              <>
                <p>
                  Export the displayed position or paste a game below. Import
                  replaces the current match and you play the side to move.
                </p>
                <div className="row">
                  <button onClick={() => edit(board.fen())}>Export FEN</button>
                  <button onClick={() => edit(board.pgn())}>Export PGN</button>
                </div>
                <textarea
                  aria-label="PGN or FEN"
                  placeholder="Paste PGN or FEN"
                  value={input}
                  onChange={(e) => edit(e.target.value)}
                  onFocus={(e) => e.target.select()}
                />
                {error && <p>{error}</p>}
                <button
                  className="primary"
                  onClick={() => {
                    try {
                      const g = parseGame(input);
                      start(g, replay(g).turn());
                    } catch {
                      fail("Invalid PGN or FEN. Check the position and moves.");
                    }
                  }}
                >
                  Import
                </button>
              </>
            ) : (
              <>
                <p>Opponent difficulty {difficulty}</p>
                {modal === "New game" ? (
                  <>
                    <p>Choose your side. Starting replaces this match.</p>
                    <div className="row">
                      <button onClick={() => start()}>
                        {piece("white")}White
                      </button>
                      <button onClick={() => start(initial, "b")}>
                        {piece("black")}Black
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <button onClick={() => setSound(!sound)}>
                      Sound {sound ? "on" : "off"}
                    </button>
                    <button onClick={io}>Import / Export</button>
                    <p>
                      Local analysis by Stockfish. Coach requests send the
                      position and your question to Gemini when configured.
                    </p>
                  </>
                )}
              </>
            )}
          </article>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
