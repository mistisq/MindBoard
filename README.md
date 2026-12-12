# MindBoard

Play chess against Stockfish, practice tactical patterns and opening or endgame positions, and explore turning points with the built-in coach.

Use Node.js 24. Run `npm ci` and `npm run dev`, then open http://localhost:3000.

No key is required. Stockfish runs in a browser worker from local assets. Settings controls analysis depth. Coach Feedback pauses after a blunder for a retry. In Review select a turning point, then click moves in the best line to explore it. Green arrows show suggestions and red arrows show threats. Ratings and accuracy are estimates. Beginner and Intermediate use shallow play below Stockfish’s native rating floor of 1320.

For optional position Q&A, copy `.env.example` to `.env.local`, set `CHESS_AI_API_KEY`, `CHESS_AI_BASE_URL` (including `/v1` where applicable) and `CHESS_AI_MODEL`, then restart. The server appends `/chat/completions`. Gemini remains available via `GEMINI_API_KEY` when the OpenAI-compatible key is blank. Submitting a question shares the position, moves, engine context and question with the configured provider. The chat field stays hidden without a provider. External providers may charge for requests.

Use the arrows in Move history to import or export PGN and FEN. Export before reloading to keep your game.

See [AGENTS.md](AGENTS.md) for architecture, test commands, limitations and next steps. The server runs [Stockfish.js](https://github.com/nmrugg/stockfish.js) as a separate process under GPLv3.

## Publish to Cloudflare

Use Node 24. Both Pages and Workers serve Stockfish 19 Lite in a browser Web Worker. Play, hints and review work even when the coaching API is offline.

- Pages Git integration uses the repository root, build command `npm run build` and output directory `dist`. The functions/api directory supplies the coaching endpoint.
- Workers Builds uses the repository root, build command `npm run cf:build` and deploy command `npx wrangler deploy`. Run `npm run cf:check` for a local dry run.

In the project serving your URL, add CHESS_AI_API_KEY or GEMINI_API_KEY as a production runtime **Secret** and configure the corresponding model and base URL under Settings → Variables and Secrets. Redeploy and check /api/status for the configured flag. Pages and Workers have separate secrets. Keep .env.example as a public template. Configure quotas before sharing.

Stockfish.js 19.0.2 is distributed under [GPLv3](https://www.gnu.org/licenses/gpl-3.0.html). See the [source repository](https://github.com/nmrugg/stockfish.js) and [package](https://www.npmjs.com/package/stockfish/v/19.0.2).
