import { handle } from "../../cloudflare/worker";
import type { Config } from "../../server/gemini";
export const onRequest: PagesFunction<Config> = ({ request, env }) =>
  handle(request, env);
