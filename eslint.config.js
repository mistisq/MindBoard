import js from "@eslint/js";
import ts from "typescript-eslint";
export default [
  {
    ignores: [
      "dist/",
      "test-results/",
      ".wrangler/",
      ".container/",
      "public/stockfish/",
    ],
  },
  js.configs.recommended,
  ...ts.configs.recommended,
];
