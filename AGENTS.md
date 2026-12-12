# MindBoard

## Project overview

MindBoard is a single-page chess classroom. Play a match, switch to a tactical drill or a guided lesson, then return to the match or review it. The original checkout at 69a280d contained only a README. This module establishes the repository's first application stack.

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
| Run browser tests only | `npx playwright test` |
| Build client assets | `npm run build` |
| Serve built assets and API | `npm start` |

Keep dev dependencies installed for the server's tsx runner. PORT overrides the default. Playwright launches a separate server on 3199 with a placeholder key. The SDK is mocked in API tests. Do not use real credentials in fixtures.

For Gemini, copy .env.example to .env.local, set GEMINI_API_KEY and restart the server. GEMINI_MODEL defaults to gemini-2.5-flash. Process environment values take precedence over .env.local and then .env. Both files are ignored. Never add a VITE_ prefix to secrets. GET /api/status reports configuration without exposing values.

## Architecture and key directories

- src/main.tsx manages separate match and practice records with React hooks. The selected ply controls the visible prefix. Abort stale coach and bot requests when changing positions. src/Board.tsx handles square selection, drag and drop, promotion and highlights. react-chessboard supplies the SVG pieces. src/Owl.tsx and src/style.css contain illustration and responsive styling.
- chess/game.ts defines Game as a starting FEN, canonical SAN array and optional result. replay reconstructs a chess.js board. parseGame imports mainline PGN or FEN. Export uses the displayed prefix. Reloading clears in-memory state.
- chess/learning.ts holds four puzzles followed by three lessons. Each line alternates learner moves and scripted responses. attempt returns null on a mismatch and leaves the position intact. Keep course indices in sync with the mode selectors in src/main.tsx.
- server/index.ts loads configuration and mounts Express. server/api.ts handles POST /api/chess actions play, hint, coach and review. It rebuilds the board, computes context and calls @google/genai for prose. The provider receives verified position, legal moves, SAN history, tactical and score context, and any question. Missing configuration and provider failures show a notice with local guidance from server/explain.ts.
- server/engine.ts launches the npm Stockfish 19 lite single-threaded UCI binary. Keep its filename synchronized with dependency upgrades. Search uses fixed depths 2, 5 and 9 for play, 6 for coaching and 5 for quick review. Beginner rotates among top candidates. Scores use the side to move. Review estimates centipawn loss with cutoffs 50, 100 and 200. Mate uses a large signed score. Tactics are geometric heuristics.
- tests/core.test.ts covers game reconstruction, exercises, motifs, real Stockfish and mocked Gemini. tests/app.e2e.ts covers desktop, mobile and API flows.

## Coding conventions and guardrails

Use strict types, ES modules and Prettier defaults. Keep UI code out of chess/ and runtime server imports out of src/. Validate each move with chess.js, including engine choices and exercise replies. Reject null moves, impossible castling rights and continuation after terminal states. Never execute model output. Render generated explanations as text. Keep provider errors and secrets out of responses and logs. Run the checks above and replay every course after editing curriculum.

## Current status and roadmap

Implemented legal play for either side, three bot levels, history navigation and takeback, import/export, progressive hints, tutor questions, guided practice, and selectable post-game turning points. The API limits records to 600 plies and bounds concurrent work. Quick review scores are estimates. PGN annotations and variations are not retained.

1. Smoke-test all three Gemini flows with a configured key and evaluate hint leakage and factual accuracy on annotated positions.
2. Before public deployment add authentication, per-user quotas, and a bounded worker pool with cancellation and deeper review for critical positions.
3. Add saved matches and exercise progress, support alternate correct continuations, and expand endgames.
4. Extract the coach and history panels as the UI grows. Improve keyboard navigation, dialog focus and screen-reader announcements.

## Cloudflare hosting

See README.md for paid-plan requirements, account setup and key rotation. Run `npm run cf:check` with Docker for a local Wrangler dry run. `npm run deploy` publishes to the authenticated Cloudflare account and may incur costs. Use it only for an authorized deployment.

- wrangler.jsonc binds static assets from dist/, a rate limiter and one ChessServer instance. cloudflare/worker.ts forwards the API to the named container and injects the Worker secret GEMINI_API_KEY and the model at startup. Check the Worker separately with `tsc -p cloudflare` or via `npm run typecheck`.
- npm run cf:build bundles server/container.ts into .container/api.cjs with esbuild. Dockerfile copies only that bundle, the matching Stockfish JS/WASM pair and its license. Keep .dockerignore restrictive. Keep container and engine paths synchronized on upgrades.
- Before opening access broadly, add authentication and quota controls. The Worker limits requests per IP, which does not guarantee a global spending limit.
