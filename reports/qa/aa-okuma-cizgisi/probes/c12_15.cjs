const { launch, ctx, OUT, BASE, fs, path } = require("./lib.cjs");
const out = {};
async function settle(page, url = `${BASE}/`) {
  await page.goto(url, { waitUntil: "load" });
  await page.waitForFunction(() => !document.getElementById("hero-shell"), null, { timeout: 15000 });
  await page.waitForTimeout(2500);
}
async function scrollTo(page, y, wait = 500) {
  await page.evaluate((yy) => window.scrollTo(0, yy), y);
  await page.waitForTimeout(wait);
}
(async () => {
  const browser = await launch();

  // ===== 12: schematics at 3 widths (+ photograph absent)
  for (const [name, o] of [["1440", { w: 1440, h: 900 }], ["1024", { w: 1024, h: 768 }], ["390", { w: 390, h: 844, mobile: true, touch: true }], ["767", { w: 767, h: 900 }], ["768", { w: 768, h: 900 }]]) {
    const c = await ctx(browser, o);
    const page = await c.newPage();
    await settle(page);
    const top = await page.evaluate(() => document.querySelector(".tl-process").getBoundingClientRect().top + scrollY);
    await scrollTo(page, top - 80, 900);
    const r = await page.evaluate(() => {
      const band = document.querySelector(".tl-process");
      const ps = band.querySelector(".tl-ps");
      const panels = [...band.querySelectorAll(".tl-ps-panel")].map((p) => { const b = p.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; });
      const imgs = [...band.querySelectorAll("img")].map((i) => i.getAttribute("src"));
      const cols = new Set(panels.map((p) => p[0])).size;
      const rows = new Set(panels.map((p) => p[1])).size;
      const lis = [...band.querySelectorAll("ol li")].map((l) => [l.className, getComputedStyle(l).opacity]);
      const label = band.querySelector(".tl-ps-label");
      const lcs = label ? getComputedStyle(label) : null;
      return { psDisplay: ps && getComputedStyle(ps).display, panels, cols, rows, imgs, lis, labelFont: lcs && lcs.fontSize, labelPx: label && Math.round(label.getBoundingClientRect().height), svgScale: panels[0] && (panels[0][2] / 140).toFixed(2), strokeDash: (() => { const p = band.querySelector(".tl-ps-draw path"); const cs = p && getComputedStyle(p); return cs && [cs.strokeDasharray, cs.strokeDashoffset]; })() };
    });
    out["c12-" + name] = r;
    await page.screenshot({ path: path.join(OUT, `c12-process-${name}.png`) });
    await c.close();
  }

  // ===== 12 steps print on reaching the line (rich)
  {
    const c = await ctx(browser);
    const page = await c.newPage();
    await settle(page);
    const info = await page.evaluate(() => {
      const li = [...document.querySelectorAll(".tl-process ol li")].map((l) => ({ top: l.getBoundingClientRect().top + scrollY, h: l.getBoundingClientRect().height, cls: l.className }));
      return li;
    });
    out.c12steps = { initial: info };
    const prints = [];
    const first = info[0].top;
    // scroll so that li[i] top is 60px below the line, check unit-in false; then 60px above, true
    for (let i = 0; i < info.length; i++) {
      const lineY = 675;
      await scrollTo(page, Math.max(0, info[i].top - (lineY + 80)), 400);
      const before = await page.evaluate((idx) => document.querySelectorAll(".tl-process ol li")[idx].classList.contains("tl-unit-in"), i);
      await scrollTo(page, Math.max(0, info[i].top - (lineY - 80)), 700);
      const after = await page.evaluate((idx) => document.querySelectorAll(".tl-process ol li")[idx].classList.contains("tl-unit-in"), i);
      prints.push({ i, before, after });
    }
    out.c12steps.prints = prints;
    await c.close();
  }

  // ===== 13: sector index (rich)
  {
    const c = await ctx(browser);
    const page = await c.newPage();
    await settle(page);
    const top = await page.evaluate(() => document.querySelector(".tl-sectors").getBoundingClientRect().top + scrollY);
    await scrollTo(page, top + 100, 800);
    out.c13 = await page.evaluate(() => {
      const links = [...document.querySelectorAll(".tl-sx-list a.tl-sx-row")];
      const live = document.querySelector(".tl-sx-controls [aria-live]");
      const btns = [...document.querySelectorAll(".tl-sx-controls button")].map((b) => ({ label: b.getAttribute("aria-label"), ad: b.getAttribute("aria-disabled"), disabled: b.disabled, tab: b.tabIndex }));
      return { links: links.length, hrefs: links.map((a) => a.getAttribute("href")), tabindexes: links.map((a) => a.tabIndex), live: live && live.getAttribute("aria-live"), liveText: live && live.textContent, btns, track: !!document.querySelector(".tl-sector-track"), cta: document.querySelector(".tl-sx-cta")?.getAttribute("href"), name: document.querySelector(".tl-sx-name")?.textContent, bodyActive: document.querySelector(".tl-sx")?.dataset.active, ariaCurrent: links.findIndex((a) => a.getAttribute("aria-current") === "true") };
    });
    await page.screenshot({ path: path.join(OUT, "c13-sector-index-1440.png") });
    // keyboard: focus first row, then Tab through
    await page.focus(".tl-sx-list a.tl-sx-row[data-index=\"0\"]");
    await page.waitForTimeout(300);
    const visited = [];
    for (let i = 0; i < 13; i++) {
      visited.push(await page.evaluate(() => { const a = document.activeElement; return [a.getAttribute("data-index"), document.querySelector(".tl-sx-name")?.textContent, document.querySelector(".tl-sx")?.dataset.active]; }));
      await page.keyboard.press("Tab");
      await page.waitForTimeout(80);
    }
    out.c13.tabWalk = visited;
    out.c13.afterTab = await page.evaluate(() => { const a = document.activeElement; return [a.tagName, a.className, a.getAttribute("aria-label")]; });
    // wait for live region to settle at last
    await page.waitForTimeout(800);
    out.c13.atEnd = await page.evaluate(() => ({
      live: document.querySelector(".tl-sx-controls [aria-live]").textContent,
      btns: [...document.querySelectorAll(".tl-sx-controls button")].map((b) => [b.getAttribute("aria-label"), b.getAttribute("aria-disabled")]),
      active: document.querySelector(".tl-sx").dataset.active,
    }));
    // click disabled next at end: stays 12
    await page.click(".tl-sx-controls button[aria-label=\"Sonraki sektör\"]", { force: true });
    await page.waitForTimeout(300);
    out.c13.afterClickNextAtEnd = await page.evaluate(() => document.querySelector(".tl-sx").dataset.active);
    await page.click(".tl-sx-controls button[aria-label=\"Önceki sektör\"]");
    await page.waitForTimeout(900);
    out.c13.afterPrev = await page.evaluate(() => ({ active: document.querySelector(".tl-sx").dataset.active, live: document.querySelector(".tl-sx-controls [aria-live]").textContent, btns: [...document.querySelectorAll(".tl-sx-controls button")].map((b) => b.getAttribute("aria-disabled")) }));
    await c.close();
  }
  // 13: native track below the rich profile
  for (const [name, o] of [["1024", { w: 1024, h: 768 }], ["390", { w: 390, h: 844, mobile: true, touch: true }], ["1440x650", { w: 1440, h: 650 }]]) {
    const c = await ctx(browser, o);
    const page = await c.newPage();
    await settle(page);
    const top = await page.evaluate(() => document.querySelector(".tl-sectors").getBoundingClientRect().top + scrollY);
    await scrollTo(page, top - 60, 800);
    out["c13-" + name] = await page.evaluate(() => ({ sx: !!document.querySelector(".tl-sx"), track: !!document.querySelector(".tl-sector-track"), cards: document.querySelectorAll(".tl-sector-card").length, trackScroll: (() => { const t = document.querySelector(".tl-sector-track"); return t && [getComputedStyle(t).overflowX, getComputedStyle(t).scrollSnapType]; })() }));
    await page.screenshot({ path: path.join(OUT, `c13-sector-track-${name}.png`) });
    await c.close();
  }

  // ===== 14: manifesto curtains + reverse-scroll
  {
    const c = await ctx(browser);
    const page = await c.newPage();
    await settle(page);
    const m = await page.evaluate(() => { const b = document.querySelector(".tl-manifesto"); return { top: b.getBoundingClientRect().top + scrollY, h: b.getBoundingClientRect().height }; });
    out.c14 = { band: m, revScroll: await page.evaluate(() => document.querySelectorAll("[data-reverse-scroll]").length), samples: [] };
    const start = m.top - 675;
    for (const f of [-0.1, 0, 0.1, 0.2, 0.3, 0.45, 0.6, 0.8, 1.0]) {
      const y = Math.round(start + (m.h + 675 - 900 + 150) * f);
      await scrollTo(page, Math.max(0, y), 600);
      const s = await page.evaluate(() => {
        const band = document.querySelector(".tl-manifesto");
        const media = band.querySelector(".tl-manifesto-media");
        const be = getComputedStyle(media, "::before");
        const af = getComputedStyle(media, "::after");
        const r = band.getBoundingClientRect();
        return { y: Math.round(scrollY), bandTop: Math.round(r.top), mp: getComputedStyle(band).getPropertyValue("--mp").trim(), beforeT: be.transform, afterT: af.transform, beforeH: be.height, readout: document.querySelector(".tl-aa-readout")?.textContent };
      });
      out.c14.samples.push(s);
      if ([0.0, 0.3, 0.6, 1.0].includes(f)) await page.screenshot({ path: path.join(OUT, `c14-manifesto-${String(f).replace(".", "_")}.png`) });
    }
    await c.close();
  }

  // ===== 15: probe caption
  for (const [name, o] of [["1440", { w: 1440, h: 900 }], ["1440x650", { w: 1440, h: 650 }], ["1024", { w: 1024, h: 768 }], ["390", { w: 390, h: 844, mobile: true, touch: true }]]) {
    const c = await ctx(browser, o);
    const page = await c.newPage();
    await settle(page);
    const top = await page.evaluate(() => document.querySelector(".tl-rfq").getBoundingClientRect().top + scrollY);
    await scrollTo(page, top - 100, 800);
    out["c15-" + name] = await page.evaluate(() => {
      const p = document.querySelector(".tl-rfq-probe");
      const af = p && getComputedStyle(p, "::after");
      const rfq = document.querySelector(".tl-rfq");
      return { text: p && p.textContent, vis: p && getComputedStyle(p).display, afterDisplay: af && af.display, afterW: af && af.width, afterContent: af && af.content, rp: getComputedStyle(rfq).getPropertyValue("--rp").trim(), ratio: rfq.getBoundingClientRect().height / innerHeight };
    });
    await page.screenshot({ path: path.join(OUT, `c15-rfq-${name}.png`) });
    await c.close();
  }
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
