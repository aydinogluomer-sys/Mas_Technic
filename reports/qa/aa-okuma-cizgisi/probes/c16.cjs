const { launch, ctx, OUT, BASE, fs, path } = require("./lib.cjs");
const out = {};
async function settle(page, url = `${BASE}/`) {
  await page.goto(url, { waitUntil: "load" });
  await page.waitForFunction(() => !document.getElementById("hero-shell"), null, { timeout: 15000 });
  await page.waitForTimeout(2500);
}
const SAMPLER = () => {
  window.__cs = [];
  const t0 = performance.now();
  const tick = () => {
    const cur = document.querySelector("[data-route-curtain]");
    const panels = [...document.querySelectorAll("[data-route-curtain-panel]")];
    const label = document.querySelector("[data-route-curtain-label]");
    const no = document.querySelector(".route-sheet-no");
    const title = document.querySelector(".route-sheet-title");
    const edges = document.querySelectorAll("[data-route-sheet-edge]");
    const sy = (el) => { const m = getComputedStyle(el).transform; if (m === "none") return 1; const v = m.match(/matrix\(([^)]+)\)/); return v ? parseFloat(v[1].split(",")[3]) : null; };
    window.__cs.push({
      t: Math.round(performance.now() - t0),
      path: location.pathname,
      curtain: !!cur,
      panels: panels.length,
      pe: panels.map((p) => getComputedStyle(p).pointerEvents).join(","),
      sy: panels.map((p) => +(sy(p) ?? -1).toFixed(2)),
      labelOp: label ? +getComputedStyle(label).opacity : null,
      labelPe: label ? getComputedStyle(label).pointerEvents : null,
      no: no && no.textContent,
      title: title && title.textContent,
      edges: edges.length,
    });
    if (performance.now() - t0 < 3500) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
(async () => {
  const browser = await launch();
  // first-load: any curtain on landing?
  {
    const c = await ctx(browser);
    await c.addInitScript(() => {
      window.__first = { seen: false };
      const mo = new MutationObserver(() => { if (document.querySelector("[data-route-curtain]")) window.__first.seen = true; });
      document.addEventListener("DOMContentLoaded", () => mo.observe(document.documentElement, { childList: true, subtree: true }));
      mo.observe(document, { childList: true, subtree: true });
    });
    const page = await c.newPage();
    await settle(page);
    out.landingFirstLoad = await page.evaluate(() => ({ seen: window.__first.seen, now: !!document.querySelector("[data-route-curtain]") }));
    // in-app navigation via footer link
    const linkSel = 'section a[href="/hizmetler/cnc-frezeleme"]';
    const handle = await page.$(linkSel);
    out.linkFound = !!handle;
    await handle.scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    await page.evaluate(SAMPLER);
    await handle.click();
    await page.waitForTimeout(3800);
    const cs = await page.evaluate(() => window.__cs);
    out.nav = { url: page.url(), samples: cs.filter((_, i) => i % 6 === 0).map((s) => [s.t, s.path, s.curtain, s.panels, s.labelOp, s.sy.join("/")]) };
    const withPanels = cs.filter((s) => s.panels === 5);
    out.panelCounts = [...new Set(cs.map((s) => s.panels))];
    out.pe = [...new Set(cs.map((s) => s.pe))];
    out.labelPe = [...new Set(cs.map((s) => s.labelPe))];
    out.readout = [...new Set(cs.filter((s) => s.no).map((s) => s.no + " | " + s.title))];
    out.edges = [...new Set(cs.map((s) => s.edges))];
    const peak = cs.filter((s) => s.labelOp !== null).sort((a, b) => b.labelOp - a.labelOp)[0];
    out.labelPeak = peak && [peak.t, peak.labelOp, peak.sy.join("/")];
    const last = cs[cs.length - 1];
    out.end = { labelOp: last.labelOp, curtain: last.curtain, sy: last.sy };
    // panels at max coverage
    const cover = withPanels.sort((a, b) => a.sy.reduce((x, y) => x + y, 0) - b.sy.reduce((x, y) => x + y, 0));
    out.maxCover = cover.length ? cover[cover.length - 1].sy : null;
    out.maxCoverMin = cover.length ? Math.max(...cover.map((s) => Math.min(...s.sy))) : null;
    // take a screenshot mid-curtain on a second navigation back to /
    await c.close();
  }
  // screenshot of the curtain mid-hold: navigate via menu link click, capture ~ at 35-45% of clock
  {
    const c = await ctx(browser);
    const page = await c.newPage();
    await settle(page);
    const handle = await page.$('section a[href="/hizmetler/cnc-frezeleme"]');
    await handle.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await handle.click();
    await page.waitForFunction(() => document.querySelector("[data-route-curtain-label]") && +getComputedStyle(document.querySelector("[data-route-curtain-label]")).opacity > 0.9, null, { timeout: 4000 }).catch(() => {});
    await page.screenshot({ path: path.join(OUT, "c16-route-curtain-hold.png") });
    await page.waitForTimeout(2500);
    out.shot2 = page.url();
    await c.close();
  }
  // reduced motion: no curtain
  {
    const c = await ctx(browser, { reduce: true });
    const page = await c.newPage();
    await settle(page);
    const handle = await page.$('section a[href="/hizmetler/cnc-frezeleme"]');
    await handle.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await page.evaluate(SAMPLER);
    await handle.click();
    await page.waitForTimeout(2500);
    const cs = await page.evaluate(() => window.__cs);
    out.reduced = { url: page.url(), anyCurtain: cs.some((s) => s.curtain), panelCounts: [...new Set(cs.map((s) => s.panels))] };
    await c.close();
  }
  // direct inner page load keeps curtain (documented) ; and landing hash anchor no curtain
  {
    const c = await ctx(browser);
    const page = await c.newPage();
    await settle(page);
    await page.evaluate(SAMPLER);
    await page.evaluate(() => { location.hash = "#surec"; });
    await page.waitForTimeout(1500);
    const cs = await page.evaluate(() => window.__cs);
    out.hashNav = { anyCurtain: cs.some((s) => s.curtain) };
    await c.close();
  }
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
