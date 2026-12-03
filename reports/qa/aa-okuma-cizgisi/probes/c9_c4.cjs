const { launch, ctx, OUT, BASE, fs, path } = require("./lib.cjs");
(async () => {
  const browser = await launch();
  const result = {};
  for (const mode of ["cold-1440", "cold-reduced", "three-flag", "default-requests-1440"]) {
    const reduce = mode === "cold-reduced";
    const c = await ctx(browser, { reduce });
    await c.addInitScript(() => {
      window.__t = {};
      document.addEventListener("mas:intro-done", () => { window.__t.introDone = performance.now(); });
      document.addEventListener("mas:hero-painted", () => { window.__t.heroPainted = performance.now(); });
    });
    const page = await c.newPage();
    const reqs = [];
    page.on("request", (r) => reqs.push(r.url().replace(BASE, "")));
    const url = mode === "three-flag" ? `${BASE}/?stage=three` : `${BASE}/`;
    await page.goto(url, { waitUntil: "load" });
    // sample the line
    const samples = await page.evaluate(async () => {
      const out = [];
      const t0 = performance.now();
      while (performance.now() - t0 < 4500) {
        const line = document.querySelector(".tl-aa-line");
        const tr = line ? getComputedStyle(line).transform : null;
        let sx = null;
        if (tr && tr !== "none") { const m = tr.match(/matrix\(([^)]+)\)/); if (m) sx = parseFloat(m[1].split(",")[0]); } else if (tr === "none") sx = 1;
        out.push([Math.round(performance.now()), sx, document.getElementById("hero-shell") ? 1 : 0, document.querySelector(".tl-root")?.dataset.intro || ""]);
        await new Promise((r) => requestAnimationFrame(r));
      }
      return out;
    });
    const info = await page.evaluate(() => ({
      t: window.__t,
      heroShell: !!document.getElementById("hero-shell"),
      entry: document.documentElement.getAttribute("data-entry"),
      introSeen: sessionStorage.getItem("mas_intro_seen"),
      introSeenLocal: localStorage.getItem("mas_intro_seen"),
      canvases: document.querySelectorAll("canvas").length,
      stageCanvas: document.querySelectorAll(".tl-stage-canvas").length,
      aa: !!document.querySelector(".tl-aa"),
      precisionBorn: /precision born/i.test(document.body.innerText),
    }));
    // first time line scaleX > 0.02 after introDone, time to reach ~1
    const intro = info.t.introDone;
    const rel = samples.filter((s) => s[1] !== null).map((s) => [s[0] - (intro || 0), s[1]]);
    const firstDraw = rel.find((s) => s[1] > 0.02 && s[0] >= 0);
    const full = rel.find((s) => s[1] >= 0.98 && s[0] >= 0);
    const gone = rel.find((s) => s[0] > 600 && s[1] < 0.02);
    const shellGoneAt = samples.find((s) => s[2] === 0);
    result[mode] = {
      info,
      pen: { firstDraw, full, retractedBy: gone, shellGoneAt: shellGoneAt ? shellGoneAt[0] - (intro || 0) : null },
      requestsThree: reqs.filter((u) => /vendor-three|sectionStage|section-stage/.test(u)),
      requestsRich: reqs.filter((u) => /landingRich/.test(u)),
      allJs: reqs.filter((u) => /\.js/.test(u)).length,
    };
    if (mode === "cold-1440") {
      fs.mkdirSync(OUT, { recursive: true });
      await page.screenshot({ path: path.join(OUT, "c9-landing-1440.png") });
    }
    if (mode === "three-flag") {
      await page.mouse.move(700, 500);
      // scroll to hero & wait
      await page.waitForTimeout(3000);
      result[mode].afterWait = await page.evaluate(() => ({
        stageCanvas: document.querySelectorAll(".tl-stage-canvas").length,
        dataStage: document.querySelector(".tl-hero")?.getAttribute("data-stage"),
      }));
      result[mode].requestsThreeAfter = reqs.filter((u) => /vendor-three|sectionStage|section-stage/.test(u));
    }
    await c.close();
  }
  console.log(JSON.stringify(result, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
