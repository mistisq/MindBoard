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
import {
  verifyAttempt,
  courses,
  puzzleIds,
  lessonIds,
} from "../chess/learning";
import { accuracy, type Candidate, type Grade } from "../chess/analysis";
import { explainMotifs } from "../chess/explain";
import { bots } from "../chess/coach";
import { usePosition, scoreText } from "./position";

type Answer = {
  text?: string;
  notice?: string;
  target?: string;
  report?: Grade[];
  arrow?: string;
  candidates?: Candidate[];
  move?: string;
};
import { browserSearch, request } from "./engine";
const tabs = ["Play", "Puzzles", "Lessons", "Review"];
const levels = bots.map((b) => b.name + " · " + b.elo);
function App() {
  const [depth, setDepth] = useState(8);
  const [configured, configure] = useState(false);
  const [feedback, enable] = useState(true);
  const [check, verify] = useState<Game>();
  const [variation, preview] = useState(0);
  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then((data) => configure(data.configured === true))
      .catch(() => {});
  }, []);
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
  const ids = mode === 1 ? puzzleIds : lessonIds;
  const course = courses[id];
  const game = learning ? practice : match;
  const n = game.moves.length,
    pos = ply ?? n;
  const current = {
    ...game,
    moves: game.moves.slice(0, pos),
    result: pos === n ? game.result : undefined,
  };
  const focus = answer.report?.[pos];
  const board = useMemo(() => {
    const b = replay(current);
    if (variation)
      for (const move of focus?.best.pv.slice(0, variation) ?? []) b.move(move);
    return b;
  }, [game, pos, variation, focus]);
  const live = usePosition(board, depth);
  const badge = variation
    ? undefined
    : (answer.report?.[pos - 1] ?? live?.last);
  const warn =
    !mode &&
    feedback &&
    check === match &&
    pos === n &&
    badge?.label === "Blunder";
  const checking = feedback && check === match && !live;
  const legal = useMemo(() => board.moves({ verbose: true }), [board]);
  const arrowFor = (san?: string) => legal.find((m) => m.san === san)?.lan;
  const bestArrow =
    mode === 3 ? arrowFor(focus?.best.pv[variation]) : answer.arrow;
  const danger =
    warn || (mode === 3 && !variation && (badge?.loss ?? 0) >= 100);
  const threat = danger ? arrowFor(badge?.reply?.san) : undefined;
  const origin = replay({ start: game.start, moves: [] });
  const done =
    learning &&
    (n === course.line.length || (pos === n && board.isCheckmate()));
  const over = board.isGameOver() || !!current.result;
  const thinking = !mode && pos === n && !over && side !== board.turn();
  const step = Math.floor(n / 2);
  const status = warn
    ? "Blunder"
    : variation
      ? "Best line"
      : board.isCheckmate()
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
    preview(0);
    pending.current?.abort();
    wait(false);
    respond({});
    setHint(0);
    fail("");
    ask("");
  }
  function jump(p: number) {
    preview(0);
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
          question: action === "coach" && !wrong ? query : "",
          depth,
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
    if (!thinking || checking || warn) return;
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
  }, [thinking, match, level, retry, checking, warn]);
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(".moves .activeMove");
    const scroll = el?.closest(".scroll");
    if (el && scroll) scroll.scrollTop = el.offsetTop - scroll.clientHeight / 2;
  }, [pos, mode]);
  async function play(san: string) {
    if (thinking || over || mode === 3 || pos !== n || done) return;
    clear();
    if (!learning) {
      const next = { ...game, moves: [...game.moves, san] };
      tick();
      verify(next);
      setMatch(next);
      return;
    }
    const ctrl = new AbortController();
    pending.current = ctrl;
    wait(true);
    try {
      const { next, result } = await verifyAttempt(
        game,
        id,
        san,
        browserSearch(ctrl.signal),
      );
      if (ctrl.signal.aborted) return;
      if (next) {
        tick();
        setPractice(next);
        respond({
          text:
            san +
            " · " +
            result.label +
            ". " +
            (result.motifs.join(" · ") || "You found the target move."),
        });
      } else {
        const refutation =
          result.loss >= 100 && result.reply
            ? " Black can play " + result.reply.pv.slice(0, 3).join(" ") + "."
            : "";
        respond({
          text: san + " misses the exercise goal." + refutation + " Try again.",
        });
      }
    } catch {
      if (!ctrl.signal.aborted)
        respond({ text: "Could not verify this move. Try again." });
    } finally {
      if (!ctrl.signal.aborted) wait(false);
    }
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
            {l} · {bots[i].style}
          </option>
        ))}
      </select>
    </label>
  );
  const player = (top: boolean) => {
    const human = flip === (!learning && side === "b") ? !top : top;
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
          <>
            <span className="eval" title="White evaluation">
              {scoreText(live?.score)}
            </span>
            <span className="turn" aria-live="polite">
              {status}
            </span>
          </>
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
            score={live?.score}
            badge={!learning ? badge : undefined}
            arrow={bestArrow}
            threat={threat}
            flip={flip}
            target={pos === n ? answer.target : undefined}
            play={play}
            locked={
              (learning && busy) ||
              over ||
              thinking ||
              mode === 3 ||
              pos !== n ||
              done
            }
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
                    ids.includes(i) && (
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
                    {course.title.startsWith("Mate in") && n
                      ? "Find the shortest forced mate."
                      : course.steps[step]}
                  </>
                )}
              </p>
              <div className="row">
                <button onClick={() => navigate(mode, id)}>Retry</button>
                <button
                  className="primary"
                  onClick={() =>
                    navigate(mode, ids[(ids.indexOf(id) + 1) % ids.length])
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
              {warn ? (
                <>
                  That move is a blunder. {explainMotifs(badge.motifs)}
                  {badge.reply &&
                    "Your opponent can play " +
                      badge.reply.pv.slice(0, 3).join(" ") +
                      ". "}
                  Try {badge.best.san} instead.
                </>
              ) : (
                answer.text ||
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
                  "Use a hint to plan your next move, or explore why the last move works."
                ) : (
                  <>
                    Welcome! I’m your AI chess coach. I’ll help you understand
                    each move and improve your game.
                  </>
                ))
              )}
              {answer.notice && <small>{answer.notice}</small>}
            </div>
            {warn && (
              <div className="row">
                <button className="primary" onClick={undo}>
                  Retry move
                </button>
                <button onClick={() => verify(undefined)}>Play on</button>
              </div>
            )}
            {answer.report && (
              <div className="analysis">
                <strong>
                  Accuracy · White {accuracy(answer.report, "w")} · Black{" "}
                  {accuracy(answer.report, "b")}
                </strong>
                {focus && (
                  <>
                    <p>
                      {focus.san} · {focus.label} ·{" "}
                      {focus.loss > 9000
                        ? "Mate swing"
                        : focus.loss + " cp lost"}{" "}
                      · Win chance lost {focus.swing.toFixed(1)} pp
                      <br />
                      {explainMotifs(focus.motifs) || focus.motifs.join(" · ")}
                    </p>
                    Best line <button onClick={() => preview(0)}>Reset</button>
                    {focus.best.pv.map((san, i) => (
                      <button
                        key={i}
                        className={variation === i + 1 ? "selected" : ""}
                        onClick={() => preview(i + 1)}
                      >
                        {san}
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}
            {answer.candidates?.length ? (
              <div className="analysis">
                <strong>Top moves · side to move</strong>
                {answer.candidates.map((c) => (
                  <div key={c.san}>
                    {scoreText(c.score)} &nbsp; {c.pv.slice(0, 4).join(" ")}
                  </div>
                ))}
              </div>
            ) : null}
            {mode !== 3 && !warn && (
              <>
                <div className="row">
                  <button
                    className="primary"
                    disabled={busy || thinking || over || done || pos !== n}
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
                {configured && (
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
                )}
              </>
            )}
            {!mode && (
              <label className="feedback">
                <input
                  type="checkbox"
                  checked={feedback}
                  onChange={(e) => {
                    enable(e.target.checked);
                    verify(undefined);
                  }}
                />
                Coach Feedback
              </label>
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
                        {t.san === t.best.san || t.label === "Good"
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
                    <p className="settings">
                      Analysis depth{" "}
                      <select
                        aria-label="Analysis depth"
                        value={depth}
                        onChange={(e) => {
                          setDepth(+e.target.value);
                          clear();
                          if (mode === 3) {
                            seek(undefined);
                          }
                        }}
                      >
                        {[6, 8, 10, 12].map((d) => (
                          <option key={d}>{d}</option>
                        ))}
                      </select>
                    </p>
                    <button onClick={() => setSound(!sound)}>
                      Sound {sound ? "on" : "off"}
                    </button>
                    <button onClick={io}>Import / Export</button>
                    <p>
                      Stockfish runs locally. Ratings are estimates. Only
                      submitted questions send the position to a configured
                      coach.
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
