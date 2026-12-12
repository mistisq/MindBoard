# MistiChess

Play chess against Stockfish, practice tactical patterns and opening or endgame positions, and explore turning points with the built-in coach.

Use Node.js 24. Run `npm ci` and `npm run dev`, then open http://localhost:3000.

No key is required. Stockfish runs in a browser worker from local assets. Settings controls analysis depth. Coach Feedback pauses after a blunder for a retry. In Review select a turning point, then click moves in the best line to explore it. Green arrows show suggestions and red arrows show threats. Ratings and accuracy are estimates. Beginner and Intermediate use shallow play below Stockfish’s native rating floor of 1320.

For optional position Q&A, copy `.env.example` to `.env.local`, set `CHESS_AI_API_KEY`, `CHESS_AI_BASE_URL` (including `/v1` where applicable) and `CHESS_AI_MODEL`, then restart. The server appends `/chat/completions`. Submitting a question shares the position, moves, engine context and question with the configured provider. The chat field stays hidden without a provider. External providers may charge for requests.

Use the arrows in Move history to import or export PGN and FEN. Export before reloading to keep your game.

See [AGENTS.md](AGENTS.md) for architecture, test commands, limitations and next steps. The server runs [Stockfish.js](https://github.com/nmrugg/stockfish.js) as a separate process under GPLv3.

## Publish to Cloudflare Pages

Use Node 24 and the repository root with build command `npm run build` and output directory `dist`. Pages serves the app and bundles `functions/api/[[path]].ts` for the API. Stockfish runs in a Web Worker in each browser. Run `npm run cf:check` to check both builds locally.

For optional position chat, set CHESS_AI_API_KEY as a Pages runtime secret and configure CHESS_AI_MODEL and CHESS_AI_BASE_URL in Variables and Secrets. Redeploy and check /api/status for the configured flag. Keep .env.example as a public template. Configure quotas before sharing.

Stockfish.js 19.0.2 is distributed under [GPLv3](https://www.gnu.org/licenses/gpl-3.0.html). See the [source repository](https://github.com/nmrugg/stockfish.js) and [package](https://www.npmjs.com/package/stockfish/v/19.0.2).

## Piece sounds

The six sounds in `src/pieces.wav` are trimmed, normalized excerpts from [chess pieces.wav by simone_ds](https://freesound.org/people/simone_ds/sounds/366065/), released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The browser plays them locally. Use the speaker button or Settings to mute them.
