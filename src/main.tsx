import { basics, beginnerId } from "../chess/beginner";
import { BeginnerPanel, LessonPath } from "./LessonPath";
import { Vision } from "./Vision";
import { lessonTasks } from "../chess/lessonTasks";
import { readProgress, saveProgress, solve } from "./lessonProgress";
import { intents, type Intent, type Choices } from "../chess/intent";
import type { Color } from "chess.js";
import { MyProfile } from "./MyProfile";
import { causeOf, type LearnerMoves } from "../chess/insights";
import type { SavedGame } from "./archive";
import { MyGames } from "./MyGames";
import { archiveMatch, restoreReview, reviewGame } from "./gameReview";
import { DailyCard, useDaily } from "./Daily";
import { useEndless, EndlessPanel } from "./Endless";
import { themes } from "../chess/endless";
import { SoundSettings } from "./SoundSettings";
import { Setup, Languages } from "./Setup";
import { ThemeStudio } from "./ThemeStudio";
import { boards, savedCoordinates, savedTheme, type Theme } from "./themes";
import {
  startClock,
  remaining,
  settle,
  displayTime,
  type Clock,
} from "../chess/clock";
import {
  type ReactNode,
  memo,
  useLayoutEffect,
  useCallback,
  useMemo,
  useState,
  useEffect,
  useRef,
} from "react";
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
  Palette,
  ScanEye,
  UserRound,
  MessageCircleQuestion,
  History,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "./style.css";
import { enableSound, playMove, unlockAudio } from "./sound";
import { MoveIcon } from "./MoveIcon";
import { GameMenu } from "./GameMenu";
import { savedStyle } from "./Piece";
import { FrameMeter } from "./FrameMeter";
import { Board } from "./Board";
import { useGameGrades } from "./gameGrades";
import { BotIcon } from "./BotIcon";
import { Raven } from "./Raven";
import { reaction, mateReaction, inBook } from "./reaction";
import {
  initial,
  maxPlies,
  openMatch,
  advanceMatch,
  parseGame,
  replay,
  replayWithHistory,
  type Game,
} from "../chess/game";
import { courses, puzzleIds, openings, endgames } from "../chess/learning";
import {
  marks,
  accuracy,
  gameGrade,
  type Candidate,
  type Grade,
} from "../chess/analysis";
import { explainMotifs, purpose } from "../chess/explain";
import { minimumGames, positionKey, twinLevel } from "../chess/twin";
import { useTwin } from "./useTwin";
import { bots } from "../chess/coach";
import { usePosition, scoreText } from "./position";

import { useLanguage } from "./language";
import {
  blunderText,
  guidanceText,
  motifText,
  practiceText,
  type Guidance,
} from "./coachText";

type ArchivedReview = Pick<SavedGame, "color" | "level" | "submittedPlies"> & {
  game: Game;
};

type Answer = {
  guidance?: Guidance;
  attempt?: { result: Grade; correct: boolean; book: boolean };
  text?: string;
  notice?: string;
  target?: string;
  report?: Grade[];
  arrow?: string;
  candidates?: Candidate[];
  move?: string;
};
import { runJob, request } from "./engine";
const tabs = ["Play", "Puzzles", "Lessons", "Review"];

function Panel({
  title,
  settings,
  close,
  children,
}: {
  title: string;
  settings: boolean;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [settings]);
  if (settings)
    return (
      <dialog
        ref={ref}
        className="veil settingsDrawer"
        aria-label={title}
        onCancel={close}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        {children}
      </dialog>
    );
  return (
    <div
      className="veil"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      {children}
    </div>
  );
}

function App() {
  const { language, setLanguage, t } = useLanguage();
  const levels = bots.map((b) => t(b.name) + " · " + b.elo);
  levels.push(t("My twin"));
  const [pieceStyle, setPieceStyle] = useState(savedStyle);
  const [coordinates, setCoordinates] = useState(savedCoordinates);
  const [theme, setTheme] = useState<Theme>(savedTheme);
  useEffect(() => {
    try {
      localStorage.removeItem("mistichess.coach");
      localStorage.setItem("mistichess.pieces", pieceStyle);
      localStorage.setItem("mistichess.board", theme);
      localStorage.setItem("mistichess.coordinates", String(coordinates));
    } catch {
      /* Session-only when storage is blocked. */
    }
  }, [theme, pieceStyle, coordinates]);
  const [experimental, setExperimental] = useState(() => {
    try {
      return localStorage.getItem("mistichess.insights") === "true";
    } catch {
      return false;
    }
  });
  const [explain, setExplain] = useState(() => {
    try {
      return localStorage.getItem("mistichess.explain") === "true";
    } catch {
      return false;
    }
  });
  const choices = useRef<Choices>({});
  const [intent, chooseIntent] = useState<Intent>();
  const [plan, setPlan] = useState<{ intent: Intent; ply: number }>();
  const profileEnabled = experimental || explain;
  const learnerMoves = useRef<LearnerMoves>({});
  const [clock, setClock] = useState<Clock>();
  const [now, tick] = useState(() => performance.now());
  const [depth, setDepth] = useState(8);
  const [configured, configure] = useState(false);
  const [fps, setFps] = useState(false);
  const [reviewed, setReviewed] = useState<Grade & { book: boolean }>();
  const [feedback, enable] = useState(true);
  const [check, verify] = useState<Game>();
  const [variation, preview] = useState(0);
  useEffect(() => {
    if (!navigator.onLine) return;
    fetch("/api/status")
      .then((r) => r.json())
      .then((data) => configure(data.configured === true))
      .catch(() => {});
  }, []);
  const [mode, setMode] = useState(0),
    [id, setId] = useState(0);
  const [progress, setProgress] = useState(readProgress);
  const [taskIndex, setTaskIndex] = useState(0);
  const [saveFailed, setSaveFailed] = useState(false);
  const [liveMatch, setMatch] = useState(() => openMatch(initial)),
    [practice, setPractice] = useState(initial);
  const match = liveMatch.game;
  const [level, setLevel] = useState(1),
    [flip, setFlip] = useState(false);
  const { twin, unavailable } = useTwin(setLevel);
  const needed = Math.max(0, minimumGames - (twin?.games ?? 0));
  const twinStatus = unavailable
    ? t("Game storage unavailable.")
    : !twin
      ? "…"
      : needed
        ? needed +
          " " +
          t(needed === 1 ? "more game needed" : "more games needed")
        : "≈" + twin.elo;
  const [side, setSide] = useState<Color>("w"),
    [sound, setSound] = useState(true);
  const [minutes, setMinutes] = useState(0);
  const [archived, setArchived] = useState<ArchivedReview>();
  const [storageError, setStorageError] = useState(false);
  const storageFailed = useCallback(() => setStorageError(true), []);
  useEffect(() => {
    if (
      match.result ||
      liveMatch.board.isGameOver() ||
      match.moves.length >= maxPlies
    )
      archiveMatch(
        match,
        {
          color: side,
          level,
          submittedPlies: Object.keys(learnerMoves.current).map(Number),
          minutes,
          intents: Object.keys(choices.current).length
            ? { ...choices.current }
            : undefined,
          learnerMoves: experimental ? { ...learnerMoves.current } : undefined,
        },
        depth,
        storageFailed,
      );
  }, [
    liveMatch,
    match,
    side,
    level,
    minutes,
    depth,
    storageFailed,
    experimental,
  ]);
  const [modal, show] = useState("Welcome!"),
    [input, edit] = useState(""),
    [error, fail] = useState("");
  const [setupOrigin, setSetupOrigin] = useState("");
  const settingUp = modal === "Welcome!" || modal === "New game";
  function openSetupPanel(panel: "Themes" | "Settings" | "Board vision") {
    setSetupOrigin(modal);
    show(panel);
  }
  function closePanel() {
    show(setupOrigin);
    setSetupOrigin("");
  }
  const [ply, seek] = useState<number>(),
    [hint, setHint] = useState(0),
    [query, ask] = useState("");
  const [answer, respond] = useState<Answer>({}),
    [busy, wait] = useState(false),
    [retry, setRetry] = useState(0);
  const pending = useRef<AbortController | null>(null);
  const learning = mode === 1 || mode === 2;
  const ids =
    mode === 1 ? puzzleIds : openings.includes(id) ? openings : endgames;
  const basic = mode === 2 && id === beginnerId ? basics[taskIndex] : undefined;
  const tasks = mode === 2 && !basic ? lessonTasks(id) : [];
  const active = tasks[taskIndex];
  const source = active?.source ?? id;
  const boardSection = useRef<HTMLElement>(null);
  const daily = useDaily();
  const endless = useEndless();
  const puzzle = mode === 1 ? endless.puzzle : undefined;
  const custom = puzzle
    ? {
        start: puzzle.start,
        line: puzzle.line,
        title: themes[puzzle.theme],
        why: "",
        steps: puzzle.line.map(() => "Find the best move."),
      }
    : undefined;
  const course = basic
    ? { ...basic, steps: [basic.goal], line: [basic.san] }
    : (custom ?? courses[source]);
  function nextEndless(options = endless.filter, day?: string) {
    if (day) navigate(1);
    clear();
    void endless.next(
      (p) => {
        clear();
        seek(undefined);
        setFlip(p.start.split(" ")[1] === "b");
        setPractice({ start: p.start, moves: [] });
        if (day) boardSection.current?.scrollIntoView({ block: "nearest" });
      },
      options,
      day,
    );
  }
  const solved = progress[id]?.solved ?? [];
  const supplement = source !== id;
  const firstPly = supplement ? active.step * 2 : 0;
  const progressText = (i: number) => {
    const count = progress[i]?.solved.length ?? 0;
    return count + "/5" + (count === 5 ? " ✓" : "");
  };
  const courseOption = (i: number) => (
    <option key={i} value={i}>
      {t(courses[i].title)}
      {mode === 2 && " · " + progressText(i)}
    </option>
  );
  const game = learning
    ? practice
    : mode === 3 && archived
      ? archived.game
      : match;
  const n = game.moves.length,
    pos = ply ?? n;
  const current = useMemo(
    () => ({
      ...game,
      moves: game.moves.slice(0, pos),
      result: pos === n ? game.result : undefined,
    }),
    [game, pos, n],
  );
  const focus = answer.report?.[pos];
  const { board, history } = useMemo(() => {
    if (game === match && pos === n && !variation) return liveMatch;
    const { board: b, history } = replayWithHistory(current);
    if (variation)
      for (const move of focus?.best.pv.slice(0, variation) ?? [])
        history.push(b.move(move));
    return { board: b, history };
  }, [game, pos, variation, focus, liveMatch]);
  const live = usePosition(board, depth, history.at(-1));
  const grades = useGameGrades(
    liveMatch.history,
    depth,
    level,
    !mode,
    pos,
    !mode ? live?.last : undefined,
  );
  const badge = variation
    ? undefined
    : !mode
      ? grades[pos - 1]
      : (answer.report?.[pos - 1] ?? live?.last);
  // Only play() can mark a game as a learner submission. Freeze that
  // response through the bot reply, even if the new position grades later.
  const explaining = explain && !clock && !mode && pos === n;
  const submitted = useMemo(
    () =>
      !mode && check === match && pos === n && (feedback || plan) && live?.last
        ? {
            ...gameGrade(live.last, level),
            book: inBook(liveMatch.history[n - 1]),
          }
        : undefined,
    [mode, check, match, pos, n, feedback, plan, live, level, liveMatch],
  );
  const learner = submitted ?? reviewed;
  const plannedMove = plan && learner ? history[plan.ply - 1] : undefined;
  const idea = useMemo(
    () =>
      plannedMove && learner && language === "en"
        ? purpose(plannedMove, learner.motifs)
        : undefined,
    [plannedMove, learner, language],
  );
  const warn = feedback && submitted?.label === "Blunder";
  const checking = !!(feedback || plan) && check === match && !live;
  const needsLegal = !!(
    basic ||
    (answer.guidance && language !== "en") ||
    (mode === 3 && (focus || badge?.reply)) ||
    (warn && badge?.reply)
  );
  const legal = useMemo(
    () => (needsLegal ? board.moves({ verbose: true }) : []),
    [board, needsLegal],
  );
  const answerText = answer.attempt
    ? practiceText(answer.attempt.result, answer.attempt.correct, t)
    : answer.guidance && language !== "en"
      ? guidanceText(answer.guidance, legal, history.at(-1), t)
      : answer.text && t(answer.text);
  const arrowFor = (san?: string) => legal.find((m) => m.san === san)?.lan;
  const bestArrow =
    mode === 3 ? arrowFor(focus?.best.pv[variation]) : answer.arrow;
  const danger =
    warn || (mode === 3 && !variation && (badge?.loss ?? 0) >= 100);
  const threat = danger ? arrowFor(badge?.reply?.san) : undefined;
  const origin = useMemo(
    () => replay({ start: game.start, moves: [] }),
    [game.start],
  );
  const done =
    learning &&
    ((supplement && n > firstPly) ||
      n === course.line.length ||
      (pos === n && board.isCheckmate()));
  const over =
    useMemo(() => board.isGameOver(), [board]) ||
    !!current.result ||
    pos >= maxPlies;
  const intro = !answerText && !busy && !mode && !n;
  const mood =
    !mode && pos === n && board.isCheckmate()
      ? mateReaction(board.turn(), side)
      : answer.attempt
        ? answer.attempt.correct
          ? answer.attempt.result.san.endsWith("#")
            ? "win"
            : reaction(
                answer.attempt.result.label,
                answer.attempt.book,
                answer.attempt.result,
              )
          : answer.attempt.result.label === "Blunder"
            ? "shocked"
            : answer.attempt.result.label === "Inaccuracy"
              ? "inaccurate"
              : "concerned"
        : reaction(learner?.label, learner?.book, learner);
  const timed = clock && !mode && pos === n;
  const running = timed && !over;
  function flag(timer: Clock) {
    clear();
    setClock(timer);
    setMatch({
      ...liveMatch,
      game: { ...match, result: timer.turn === "w" ? "0-1" : "1-0" },
    });
  }
  function switchClock() {
    if (!clock) return true;
    const time = performance.now();
    const next = settle(clock, time, true);
    if (next.since === null) {
      flag(next);
      return false;
    }
    if (clock.turn === side)
      learnerMoves.current[n + 1] = Math.round(clock.turnBalance - next[side]);
    tick(time);
    setClock(next);
    return true;
  }
  useEffect(() => {
    if (!clock || !running || clock.since === null) return;
    const timer = setInterval(() => {
      const time = performance.now();
      const left = remaining(clock, clock.turn, time);
      tick((previous) =>
        Math.ceil(remaining(clock, clock.turn, previous) / 1000) ===
        Math.ceil(left / 1000)
          ? previous
          : time,
      );
      if (!left) flag(settle(clock, time, false));
    }, 100);
    return () => clearInterval(timer);
  }, [clock, running]);
  function viewClock(live: boolean) {
    if (!clock || match.result) return;
    const time = performance.now();
    if (live && clock.since === null) setClock({ ...clock, since: time });
    if (!live && clock.since !== null) setClock(settle(clock, time, false));
    tick(time);
  }
  const vision = modal === "Board vision";
  const thinking =
    !vision && !mode && pos === n && !over && side !== board.turn();
  const step = Math.floor(n / 2);
  const taskNumber = supplement
    ? taskIndex
    : Math.min(step, course.steps.length - 1);
  const following = tasks.findIndex((task) => !solved.includes(task.key));
  const status =
    timed && current.result
      ? t("Time out") + " · " + current.result
      : warn
        ? "Blunder"
        : variation
          ? "Best line"
          : board.isCheckmate()
            ? board.turn() === "w"
              ? "Checkmate · Black wins"
              : "Checkmate · White wins"
            : board.isDraw()
              ? "Draw"
              : current.result
                ? t("Result") + " " + current.result
                : pos !== n || mode === 3
                  ? t("Move") + " " + pos
                  : done && (mode !== 2 || solved.length === 5)
                    ? "Completed"
                    : done
                      ? "Step solved"
                      : thinking
                        ? "Thinking…"
                        : board.inCheck()
                          ? "In check"
                          : "Your turn";
  function clear() {
    chooseIntent(undefined);
    setPlan(undefined);
    verify(undefined);
    setReviewed(undefined);
    preview(0);
    pending.current?.abort();
    wait(false);
    respond({});
    setHint(0);
    fail("");
    ask("");
  }
  function jump(p: number) {
    viewClock(!mode && p === n);
    preview(0);
    if (mode !== 3) clear();
    seek(p === n ? undefined : p);
  }
  const latestJump = useRef(jump);
  useLayoutEffect(() => {
    latestJump.current = jump;
  });
  const jumpTo = useCallback((p: number) => latestJump.current(p), []);
  function start(g = initial, color: Color = "w", minutes = 0) {
    setSetupOrigin("");
    choices.current = {};
    learnerMoves.current = {};
    setMinutes(minutes);
    setArchived(undefined);
    setStorageError(false);
    const time = performance.now();
    tick(time);
    setClock(startClock(minutes, time));
    verify(undefined);
    clear();
    endless.leave();
    setMode(0);
    setMatch(openMatch(g));
    seek(undefined);
    setSide(color);
    setFlip(color === "b");
    show("");
  }
  function openSaved(record: SavedGame, saved: Game, position?: number) {
    restoreReview(saved, record);
    navigate(3, 0, {
      game: saved,
      color: record.color,
      level: record.level,
      submittedPlies: record.submittedPlies,
    });
    seek(position);
    setFlip(record.color === "b");
    show("");
  }
  function navigate(
    m: number,
    index = m === 2 ? beginnerId : 0,
    saved?: ArchivedReview,
    requested?: number,
  ) {
    setArchived(saved);
    viewClock(m === 0);
    clear();
    seek(undefined);
    endless.leave();
    setMode(m);
    setId(index);
    setFlip(m === 0 && side === "b");
    if (m === 2 && index === beginnerId) {
      const resume = basics.findIndex(
        (item) => !progress[index]?.solved.includes(item.key),
      );
      const selected = requested ?? Math.max(0, resume);
      setTaskIndex(selected);
      setPractice({ start: basics[selected].start, moves: [] });
      if (requested !== undefined)
        boardSection.current?.scrollIntoView({ block: "nearest" });
    } else if (m === 2) {
      const list = lessonTasks(index);
      const resume = list.findIndex(
        (task) => !progress[index]?.solved.includes(task.key),
      );
      const selected = requested ?? Math.max(0, resume);
      const task = list[selected];
      const original = courses[task.source];
      setTaskIndex(selected);
      setPractice({
        start: original.start,
        moves: original.line.slice(0, task.step * 2),
      });
    } else if (m === 1) setPractice({ start: courses[index].start, moves: [] });
    const target = saved?.game ?? match;
    if (m === 3 && target.moves.length) void coach("review", undefined, target);
  }
  async function coach(action: string, question?: string, g: Game = current) {
    pending.current?.abort();
    const ctrl = new AbortController();
    pending.current = ctrl;
    const stage = (hint % 3) + 1;
    if (action === "hint") setHint(stage);
    wait(true);
    if (question) ask("");
    respond({});
    try {
      const result =
        action === "review"
          ? await reviewGame(
              g,
              depth,
              ctrl.signal,
              storageFailed,
              g === match
                ? {
                    color: side,
                    level,
                    minutes,
                    learnerMoves: experimental
                      ? { ...learnerMoves.current }
                      : undefined,
                  }
                : undefined,
            )
          : await request(
              {
                action,
                game: g,
                stage,
                course: learning && !custom ? source : undefined,
                question,
                depth,
              },
              ctrl.signal,
              undefined,
              custom,
            );
      if (!ctrl.signal.aborted) respond(result);
    } catch {
      if (!ctrl.signal.aborted)
        respond({ text: "Could not analyze this position. Please retry." });
    } finally {
      if (!ctrl.signal.aborted) wait(false);
    }
  }
  function toggleSound() {
    enableSound(!sound);
    setSound(!sound);
  }
  useEffect(() => {
    if (!thinking || checking || warn) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const moveTimeMs = clock
          ? Math.max(
              25,
              Math.floor(remaining(clock, clock.turn, performance.now()) / 50),
            )
          : undefined;
        const fen = liveMatch.board.fen();
        const { move } =
          level === twinLevel && twin && twin.games >= minimumGames
            ? await runJob(
                "twin",
                {
                  fen,
                  row: twin.table.get(positionKey(fen)),
                  elo: twin.elo,
                  weakness: twin.weakness,
                  moveTimeMs,
                },
                ctrl.signal,
              )
            : await request(
                { action: "play", level, game: match },
                ctrl.signal,
                moveTimeMs,
              );
        if (!ctrl.signal.aborted && move) {
          const next = advanceMatch(liveMatch, move);
          if (!switchClock()) return;
          setMatch(next);
          clear();
          setReviewed(submitted ?? reviewed);
          setPlan(plan);
          playMove(move);
        }
      } catch {
        if (!ctrl.signal.aborted) fail("Opponent unavailable.");
      }
    }, 110);
    return () => {
      ctrl.abort();
      clearTimeout(timer);
    };
  }, [
    thinking,
    match,
    level,
    twin,
    retry,
    checking,
    warn,
    clock,
    plan,
    submitted,
    reviewed,
  ]);
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(".moves .activeMove");
    const scroll = el?.closest(".scroll");
    if (el && scroll) scroll.scrollTop = el.offsetTop - scroll.clientHeight / 2;
  }, [pos, mode]);
  function recordStep(key: string) {
    const record = solve(progress, id, key);
    setProgress({ ...progress, [id]: record });
    setSaveFailed(!saveProgress(record));
  }
  async function play(san: string, dropped = false) {
    if (thinking || over || mode === 3 || pos !== n || done) return;
    if (explaining && !intent) return;
    clear();
    if (!learning && !switchClock()) return;
    if (basic) {
      if (san !== basic.san) {
        respond({
          text: "That move is legal. Try the highlighted move.",
          arrow: arrowFor(basic.san),
        });
        return;
      }
      playMove(san, dropped);
      recordStep(basic.key);
      setPractice({ start: basic.start, moves: [san] });
      return;
    }
    playMove(san, dropped);
    if (!learning) {
      const next = advanceMatch(liveMatch, san);
      if (!clock) {
        learnerMoves.current[n + 1] = null;
        if (explaining && intent) {
          choices.current[n + 1] = intent;
          setPlan({ intent, ply: n + 1 });
        }
        verify(next.game);
      }
      setMatch(next);
      return;
    }
    const ctrl = new AbortController();
    pending.current = ctrl;
    wait(true);
    try {
      const { next, result } = await runJob(
        "practice",
        { game, id: source, san, custom },
        ctrl.signal,
      );
      if (ctrl.signal.aborted) return;
      if (puzzle && (!next || next.moves.length === puzzle.line.length)) {
        if (endless.daily) {
          if (next) daily.finish(endless.daily);
        } else endless.finish(!!next);
      }
      if (next) {
        if (mode === 2) {
          recordStep(tasks[taskNumber].key);
        }
        if (next.moves[n + 1]) playMove(next.moves[n + 1]);
        setPractice(next);
      }
      respond({
        attempt: {
          result,
          correct: !!next,
          book: !!next && inBook(replayWithHistory(next).history[n]),
        },
      });
    } catch {
      if (!ctrl.signal.aborted)
        respond({ text: "Could not verify this move. Try again." });
    } finally {
      if (!ctrl.signal.aborted) wait(false);
    }
  }
  // Keep the board independent of clock ticks and coach input while
  // dispatching each move against the latest committed game state.
  const latestPlay = useRef(play);
  useLayoutEffect(() => {
    latestPlay.current = play;
  });
  const submitMove = useCallback((san: string, dropped?: boolean) => {
    void latestPlay.current(san, dropped);
  }, []);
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
    else {
      for (let i = next.moves.length + 1; i <= n; i++) {
        delete choices.current[i];
        delete learnerMoves.current[i];
      }
      setMatch(openMatch(next));
    }
  }
  const piece = (color: string) => <span className={"disc " + color} />;
  const difficulty = (
    <label className="level">
      {levels[level]}
      {level === twinLevel && " · " + twinStatus} <ChevronDown size={14} />
      <select
        aria-label={t("Difficulty")}
        value={level}
        onChange={(e) => {
          setLevel(+e.target.value);
          fail("");
        }}
      >
        {levels.map((l, i) => (
          <option key={l} value={i} disabled={i === twinLevel && needed > 0}>
            {l} · {i === twinLevel ? twinStatus : t(bots[i].style)}
          </option>
        ))}
      </select>
    </label>
  );
  // Imported PGNs can have no local player. Keep their neutral color labels.
  const opponent = mode === 3 ? archived : undefined;
  const playedHere =
    mode !== 3 ||
    (opponent
      ? opponent.submittedPlies?.length !== 0
      : Object.keys(learnerMoves.current).length > 0);
  const opponentLevel = opponent?.level ?? level;
  const player = (top: boolean) => {
    const human =
      flip === (!learning && (opponent?.color ?? side) === "b") ? !top : top;
    const color = flip === top ? "white" : "black";
    return (
      <div className={timed ? "player timed" : "player"}>
        <div className={"avatar " + (human ? "human" : "")}>
          {human ? (
            <UserRound />
          ) : (
            <BotIcon
              elo={
                learning || !playedHere ? undefined : bots[opponentLevel]?.elo
              }
            />
          )}
        </div>
        <strong>
          {mode === 3
            ? human || !playedHere
              ? t(color)
              : t(color) + " · " + levels[opponentLevel]
            : human
              ? t("You")
              : learning
                ? t("Practice partner")
                : "MistiChess"}
        </strong>
        {!human && !mode
          ? difficulty
          : mode !== 3 && (
              <span className="side">
                {piece(color)}
                {t(color)}
              </span>
            )}
        <div className="spacer" />
        {timed && clock && (
          <time
            className={running && color[0] === clock.turn ? "activeClock" : ""}
          >
            {displayTime(remaining(clock, color === "white" ? "w" : "b", now))}
          </time>
        )}
        {top ? (
          <>
            <button
              title={t("Take back")}
              disabled={n <= firstPly || mode === 3 || (!!clock && !learning)}
              onClick={undo}
            >
              <Undo2 />
            </button>
            <button title={t("Flip board")} onClick={() => setFlip(!flip)}>
              <ArrowDownUp />
            </button>
          </>
        ) : (
          <>
            <span className="eval" title={t("White evaluation")}>
              {scoreText(live?.score)}
            </span>
            <span className="turn" aria-live="polite">
              {t(status)}
            </span>
          </>
        )}
      </div>
    );
  };
  function exportPgn() {
    // The live board retains only the history needed for repetition.
    const full = board === liveMatch.board ? replay(match) : board;
    edit(full.pgn());
  }
  const io = () => {
    edit("");
    fail("");
    show("Import / Export");
  };
  const languages = <Languages value={language} change={setLanguage} t={t} />;
  const navigation = (setup: boolean) => (
    <nav>
      {[Swords, Puzzle, BookOpen, ChartNoAxesColumn].map((Icon, i) => (
        <button
          key={i}
          className={(setup ? 0 : mode) === i ? "active" : ""}
          onClick={() => {
            if (setup) {
              if (i === 0) return;
              show("");
            }
            navigate(i);
          }}
        >
          <Icon />
          {t(tabs[i])}
        </button>
      ))}
      <button
        onClick={() => {
          viewClock(false);
          if (setup) openSetupPanel("Board vision");
          else show("Board vision");
        }}
      >
        <ScanEye />
        {t("Board vision")}
      </button>
      <button
        onClick={() => (setup ? openSetupPanel("Themes") : show("Themes"))}
      >
        <Palette />
        {t("Themes")}
      </button>
    </nav>
  );
  function renderSidebar() {
    if (!basic) {
      return (
        <aside>
          {learning && (
            <article>
              {mode === 1 && (
                <EndlessPanel
                  session={endless}
                  change={nextEndless}
                  exit={() => navigate(1, id)}
                  t={t}
                />
              )}
              {!puzzle && (
                <select
                  className="course"
                  aria-label={t("Exercise")}
                  value={id}
                  onChange={(e) => navigate(mode, +e.target.value)}
                >
                  {mode === 1 ? (
                    puzzleIds.map(courseOption)
                  ) : (
                    <optgroup
                      label={t(
                        ids === openings ? "Openings" : "Endgame drills",
                      )}
                    >
                      {ids.map(courseOption)}
                    </optgroup>
                  )}
                </select>
              )}
              {mode === 2 && (
                <>
                  <p className="lessonIntro" key={id}>
                    {t(courses[id].why)}
                  </p>
                  <div className="row lessonTasks">
                    {tasks.map((task, i) => (
                      <button
                        key={task.key}
                        aria-current={i === taskNumber ? "step" : undefined}
                        aria-label={
                          t("Step") +
                          " " +
                          (i + 1) +
                          (solved.includes(task.key)
                            ? " · " + t("Completed")
                            : "")
                        }
                        onClick={() => navigate(2, id, undefined, i)}
                      >
                        {i + 1}
                        {solved.includes(task.key) && (
                          <span className="taskCheck"> ✓</span>
                        )}
                      </button>
                    ))}
                  </div>
                  {tasks.length < 5 && (
                    <small>
                      {t("Available tasks")} · {tasks.length}/5
                    </small>
                  )}
                  {saveFailed && (
                    <small role="alert">{t("Game storage unavailable.")}</small>
                  )}
                  {supplement && <p>{t(course.title)}</p>}
                </>
              )}
              <p
                className="stepPrompt"
                key={`${source}-${taskIndex}-${step}-${done}`}
              >
                {done ? (
                  (mode === 2 && solved.length === 5
                    ? t("Completed")
                    : t("Well played!")) +
                  (mode === 1 && !puzzle ? " " + t(course.why) : "")
                ) : (
                  <>
                    {t("Step")} {mode === 2 ? taskNumber + 1 : step + 1}{" "}
                    {t("of")}{" "}
                    {mode === 2 ? 5 : Math.ceil(course.line.length / 2)} ·{" "}
                    {course.title.startsWith("Mate in") && n
                      ? t("Find the shortest forced mate.")
                      : t(course.steps[step])}
                  </>
                )}
              </p>
              <div className="row">
                <button
                  onClick={() => {
                    if (!puzzle)
                      return navigate(
                        mode,
                        id,
                        undefined,
                        supplement ? taskIndex : 0,
                      );
                    clear();
                    seek(undefined);
                    setPractice({ start: puzzle.start, moves: [] });
                  }}
                >
                  {t("Retry")}
                </button>
                {done && following >= 0 && (
                  <button
                    className="primary"
                    onClick={() => navigate(2, id, undefined, following)}
                  >
                    {t("Next task")}
                  </button>
                )}
                <button
                  className={done && following >= 0 ? "" : "primary"}
                  onClick={() =>
                    endless.daily
                      ? navigate(0)
                      : puzzle
                        ? nextEndless()
                        : navigate(
                            mode,
                            ids[(ids.indexOf(id) + 1) % ids.length],
                          )
                  }
                >
                  {t(
                    endless.daily
                      ? "Back to play"
                      : mode === 1
                        ? "Next puzzle"
                        : "Next lesson",
                  )}
                </button>
              </div>
            </article>
          )}
          {(mode === 0 || mode === 1) && (
            <DailyCard
              progress={daily}
              t={t}
              language={language}
              loading={endless.loading}
              play={(day) => nextEndless(endless.filter, day)}
            />
          )}
          <article className="coach">
            <h2>
              <Sparkles />
              {t(mode === 3 ? "Game review" : "AI Coach")}
              <span className="coachFace">
                <Raven mood={mood} />
              </span>
            </h2>
            <div
              className={
                answer.attempt?.correct === false
                  ? "miss"
                  : intro
                    ? "intro"
                    : ""
              }
              aria-live="polite"
            >
              {explaining && plan && learner && (
                <div className="intentResult">
                  <strong>
                    {t(
                      learner.ideas.includes(plan.intent)
                        ? "Match"
                        : "Different idea",
                    )}
                  </strong>
                  {" · "}
                  {t(plan.intent)} → {learner.ideas.map(t).join(", ")}
                  <br />
                  {learner.san} {idea && idea + "."} · {t(learner.label)}
                  {learner.loss >= 50 && learner.reply && !warn && (
                    <>
                      {" "}
                      · {t("Your opponent can play")} {learner.reply.san}
                    </>
                  )}
                </div>
              )}

              {warn ? (
                <>
                  <strong>{t("That move is a blunder.")}</strong>{" "}
                  {blunderText(submitted, t)}{" "}
                  <small>
                    {t("Win chance lost")} · {submitted.swing.toFixed(1)}{" "}
                    {t("percentage points")}
                  </small>
                  {language === "en"
                    ? explainMotifs(submitted.motifs)
                    : motifText(submitted.motifs, t) + " "}
                  {submitted.reply &&
                    t("Your opponent can play") +
                      " " +
                      submitted.reply.pv.slice(0, 3).join(" ") +
                      ". "}
                  {t("Try")} {submitted.best.san}
                  {language === "en" ? " instead." : "."}
                </>
              ) : plan && !answerText && !busy ? (
                learner ? null : (
                  t(
                    checking
                      ? "Analyzing the position…"
                      : "Could not analyze this position. Please retry.",
                  )
                )
              ) : (
                answerText ||
                (!busy && feedback && learner && (
                  <span className="learnerGrade">
                    {learner.san} · {t(learner.label)} {marks[learner.label]}{" "}
                    {(language === "en" && explainMotifs(learner.motifs)) ||
                      motifText(learner.motifs, t)}
                    {learner.loss >= 50 &&
                      " " + t("Try") + " " + learner.best.san + "."}
                  </span>
                )) ||
                (busy ? (
                  t("Analyzing the position…")
                ) : mode === 3 ? (
                  game.result && !n ? (
                    t("Result") + " " + game.result
                  ) : (
                    t("Play a game or import a PGN to review key moments.")
                  )
                ) : learning ? (
                  t("Ask for a hint or try a move on the board.")
                ) : over ? (
                  t(
                    "Game over. Review the turning points and find improvements.",
                  )
                ) : n ? (
                  t(
                    "Use a hint to plan your next move, or explore why the last move works.",
                  )
                ) : (
                  <>
                    {t(
                      "Welcome! I’m your AI chess coach. I’ll help you understand each move and improve your game.",
                    )}
                  </>
                ))
              )}
              {answer.notice && <small>{t(answer.notice)}</small>}
            </div>
            {warn && (
              <div className="row">
                <button className="primary" onClick={undo}>
                  {t("Retry move")}
                </button>
                <button
                  onClick={() => {
                    if (plan) setReviewed(submitted);
                    verify(undefined);
                  }}
                >
                  {t("Play on")}
                </button>
              </div>
            )}
            {answer.report && (
              <div className="analysis">
                <strong>
                  {t("Accuracy")} · {t("White")} {accuracy(answer.report, "w")}{" "}
                  · {t("Black")} {accuracy(answer.report, "b")}
                </strong>
                {focus && (
                  <>
                    <p>
                      {focus.san} · {t(focus.label)} ·{" "}
                      {focus.loss > 9000
                        ? t("Mate swing")
                        : focus.loss + " " + t("cp lost")}{" "}
                      · {t("Win chance lost")} {focus.swing.toFixed(1)}{" "}
                      {t("percentage points")}
                      <br />
                      {(language === "en" && explainMotifs(focus.motifs)) ||
                        motifText(focus.motifs, t)}
                    </p>
                    {t("Best line")}{" "}
                    <button onClick={() => preview(0)}>{t("Reset")}</button>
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
                <strong>{t("Top moves · side to move")}</strong>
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
                    {t(hint && hint < 3 ? "Next hint" : "Get a hint")}
                  </button>
                  <button
                    disabled={busy || thinking}
                    onClick={() => coach("coach")}
                  >
                    <MessageCircleQuestion />
                    {t("Explain position")}
                  </button>
                </div>
                {configured && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (query.trim()) void coach("coach", query.trim());
                    }}
                  >
                    <input
                      placeholder={t("Ask your coach…")}
                      value={query}
                      maxLength={400}
                      onChange={(e) => ask(e.target.value)}
                    />
                    <button
                      title={t("Send question")}
                      disabled={busy || thinking || !query.trim()}
                    >
                      <SendHorizontal />
                    </button>
                  </form>
                )}
              </>
            )}
            {!mode && !clock && (
              <label className="feedback">
                <input
                  type="checkbox"
                  checked={feedback}
                  onChange={(e) => {
                    enable(e.target.checked);
                    if (!plan) {
                      setReviewed(undefined);
                      verify(undefined);
                    }
                  }}
                />
                {t("Coach Feedback")}
              </label>
            )}
            {mode === 3 && n > 0 && !busy && !answer.report && (
              <button onClick={() => coach("review", undefined, game)}>
                {t("Retry analysis")}
              </button>
            )}
          </article>
          <article className="history">
            <h2>
              <ListOrdered />
              {t(mode === 3 ? "Turning points" : "Move history")}
              <span className="spacer" />
              <button title={t("Import / Export")} onClick={io}>
                <ArrowRightLeft />
              </button>
            </h2>
            <div className="scroll">
              {!n ? (
                <div className="empty">
                  <History />
                  {t("Moves will appear here")}
                </div>
              ) : mode === 3 ? (
                <div>
                  {answer.report
                    ?.slice()
                    .sort((a, b) => b.loss - a.loss)
                    .map((turn) => (
                      <button
                        className={
                          "point " + (pos === turn.ply - 1 ? "activeMove" : "")
                        }
                        key={turn.ply}
                        onClick={() => jump(turn.ply - 1)}
                      >
                        <b>
                          {origin.moveNumber() +
                            Math.floor(
                              (turn.ply - 1 + (origin.turn() === "b" ? 1 : 0)) /
                                2,
                            )}
                          {(turn.ply % 2 === 1) === (origin.turn() === "w")
                            ? "."
                            : "..."}{" "}
                          {turn.san} · {t(turn.label)} {marks[turn.label]}{" "}
                          <MoveIcon label={turn.label} title={t(turn.label)} />
                        </b>
                        {experimental &&
                          (turn.label === "Mistake" ||
                            turn.label === "Blunder") && (
                            <span className="insight">
                              {t(turn.cause ?? causeOf(turn) ?? "Other")}
                              {turn.playedTooFast &&
                                " · " + t("Played too fast")}
                            </span>
                          )}
                        {turn.san === turn.best.san || turn.label === "Good"
                          ? language === "en"
                            ? turn.motifs.join(", ")
                            : motifText(turn.motifs, t)
                          : `${t("Try")} ${turn.best.san}. ${language === "en" ? "It " + turn.best.idea + ". " : ""}` +
                            (turn.reply
                              ? t("The move played allows") +
                                " " +
                                turn.reply.san +
                                "."
                              : "")}
                      </button>
                    ))}
                </div>
              ) : (
                <div className="moves">
                  {game.moves.map((san, i) => {
                    return (
                      <HistoryMove
                        key={i}
                        san={san}
                        i={i}
                        black={origin.turn() === "b"}
                        first={origin.moveNumber()}
                        active={pos === i + 1}
                        label={!mode ? grades[i]?.label : undefined}
                        t={t}
                        jump={jumpTo}
                      />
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
                    title={t(["Start", "Previous", "Next", "End"][i])}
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
                  {t("Review game")}
                </>
              ) : (
                <>
                  <Plus />
                  {t("New game")}
                </>
              )}
            </button>
          )}
        </aside>
      );
    }
    return (
      <BeginnerPanel
        index={taskIndex}
        solved={solved}
        done={done}
        message={answer.text}
        failed={saveFailed}
        style={pieceStyle}
        select={(i) => navigate(2, beginnerId, undefined, i)}
        hint={() => respond({ arrow: arrowFor(basic.san) })}
        advance={() => navigate(2, openings[0])}
        t={t}
      />
    );
  }
  const [light, dark] = boards[theme];
  return (
    <div
      style={{ ...{ "--light": light, "--dark": dark }, color: "inherit" }}
      onPointerDownCapture={unlockAudio}
      onKeyDownCapture={unlockAudio}
    >
      <header>
        <div className="bar">
          <div className="brand">
            <img src="/raven.jpg" alt="" />
            MistiChess
          </div>
          {navigation(false)}
          <div className="actions">
            <button
              title={t(sound ? "Mute" : "Enable sound")}
              onClick={toggleSound}
            >
              {sound ? <Volume2 /> : <VolumeX />}
            </button>
            <button title={t("Settings")} onClick={() => show("Settings")}>
              <Settings />
            </button>
            <GameMenu
              t={t}
              style={pieceStyle}
              choose={setPieceStyle}
              theme={theme}
              chooseTheme={setTheme}
              newGame={() => show("New game")}
              flip={() => setFlip(!flip)}
              settings={() => show("Settings")}
              transfer={io}
              profile={profileEnabled ? () => show("My profile") : undefined}
              myGames={() => show("My games")}
            />
          </div>
        </div>
      </header>
      {fps && <FrameMeter />}
      {mode === 2 && (
        <LessonPath id={id} choose={(index) => navigate(2, index)} t={t} />
      )}
      <main>
        <section ref={boardSection}>
          {basic && !done && <div className="mobileGoal">{t(basic.goal)}</div>}
          {player(true)}
          <Board
            coordinates={!!basic || coordinates}
            key={[mode, id, taskIndex, game.start, game.result].join("-")}
            board={board}
            history={history}
            pieceStyle={pieceStyle}
            t={t}
            score={live?.score}
            wrong={
              learning && answer.attempt?.correct === false
                ? answer.attempt.result.to
                : undefined
            }
            badge={learning ? undefined : badge}
            arrow={bestArrow}
            threat={threat}
            flip={flip}
            target={pos === n ? answer.target : undefined}
            play={submitMove}
            locked={
              (explaining && !intent) ||
              (learning && (busy || endless.loading)) ||
              over ||
              thinking ||
              mode === 3 ||
              pos !== n ||
              done
            }
          />
          {player(false)}
          {explaining && !thinking && !over && (
            <fieldset className="intentPicker">
              <legend>
                {t("Explain your move")} · {t("Choose your intent")}
              </legend>
              {intents.map((key) => (
                <button
                  key={key}
                  aria-pressed={intent === key}
                  onClick={() => chooseIntent(key)}
                >
                  {t(key)}
                </button>
              ))}
            </fieldset>
          )}
          {storageError && <p role="alert">{t("Game storage unavailable.")}</p>}
          {error && !modal && (
            <button
              onClick={() => {
                fail("");
                setRetry(retry + 1);
              }}
            >
              {t(error)} {t("Retry")}
            </button>
          )}
        </section>
        {renderSidebar()}
      </main>
      {(settingUp || setupOrigin) && (
        <Setup
          visible={settingUp || modal === "Settings"}
          navigation={navigation(true)}
          settings={() => openSetupPanel("Settings")}
          coordinates={coordinates}
          toggleCoordinates={() => setCoordinates(!coordinates)}
          sound={sound}
          toggleSound={toggleSound}
          welcome={(setupOrigin || modal) === "Welcome!"}
          t={t}
          languages={languages}
          difficulty={
            <>
              <span className="setupBot">
                <BotIcon elo={bots[level]?.elo} />
                {difficulty}
              </span>
              <small className="twinStatus" role="status">
                {t("My twin")} · {twinStatus}
                {twin &&
                  !needed &&
                  twin.weakness &&
                  " · " + t(twin.weakness.cause)}
              </small>
            </>
          }
          theme={theme}
          chooseTheme={setTheme}
          style={pieceStyle}
          chooseStyle={setPieceStyle}
          close={() => show("")}
          start={(color, minutes) => start(initial, color, minutes)}
        />
      )}
      {modal === "Themes" ? (
        <ThemeStudio
          t={t}
          flip={flip}
          enabled={sound}
          toggleSound={toggleSound}
          initial={{ theme, pieceStyle, coordinates }}
          close={closePanel}
          apply={(value) => {
            setTheme(value.theme);
            setPieceStyle(value.pieceStyle);
            setCoordinates(value.coordinates);
            closePanel();
          }}
        />
      ) : vision ? (
        <Vision
          t={t}
          pieceStyle={pieceStyle}
          close={() => {
            closePanel();
            viewClock(!mode && pos === n);
          }}
        />
      ) : (
        !settingUp &&
        modal && (
          <Panel
            title={t(modal)}
            settings={modal === "Settings"}
            close={closePanel}
          >
            <article
              role={modal === "Settings" ? undefined : "dialog"}
              className={modal === "My profile" ? "profile" : undefined}
            >
              <h2>
                {t(modal)}
                <span className="spacer" />
                <button title={t("Close")} onClick={closePanel}>
                  <X />
                </button>
              </h2>
              {modal === "My profile" && profileEnabled ? (
                <MyProfile
                  experimental={experimental}
                  explain={explain}
                  t={t}
                  language={language}
                  review={openSaved}
                />
              ) : modal === "My games" ? (
                <MyGames
                  t={t}
                  language={language}
                  levels={levels}
                  review={openSaved}
                />
              ) : modal === "Import / Export" ? (
                <>
                  <p>
                    {t(
                      "Export the displayed position or paste a game below. Import replaces the current match and you play the side to move.",
                    )}
                  </p>
                  <div className="row">
                    <button onClick={() => edit(board.fen())}>
                      {t("Export FEN")}
                    </button>
                    <button onClick={exportPgn}>{t("Export PGN")}</button>
                  </div>
                  <textarea
                    aria-label={t("PGN or FEN")}
                    placeholder={t("Paste PGN or FEN")}
                    value={input}
                    onChange={(e) => edit(e.target.value)}
                    onFocus={(e) => e.target.select()}
                  />
                  {error && <p>{t(error)}</p>}
                  <button
                    className="primary"
                    onClick={() => {
                      try {
                        const g = parseGame(input);
                        start(g, replay(g).turn());
                      } catch {
                        fail(
                          "Invalid PGN or FEN. Check the position and moves.",
                        );
                      }
                    }}
                  >
                    {t("Import")}
                  </button>
                </>
              ) : (
                <>
                  <p>
                    {t("Opponent difficulty")} {difficulty}
                  </p>
                  <label className="settings">
                    {t("Language")}
                    {languages}
                  </label>
                  <p className="settings">
                    {t("Analysis depth")}{" "}
                    <select
                      aria-label={t("Analysis depth")}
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
                  <button className="primary" onClick={() => show("Themes")}>
                    {t("Themes")}
                  </button>
                  <button onClick={toggleSound}>
                    {t(sound ? "Sound on" : "Sound off")}
                  </button>
                  <label className="settings">
                    {t("FPS · ms")}
                    <input
                      type="checkbox"
                      checked={fps}
                      onChange={(e) => setFps(e.target.checked)}
                    />
                  </label>
                  <label className="settings">
                    {t("Explain your move")} · {t("Untimed games only")}
                    <input
                      type="checkbox"
                      disabled={!!clock}
                      checked={explain && !clock}
                      onChange={(e) => {
                        const enabled = e.target.checked;
                        setExplain(enabled);
                        chooseIntent(undefined);
                        setPlan(undefined);
                        try {
                          localStorage.setItem(
                            "mistichess.explain",
                            String(enabled),
                          );
                        } catch {
                          /* Session only */
                        }
                      }}
                    />
                  </label>
                  <label className="settings">
                    {t("Experimental")} · {t("My profile")}
                    <input
                      type="checkbox"
                      checked={experimental}
                      onChange={(e) => {
                        const enabled = e.target.checked;
                        setExperimental(enabled);
                        try {
                          localStorage.setItem(
                            "mistichess.insights",
                            String(enabled),
                          );
                        } catch {
                          /* Session only */
                        }
                      }}
                    />
                  </label>
                  <SoundSettings t={t} enabled={sound} />
                  <details>
                    <summary>{t("About")}</summary>
                    <a
                      href="https://database.lichess.org/#puzzles"
                      target="_blank"
                      rel="noreferrer"
                    >
                      {t(
                        "Endless puzzles from the Lichess puzzle database (CC0).",
                      )}
                    </a>
                  </details>
                  <button onClick={() => void window.resetAppCache(true)}>
                    {t("Reset app cache")}
                  </button>
                  <button onClick={io}>{t("Import / Export")}</button>
                  <p>
                    {t(
                      "Stockfish runs locally. Ratings are estimates. Only submitted questions send the position to a configured coach.",
                    )}
                  </p>
                </>
              )}
            </article>
          </Panel>
        )
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);

const HistoryMove = memo(function HistoryMove({
  san,
  i,
  black,
  first,
  active,
  label,
  t,
  jump,
}: {
  san: string;
  i: number;
  black: boolean;
  first: number;
  active: boolean;
  label?: Grade["label"];
  t: (key: string) => string;
  jump: (p: number) => void;
}) {
  const index = i + Number(black),
    white = index % 2 === 0;
  return (
    <>
      {(white || !i) && <span>{first + Math.floor(index / 2)}.</span>}
      {!white && !i && <span>…</span>}
      <button
        onClick={() => jump(i + 1)}
        className={active ? "activeMove" : ""}
      >
        {san}
        {label && <MoveIcon label={label} title={t(label)} />}
      </button>
    </>
  );
});

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker
    .register("/sw.js", { updateViaCache: "none" })
    .catch(() => {
      // Browsers with storage disabled can still use the local server.
    });
}
