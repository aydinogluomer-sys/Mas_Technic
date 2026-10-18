#!/usr/bin/env node
/**
 * LANDING BUNDLE GUARD — the static closure of `/`, measured from the build.
 *
 *   node scripts/check-landing-bundle.mjs            (after `npm run build`)
 *   node scripts/check-landing-bundle.mjs --json     (machine-readable)
 *
 * WHAT IS MEASURED AND WHY THIS WINDOW
 * ------------------------------------
 * The budget window is the STATIC closure: `index.html`'s entry and its static
 * imports (the bootstrap), plus the lazy `Index` route chunk and everything it
 * imports statically (what React needs before the landing can paint). Chunks
 * the landing requests later — Lenis and GSAP on desktop, the landing's rich
 * motion layer, the opt-in section stage — are listed separately: they are
 * real bytes, but they arrive after `load` by construction and are measured at
 * runtime by `scripts/perf-landing.mjs`, not here.
 *
 * WHAT FAILS THE BUILD
 * --------------------
 *   1. any module in the static closure contains a WebGL renderer
 *      (`WebGLRenderer`) — three must never ride the landing's first visit;
 *   2. the bootstrap or the hydrated closure exceeds its gzip budget;
 *   3. the manifest is missing (the build was not run with `manifest: true`).
 *
 * Sizes are KiB = bytes / 1024 of zlib level-9 gzip, the unit every earlier
 * report in this repository used (`reports/…`, synth baseline 79.0 / 161.5).
 */
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const DIST = join(process.cwd(), "dist");
const MANIFEST = join(DIST, ".vite", "manifest.json");
const asJson = process.argv.includes("--json");

/* Budgets in gzip KiB. Bootstrap is the plan's Slice-5 ceiling; the hydrated
   ceiling is the measured baseline (161.5) plus the redesign's allowance. */
const BUDGET = { bootstrapGz: 145, hydratedGz: 172 };

if (!existsSync(MANIFEST)) {
  console.error(`[landing-bundle] ${MANIFEST} not found — run \`npm run build\` first (vite build.manifest must be true).`);
  process.exit(2);
}

const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
const byFile = new Map(Object.values(manifest).map((entry) => [entry.file, entry]));
const kib = (bytes) => Math.round((bytes / 1024) * 10) / 10;

function measure(file) {
  const buffer = readFileSync(join(DIST, file));
  return { file, raw: buffer.length, gz: gzipSync(buffer, { level: 9 }).length, text: buffer.toString("utf8") };
}

/** Static closure of a manifest key: its own file plus every `imports` edge. */
function closure(keys) {
  const seen = new Set();
  const css = new Set();
  const walk = (key) => {
    const entry = manifest[key];
    if (!entry || seen.has(entry.file)) return;
    seen.add(entry.file);
    (entry.css || []).forEach((file) => css.add(file));
    (entry.imports || []).forEach(walk);
  };
  keys.forEach(walk);
  return { js: [...seen], css: [...css] };
}

const entryKey = Object.keys(manifest).find((key) => manifest[key].isEntry && key.endsWith("index.html"));
/* Rollup keys the route either by its source path or, when the module is
   reachable through more than one dynamic edge (App's lazy route AND the
   menu's route prefetch), by its facade chunk `_Index-<hash>.js`. */
const indexKey = Object.keys(manifest).find((key) => /src\/pages\/Index\.tsx$/.test(key))
  ?? Object.keys(manifest).find((key) => manifest[key].name === "Index" && manifest[key].isDynamicEntry);
if (!entryKey || !indexKey) {
  console.error("[landing-bundle] could not locate the entry (index.html) or the Index route in the manifest.");
  process.exit(2);
}

const bootstrap = closure([entryKey]);
const hydrated = closure([entryKey, indexKey]);
const landingOnly = hydrated.js.filter((file) => !bootstrap.js.includes(file));

const measured = new Map(hydrated.js.map((file) => [file, measure(file)]));
const sum = (files, field) => files.reduce((total, file) => total + measured.get(file)[field], 0);

const webgl = hydrated.js.filter((file) => /WebGLRenderer/.test(measured.get(file).text));

/* The landing's own dynamic edges, reported (not budgeted here). */
const dynamicEdges = [...new Set(hydrated.js.flatMap((file) => byFile.get(file)?.dynamicImports || []))]
  .map((key) => manifest[key]?.file).filter(Boolean)
  .map((file) => ({ file, gzKiB: kib(measure(file).gz) }));

const three = Object.values(manifest).filter((entry) => /vendor-three/.test(entry.file)).map((entry) => {
  const m = measure(entry.file);
  return { file: entry.file, rawKiB: kib(m.raw), gzKiB: kib(m.gz) };
});

const report = {
  bootstrap: { files: bootstrap.js, gzKiB: kib(sum(bootstrap.js, "gz")), rawKiB: kib(sum(bootstrap.js, "raw")) },
  hydrated: { files: hydrated.js.length, gzKiB: kib(sum(hydrated.js, "gz")), rawKiB: kib(sum(hydrated.js, "raw")) },
  landingOnly: landingOnly.map((file) => ({ file, gzKiB: kib(measured.get(file).gz) })).sort((a, b) => b.gzKiB - a.gzKiB),
  dynamicEdges,
  vendorThree: three,
  webglInStaticClosure: webgl,
  budget: BUDGET,
};

const failures = [];
if (webgl.length) failures.push(`WebGL renderer reachable from the landing's static closure: ${webgl.join(", ")}`);
if (report.bootstrap.gzKiB > BUDGET.bootstrapGz) failures.push(`bootstrap ${report.bootstrap.gzKiB} KiB gz > ${BUDGET.bootstrapGz}`);
if (report.hydrated.gzKiB > BUDGET.hydratedGz) failures.push(`hydrated landing ${report.hydrated.gzKiB} KiB gz > ${BUDGET.hydratedGz}`);

if (asJson) {
  console.log(JSON.stringify({ ...report, failures }, null, 2));
} else {
  console.log(`[landing-bundle] bootstrap  ${report.bootstrap.gzKiB} KiB gz (${report.bootstrap.rawKiB} raw) · budget ${BUDGET.bootstrapGz}`);
  console.log(`[landing-bundle] hydrated   ${report.hydrated.gzKiB} KiB gz (${report.hydrated.rawKiB} raw, ${report.hydrated.files} chunks) · budget ${BUDGET.hydratedGz}`);
  console.log("[landing-bundle] landing-only static chunks:");
  report.landingOnly.forEach(({ file, gzKiB }) => console.log(`    ${gzKiB.toString().padStart(6)}  ${file}`));
  console.log("[landing-bundle] dynamic edges from the closure (after load, not budgeted here):");
  dynamicEdges.forEach(({ file, gzKiB }) => console.log(`    ${gzKiB.toString().padStart(6)}  ${file}`));
  three.forEach(({ file, gzKiB, rawKiB }) => console.log(`[landing-bundle] ${file}: ${gzKiB} KiB gz (${rawKiB} raw) — never in the static closure`));
  console.log(failures.length ? `[landing-bundle] FAIL\n  - ${failures.join("\n  - ")}` : "[landing-bundle] PASS");
}
process.exit(failures.length ? 1 : 0);
