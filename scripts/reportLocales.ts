import { isLanguage } from "../src/language";
import { languages } from "../src/locales";
import { englishKeys, missingKeys } from "./localeCoverage";

console.log(`English reference · ${englishKeys.size} keys`);
for (const [code, name] of Object.entries(languages)) {
  if (!isLanguage(code)) throw new Error(`Unknown language: ${code}`);
  const missing = missingKeys(code);
  console.log(`\n${code} (${name}) · ${missing.length} missing`);
  for (const key of missing) console.log(`  TODO ${key}`);
}
