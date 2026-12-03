#!/usr/bin/env node
/**
 * LANDING FIELD-LAB — LCP / CLS / TBT / bytes for `/`, mobile and desktop.
 *
 *   npm run build && npx vite preview --port 4173 --strictPort &
 *   node scripts/perf-landing.mjs --label before [--runs 3] [--url http://localhost:4173/]
 *
 * WHY NOT LIGHTHOUSE
 * ------------------
 * `CLAUDE.md` forbids adding packages, and Lighthouse is not in the tree. This
 * instrument reproduces the parts of a Lighthouse run the budgets are written
 * against, with the browser the repo already ships (Playwright's Chromium) and
 * the same throttling profiles Lighthouse uses:
 *
 *   mobile   412×823 @2.625, touch, 4× CPU slowdown, 150 ms RTT, 1.6 Mbps down
 *   desktop  1350×940 @1, no CPU slowdown, 40 ms RTT, 10 Mbps down
 *
 * Every run is a COLD first visit in a fresh context (empty cache, empty
 * session storage), so the intro cover plays exactly as a new visitor sees it.
 *
 * WHAT EACH NUMBER MEANS (read before comparing to a Lighthouse report)
 * --------------------------------------------------------------------
 *   LCP   the last `largest-contentful-paint` entry before input, ms.
 *   CLS   sum of `layout-shift` values without recent input over the whole
 *         window (Lighthouse windows it into sessions; this is ≥ that figure).
 *   TBT≈  Σ(longtask − 50 ms) for tasks starting after FCP and before
 *         load + 6 s. Lighthouse stops at TTI, which is earlier or equal, so
 *         this is an upper bound — a budget that passes here passes there.
 *   bytes transfer size per resource type, plus flags for chunks the redesign
 *         promised to keep off the first visit (three, chat, toasts).
 *
 * The result is the MEDIAN of N runs per profile (default 3); every run is
 * kept in the JSON so the spread is visible. Output:
 * `reports/performance/landing-<label>.json` and `.md`.
 */
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require("@playwright/test");

const arg = (name, fallback) => {
  const index = process.argv.indexOf(`--${name}`);
  return index > -1 ? process.argv[index + 1] : fallback;
};
const URL_UNDER_TEST = arg("url", "http://localhost:4173/");
const RUNS = Number(arg("runs", 3));
const LABEL = arg("label", "run");
const SETTLE_MS = 6000;

const PROFILES = {
  mobile: {
    context: {
      viewport: { width: 412, height: 823 },
      deviceScaleFactor: 2.625,
      isMobile: true,
      hasTouch: true,
      userAgent:
        "Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
    },
    cpu: 4,
    network: { latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 },
  },
  desktop: {
    context: { viewport: { width: 1350, height: 940 }, deviceScaleFactor: 1 },
    cpu: 1,
    network: { latency: 40, downloadThroughput: (10 * 1024 * 1024) / 8, uploadThroughput: (10 * 1024 * 1024) / 8 },
  },
};

const OBSERVERS = () => {
  const store = { lcp: 0, lcpEl: "", cls: 0, fcp: 0, longtasks: [] };
  window.__perf = store;
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        store.lcp = entry.startTime;
        const el = entry.element;
        store.lcpEl = el ? `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}${el.className && typeof el.className === "string" ? `.${el.className.trim().split(/\s+/).join(".")}` : ""}` : entry.url || "";
      }
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) if (!entry.hadRecentInput) store.cls += entry.value;
    }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) if (entry.name === "first-contentful-paint") store.fcp = entry.startTime;
    }).observe({ type: "paint", buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) store.longtasks.push([entry.startTime, entry.duration]);
    }).observe({ type: "longtask", buffered: true });
  } catch {
    /* an engine without one of the entry types reports 0 for it */
  }
};

const FLAGS = {
  three: /vendor-three|WebGLRenderer/i,
  chat: /\/ChatBot-[^/]+\.js$/,
  toasts: /\/GlobalToasts-[^/]+\.js$/,
  landingRich: /\/landing-rich-[^/]+\.js$/,
  gsap: /\/vendor-gsap-[^/]+\.js$/,
};

async function runOnce(browser, profile) {
  const context = await browser.newContext({ ...profile.context, reducedMotion: "no-preference" });
  const page = await context.newPage();
  await page.addInitScript(OBSERVERS);
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, ...profile.network });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: profile.cpu });

  const requests = new Map();
  cdp.on("Network.responseReceived", ({ requestId, response, type }) => {
    requests.set(requestId, { url: response.url, type, bytes: 0, beforeLoad: !loaded });
  });
  cdp.on("Network.loadingFinished", ({ requestId, encodedDataLength }) => {
    const request = requests.get(requestId);
    if (request) request.bytes = encodedDataLength;
  });
  let loaded = false;
  page.on("load", () => { loaded = true; });

  await page.goto(URL_UNDER_TEST, { waitUntil: "load", timeout: 120000 });
  loaded = true;
  await page.waitForTimeout(SETTLE_MS);

  const perf = await page.evaluate(() => {
    const nav = performance.getEntriesByType("navigation")[0];
    return { ...window.__perf, loadEnd: nav ? nav.loadEventEnd : 0 };
  });
  const tbtWindowEnd = perf.loadEnd + SETTLE_MS;
  const tbt = perf.longtasks
    .filter(([start]) => start >= perf.fcp && start <= tbtWindowEnd)
    .reduce((total, [, duration]) => total + Math.max(0, duration - 50), 0);

  const all = [...requests.values()];
  const byType = {};
  for (const { type, bytes } of all) byType[type] = (byType[type] || 0) + bytes;
  const flags = Object.fromEntries(Object.entries(FLAGS).map(([name, pattern]) => {
    const hits = all.filter((request) => pattern.test(request.url));
    return [name, { requested: hits.length > 0, beforeLoad: hits.some((hit) => hit.beforeLoad), bytes: hits.reduce((t, h) => t + h.bytes, 0) }];
  }));
  const scriptBeforeLoad = all.filter((r) => r.type === "Script" && r.beforeLoad).reduce((t, r) => t + r.bytes, 0);

  await context.close();
  return {
    fcp: Math.round(perf.fcp),
    lcp: Math.round(perf.lcp),
    lcpElement: perf.lcpEl,
    cls: Math.round(perf.cls * 10000) / 10000,
    tbt: Math.round(tbt),
    longtaskCount: perf.longtasks.length,
    requests: all.length,
    transferKiB: Math.round(all.reduce((t, r) => t + r.bytes, 0) / 102.4) / 10,
    scriptKiBBeforeLoad: Math.round(scriptBeforeLoad / 102.4) / 10,
    byTypeKiB: Object.fromEntries(Object.entries(byType).map(([k, v]) => [k, Math.round(v / 102.4) / 10])),
    flags,
  };
}

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};

const browser = await chromium.launch();
const result = { url: URL_UNDER_TEST, label: LABEL, runs: RUNS, date: new Date().toISOString(), profiles: {} };
for (const [name, profile] of Object.entries(PROFILES)) {
  const runs = [];
  for (let i = 0; i < RUNS; i += 1) runs.push(await runOnce(browser, profile));
  result.profiles[name] = {
    median: {
      fcp: median(runs.map((r) => r.fcp)),
      lcp: median(runs.map((r) => r.lcp)),
      cls: median(runs.map((r) => r.cls)),
      tbt: median(runs.map((r) => r.tbt)),
      transferKiB: median(runs.map((r) => r.transferKiB)),
      scriptKiBBeforeLoad: median(runs.map((r) => r.scriptKiBBeforeLoad)),
    },
    runs,
  };
  const m = result.profiles[name].median;
  console.log(`[perf:${LABEL}] ${name.padEnd(7)} FCP ${m.fcp} ms · LCP ${m.lcp} ms · CLS ${m.cls} · TBT≈ ${m.tbt} ms · transfer ${m.transferKiB} KiB · JS before load ${m.scriptKiBBeforeLoad} KiB`);
}
await browser.close();

const dir = join(process.cwd(), "reports", "performance");
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, `landing-${LABEL}.json`), `${JSON.stringify(result, null, 2)}\n`);
const md = [
  `# Landing field-lab — ${LABEL}`,
  "",
  `${result.date} · ${URL_UNDER_TEST} · median of ${RUNS} cold runs per profile · instrument: \`scripts/perf-landing.mjs\``,
  "",
  "| profile | FCP ms | LCP ms | CLS | TBT≈ ms | transfer KiB | JS before load KiB |",
  "|---|---:|---:|---:|---:|---:|---:|",
  ...Object.entries(result.profiles).map(([name, { median: m }]) =>
    `| ${name} | ${m.fcp} | ${m.lcp} | ${m.cls} | ${m.tbt} | ${m.transferKiB} | ${m.scriptKiBBeforeLoad} |`),
  "",
  "Flags (first run of each profile): requested / before load / bytes",
  "",
  ...Object.entries(result.profiles).map(([name, { runs }]) =>
    `- ${name}: ${Object.entries(runs[0].flags).map(([k, v]) => `${k} ${v.requested ? "yes" : "no"}${v.requested ? ` (${v.beforeLoad ? "before" : "after"} load, ${Math.round(v.bytes / 1024)} KiB)` : ""}`).join(" · ")} · LCP element \`${runs[0].lcpElement}\``),
  "",
  "TBT≈ is an upper bound of Lighthouse TBT (window FCP → load + 6 s instead of FCP → TTI). CLS is the unwindowed sum.",
  "",
].join("\n");
writeFileSync(join(dir, `landing-${LABEL}.md`), md);
console.log(`[perf:${LABEL}] wrote reports/performance/landing-${LABEL}.{json,md}`);
