import { basics } from "../chess/beginner";
import { courses } from "../chess/learning";
import { directTranslation, messages } from "../src/language";
import type { Language } from "../src/locales";

// English uses the source text itself. Include course data even when no
// language has translated a new exercise yet.
export const englishKeys = new Set([
  ...Object.keys(messages),
  "That move is legal. Try the highlighted move.",
  ...basics.flatMap(({ title, rule, goal, why }) => [title, rule, goal, why]),
  ...courses.flatMap(({ title, steps, why }) => [title, ...steps, why]),
]);

export function missingKeys(language: Language): string[] {
  return [...englishKeys]
    .filter((key) => !directTranslation(language, key)?.trim())
    .sort();
}
