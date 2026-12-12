# MindBoard

Play chess against Stockfish, practice tactical patterns and opening or endgame positions, and explore turning points with an optional Gemini coach.

Use Node.js 24. Run `npm ci` and `npm run dev`, then open http://localhost:3000.

To enable the coach, copy `.env.example` to `.env.local`, fill in `GEMINI_API_KEY` and restart. Coach requests send game context and your question to Google. Without a key the server provides Stockfish analysis and local explanations.

Use the arrows in Move history to import or export PGN and FEN. Export before reloading to keep your game.

See [AGENTS.md](AGENTS.md) for architecture, test commands, limitations and next steps. The server runs [Stockfish.js](https://github.com/nmrugg/stockfish.js) as a separate process under GPLv3.

## Publish to Cloudflare

Use Node 24. Both Pages and Workers serve Stockfish 19 Lite in a browser Web Worker. Play, hints and review work even when the coaching API is offline.

- Pages Git integration uses the repository root, build command `npm run build` and output directory `dist`. The functions/api directory supplies the coaching endpoint.
- Workers Builds uses the repository root, build command `npm run cf:build` and deploy command `npx wrangler deploy`. Run `npm run cf:check` for a local dry run.

In the project serving your URL, add GEMINI_API_KEY as a production runtime **Secret** under Settings → Variables and Secrets. Redeploy and check /api/status for the configured flag. Pages and Workers have separate secrets. Keep .env.example as a public template. Configure quotas before sharing.

Stockfish.js 19.0.2 is distributed under [GPLv3](https://www.gnu.org/licenses/gpl-3.0.html). See the [source repository](https://github.com/nmrugg/stockfish.js) and [package](https://www.npmjs.com/package/stockfish/v/19.0.2).
