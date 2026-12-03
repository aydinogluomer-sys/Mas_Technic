const { launch, ctx, OUT, BASE, fs, path } = require("./lib.cjs");
const out = {};
async function settle(page, url = `${BASE}/`) {
  await page.goto(url, { waitUntil: "load" });
  await page.waitForFunction(() => !document.getElementById("hero-shell"), null, { timeout: 15000 });
  await page.waitForTimeout(2500);
}
(async () => {
  const browser = await launch();
  {
    const c = await ctx(browser);
    const page = await c.newPage();
    await settle(page);
    for (const y of [1000, 1100]) {
      await page.evaluate((yy) => window.scrollTo(0, yy), y);
      await page.waitForTimeout(700);
      out["docked" + y] = await page.evaluate(() => { const h = document.querySelector(".tl-hero"); const cs = getComputedStyle(h); return { cut: cs.getPropertyValue("--cut").trim(), dock: cs.getPropertyValue("--dock").trim(), docked: h.hasAttribute("data-docked"), dro: h.querySelector(".tl-hero-dro").textContent, stageTop: Math.round(h.querySelector(".tl-hero-stage").getBoundingClientRect().top) }; });
    }
    await page.evaluate(() => window.scrollTo(0, 972));
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(OUT, "c11-hero-docked.png") });
    // back up: values return
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(700);
    out.backAtTop = await page.evaluate(() => { const h = document.querySelector(".tl-hero"); const cs = getComputedStyle(h); return { cut: cs.getPropertyValue("--cut").trim(), dock: cs.getPropertyValue("--dock").trim(), dro: h.querySelector(".tl-hero-dro").textContent }; });
    // sector index start aria-disabled
    const top = await page.evaluate(() => document.querySelector(".tl-sectors").getBoundingClientRect().top + scrollY);
    await page.evaluate((y) => window.scrollTo(0, y), top);
    await page.waitForTimeout(800);
    await page.focus('.tl-sx-list a.tl-sx-row[data-index="0"]');
    await page.waitForTimeout(800);
    out.sectorStart = await page.evaluate(() => ({ active: document.querySelector(".tl-sx").dataset.active, btns: [...document.querySelectorAll(".tl-sx-controls button")].map((b) => [b.getAttribute("aria-label"), b.getAttribute("aria-disabled")]), live: document.querySelector(".tl-sx-controls [aria-live]").textContent }));
    await c.close();
  }
  for (const [name, o] of [["1024", { w: 1024, h: 768 }], ["390", { w: 390, h: 844, mobile: true, touch: true }]]) {
    const c = await ctx(browser, o);
    const page = await c.newPage();
    const reqs = [];
    page.on("request", (r) => reqs.push(r.url()));
    await settle(page, `${BASE}/?stage=three`);
    out["stage-" + name] = { canvases: await page.evaluate(() => document.querySelectorAll("canvas").length), three: reqs.filter((u) => /vendor-three|sectionStage/.test(u)) };
    await c.close();
  }
  // curtain readout printed screenshot
  {
    const c = await ctx(browser);
    const page = await c.newPage();
    await settle(page);
    const h = await page.$('section a[href="/hizmetler/cnc-frezeleme"]');
    await h.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await h.click();
    await page.waitForFunction(() => document.querySelector("[data-route-curtain-label]") && +getComputedStyle(document.querySelector("[data-route-curtain-label]")).opacity > 0.9, null, { timeout: 4000 });
    await page.waitForTimeout(120);
    await page.screenshot({ path: path.join(OUT, "c16-route-curtain-hold.png") });
    await c.close();
  }
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
