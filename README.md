# MistiChess

Play chess against Stockfish, practice tactical patterns and opening or endgame positions, and explore turning points with the built-in coach.

Use Node.js 24. Run `npm ci` and `npm run dev`, then open http://localhost:3000.

The welcome menu previews 15 boards and 15 piece styles. Choose from 25 languages. The 20 newer translations cover the main controls and common prompts. Some coaching, exercise and settings text falls back to English. These preferences stay in local storage. Select White or Black to start, or close the menu to explore the classroom.

The classroom has 42 puzzles and 43 lessons. Open Menu → Icon guide for the seven move grades, arrows and legal move markers. Animations follow the display refresh rate and respect reduced motion. A sustained 90 FPS depends on the display, browser and device.

Unlimited play supports takebacks and automatic blunder pauses. Bullet (1 minute), Blitz (5 minutes) and Rapid (10 minutes) give each side a separate clock with no increment. Clocks start immediately, pause when browsing history or other classroom tabs and resume on returning to live play. A timeout awards the opponent the win. Imported positions are untimed.

No key is required. Stockfish runs in a browser worker from local assets. Settings controls analysis depth. Coach Feedback pauses after a blunder for a retry. In Review select a turning point, then click moves in the best line to explore it. Green arrows show suggestions and red arrows show threats. Ratings and accuracy are estimates. Beginner and Intermediate use shallow searches. Advanced and Expert use Stockfish’s rating limits. Master searches up to depth 14 without a rating cap. Timed opponents budget up to 2% of their remaining clock per search with a 25 ms minimum.

For optional position Q&A, copy `.env.example` to `.env.local`, set `CHESS_AI_API_KEY`, `CHESS_AI_BASE_URL` (including `/v1` where applicable) and `CHESS_AI_MODEL`, then restart. The server appends `/chat/completions`. Submitting a question shares the position, moves, engine context and question with the configured provider. The chat field stays hidden without a provider. External providers may charge for requests.

Use the arrows in Move history to import or export PGN and FEN. Export before reloading to keep your game.

See [AGENTS.md](AGENTS.md) for architecture, test commands, limitations and next steps. The server runs [Stockfish.js](https://github.com/nmrugg/stockfish.js) as a separate process under GPLv3.

## Publish to Cloudflare Pages

Use Node 24 and the repository root with build command `npm run build` and output directory `dist`. Pages serves the app and bundles `functions/api/[[path]].ts` for the API. Stockfish runs in a Web Worker in each browser. Run `npm run cf:check` to check both builds locally.

For optional position chat, set CHESS_AI_API_KEY as a Pages runtime secret and configure CHESS_AI_MODEL and CHESS_AI_BASE_URL in Variables and Secrets. Redeploy and check /api/status for the configured flag. Keep .env.example as a public template. Configure quotas before sharing.

Stockfish.js 19.0.2 is distributed under [GPLv3](https://www.gnu.org/licenses/gpl-3.0.html). See the [source repository](https://github.com/nmrugg/stockfish.js) and [package](https://www.npmjs.com/package/stockfish/v/19.0.2).

## Board notes and coach reactions

Right-click a piece or square to pin it in gold. Drag with the right mouse button to draw a blue arrow. On touchscreens choose **Draw arrows**, tap to pin or drag between squares, then choose **Done** to play. In drawing mode, keyboard users can press Enter on a square to pin it, or Shift+Enter on the start and Enter on the end of an arrow.

Repeat a mark to remove it, or use the eraser to clear your notes. Notes follow board flips and clear when the position changes. They leave coach hints and legal moves intact.

The owl opens its beak in surprise for a blunder, looks concerned after smaller errors, and cheers for strong moves. These reactions are silent and respect reduced motion.

## Piece sounds

The six sounds in `src/pieces.wav` are trimmed, normalized excerpts from [chess pieces.wav by simone_ds](https://freesound.org/people/simone_ds/sounds/366065/), released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The browser plays them locally. Use the speaker button or Settings to mute them. In Settings → Custom sounds, select a move, capture, castle, check or checkmate and choose a browser-supported audio file (up to 300 KB and 3 seconds). Clips stay in local browser storage. Preview plays the current event and Reset restores its stock sound. Checks and mates take priority over captures and castling.
