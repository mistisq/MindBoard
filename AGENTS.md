# MistiChess

## Project overview

MistiChess is a single-page chess classroom. Play a match, switch to a tactical drill or a guided lesson, then return to the match or review it. The browser runs the chess classroom locally. A server-side provider can answer free-form position questions. No key is needed for the board, bots, exercises, hints, feedback or review.

## Tech stack and commands

Use Node.js 24 and npm from the repository root. The server runs TypeScript via tsx and serves the React 19 client through Vite middleware during development.

| Task | Command |
| --- | --- |
| Install locked dependencies | `npm ci` |
| Install a browser if /usr/bin/chromium is missing | `npx playwright install chromium` |
| Start development on port 3000 | `npm run dev` |
| Check strict TypeScript | `npm run typecheck` |
| Lint | `npm run lint` |
| Run unit, API and browser tests | `npm test` |
| Run logic and API tests only | `npx vitest run tests/core.test.ts` |
| Audit every stored line and lesson reference | `npx tsx scripts/validateLessons.ts` |
| Run browser tests only | `npx playwright test` |
| Build client assets | `npm run build` |
| Serve built assets and API | `npm start` |
| Check offline reload against running production server | `node scripts/offline-test.mjs` |
| Build site and Pages Function | `npm run cf:check` |

Keep dev dependencies installed for the server's tsx runner. PORT overrides the default. Playwright launches a separate server on 3199 with chat disabled. Provider calls are mocked in API tests. Run `node scripts/stockfish.mjs` before standalone Playwright on a fresh checkout. The dev, build and test scripts do this automatically. Do not use real credentials in fixtures.

## Architecture and key directories

- `src/main.tsx` holds match and practice records in React state. The history cursor selects a prefix. Review previews replay a separate principal variation (PV) from the selected pre-move position. In untimed play with feedback enabled, only play() sets the learner submission marker. Wait for its grade before starting the bot. Keep the submitted grade through the bot response. Reset it on history navigation, takeback and mode changes. Practice reactions use the attempted move. Review grades are analytical data only. Never infer a reaction from the latest position, engine tick or bot move. Clear stale requests when navigating, starting, retrying or taking back.
- `src/Board.tsx` owns click and drag interaction, promotion, square badges, evaluation meter and SVG arrows. `src/BoardNotes.tsx` owns position-specific pins and arrows, separate from coach overlays. Both use `src/arrows.ts` for square-centered SVG paths, long-leg-first knight elbows, two castling paths and straight fallbacks. Green suggests a move and red shows the opponent's reply. The board and evaluation share move history from replayWithHistory. Practice attempts display immediately while verification runs. src/Setup.tsx and src/GameMenu.tsx share appearance preferences from src/themes.ts and src/Piece.tsx. chess/clock.ts settles elapsed time on moves and pauses. Keep slide timing in src/motion.ts aligned with src/sound.ts. Keep responsive styles in `src/style.css` and the illustration in `src/Raven.tsx`.
- `chess/game.ts` validates starting FEN, canonical SAN history and optional result using chess.js. Reconstruct via replay to preserve repetition. parseGame accepts FEN or mainline PGN. Export uses the displayed position. Annotations and side variations are discarded. Reload clears the live session. src/archive.ts keeps the latest 100 finished matches in IndexedDB. src/gameReview.ts shares pending analysis with Review and saves grades. src/MyGames.tsx opens a separate Review game without replacing the live match.
- `scripts/stockfish.mjs` copies Stockfish 19 Lite single-thread JS, WASM and GPL license from npm. Keep filenames in sync with `src/analysis.worker.ts` and `server/engine.ts`. The browser client in `src/engine.ts` sends typed jobs from `src/jobs.ts` to a persistent module worker in `src/analysis.worker.ts`. It runs candidate parsing, grading, tactics, practice and review. Each search owns a nested Stockfish worker terminated on abort or completion. A private MessagePort carries cancellation and one final result per job. Never send UCI ticks to React. Localized guidance in `src/coachText.ts` renders worker-produced ideas and clues. Node uses a bounded child process for API calls. `src/position.ts` ties evaluation and the latest grade to the active board and depth. src/evaluations.ts caches up to 64 unrestricted three-line evaluations by FEN and depth. Never reuse these results for limited or timed bot play.
- `chess/analysis.ts` parses UCI MultiPV into legal SAN lines (up to eight plies). Analysis uses three candidates at depth 6, 8, 10 or 12. Engine scores favor the side to move. Negate the reply score for mover loss. The board meter favors White. Mate is signed 10000 minus distance. Win chance is a logistic estimate. Inaccuracy and Mistake use 50/100 cp or 6/12 percentage points. Game blunders require an outcome change and a 17–25 point drop by difficulty. Keep game badges separate from learner reactions and never wait for a grade on a running clock. Best moves separated by 150 cp earn Great, with Brilliant for an apparently sound undefended sacrifice. Accuracy averages an exponential penalty on win chance lost. These are local heuristics.
- `chess/coach.ts` selects bots and assembles hints, explanations and review. The 400 and 900 presets approximate weaker players through shallow candidate selection. Advanced, Expert and Master use Stockfish's limited bestmove at 1400, 1900 and 2400. The engine's Elo floor is 1320. Limited play can vary. Keep grading searches unrestricted. `chess/explain.ts` translates geometric motifs and threats into plain language.
- `chess/learning.ts` defines exercises, puzzleIds and lessonIds. orderedLessons groups openings and endgame drills by piece count while preserving course IDs. Verify practice moves with Stockfish. Motif and opening lessons require their teaching line. Mate drills allow engine-proven alternatives within the remaining move budget. Recheck every course after changes.
- `chess/lessonTasks.ts` keeps original learner moves first and adds references by stable course ID and zero-based learner step. Use distinct positions per lesson and engine-confirmed references. Regenerate `LESSON_AUDIT.md` with the audit command after changing content.
- `server/index.ts` loads environment variables and mounts Express. `server/api.ts` handles status and chess requests. `server/coach.ts` keeps analysis local and gates optional chat. `server/openai.ts` implements chat completions. Only the chat form submits questions. Keep Hint and Explain position local even when a draft is present. Cloudflare Pages serves the built client. The Pages Function in `functions/api/[[path]].ts` validates browser candidate SAN and treats scores as advisory. Run `npm run cf:check` to build the site and bundle the Pages Function locally. See README for hosting.
- The postbuild step in `scripts/offline.mjs` generates `dist/sw.js` from `scripts/service-worker.js` and a content hash of the build. Cache only static artifacts. Never cache API requests, provider data or secrets. The production site needs HTTPS or localhost and a first successful installation for offline reload. Use a separate port for development to avoid a previously installed production worker.
- `tests/core.test.ts` covers game integrity, courses, motifs, grading, real engine and mocked providers. `tests/app.e2e.ts` covers browser play, review, feedback, mobile practice and API errors.

## Coding conventions and guardrails

Target 90 FPS on capable displays (11.1 ms per frame). Keep pointer samples in refs. `src/drag.ts` uses one requestAnimationFrame and translate3d with cached bounds. Touch travel of 5 px cancels the 420 ms hold. Only update the SVG preview when the target square changes. Keep Cell, Meter, HistoryMove and the board memoized. `src/position.ts` debounces by 40 ms and aborts stale jobs. Settings → FPS · ms enables `src/FrameMeter.tsx`, which writes a half-second average directly to its output. Profile drags and arrows during depth 12 analysis on real high-refresh hardware before claiming sustained frame rates.

Use strict TypeScript, ES modules and Prettier defaults. Keep UI code out of chess/ and server imports out of src/. Run engine evaluation off the main thread. Validate every move with chess.js, including replies and variations. Reject null moves, impossible castling rights and moves after game over. Preserve deterministic rules and keyless core features. Run typecheck, lint, tests and build before handoff.

For optional Q&A copy .env.example to .env.local and restart after setting CHESS_AI_API_KEY, CHESS_AI_BASE_URL and CHESS_AI_MODEL. The base URL includes the API version. The adapter appends /chat/completions. Process environment overrides .env.local then .env. GET /api/status exposes only configuration state. Never commit credentials, use a VITE_ prefix for secrets, log provider errors or execute model output. Render answers as text.

## Pull request workflow

For every change, commit the work on a feature branch, push it to GitHub, and open a pull request against `main`. Update the existing PR for follow-up changes on the same branch. Include a summary, test results and any known limitations, then share the PR link with the user.

## Current status and roadmap

Implemented offline production reload, worker grading and tactics, multicolor touch and desktop notes, player-only reactions, play for both colors, five presets, feedback with retry, history and takeback, import/export, three hint stages, local explanations, 42 puzzles, 43 lessons, accuracy and interactive turning points. The optional provider has mocked test coverage. Records are capped at 600 plies. Deep review takes longer on low-powered devices.

1. Add authentication and per-user quotas before public provider access. Configure quota controls for Pages. Smoke-test a configured provider and verify the deployed board and status endpoint.
2. Measure frame-time percentiles on 90/120 Hz devices, including touch, and check offline installation in Safari.
3. Calibrate ratings and grades with annotated positions, expand endgames and handle equivalent motif solutions. Geometry can overstate attacks by pinned pieces.
4. Add review and puzzle progress. Lesson progress is stored locally per lesson in src/lessonProgress.ts.
5. Extract the history and coach panels. Improve keyboard navigation, dialog focus and screen-reader announcements.

## Twin opponent

`chess/twin.ts` builds a frequency table from finished games and estimates playing strength and tactical errors. Preserve the five preset indices in saved games. The twin uses the next index. Keep submittedPlies independent of optional timing insights. `src/useTwin.ts` rebuilds on archive changes and grade completion. Training uses a separate short-lived analysis worker to avoid blocking play. Only the current position's row and profile go to the twin move job. Keep the model local and out of coach requests. Exercise the threshold and engine fallback with `npx playwright test -g "unlocks the twin"`.
