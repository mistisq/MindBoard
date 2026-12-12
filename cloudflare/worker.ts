import { Container } from "@cloudflare/containers";

interface Env {
  CHESS: DurableObjectNamespace<ChessServer>;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL: string;
  LIMIT: RateLimit;
}

export class ChessServer extends Container<Env> {
  defaultPort = 3000;
  sleepAfter = "5m";
  enableInternet = true;
  envVars = {
    GEMINI_MODEL: this.env.GEMINI_MODEL,
    GEMINI_API_KEY: this.env.GEMINI_API_KEY ?? "",
  };
}

// Cloudflare serves Vite assets directly. Only the API needs Node and Stockfish.
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === "/api/status" && request.method === "GET")
      return env.CHESS.getByName("main").fetch(request);
    if (path !== "/api/chess" || request.method !== "POST")
      return new Response("Not found", { status: 404 });
    const key = request.headers.get("CF-Connecting-IP") ?? "local";
    if (!(await env.LIMIT.limit({ key })).success)
      return Response.json(
        { error: "Please wait a minute and retry." },
        { status: 429 },
      );
    return env.CHESS.getByName("main").fetch(request);
  },
} satisfies ExportedHandler<Env>;
