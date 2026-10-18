const { launch, ctx, OUT, BASE, fs, path, req } = require("./lib.cjs");
const AxeBuilder = req("@axe-core/playwright").default || req("@axe-core/playwright");
const out = {};
(async () => {
  const browser = await launch();
  for (const [name, o] of [["1440x900", { w: 1440, h: 900 }], ["375x812", { w: 375, h: 812, mobile: true, touch: true }]]) {
    const c = await ctx(browser, o);
    const page = await c.newPage();
    await page.goto(`${BASE}/`, { waitUntil: "load" });
    await page.waitForFunction(() => !document.getElementById("hero-shell"), null, { timeout: 15000 });
    await page.waitForTimeout(3000);
    // scroll through whole page so reveals settle and lazy content loads, then back to top
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < total; y += 500) { await page.evaluate((yy) => window.scrollTo(0, yy), y); await page.waitForTimeout(120); }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(1500);
    const res = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"]).analyze();
    out[name] = {
      violations: res.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, targets: v.nodes.slice(0, 4).map((n) => n.target.join(" ")), help: v.help })),
      passes: res.passes.length,
    };
    // also axe at top w/o scroll (rest)
    await c.close();
  }
  // also with a sector index in view at 1440 (rich-only DOM)
  {
    const c = await ctx(browser, { w: 1440, h: 900 });
    const page = await c.newPage();
    await page.goto(`${BASE}/`, { waitUntil: "load" });
    await page.waitForFunction(() => !document.getElementById("hero-shell"), null, { timeout: 15000 });
    await page.waitForTimeout(2500);
    const top = await page.evaluate(() => document.querySelector(".tl-sectors").getBoundingClientRect().top + scrollY);
    await page.evaluate((y) => window.scrollTo(0, y + 200), top);
    await page.waitForTimeout(1200);
    const res = await new AxeBuilder({ page }).include(".tl-sectors").analyze();
    out.sectorIndexOnly = res.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, targets: v.nodes.slice(0, 3).map((n) => n.target.join(" ")) }));
    await c.close();
  }
  fs.writeFileSync(path.join(OUT, "axe-landing.json"), JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
