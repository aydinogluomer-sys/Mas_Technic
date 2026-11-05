#!/usr/bin/env node
/**
 * LANDING WHEEL LAB — what the page costs while a person scrolls it.
 *
 *   node scripts/perf-wheel.mjs --url http://127.0.0.1:4191/ --label before
 *     [--width 1440] [--height 900] [--cpu 1] [--runs 2] [--deep] [--inject a.css]
 *
 * WHY NOT `window.scrollTo`
 * -------------------------
 * A script that jumps 180 px every 50 ms never lets Lenis ease and re-enters
 * every band at full cost. Real input is a wheel: `page.mouse.wheel(0, 120)`,
 * 40 steps, 60 ms apart, through the same Lenis a reader goes through. A leg
 * starts at the top, the middle and the lower third of the page, so the leads,
 * the poster bands and the 12 SSS datum are all crossed.
 *
 * Each leg is a 4 s window. It reports fps p50 (from rAF intervals), the worst
 * frame and the long task total. `--deep` adds a second pass, with a CPU profile
 * (self time per function) and an invalidation trace; those inflate the timing,
 * so the two passes are never mixed.
 *
 * Written to `reports/performance/wheel-<label>.json`, summary on stdout.
 */
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require("@playwright/test");

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? fallback : process.argv[i + 1];
};
const url = arg("url", "http://127.0.0.1:4173/");
const label = arg("label", "run");
const width = Number(arg("width", 1440));
const height = Number(arg("height", 900));
const cpu = Number(arg("cpu", 1));
const runs = Number(arg("runs", 2));
const deep = process.argv.includes("--deep");
const inject = arg("inject", "");

const STEPS = 40;
const STEP_PX = 120;
const STEP_MS = 60;
const WINDOW_MS = 4000;

const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: ["--enable-gpu-rasterization", "--ignore-gpu-blocklist", "--use-gl=angle", "--use-angle=d3d11"],
});

const open = async () => {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.route(/supabase\.co|hcaptcha|googletagmanager|vercel-(insights|scripts)|_vercel/, (r) => r.abort());
  const client = await context.newCDPSession(page);
  if (cpu > 1) await client.send("Emulation.setCPUThrottlingRate", { rate: cpu });
  await page.goto(url, { waitUntil: "load" });
  await page.waitForSelector(".tl-footer .tl-lead", { state: "attached", timeout: 60000 });
  await page.waitForFunction(() => !!window.__lenis, null, { timeout: 30000 }).catch(() => {});
  if (inject) await page.addStyleTag({ path: inject });
  await page.waitForTimeout(5000);
  await page.mouse.move(width / 2, height / 2);
  return { context, page, client };
};

const jump = async (page, y) => {
  await page.evaluate((v) => {
    const l = window.__lenis;
    if (l) { l.resize?.(); l.scrollTo(v, { immediate: true, force: true }); } else window.scrollTo(0, v);
  }, y);
  await page.waitForTimeout(900);
};

/* The observers go in before the first wheel and read out after the window. */
const startMeters = (page) => page.evaluate((ms) => {
  window.__wheel = new Promise((done) => {
    const longs = [];
    const po = new PerformanceObserver((list) => list.getEntries().forEach((e) => longs.push(e.duration)));
    po.observe({ type: "longtask" });
    const gaps = [];
    const y0 = window.scrollY;
    let last = performance.now();
    const t0 = last;
    const tick = (t) => {
      gaps.push(t - last);
      last = t;
      if (t - t0 < ms) requestAnimationFrame(tick);
      else { po.disconnect(); done({ gaps, longs, moved: Math.round(window.scrollY - y0) }); }
    };
    requestAnimationFrame(tick);
  });
}, WINDOW_MS);

const wheel = async (page) => {
  for (let i = 0; i < STEPS; i++) {
    await page.mouse.wheel(0, STEP_PX);
    await page.waitForTimeout(STEP_MS);
  }
};

const summarize = ({ gaps, longs, moved }) => {
  const sorted = [...gaps].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)] || 0;
  return {
    fpsP50: Number((1000 / Math.max(median, 1)).toFixed(1)),
    fpsMean: Number((gaps.length / (WINDOW_MS / 1000)).toFixed(1)),
    worstMs: Math.round(sorted[sorted.length - 1] || 0),
    longTaskCount: longs.length,
    longTaskMs: Math.round(longs.reduce((s, v) => s + v, 0)),
    moved,
  };
};

const leg = async (page, y) => {
  await jump(page, y);
  await startMeters(page);
  await wheel(page);
  return summarize(await page.evaluate(() => window.__wheel));
};

const starts = (h) => [0, Math.round(h * 0.34), Math.round(h * 0.68)];

const results = [];
for (let r = 0; r < runs; r++) {
  const { context, page } = await open();
  const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  for (const y of starts(pageHeight)) results.push({ run: r, start: y, ...(await leg(page, y)) });
  await context.close();
}

/* ── --deep: a separate pass, self time and invalidation reasons ─────────── */
let profile = null;
if (deep) {
  const { context, page, client } = await open();
  const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  await client.send("Profiler.enable");
  await client.send("Profiler.setSamplingInterval", { interval: 500 });
  const self = new Map();
  const callers = new Map();
  const FORCING = new Set(["getBoundingClientRect", "checkVisibility", "getAnimations", "getComputedStyle", "getPropertyValue", "scrollWidth", "offsetWidth", "offsetHeight", "clientWidth", "clientHeight"]);
  for (const y of starts(pageHeight)) {
    await jump(page, y);
    await client.send("Profiler.start");
    await startMeters(page);
    await wheel(page);
    await page.evaluate(() => window.__wheel);
    const { profile: p } = await client.send("Profiler.stop");
    const byId = new Map(p.nodes.map((n) => [n.id, n]));
    const parent = new Map();
    p.nodes.forEach((n) => (n.children || []).forEach((c) => parent.set(c, n)));
    p.samples.forEach((id, i) => {
      const n = byId.get(id);
      const name = n.callFrame.functionName || "(anonymous)";
      const ms = (p.timeDeltas[i] || 0) / 1000;
      self.set(name, (self.get(name) || 0) + ms);
      /* A forced-style read has no cost of its own: who called it is the finding. */
      if (FORCING.has(name)) {
        const up = parent.get(id)?.callFrame;
        const key = `${name} ← ${up?.functionName || "(anonymous)"} ${(up?.url || "").split("/").pop()}:${up?.lineNumber}:${up?.columnNumber}`;
        callers.set(key, (callers.get(key) || 0) + ms);
      }
    });
  }
  const tracePath = join(tmpdir(), `wheel-trace-${process.pid}.json`);
  await browser.startTracing(page, {
    path: tracePath,
    categories: ["devtools.timeline", "disabled-by-default-devtools.timeline", "disabled-by-default-devtools.timeline.invalidationTracking"],
  });
  for (const y of starts(pageHeight)) {
    await jump(page, y);
    await startMeters(page);
    await wheel(page);
    await page.evaluate(() => window.__wheel);
  }
  await browser.stopTracing();
  const trace = JSON.parse(readFileSync(tracePath, "utf8"));
  rmSync(tracePath, { force: true });
  const reasons = new Map();
  const nodes = new Map();
  for (const e of trace.traceEvents) {
    if (!/InvalidationTracking/.test(e.name)) continue;
    const reason = e.args?.data?.reason || "(none)";
    const key = `${e.name.replace("InvalidationTracking", "")}: ${reason}`;
    reasons.set(key, (reasons.get(key) || 0) + 1);
    const node = String(e.args?.data?.nodeName || "?").slice(0, 70);
    const nodeKey = `${key} @ ${node}`;
    nodes.set(nodeKey, (nodes.get(nodeKey) || 0) + 1);
  }
  const sum = (name) => trace.traceEvents.filter((e) => e.name === name && e.ph === "X").reduce((s, e) => [s[0] + (e.dur || 0) / 1000, s[1] + 1], [0, 0]);
  const legs = starts(pageHeight).length;
  const top = (map, n) => [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => [k, Math.round(v / legs)]);
  profile = {
    note: "all figures are per 4 s leg (the mean of the three legs)",
    selfMs: top(self, 30),
    forcedBy: top(callers, 14),
    invalidations: top(reasons, 40),
    invalidatedNodes: top(nodes, 40),
    styleElements: (() => {
      const counts = trace.traceEvents.filter((e) => e.name === "UpdateLayoutTree" && e.ph === "X").map((e) => e.args?.elementCount || 0).sort((a, b) => a - b);
      return { p50: counts[Math.floor(counts.length / 2)] || 0, p90: counts[Math.floor(counts.length * 0.9)] || 0, max: counts[counts.length - 1] || 0 };
    })(),
    updateLayoutTreeMs: Math.round(sum("UpdateLayoutTree")[0] / legs),
    updateLayoutTreeCount: Math.round(sum("UpdateLayoutTree")[1] / legs),
    layoutMs: Math.round(sum("Layout")[0] / legs),
    layoutCount: Math.round(sum("Layout")[1] / legs),
    paintMs: Math.round(sum("Paint")[0] / legs),
  };
  await context.close();
}

await browser.close();

const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const summary = {
  fpsP50: median(results.map((r) => r.fpsP50)),
  fpsP50Worst: Math.min(...results.map((r) => r.fpsP50)),
  longTaskMsMedian: median(results.map((r) => r.longTaskMs)),
  longTaskMsWorst: Math.max(...results.map((r) => r.longTaskMs)),
  worstFrameMs: Math.max(...results.map((r) => r.worstMs)),
  moved: Math.min(...results.map((r) => r.moved)),
};

const dir = join(process.cwd(), "reports", "performance");
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, `wheel-${label}.json`), JSON.stringify({ url, width, height, cpu, summary, legs: results, profile }, null, 2));
console.log(`${label} ${width}x${height} cpu×${cpu}`, JSON.stringify(summary));
results.forEach((r) => console.log(`  run ${r.run} from ${String(r.start).padStart(6)}: fps p50 ${r.fpsP50} mean ${r.fpsMean}, long tasks ${r.longTaskMs} ms (${r.longTaskCount}), worst ${r.worstMs} ms, moved ${r.moved}`));
if (profile) {
  console.log("  self ms:", profile.selfMs.slice(0, 16).map(([k, v]) => `${k}=${v}`).join(" "));
  profile.forcedBy.forEach(([k, v]) => console.log(`  ${String(v).padStart(6)} ms ${k}`));
  console.log("  style", profile.updateLayoutTreeMs, "ms /", profile.updateLayoutTreeCount, "· layout", profile.layoutMs, "ms /", profile.layoutCount, "· paint", profile.paintMs, "ms");
  profile.invalidations.slice(0, 22).forEach(([k, v]) => console.log(`  ${String(v).padStart(6)} ${k}`));
  console.log("  elements per style pass", JSON.stringify(profile.styleElements));
  profile.invalidatedNodes.forEach(([k, v]) => console.log(`  ${String(v).padStart(6)} ${k}`));
}
