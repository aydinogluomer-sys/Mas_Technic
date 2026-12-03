import { expect, test, type Locator, type Page } from "@playwright/test";
import { gotoAndSettle } from "./helpers";

/* ══════════════════════════════════════════════════════════════════════════
   INNER PAGES — the landing's moments under every menu family
   (`src/styles/shell-moments.css`, `src/styles/band-lead.css`)

     1. every page with the site footer opens it with the closing lead;
     2. the first paper band after a graphite hero runs the warm ramp in its
        own top, and its content starts on paper;
     3. each family reads its plate its own way: Hizmetler a TOOLPATH,
        Kabiliyetler a SCAN, Endüstriyel the A-A SECTION, Kurumsal a SHEET
        frame — and the line crosses the plate on the plate's own scroll;
     4. the process steps are drawn in reading order;
     5. under reduced motion nothing runs and the rest state is drawn;
     6. bands, spec tables and indexes arrive once, in their grammar
        (`useShellArrival`), and the header reads the sheet being read.
   ══════════════════════════════════════════════════════════════════════════ */

const SIGNED = [
  { path: "/hizmetler/cnc-frezeleme", sig: "toolpath", label: "TAKIM YOLU" },
  { path: "/kabiliyetler/tolerans-hassasiyet", sig: "scan", label: "TARAMA" },
  { path: "/endustriyel/havacilik-uzay", sig: "section", label: "KESİT A-A" },
  { path: "/hizmetler/kategori/talasli-imalat", sig: "toolpath", label: "TAKIM YOLU" },
  { path: "/kabiliyetler/kategori/kalite-standartlar", sig: "scan", label: "TARAMA" },
  { path: "/endustriyel/kategori/yuksek-teknoloji", sig: "section", label: "KESİT A-A" },
  { path: "/blog", sig: "frame", label: "PAFTA" },
] as const;

/** Scrolls so the plate's `contain` range is at `progress` (0 … 1). */
async function scrollPlateTo(page: Page, progress: number) {
  await page.locator(".shell-plate-frame[data-sig]").first().waitFor();
  await page.evaluate((p) => {
    const frame = document.querySelector<HTMLElement>(".shell-plate-frame[data-sig]");
    if (!frame) throw new Error("no signed plate");
    const box = frame.getBoundingClientRect();
    const top = box.top + scrollY;
    const start = top + box.height - innerHeight;
    const y = Math.round(start + p * (top - start));
    const lenis = (window as unknown as { __lenis?: { scrollTo: (y: number, o: object) => void } }).__lenis;
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
    else window.scrollTo(0, y);
  }, progress);
  await page.waitForTimeout(400);
}

/** The sweep's vertical offset as a share of its own height (−1 … 0). */
const sweepShare = (page: Page) => page.evaluate(() => {
  const sweep = document.querySelector<HTMLElement>(".shell-sig-sweep");
  if (!sweep) return null;
  const matrix = new DOMMatrixReadOnly(getComputedStyle(sweep).transform);
  return matrix.m42 / sweep.offsetHeight;
});

test.describe("inner pages carry the landing's moments", () => {
  test("every inner page opens its footer with the closing lead", async ({ page }) => {
    for (const path of ["/hizmetler/cnc-frezeleme", "/hakkimizda", "/sss", "/blog"]) {
      await gotoAndSettle(page, path);
      const lead = page.locator("footer.tl-footer > .tl-lead[data-ramp='4-1']");
      await expect(lead, path).toHaveCount(1);
      await expect(lead.locator(".tl-lead-title"), path).toHaveText(/Toleransı siz yazın,\s+gerisini ölçelim\./);
      await expect(page.locator(".pl-close-statement"), path).toHaveCount(0);
    }
  });

  test("the band after the hero runs the ramp and starts its content on paper", async ({ page }) => {
    for (const path of ["/hakkimizda", "/hizmetler/cnc-frezeleme"]) {
      await gotoAndSettle(page, path);
      /* Detail routes are lazy chunks: wait for the band before measuring it. */
      await page.locator(".shell-hero + .tl-band[data-band-tone='paper']").waitFor();
      const m = await page.evaluate(() => {
        const band = document.querySelector<HTMLElement>(".shell-hero + .tl-band[data-band-tone='paper']");
        if (!band) return null;
        const probe = document.createElement("i");
        probe.style.cssText = "position:absolute;width:0;height:var(--after-hero-ramp)";
        band.append(probe);
        const ramp = probe.offsetHeight;
        probe.remove();
        const swatch = document.createElement("span");
        swatch.style.cssText = "color:var(--tl-white);background:var(--tl-paper)";
        document.body.append(swatch);
        const white = getComputedStyle(swatch).color;
        const paper = getComputedStyle(swatch).backgroundColor;
        swatch.remove();
        const top = band.getBoundingClientRect().top;
        const plate = band.querySelector<HTMLElement>(".shell-surface-body > :first-child .shell-plate-frame");
        const heading = band.querySelector<HTMLElement>("h2");
        return {
          gradient: getComputedStyle(band).backgroundImage.includes("linear-gradient"),
          captionInk: getComputedStyle(band.querySelector(".tl-band-index small")!).color,
          stampGround: getComputedStyle(band.querySelector(".tl-band-index span")!).backgroundColor,
          white,
          paper,
          ramp,
          plateMiddle: plate ? plate.getBoundingClientRect().top - top + plate.offsetHeight / 2 : null,
          headingTop: heading ? heading.getBoundingClientRect().top - top : null,
        };
      });
      expect(m, path).not.toBeNull();
      expect(m!.gradient, `${path}: the ramp is painted`).toBe(true);
      expect(m!.captionInk, `${path}: the rail caption reads light on the dark top`).toBe(m!.white);
      /* The lanes read the page at rest, where every band has arrived: the
         numeral is stamped, and on the ramp's dark top the stamp is paper. */
      expect(m!.stampGround, `${path}: the numeral is stamped in paper on the dark top`).toBe(m!.paper);
      if (m!.plateMiddle !== null) {
        expect(Math.abs(m!.ramp - m!.plateMiddle), `${path}: paper arrives at the plate middle`).toBeLessThanOrEqual(2);
      } else {
        expect(m!.headingTop!, `${path}: the heading starts on paper`).toBeGreaterThanOrEqual(m!.ramp);
      }
    }
  });

  for (const { path, sig, label } of SIGNED) {
    test(`${path} reads its plate as ${sig}`, async ({ page }) => {
      await gotoAndSettle(page, path);
      const frame = page.locator(".shell-plate-frame[data-sig]").first();
      await expect(frame).toHaveAttribute("data-sig", sig);
      const layer = frame.locator(".shell-sig");
      await expect(layer).toHaveAttribute("aria-hidden", "true");
      await expect(layer.locator(".shell-sig-label")).toHaveText(label);
    });
  }

  test("the scan line crosses the plate with the plate's own scroll", async ({ page, isMobile }) => {
    test.skip(isMobile, "scroll timelines measured on desktop Chromium");
    await gotoAndSettle(page, "/kabiliyetler/tolerans-hassasiyet");
    const supported = await page.evaluate(() => CSS.supports("animation-timeline: view()"));
    test.skip(!supported, "engine without scroll timelines draws the rest state");
    await scrollPlateTo(page, 0.1);
    const early = await sweepShare(page);
    await scrollPlateTo(page, 0.5);
    const middle = await sweepShare(page);
    await scrollPlateTo(page, 0.9);
    const late = await sweepShare(page);
    expect(early!).toBeLessThan(middle!);
    expect(middle!).toBeLessThan(late!);
    expect(middle!).toBeGreaterThan(-0.6);
    expect(middle!).toBeLessThan(-0.4);
  });

  test("the process steps are drawn in reading order", async ({ page }) => {
    /* Hizmetler read their steps as an operation chart (M04,
       inner-pafta-modules.spec.ts); the other families keep the drawn run. */
    await gotoAndSettle(page, "/endustriyel/havacilik-uzay");
    const run = page.locator(".shell-run[data-flow]");
    await expect(run).toHaveCount(1);
    const order = await run.locator("> li").evaluateAll((items) =>
      items.map((item) => getComputedStyle(item).getPropertyValue("--i").trim()));
    expect(order).toEqual(order.map((_, index) => String(index)));
  });
});

/** Scrolls the window to `y`. Lenis is asked to re-measure first: a lazy
 *  route body lands after it last measured the page, and a `scrollTo` past
 *  its stale limit is a no-op. The native scroll is the fallback. */
async function scrollWindowTo(page: Page, y: number) {
  await page.evaluate((top) => {
    const lenis = (window as unknown as { __lenis?: { resize?: () => void; scrollTo: (y: number, o: object) => void } }).__lenis;
    if (lenis) {
      lenis.resize?.();
      lenis.scrollTo(top, { immediate: true, force: true });
    }
    if (Math.abs(window.scrollY - top) > 2) window.scrollTo(0, top);
  }, y);
}

/** Scrolls the element to the middle of the viewport. */
async function scrollToMiddle(target: Locator) {
  await target.waitFor();
  const y = await target.evaluate((element) => {
    const box = element.getBoundingClientRect();
    return Math.max(0, Math.round(box.top + scrollY - innerHeight / 2 + Math.min(box.height, innerHeight) / 2));
  });
  await scrollWindowTo(target.page(), y);
}

const scrollToTop = (page: Page) => scrollWindowTo(page, 0);

test.describe("inner pages arrive in the landing's grammar", () => {
  /* The lanes start with the reveals off so audits read the page at rest;
     arrival is measured with them on. */
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem("mas_prose_reveal", "on"));
  });

  test("a spec table resolves as it reaches the reader, values last, and stays", async ({ page }) => {
    const wide = (page.viewportSize()?.width ?? 0) >= 768;
    await gotoAndSettle(page, "/hizmetler/cnc-frezeleme");
    await expect(page.locator(".shell-sheet")).toHaveAttribute("data-arrival", "ready");
    const table = page.locator("main .shell-table").first();
    await expect(table).not.toHaveAttribute("data-arrived", "");
    const before = await table.evaluate((figure) => ({
      figure: getComputedStyle(figure).opacity,
      row: getComputedStyle(figure.querySelector("tbody tr")!).opacity,
      value: getComputedStyle(figure.querySelector("td[data-numeric]")!).clipPath,
    }));
    if (wide) {
      expect(before.figure).toBe("1");
      expect(before.row).toBe("0");
      expect(before.value).toBe("inset(0px 100% 0px 0px)");
    } else {
      expect(before.figure, "mobile: the table arrives whole").toBe("0");
    }

    await scrollToMiddle(table);
    await expect(table).toHaveAttribute("data-arrived", "");
    await page.waitForTimeout(1400);
    await scrollToTop(page);
    await page.waitForTimeout(400);
    const after = await table.evaluate((figure) => ({
      figure: getComputedStyle(figure).opacity,
      rows: [...figure.querySelectorAll("tbody tr")].map((row) => getComputedStyle(row).opacity),
      values: [...figure.querySelectorAll("td[data-numeric]")].map((cell) => getComputedStyle(cell).clipPath),
    }));
    expect(after.figure).toBe("1");
    expect(after.rows.every((opacity) => opacity === "1"), "every row resolved, and stays").toBe(true);
    if (wide) expect(after.values.every((clip) => clip === "inset(-8px)"), "every value written").toBe(true);
  });

  test("an index prints each row where it stands, left to right", async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) < 768, "mobile: the index arrives whole");
    await gotoAndSettle(page, "/hizmetler/kategori/talasli-imalat");
    const index = page.locator("main .shell-index").last();
    await index.waitFor();
    const state = () => index.evaluate((list) => [...list.querySelectorAll(":scope > li")].map((item) => ({
      row: getComputedStyle(item.querySelector(".shell-index-row")!).clipPath,
      edge: getComputedStyle(item, "::after").opacity,
    })));
    await expect(index, "the last index starts below the reading line").not.toHaveAttribute("data-arrived", "");
    const waiting = await state();
    expect(waiting.every((item) => item.row === "inset(0px 100% 0px 0px)" && item.edge === "1")).toBe(true);
    await scrollToMiddle(index);
    await expect(index).toHaveAttribute("data-arrived", "");
    await page.waitForTimeout(1800);
    const printed = await state();
    expect(printed.length).toBeGreaterThan(0);
    expect(printed.every((item) => item.row === "inset(-8px)" && item.edge === "0")).toBe(true);
    const wider = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(wider, "the print head never widens the page").toBe(false);
  });

  test("a band's rail numeral is stamped in its ground's inverse when it arrives", async ({ page }) => {
    await gotoAndSettle(page, "/hakkimizda");
    const band = page.locator("main .tl-band").last();
    await expect(band).not.toHaveAttribute("data-arrived", "");
    const unstamped = await band.locator("> .tl-band-index span").evaluate((span) => getComputedStyle(span).backgroundColor);
    expect(unstamped).toBe("rgba(0, 0, 0, 0)");
    await scrollToMiddle(band);
    await expect(band).toHaveAttribute("data-arrived", "");
    await page.waitForTimeout(500);
    const stamp = await band.evaluate((element) => {
      const swatch = document.createElement("i");
      swatch.style.cssText = "position:absolute;background:var(--sf-invert);color:var(--sf-on-invert)";
      element.append(swatch);
      const want = { bg: getComputedStyle(swatch).backgroundColor, ink: getComputedStyle(swatch).color };
      swatch.remove();
      const span = element.querySelector(":scope > .tl-band-index span")!;
      return { want, bg: getComputedStyle(span).backgroundColor, ink: getComputedStyle(span).color };
    });
    expect(stamp.bg).toBe(stamp.want.bg);
    expect(stamp.ink).toBe(stamp.want.ink);
  });

  test("the header reads the page's sheet in the set and the zone being read", async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) < 1024, "the readout is shown on wide bars");
    await gotoAndSettle(page, "/hizmetler/cnc-frezeleme");
    await page.locator("main .tl-band").nth(2).waitFor();
    const zones = await page.locator("main [data-sheet-no]").evaluateAll((bands) => bands.map((band) => ({
      no: (band as HTMLElement).dataset.sheetNo,
      /* The readout speaks the UI language; the rail prints the English code. */
      caption: (band as HTMLElement).dataset.sheetLabel?.toLocaleUpperCase("tr-TR"),
    })));
    expect(zones.map((zone) => zone.no), "the zones are numbered 01…N in order")
      .toEqual(zones.map((_, i) => String(i + 1).padStart(2, "0")));
    /* The same set number the route curtain prints (route-sheet.ts):
       Talaşlı İmalat is the family's first sheet, CNC Frezeleme its second. */
    const context = page.locator(".tl-header-context");
    await expect(context.locator("span").first()).toHaveText(/^PAFTA 02\/\d{2} · HİZMETLER › CNC FREZELEME$/);
    await expect(context.locator(".tl-header-zone")).toHaveText(` · 01 ${zones[0].caption}`);
    const third = await page.evaluate(() => {
      const band = document.querySelectorAll<HTMLElement>("main [data-sheet-no]")[2];
      const header = document.getElementById("main-header")!.getBoundingClientRect().height;
      return Math.round(band.getBoundingClientRect().top + scrollY - header);
    });
    await scrollWindowTo(page, third);
    await expect(context.locator(".tl-header-zone")).toHaveText(` · 03 ${zones[2].caption}`);
  });
});

test.describe("inner pages at rest under reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("everything has arrived and nothing waits hidden", async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem("mas_prose_reveal", "on"));
    await gotoAndSettle(page, "/hizmetler/cnc-frezeleme");
    await expect(page.locator(".shell-sheet")).toHaveAttribute("data-arrival", "rest");
    const state = await page.evaluate(() => {
      const units = [...document.querySelectorAll("main :is(.tl-band, .shell-table, .shell-index)")];
      const hidden = [...document.querySelectorAll("main :is(.shell-table, .shell-table tbody tr, .shell-index, .shell-index-row)")]
        .filter((element) => getComputedStyle(element).opacity !== "1").length;
      return { units: units.length, waiting: units.filter((unit) => !unit.hasAttribute("data-arrived")).length, hidden };
    });
    expect(state.units).toBeGreaterThan(3);
    expect(state.waiting).toBe(0);
    expect(state.hidden).toBe(0);
  });

  test("no signature runs; scan and section rest halfway, toolpath and frame drawn", async ({ page }) => {
    for (const { path, sig } of SIGNED.filter((item) => !item.path.includes("/kategori/"))) {
      await gotoAndSettle(page, path);
      await page.locator(".shell-sig").first().waitFor({ state: "attached" });
      const state = await page.evaluate(() => {
        const layer = document.querySelector<HTMLElement>(".shell-sig")!;
        /* Only animations: load-time border-colour transitions from the theme
           settle on every element and are not motion. */
        const running = layer.getAnimations({ subtree: true }).filter((a) => a instanceof CSSAnimation).length;
        const sweep = layer.querySelector<HTMLElement>(".shell-sig-sweep");
        const share = sweep ? new DOMMatrixReadOnly(getComputedStyle(sweep).transform).m42 / sweep.offsetHeight : null;
        const strokes = [...layer.querySelectorAll<HTMLElement>(".shell-sig-pass-row, .shell-sig-edge")]
          .map((element) => getComputedStyle(element).transform);
        return { running, share, strokes };
      });
      expect(state.running, path).toBe(0);
      if (sig === "scan" || sig === "section") expect(state.share, path).toBeCloseTo(-0.5, 2);
      else expect(state.strokes.every((transform) => transform === "none"), path).toBe(true);
    }
  });
});

/* ══════════════════════════════════════════════════════════════════════════
   FIRST RENDER — what the inner pages do to load fast must not move or hide
   anything (`shell.css` § skipping, `shell-boot.css`).
   ══════════════════════════════════════════════════════════════════════════ */
test.describe("inner pages load without moving anything", () => {
  test("only the two heavy templates skip off-screen bands, and never a band with a scroll region", async ({ page }) => {
    const read = () => page.evaluate(() => [...document.querySelectorAll<HTMLElement>("main .tl-band")].map((band) => ({
      skips: getComputedStyle(band).contentVisibility === "auto",
      hero: band.classList.contains("shell-hero"),
      scrolls: !!band.querySelector(".shell-table-scroll"),
    })));
    for (const path of ["/hizmetler/cnc-frezeleme", "/hizmetler/kategori/talasli-imalat"]) {
      await gotoAndSettle(page, path);
      await page.locator("main .tl-band").nth(2).waitFor();
      const bands = await read();
      expect(bands.some((band) => band.skips), `${path} skips its off-screen bands`).toBe(true);
      expect(bands.filter((band) => band.skips && (band.hero || band.scrolls)), `${path}: no hero, no table band skipped`).toEqual([]);
    }
    for (const path of ["/hakkimizda", "/malzemeler/aluminyum", "/kvkk"]) {
      await gotoAndSettle(page, path);
      await page.locator("main .tl-band").first().waitFor();
      expect((await read()).filter((band) => band.skips), `${path} publishes fragments or a moving CTA: nothing skipped`).toEqual([]);
    }
  });

  test("a cold load under mobile throttling shifts nothing", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "throttling through the Chrome DevTools Protocol");
    test.skip((page.viewportSize()?.width ?? 0) < 768, "one lane is enough; the loader is the same at every width");
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.addInitScript(() => {
      (window as unknown as { __shifts: number[] }).__shifts = [];
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
          if (!entry.hadRecentInput) (window as unknown as { __shifts: number[] }).__shifts.push(entry.value);
        }
      }).observe({ type: "layout-shift", buffered: true });
    });
    /* Measured before the fix: the loader painted unstyled and jumped when
       shell.css arrived (0.055), then the page moved down by the header's
       height (0.078) — 0.132 on every cold inner-page load. */
    for (const path of ["/hizmetler/cnc-frezeleme", "/hakkimizda", "/giris"]) {
      await page.goto(path, { waitUntil: "load", timeout: 120_000 });
      await page.waitForTimeout(3000);
      const cls = await page.evaluate(() => (window as unknown as { __shifts: number[] }).__shifts.reduce((a, b) => a + b, 0));
      expect(cls, `${path}: layout shift on a cold load`).toBeLessThan(0.01);
    }
  });
});
