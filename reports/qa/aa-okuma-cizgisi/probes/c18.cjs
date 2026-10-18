const { launch, ctx, OUT, BASE, fs, path } = require("./lib.cjs");
const out = {};
(async () => {
  const browser = await launch();
  for (const [name, o] of [["1440", { w: 1440, h: 900 }], ["1024", { w: 1024, h: 768 }], ["390", { w: 390, h: 844, mobile: true, touch: true }]]) {
    const c = await ctx(browser, { ...o, reduce: true });
    const page = await c.newPage();
    await page.goto(`${BASE}/`, { waitUntil: "load" });
    await page.waitForFunction(() => !document.getElementById("hero-shell"), null, { timeout: 15000 });
    await page.waitForTimeout(2500);
    out[name] = await page.evaluate(() => {
      const root = document.querySelector(".tl-root");
      const effOpacity = (el) => { let o = 1; for (let n = el; n && n !== document.documentElement; n = n.parentElement) { o *= parseFloat(getComputedStyle(n).opacity); } return o; };
      const hidden = [];
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const seen = new Set();
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!n.textContent.trim()) continue;
        const el = n.parentElement;
        if (seen.has(el)) continue;
        seen.add(el);
        const cs = getComputedStyle(el);
        if (cs.display === "none" || cs.visibility === "hidden") continue;
        if (el.closest("[aria-hidden='true'].tl-aa")) continue;
        const eo = effOpacity(el);
        if (eo < 0.9) hidden.push([el.tagName, el.className.toString().slice(0, 40), +eo.toFixed(2), n.textContent.trim().slice(0, 30)]);
      }
      const bands = [...root.querySelectorAll(".tl-band")].map((b) => [b.className.split(" ").find((c) => c.startsWith("tl-") && c !== "tl-band"), b.classList.contains("tl-inview")]);
      const media = document.querySelector(".tl-manifesto-media");
      const be = getComputedStyle(media, "::before");
      const af = getComputedStyle(media, "::after");
      const img = media.querySelector("img");
      return { motion: root.dataset.motion, hiddenTextCount: hidden.length, hiddenSample: hidden.slice(0, 12), bandsNotInview: bands.filter((b) => !b[1]).map((b) => b[0]), manifesto: { beforeT: be.transform, beforeH: be.height, beforeDisplay: be.display, afterT: af.transform, imgOpacity: effOpacity(img) }, probeAfter: getComputedStyle(document.querySelector(".tl-rfq-probe"), "::after").display, aa: !!document.querySelector(".tl-aa"), cutDisplay: getComputedStyle(document.querySelector(".tl-cut")).display, ps: [...document.querySelectorAll(".tl-ps-draw path")].slice(0, 2).map((p) => getComputedStyle(p).strokeDashoffset), cutTransformDRO: document.querySelector(".tl-hero-dro")?.textContent };
    });
    await page.screenshot({ path: path.join(OUT, `c18-reduced-fullpage-${name}.png`), fullPage: true });
    await c.close();
  }
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
