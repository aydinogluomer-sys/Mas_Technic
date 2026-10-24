import { expect, test, type Page } from "@playwright/test";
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
     5. under reduced motion nothing runs and the rest state is drawn.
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
        swatch.style.color = "var(--tl-white)";
        document.body.append(swatch);
        const white = getComputedStyle(swatch).color;
        swatch.remove();
        const top = band.getBoundingClientRect().top;
        const plate = band.querySelector<HTMLElement>(".shell-surface-body > :first-child .shell-plate-frame");
        const heading = band.querySelector<HTMLElement>("h2");
        return {
          gradient: getComputedStyle(band).backgroundImage.includes("linear-gradient"),
          indexInk: getComputedStyle(band.querySelector(".tl-band-index span")!).color,
          white,
          ramp,
          plateMiddle: plate ? plate.getBoundingClientRect().top - top + plate.offsetHeight / 2 : null,
          headingTop: heading ? heading.getBoundingClientRect().top - top : null,
        };
      });
      expect(m, path).not.toBeNull();
      expect(m!.gradient, `${path}: the ramp is painted`).toBe(true);
      expect(m!.indexInk, `${path}: the rail index reads light on the dark top`).toBe(m!.white);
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
    await gotoAndSettle(page, "/hizmetler/cnc-frezeleme");
    const run = page.locator(".shell-run[data-flow]");
    await expect(run).toHaveCount(1);
    const order = await run.locator("> li").evaluateAll((items) =>
      items.map((item) => getComputedStyle(item).getPropertyValue("--i").trim()));
    expect(order).toEqual(order.map((_, index) => String(index)));
  });
});

test.describe("inner pages at rest under reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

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
