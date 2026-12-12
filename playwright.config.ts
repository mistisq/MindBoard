import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.e2e.ts",
  use: {
    baseURL: "http://127.0.0.1:3199",
    launchOptions: {
      executablePath: existsSync("/usr/bin/chromium")
        ? "/usr/bin/chromium"
        : undefined,
    },
  },
  webServer: {
    command: "tsx server/index.ts",
    env: {
      PORT: "3199",
      CHESS_AI_API_KEY: "",
      GEMINI_API_KEY: "your_google_gemini_api_key_here",
    },
    url: "http://127.0.0.1:3199/api/status",
    timeout: 30000,
  },
});
