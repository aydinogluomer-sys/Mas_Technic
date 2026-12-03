const { launch, ctx, OUT, BASE, fs, path } = require("./lib.cjs");
const out = {};
async function settle(page, url = `${BASE}/`) {
  await page.goto(url, { waitUntil: "load" });
  await page.waitForFunction(() => !document.getElementById("hero-shell"), null, { timeout: 15000 });
  await page.waitForTimeout(2500);
}
(async () => {
  const browser = await launch();
  for (const reduce of [false, true]) {
    const c = await ctx(browser, { reduce });
    const page = await c.newPage();
    await settle(page);
    const key = reduce ? "reduced" : "motion";
    const trig = await page.$("[data-menu-trigger]");
    out[key] = { trigger: !!trig };
    await trig.focus();
    await trig.click();
    await page.waitForSelector("[data-fullscreen-menu]", { timeout: 5000 });
    await page.waitForTimeout(120);
    out[key].anim = await page.evaluate(() => [...document.querySelectorAll(".tl-menu-family-index")].map((el) => { const cs = getComputedStyle(el); return [cs.animationName, cs.animationDelay, cs.animationDuration]; }));
    out[key].sectionIdx = await page.evaluate(() => [...document.querySelectorAll(".tl-menu-section-index")].map((el) => getComputedStyle(el).animationName));
    if (!reduce) {
      // sample first numeral transform over time
      out[key].roll = await page.evaluate(async () => {
        const el = document.querySelector(".tl-menu-family-index");
        const s = [];
        const t0 = performance.now();
        while (performance.now() - t0 < 900) { s.push([Math.round(performance.now() - t0), getComputedStyle(el).transform, getComputedStyle(el).clipPath]); await new Promise((r) => requestAnimationFrame(r)); }
        return s.filter((_, i) => i % 8 === 0);
      });
      await page.screenshot({ path: path.join(OUT, "c17-menu-open.png") });
    }
    await page.waitForTimeout(900);
    // focus trap: tab 40 times, ensure focus inside menu
    const inside = [];
    for (let i = 0; i < 45; i++) {
      await page.keyboard.press("Tab");
      inside.push(await page.evaluate(() => { const a = document.activeElement; const m = document.querySelector("[data-fullscreen-menu]"); return !!(m && a && m.contains(a)); }));
    }
    out[key].trapAllInside = inside.every(Boolean);
    out[key].trapInsideCount = inside.filter(Boolean).length;
    // shift+tab backwards
    const back = [];
    for (let i = 0; i < 10; i++) { await page.keyboard.press("Shift+Tab"); back.push(await page.evaluate(() => { const a = document.activeElement; const m = document.querySelector("[data-fullscreen-menu]"); return !!(m && a && m.contains(a)); })); }
    out[key].trapBackInside = back.every(Boolean);
    out[key].rootInert = await page.evaluate(() => document.getElementById("root")?.hasAttribute("inert"));
    out[key].htmlOverflow = await page.evaluate(() => getComputedStyle(document.documentElement).overflow);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(1200);
    out[key].afterEsc = await page.evaluate(() => ({ menu: !!document.querySelector("[data-fullscreen-menu]"), inert: document.getElementById("root")?.hasAttribute("inert"), focus: document.activeElement?.getAttribute("data-menu-trigger") !== null || document.activeElement?.tagName, active: document.activeElement?.outerHTML.slice(0, 100), overflow: getComputedStyle(document.documentElement).overflow }));
    await c.close();
  }
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
