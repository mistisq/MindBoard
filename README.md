# MistiChess

Play chess against Stockfish, practice tactical patterns and opening or endgame positions, and explore turning points with the built-in coach.

Use Node.js 24. Run `npm ci` and `npm run dev`, then open http://localhost:3000.

For offline reload, run `npm run build` and `npm start`. Visit the production site once on localhost or HTTPS and let the service worker install. It saves the board, exercises, fonts, sounds and engine on the device. While online, use **Settings → Reset app cache** to rebuild that copy. This reloads the page and ends the live session. Saved games, settings and custom sounds stay on the device. You can also run the local server without internet after installing the dependencies.

Menu and Settings open on the right. Opening Settings from Welcome or New Game keeps your setup visible. Open **Settings → Themes** or **Themes** in the top navigation to preview 31 board palettes and 26 piece styles, toggle coordinates and audition custom sounds. Apply saves these choices on this device. Reset restores the settings you opened with. Back to Game or Escape discards the draft. The speaker control changes game audio immediately. Board vision exercises use their own coordinate rules.

The welcome menu also previews board and piece styles. Choose from 25 languages. Run `npm run locales:report` to audit direct translations in all 25 languages. Register new English interface keys in `messages` in `src/language.ts`. The audit also includes Beginner rules, objectives and feedback, plus course titles, steps and explanations. Complete the translations in `src/translations/<code>.json` for keys absent from the original catalogs. Keep chess squares and `{square}` intact. The expanded translations are machine-assisted and need native chess terminology review. These preferences stay in local storage. Select White or Black to start, or close the menu to explore the classroom.

Open **Board vision** in the top navigation for a 30- or 60-second round. Find or name squares, identify square colors, mark every destination for a piece, or memorize a position for three seconds in Blindfold-lite. Each complete correct answer earns one point. Accuracy counts submitted answers only. Finished rounds update this browser’s best score for the selected mode and duration. Closing the trainer ends the round and resumes your match.

The classroom has 42 puzzles and three lesson stages. **Beginner** introduces the board, all six pieces and the rules through 13 guided moves. **Adventure** has 30 opening lessons and **Mastery** has 13 endgame lessons. The lesson selector and Next lesson stay within the current stage. Pick any stage at any time. Beginner resumes at the first unfinished exercise on this device. Open Menu → Icon guide for the seven move grades, arrows and legal move markers. Animations follow the display refresh rate and respect reduced motion. Enable **Settings → FPS · ms** to see the frame rate and average frame time. A sustained 90 FPS depends on the display, browser and device.

Unlimited play supports takebacks and automatic blunder pauses. Bullet (1 minute), Blitz (5 minutes) and Rapid (10 minutes) give each side a separate clock with no increment. Custom accepts 1–180 whole minutes per side. Random side chooses White or Black when you start. Clocks start immediately, pause when browsing history or other classroom tabs and resume on returning to live play. A timeout awards the opponent the win. Imported positions are untimed.

No key is required. Stockfish runs in a browser worker from local assets. Settings controls analysis depth. Coach Feedback pauses after a blunder for a retry. In Review select a turning point, then click moves in the best line to explore it. Green arrows show suggestions and red arrows show threats. Ratings and accuracy are estimates. Beginner and Intermediate use shallow searches. Advanced, Expert and Master use Stockfish’s rating limits at 1400, 1900 and 2400. Timed opponents budget up to 2% of their remaining clock per search with a 25 ms minimum.

For optional position Q&A, copy `.env.example` to `.env.local`, set `CHESS_AI_API_KEY`, `CHESS_AI_BASE_URL` (including `/v1` where applicable) and `CHESS_AI_MODEL`, then restart. The server appends `/chat/completions`. Submitting a question shares the position, moves, engine context and question with the configured provider. Hints and **Explain position** stay local even with a draft in the chat field. The chat field stays hidden without a provider. External providers may charge for requests.

Use the arrows in Move history to import or export PGN and FEN. Open **Menu → My games** to review the last 100 finished matches, including completed PGN imports. Opening a saved game pauses your current match. Choose Play to resume it. Games stay in this browser in IndexedDB. Stockfish adds move grades in the background. If you close the page early, opening the game in Review completes the analysis. **Clear all** deletes the saved games after confirmation. Export unfinished games before reloading, and export any games you want to keep before clearing site data.

See [AGENTS.md](AGENTS.md) for architecture, test commands, limitations and next steps. The server runs [Stockfish.js](https://github.com/nmrugg/stockfish.js) as a separate process under GPLv3.

## Publish to Cloudflare Pages

Use Node 24 and the repository root with build command `npm run build` and output directory `dist`. Pages serves the app and bundles `functions/api/[[path]].ts` for the API. Stockfish runs in a Web Worker in each browser. Run `npm run cf:check` to check both builds locally.

For optional position chat, set CHESS_AI_API_KEY as a Pages runtime secret and configure CHESS_AI_MODEL and CHESS_AI_BASE_URL in Variables and Secrets. Redeploy and check /api/status for the configured flag. Keep .env.example as a public template. Configure quotas before sharing.

Stockfish.js 19.0.2 is distributed under [GPLv3](https://www.gnu.org/licenses/gpl-3.0.html). See the [source repository](https://github.com/nmrugg/stockfish.js) and [package](https://www.npmjs.com/package/stockfish/v/19.0.2).

## Board notes and coach reactions

Right-click a piece or square to pin it in gold. Drag with the right mouse button to draw a blue arrow. Hold Shift for green, Alt for red or Ctrl for gold. Knight arrows bend after two squares. Castling shows both paths. On touchscreens hold still for 420 ms and drag, or choose **Draw arrows**, pick a color, tap to pin or drag between squares, then choose **Done** to play. In drawing mode, keyboard users can press Enter on a square to pin it, or Shift+Enter on the start and Enter on the end of an arrow.

Repeat a mark to remove it, or use the eraser to clear your notes. Notes follow board flips and clear on an ordinary board click or position change. They leave coach hints and legal moves intact.

With Coach Feedback enabled, the raven reacts to your untimed moves and keeps your feedback visible through the bot reply. Practice feedback follows your attempt. The raven shares one pose for brilliant and great moves and another for mistakes and inaccuracies. It has distinct poses for blunders, best moves and opening book positions. The thinking pose marks a dubious move when a Good move costs at least 25 centipawns or 3 percentage points of win chance. This leaves the engine grade unchanged. At checkmate (#), it celebrates a win or folds a wing across its chest for a loss. Animations respect reduced motion. The speaker button controls piece sounds.

Every game shows the latest move grade on the board and keeps both players’ grades in history. Timed play never waits for coaching. Lessons and puzzles keep their existing practice feedback.

The game estimates a blunder when a playable position becomes losing or a clear advantage disappears. The required estimated win-chance drop is 25, 23, 21, 19 or 17 percentage points from Beginner through Master. My twin uses 21. Opponent difficulty is a rough proxy for the player's skill. The engine evaluates the consequences of sacrifices, missed tactics and forced mates. A large material change alone does not determine the grade.

Enable **Settings → Explain your move** in an untimed game to choose a plan before each move. The raven compares it with the ideas it detects and shows the Stockfish grade. Several plans can fit one move. A match means the move serves the plan, even if the opponent has a strong reply. The rules look for development, attacks, defensive moves, expected recaptures, threats and cleared castling paths. Other matches when none apply.

After analysis finishes, **Menu → My profile** shows matches out of explained moves for this week or month across the latest 100 finished games. This works independently of Experimental insights. Taken-back moves, imported history and bot replies do not count.

## Piece sounds

The six sounds in `src/pieces.wav` are trimmed, normalized excerpts from [chess pieces.wav by simone_ds](https://freesound.org/people/simone_ds/sounds/366065/), released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The browser plays them locally. Use the speaker button or Settings to mute them. In Settings → Custom sounds, select a move, capture, castle, check or checkmate and choose a browser-supported audio file (up to 300 KB and 3 seconds). Clips stay in local browser storage. Preview plays the current event and Reset restores its stock sound. Checks and mates take priority over captures and castling.

## Experimental move insights

Enable **Settings → Experimental · My profile**, finish a game, then open **Menu → My profile**. Select a cause to see a practice tip and jump to a recent example in Review. Weeks start on Monday. Both periods use local time and the date you finished the game.

The profile counts your own moves played with the feature enabled in the latest 100 saved games. Imported moves, bot replies and older games without player tracking are excluded. Keep the option on until the game ends to save insights. If analysis was interrupted, reopen the game in **My games** to finish grading. Turning the option off hides insights. **My games → Clear all** deletes the underlying games and their insights.

Causes are estimates from local Stockfish lines and board patterns. A direct mate or capture of a hanging piece takes priority over other patterns. **Other** means the rules found no clear explanation. **Played too fast** is an additional flag for mistakes and blunders taking under 0.5 seconds in Bullet, 1 second in Blitz or 2 seconds in Rapid. Paused time is excluded. No chat provider is involved.

## Play your twin

In **New game → Opponent difficulty**, choose **My twin** after 30 finished games with at least one move of your own. The setup screen shows how many more games you need. The twin uses the latest 100 saved games on this device. Clearing My games resets it. Newly imported moves are excluded. Older games without move markers use the saved player color, which can include moves from old PGN imports.

For familiar positions the twin samples your moves in proportion to how often you played them. Try playing Black to face your own White openings. Elsewhere it uses Stockfish with an approximate performance rating based on results against the five preset opponents. Below 1320 it varies shallow search choices. Without preset results it defaults to 900.

The twin uses the same mistake categories as My profile across the archive, even when the experimental profile display is off. It divides the most common specific mistake count by your number of graded moves. At that probability in a new position, it looks for a Stockfish line that repeats that mistake. It keeps the ordinary engine choice if none matches. Pending reviews contribute moves immediately and update the mistake rate when grading finishes.

## Endless puzzles

Open **Puzzles → Endless** for 5,600 puzzles from the [Lichess puzzle database](https://database.lichess.org/#puzzles), released by Lichess under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The displayed ID identifies the original puzzle at `https://lichess.org/training/<id>`. Classic still contains the original 42 exercises.

Adaptive starts at 1200 and samples among the ten closest eligible puzzles in a randomly selected or chosen theme. A fixed rating band overrides automatic band selection. A clean solve raises the rating and streak. The first wrong move lowers the rating and resets the streak. Retry, takeback and finishing after an error cannot score the same attempt twice. Skipping is neutral. The local record at `mistichess.endless` includes the last 100 completed IDs, including successful retries.

Each of four bands contains 350 puzzles per theme. The service worker installs one mixed starter per band (200 puzzles each, 35,028 bytes total). It saves additional 300-puzzle theme chunks on demand. All 20 gzip files together occupy 235,881 bytes (764,035 bytes decoded). If an offline filter runs out, change filters or reconnect.

Run `npx tsx scripts/endless.ts` to check all shipped positions, SAN lines, bands, IDs and the compressed budget. To curate again, extract the header and first 100,000 records from the [CSV export](https://database.lichess.org/lichess_db_puzzle.csv.zst) with `zstd -dc lichess_db_puzzle.csv.zst | head -n 100001 > /tmp/puzzles.csv`, then run `npx tsx scripts/endless.ts /tmp/puzzles.csv`. This set used the December 1, 2026 export. Later exports can change selection and sizes. The importer requires at least 100 plays, popularity ≥85 and rating deviation ≤100. It applies the opponent's first move, keeps up to seven solution plies, removes duplicate diagrams and assigns the first matching theme in fork, pin, mate, endgame order.

## Daily puzzle

Choose **Play today** on the Play or Puzzles tab. The countdown runs to local midnight. A fixed seed and the local YYYY-MM-DD date select one of the 800 puzzles in the installed Endless starters, independent of rating, language and network access. Keep starter ordering stable to preserve the mapping.

The calendar shows every completed date. A solve counts once toward the streak when you open and finish the puzzle on its local date. Retries are allowed. Older puzzles are practice only, including a puzzle finished after midnight. Daily play leaves Endless stats unchanged.

The browser stores one record per date in `mistichess.daily` with `id`, `updatedAt`, `counted` and the time zone at completion. A missed day ends the run. When travel advances the calendar, a solve from yesterday in the previous zone also keeps the run alive. Traveling back leaves recorded dates intact.
