#!/usr/bin/env node
// POSTER FIT — the band leads' precomputed sizes (2026-10-30).
//
// WHAT IT DOES
//   The leads are one-screen posters (`src/styles/band-lead.css`): each clause of a heading is
//   a row that fills the width it has, a note's line (05) fills its columns, and in a stack
//   each word of the first clause fills the width. A row's font-size is `--fit` × width / 100
//   — so `--fit` is the one number per text that makes the face's INK span 100% of the width;
//   a group (08, 12) takes the smaller of its rows' fits (`groupFits`, in the component).
//   Measuring it in the page cost the word-stack design +0.4–1.4 s of mobile TBT; it is
//   measured here once, per language, and written to `src/components/shell/poster-fit.ts`,
//   which `BandLead` reads.
//
//   For every lead on the landing (the footer's included), in Turkish, English and German:
//     1. every row (the clauses, the stair's and the credits' rows) and the note lines are read from the rendered page (the
//        dictionaries are the source, nothing is retyped here) and the clauses tokenised with
//        the component's own `posterWords`;
//     2. the poster face is drawn on a canvas at 1000px, the text uppercased for the language
//        as CSS does; k = max(advance, ink right edge) / 1000 — the face is a designed oblique
//        and its last glyph leans past its advance — plus one word-space per space (the
//        `--tl-poster-word-space` token; never `ctx.wordSpacing`, engines differ on it);
//        `--fit` = 100 / k × .995 (half a percent of air for other engines' shaping);
//     3. from the same measurement the ink's ascent and descent give `--above-em` and
//        `--below-em`: the accent's rise past the top of the .88 line box and the cedilla's
//        drop past its bottom (each with .03em of air), in em — the spacers are drawn at the
//        row's own size, whatever clamp or group set it. The box's baseline is measured in
//        the page (an inline-block marker on the baseline), not taken from the font's tables.
//   A line with no entry (Russian, Chinese: the face has no glyphs) wraps as a maxi line.
//
// Usage: node scripts/fonts/poster-fit.mjs [--base http://localhost:5173] [--out path]
//   Needs the dev server (or a preview) running. Re-run when a lead's copy, the face, the
//   line-height or the word-space token changes; `e2e/landing/landing-acts.spec.ts` guards
//   stale fits (a line that no longer fills its box).
import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "@playwright/test";
import { posterWords } from "../../src/components/shell/poster-words.ts";

const root = resolve(import.meta.dirname, "..", "..");
const args = process.argv.slice(2);
const option = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback; };
const BASE = option("--base", "http://localhost:5173");
const OUT = resolve(root, option("--out", "src/components/shell/poster-fit.ts"));
const LANGUAGES = ["tr", "en", "de"];
const FAMILY = "Round 8";
const WEIGHT = 500;
const LINE_HEIGHT = 0.88;
const AIR = 0.03;
const SAFETY = 0.995;

const browser = await chromium.launch();
const lines = {};
let wordSpace = 0;
for (const lang of LANGUAGES) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
  await page.addInitScript((code) => { if (code === "tr") localStorage.removeItem("mas_lang"); else localStorage.setItem("mas_lang", code); }, lang);
  await page.goto(`${BASE}/`, { waitUntil: "commit", timeout: 120_000 });
  await page.waitForSelector(".tl-lead-title .tl-poster-line[data-part='second']", { timeout: 180_000 });
  // The dictionary arrives after the first render: wait until the page is in the language.
  await page.waitForFunction((code) => document.documentElement.lang.split("-")[0] === code, lang, { timeout: 30_000 });
  if (lang !== "tr") await page.waitForFunction(() => {
    const first = document.querySelector(".tl-lead .tl-poster-line[data-part]");
    return first && !/Karardan/.test(first.textContent ?? "");
  }, undefined, { timeout: 30_000 });
  // Every band renders (content-visibility) before its lines are read.
  await page.evaluate(async () => {
    for (const lead of document.querySelectorAll(".tl-lead")) { lead.scrollIntoView(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }
    window.scrollTo(0, 0);
  });
  const read = (selector) => page.evaluate((sel) => [...document.querySelectorAll(sel)].map((line) => line.textContent.replace(/\s+/g, " ").trim()), selector);
  // Every row a lead sets: the clauses (12, 14), the stair's rows (05) and the credits' (08).
  const texts = await read(".tl-lead .tl-poster-line[data-part]");
  const notes = await read(".tl-lead .tl-poster-note .tl-poster-fitline");
  const wanted = [...new Set([...texts.flatMap((text) => [text, ...posterWords(text)]), ...notes])];
  const result = await page.evaluate(async ([family, weight, lineHeight, air, safety, items, code]) => {
    await document.fonts.load(`${weight} 1000px "${family}"`);
    const loaded = [...document.fonts].some((face) => face.family.replace(/["']/g, "") === family && face.status === "loaded");
    if (!loaded) throw new Error(`${family} did not load`);
    const em = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--tl-poster-word-space")) || 0;
    // The box's baseline, as the engine places it in a .88 line: a zero-height inline-block sits on it.
    const box = document.createElement("div");
    box.style.cssText = `position:absolute;left:-99999px;top:0;font:${weight} 1000px/${lineHeight} "${family}";white-space:nowrap`;
    const marker = document.createElement("span");
    marker.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
    box.append("X", marker);
    document.body.append(box);
    const baselineFromTop = (marker.getBoundingClientRect().top - box.getBoundingClientRect().top) / 1000;
    box.remove();
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.font = `${weight} 1000px "${family}"`;
    ctx.letterSpacing = "0px";
    ctx.textBaseline = "alphabetic";
    const out = {};
    for (const text of items) {
      const t = text.toLocaleUpperCase(code === "tr" ? "tr-TR" : code);
      const m = ctx.measureText(t);
      const spaces = (t.match(/ /g) || []).length;
      const k = Math.max(m.width, m.actualBoundingBoxRight) / 1000 + spaces * em;
      const fit = (100 / k) * safety;
      const above = Math.max(0, m.actualBoundingBoxAscent / 1000 - baselineFromTop + air);
      const below = Math.max(0, baselineFromTop + m.actualBoundingBoxDescent / 1000 - lineHeight + air);
      out[text] = { fit: +fit.toFixed(3), above: +above.toFixed(4), below: +below.toFixed(4) };
    }
    return { out, em, baselineFromTop };
  }, [FAMILY, WEIGHT, LINE_HEIGHT, AIR, SAFETY, wanted, lang]);
  lines[lang] = result.out;
  wordSpace = result.em;
  console.log(`${lang}: ${texts.length} clauses, ${notes.length} note lines, ${wanted.length} texts, baseline ${result.baselineFromTop.toFixed(4)}em`);
  for (const text of [...texts, ...notes]) console.log(`   ${text.padEnd(44)} fit ${result.out[text].fit} ↑${result.out[text].above}em ↓${result.out[text].below}em`);
  await page.close();
}
await browser.close();

const table = { family: FAMILY, lineHeight: LINE_HEIGHT, wordSpace, lines };
const source = `/* GENERATED by \`node scripts/fonts/poster-fit.mjs\` — do not edit by hand.
   The band leads' fits: per language, per clause, note line and word, measured from
   ${FAMILY}'s ink (see the script). Re-run when a lead's copy, the face,
   the line-height or \`--tl-poster-word-space\` changes. */
import type { PosterFitTable } from "./poster-words";

export const POSTER_FIT: PosterFitTable = ${JSON.stringify(table, null, 2)};
`;
writeFileSync(OUT, source);
console.log(`written ${OUT}`);
