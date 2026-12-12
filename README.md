# MindBoard

Play chess against Stockfish, practice tactical patterns and opening or endgame positions, and explore turning points with an optional Gemini coach.

Use Node.js 24. Run `npm ci` and `npm run dev`, then open http://localhost:3000.

To enable the coach, copy `.env.example` to `.env.local`, fill in `GEMINI_API_KEY` and restart. Coach requests send game context and your question to Google. Without a key the server provides Stockfish analysis and local explanations.

Use the arrows in Move history to import or export PGN and FEN. Export before reloading to keep your game.

See [AGENTS.md](AGENTS.md) for architecture, test commands, limitations and next steps. The server runs [Stockfish.js](https://github.com/nmrugg/stockfish.js) as a separate process under GPLv3.

## Publish to Cloudflare

This setup requires Node 24, Docker running locally, and a Cloudflare Workers Paid account with Containers enabled. Container usage and Gemini requests can incur charges. A static Pages upload alone cannot run the chess engine.

1. From the repository root, run `npm ci`, then `npm run cf:check` to build and validate without publishing.
2. Run `npx wrangler login`, check the account with `npx wrangler whoami`, then run `npm run deploy` to publish the Worker, static assets and API container. Choose a different Worker name in wrangler.jsonc first if you already use mindboard.
3. In the Cloudflare dashboard open **Workers & Pages → mindboard → Settings → Variables and Secrets → Add**. Choose **Secret**, enter **GEMINI_API_KEY** as the name and paste only the key as the value. Save and deploy. Alternatively run `npx wrangler secret put GEMINI_API_KEY` in your own terminal and paste the key at its hidden prompt. The model name lives in wrangler.jsonc.
4. After a fresh container starts, open `/api/status` on the deployed URL and look for `"configured":true`. This checks presence only. Test a hint to verify Google accepts the key. A running container may need to sleep for five idle minutes before picking up a secret change.

The local .env.local file stays on your machine. Never put a key in client code, wrangler.jsonc or Git. For a private classroom, protect the site with Cloudflare Access before adding the key. The IP request limit is not a billing cap. Configure provider quotas before sharing the URL.
