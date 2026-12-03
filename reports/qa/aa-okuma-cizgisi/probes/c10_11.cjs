const { launch, ctx, OUT, BASE, fs, path } = require("./lib.cjs");
const out = {};
async function settle(page) {
  await page.goto(`${BASE}/`, { waitUntil: "load" });
  await page.waitForFunction(() => !document.getElementById("hero-shell"), null, { timeout: 15000 });
  await page.waitForTimeout(2500);
}
(async () => {
  const browser = await launch();

  // ---- rich 1440x900
  {
    const c = await ctx(browser);
    const page = await c.newPage();
    await settle(page);
    out.rich = {};
    out.rich.viewport = await page.evaluate(() => [innerWidth, innerHeight]);
    out.rich.instrument = await page.evaluate(() => {
      const el = document.querySelector(".tl-aa");
      if (!el) return null;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return { position: cs.position, top: cs.top, topPx: r.top, ratio: r.top / innerHeight, aria: el.getAttribute("aria-hidden"), z: cs.zIndex, readout: el.querySelector(".tl-aa-readout")?.textContent, glyph: el.querySelector(".tl-aa-glyph")?.textContent };
    });
    // hero geometry
    out.rich.hero = await page.evaluate(() => {
      const h = document.querySelector(".tl-hero");
      const stage = h.querySelector(".tl-hero-stage");
      const img = h.querySelector(".tl-part-frame img");
      return { height: h.getBoundingClientRect().height, svh: h.getBoundingClientRect().height / innerHeight, stagePos: getComputedStyle(stage).position, stageTop: getComputedStyle(stage).top, fetchpriority: img.getAttribute("fetchpriority"), imgSrc: img.currentSrc.replace(location.origin, ""), loading: img.getAttribute("loading"), w: img.getAttribute("width"), hh: img.getAttribute("height"), dro: h.querySelector(".tl-hero-dro")?.textContent, cutStyle: h.style.cssText };
    });
    // scroll sampling: hero
    const hh = out.rich.hero.height;
    const samples = [];
    const max = hh - 900;
    for (const frac of [0, 0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.65, 0.75, 0.85, 0.95, 1.0]) {
      const y = Math.round((hh - 900) * frac);
      await page.evaluate((yy) => window.scrollTo(0, yy), y);
      await page.waitForTimeout(450);
      samples.push(await page.evaluate(() => {
        const h = document.querySelector(".tl-hero");
        const cs = getComputedStyle(h);
        const stage = h.querySelector(".tl-hero-stage").getBoundingClientRect();
        return { y: Math.round(scrollY), cut: cs.getPropertyValue("--cut").trim(), dock: cs.getPropertyValue("--dock").trim(), dro: h.querySelector(".tl-hero-dro")?.textContent, docked: h.hasAttribute("data-docked"), stageTop: Math.round(stage.top), readout: document.querySelector(".tl-aa-readout")?.textContent };
      }));
    }
    out.rich.heroScrub = samples;
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(400);
    // top, mid, docked screenshots
    await page.screenshot({ path: path.join(OUT, "c11-hero-top.png") });
    await page.evaluate((y) => window.scrollTo(0, y), Math.round((hh - 900) * 0.4));
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT, "c11-hero-cut40.png") });
    await page.evaluate((y) => window.scrollTo(0, y), Math.round((hh - 900) * 0.7));
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT, "c11-hero-cutfull.png") });
    await page.evaluate((y) => window.scrollTo(0, y), Math.round((hh - 900) * 1.0));
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT, "c11-hero-docked.png") });

    // readout over bands: scroll through page
    const readouts = [];
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < total; y += 400) {
      await page.evaluate((yy) => window.scrollTo(0, yy), y);
      await page.waitForTimeout(120);
      readouts.push(await page.evaluate(() => {
        const line = innerHeight * 0.75;
        const band = [...document.querySelectorAll(".tl-band")].find((b) => { const r = b.getBoundingClientRect(); return r.top <= line && r.bottom > line; });
        return [Math.round(scrollY), band ? [...band.classList].find((c) => /^tl-(?!band)/.test(c)) : null, document.querySelector(".tl-aa-readout")?.textContent, document.querySelector(".tl-aa")?.getAttribute("data-ground")];
      }));
    }
    out.rich.readouts = readouts;
    out.rich.total = total;
    await c.close();
  }

  // ---- no instrument
  for (const [name, o] of [["1024x768", { w: 1024, h: 768 }], ["390x844", { w: 390, h: 844, mobile: true, touch: true }], ["1440x900-reduced", { w: 1440, h: 900, reduce: true }], ["1440x650", { w: 1440, h: 650 }]]) {
    const c = await ctx(browser, o);
    const page = await c.newPage();
    const reqs = [];
    page.on("request", (r) => reqs.push(r.url()));
    await settle(page);
    out[name] = await page.evaluate(() => {
      const h = document.querySelector(".tl-hero");
      return { aa: !!document.querySelector(".tl-aa"), heroH: h.getBoundingClientRect().height / innerHeight, stageSticky: getComputedStyle(h.querySelector(".tl-hero-stage")).position, dro: h.querySelector(".tl-hero-dro")?.textContent, titleblockDisplay: getComputedStyle(h.querySelector(".tl-hero-titleblock")).display, motion: document.querySelector(".tl-root")?.dataset.motion, lenis: !!window.__lenis, rev: document.querySelectorAll("[data-reverse-scroll]").length };
    });
    out[name].richChunk = reqs.some((u) => /landingRich/.test(u));
    await c.close();
  }
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
