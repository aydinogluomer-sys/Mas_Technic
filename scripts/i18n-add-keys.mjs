#!/usr/bin/env node
/**
 * Adds Turkish-keyed entries to the four locale dictionaries, keeping each
 * dictionary's key order (insertion before the closing brace) and refusing to
 * overwrite a key that already exists.
 *
 *   node scripts/i18n-add-keys.mjs path/to/keys.json
 *
 * keys.json: { "<turkish key>": { "en": "…", "de": "…", "ru": "…", "zh": "…" } }
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [, , file] = process.argv;
if (!file) {
  console.error("usage: node scripts/i18n-add-keys.mjs keys.json");
  process.exit(2);
}
const keys = JSON.parse(readFileSync(file, "utf8"));
for (const locale of ["en", "de", "ru", "zh"]) {
  const path = join(process.cwd(), "src", "i18n", "locales", `${locale}.ts`);
  let source = readFileSync(path, "utf8");
  const close = source.lastIndexOf("\n};");
  if (close < 0) throw new Error(`${path}: closing brace not found`);
  const additions = [];
  for (const [key, translations] of Object.entries(keys)) {
    const literal = JSON.stringify(key);
    if (source.includes(`\n  ${literal}:`)) continue;
    if (!translations[locale]) throw new Error(`${key}: missing ${locale}`);
    additions.push(`  ${literal}: ${JSON.stringify(translations[locale])}`);
  }
  if (!additions.length) { console.log(`${locale}: nothing to add`); continue; }
  const head = source.slice(0, close).replace(/,?\s*$/, "");
  source = `${head},\n${additions.join(",\n")}${source.slice(close)}`;
  writeFileSync(path, source);
  console.log(`${locale}: +${additions.length}`);
}
