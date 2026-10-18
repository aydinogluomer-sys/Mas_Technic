import { expect, test, type Page } from "@playwright/test";
import { gotoAndSettle, landingReady } from "../helpers";

/**
 * PERDE YAPISI (`src/styles/landing-acts.css`). The landing reads in four
 * acts, each with one ground; the ground changes only inside the three act
 * openings, while an opening covers the whole viewport.
 *
 *   I graphite (02–04) · II paper (05–07) · III bronze (08–11) · IV paper (12–13)
 *
 * Colours are compared as rendered sRGB bytes (a 1×1 canvas resolves
 * `color-mix()`/`oklab()` and hex alike), within a small tolerance for the
 * oklab round trip.
 */

const OPENINGS = [
  { from: "1", to: "2", after: "tl-marquee", before: "tl-process" },
  { from: "2", to: "3", after: "tl-projects", before: "tl-sectors" },
  { from: "3", to: "4", after: "tl-references", before: "tl-faq-band" },
] as const;

const GROUND_TOKEN: Record<string, string> = {
  "1": "--tl-ground-graphite",
  "2": "--tl-ground-paper",
  "3": "--tl-ground-bronze",
  "4": "--tl-ground-paper",
};

const PAPER_ACT_BANDS = ["tl-process", "tl-nexus", "tl-projects", "tl-faq-band", "tl-rfq"];
const BRONZE_ACT_BANDS = ["tl-sectors", "tl-manifesto", "tl-quality", "tl-references"];

type Rgb = [number, number, number];

/** Renders a CSS colour (or `var(--token)` read inside `.tl-root`) to sRGB bytes. */
async function rgbOf(page: Page, target: { selector: string } | { token: string }): Promise<Rgb> {
  return page.evaluate((input) => {
    const root = document.querySelector<HTMLElement>(".tl-root");
    if (!root) throw new Error("no .tl-root");
    let colour: string;
    if ("token" in input) {
      const probe = document.createElement("i");
      probe.style.cssText = `position:absolute;width:1px;height:1px;background-color:var(${input.token})`;
      root.appendChild(probe);
      colour = getComputedStyle(probe).backgroundColor;
      probe.remove();
    } else {
      const element = document.querySelector(input.selector);
      if (!element) throw new Error(`no ${input.selector}`);
      colour = getComputedStyle(element).backgroundColor;
    }
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("no 2d context");
    context.fillStyle = colour;
    context.fillRect(0, 0, 1, 1);
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
    return [r, g, b] as [number, number, number];
  }, target);
}

function expectClose(actual: Rgb, expected: Rgb, label: string) {
  const delta = Math.max(...actual.map((channel, i) => Math.abs(channel - expected[i])));
  expect(delta, `${label}: rendered rgb(${actual}) vs expected rgb(${expected})`).toBeLessThanOrEqual(3);
}

/** Jumps the document to `y` — through Lenis where the rich profile runs it,
 *  since Lenis would otherwise ease back to its own target — and waits there. */
async function jumpTo(page: Page, y: number) {
  await expect.poll(() => page.evaluate((target) => {
    const top = Math.min(Math.max(0, target), document.documentElement.scrollHeight - window.innerHeight);
    if (Math.abs(window.scrollY - top) > 1) {
      const lenis = (window as Window & { __lenis?: { scrollTo: (to: number, options: { immediate: boolean; force: boolean }) => void } }).__lenis;
      if (lenis) lenis.scrollTo(top, { immediate: true, force: true });
      else window.scrollTo({ top, behavior: "instant" });
    }
    return Math.abs(window.scrollY - top);
  }, y), { timeout: 5_000 }).toBeLessThanOrEqual(1);
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

/** Document offset of an element's top edge. */
const topOf = (page: Page, selector: string) => page.evaluate((sel) => {
  const element = document.querySelector(sel);
  if (!element) throw new Error(`no ${sel}`);
  return element.getBoundingClientRect().top + window.scrollY;
}, selector);

/** Scrolls so the opening's top (`edge: "start"`) or bottom (`"end"`) meets the viewport's. */
async function coverWithOpening(page: Page, index: number, edge: "start" | "end") {
  const y = await page.evaluate(([i, at]) => {
    const opening = document.querySelectorAll<HTMLElement>(".tl-act")[i as number];
    const top = opening.getBoundingClientRect().top + window.scrollY;
    return at === "start" ? top : top + opening.offsetHeight - window.innerHeight;
  }, [index, edge] as const);
  await jumpTo(page, y);
}

test.describe("landing acts — structure and grounds at rest", () => {
  test("three decorative openings sit between the acts, outside the sheet register", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);

    const openings = await page.locator(".tl-act").evaluateAll((elements) => elements.map((element) => ({
      from: element.getAttribute("data-act-from"),
      to: element.getAttribute("data-act-to"),
      hidden: element.getAttribute("aria-hidden"),
      band: element.classList.contains("tl-band"),
      sheet: element.hasAttribute("data-sheet-no"),
      after: element.previousElementSibling?.className ?? "",
      before: element.nextElementSibling?.className ?? "",
    })));
    expect(openings).toHaveLength(OPENINGS.length);
    OPENINGS.forEach((expected, i) => {
      const actual = openings[i];
      expect(actual, `opening ${i + 1}`).toMatchObject({ from: expected.from, to: expected.to, hidden: "true", band: false, sheet: false });
      expect(actual.after, `opening ${i + 1} follows ${expected.after}`).toContain(expected.after);
      expect(actual.before, `opening ${i + 1} precedes ${expected.before}`).toContain(expected.before);
    });

    // The header's sheet register still counts fourteen sheets.
    await expect(page.locator(".tl-band-index span")).toHaveCount(14);
  });

  test("every band of an act paints that act's ground", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);

    const paper = await rgbOf(page, { token: "--tl-ground-paper" });
    const bronze = await rgbOf(page, { token: "--tl-ground-bronze" });
    for (const band of PAPER_ACT_BANDS) expectClose(await rgbOf(page, { selector: `.tl-root .${band}` }), paper, band);
    for (const band of BRONZE_ACT_BANDS) expectClose(await rgbOf(page, { selector: `.tl-root .${band}` }), bronze, band);
  });

  test("a deep link lands on its act's ground with no scroll history", async ({ page }) => {
    await gotoAndSettle(page, "/#sss");
    await landingReady(page);
    expectClose(await rgbOf(page, { selector: ".tl-root .tl-faq-band" }), await rgbOf(page, { token: "--tl-ground-paper" }), "#sss");
  });
});

test.describe("landing acts — the opening mixes while it covers the screen", () => {
  test("motion allowed: the ground is the previous act at full cover start and the next at full cover end", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);
    const timeline = await page.evaluate(() => CSS.supports("animation-timeline: view()"));
    test.skip(!timeline, "no scroll-driven animations in this engine; the fallback test covers it");

    for (const [i, opening] of OPENINGS.entries()) {
      const selector = `.tl-act[data-act-to="${opening.to}"]`;
      await coverWithOpening(page, i, "start");
      expectClose(await rgbOf(page, { selector }), await rgbOf(page, { token: GROUND_TOKEN[opening.from] }), `opening ${opening.to} at cover start`);
      await coverWithOpening(page, i, "end");
      expectClose(await rgbOf(page, { selector }), await rgbOf(page, { token: GROUND_TOKEN[opening.to] }), `opening ${opening.to} at cover end`);
    }
  });

  test("reduced motion: the ground switches at the opening's midpoint, instantly", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoAndSettle(page, "/");
    await landingReady(page);

    for (const [i, opening] of OPENINGS.entries()) {
      const selector = `.tl-act[data-act-to="${opening.to}"]`;
      await coverWithOpening(page, i, "start");
      await expect(page.locator(selector)).not.toHaveAttribute("data-mixed", "");
      expectClose(await rgbOf(page, { selector }), await rgbOf(page, { token: GROUND_TOKEN[opening.from] }), `opening ${opening.to} before its midpoint`);

      await coverWithOpening(page, i, "end");
      await expect(page.locator(selector)).toHaveAttribute("data-mixed", "");
      expectClose(await rgbOf(page, { selector }), await rgbOf(page, { token: GROUND_TOKEN[opening.to] }), `opening ${opening.to} past its midpoint`);
    }

    const running = await page.locator(".tl-act").evaluateAll((elements) =>
      elements.filter((element) => getComputedStyle(element).animationName !== "none").length);
    expect(running, "no opening may run a scroll animation under reduced motion").toBe(0);
  });

  test("reduced motion: a jump back over an opening leaves no stale state", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoAndSettle(page, "/");
    await landingReady(page);
    const opening = page.locator('.tl-act[data-act-to="3"]');

    // Through the opening and on past it (its midpoint above the screen),
    // then Home, then back to the opening's first full cover: on the way
    // back the midpoint never crosses the top half's edges, yet the opening
    // must read as not yet mixed.
    await coverWithOpening(page, 1, "end");
    await expect(opening).toHaveAttribute("data-mixed", "");
    await jumpTo(page, await topOf(page, ".tl-root .tl-faq-band"));
    await expect(opening).toHaveAttribute("data-mixed", "");
    await jumpTo(page, 0);
    await coverWithOpening(page, 1, "start");
    await expect(opening).not.toHaveAttribute("data-mixed", "");
    expectClose(await rgbOf(page, { selector: '.tl-act[data-act-to="3"]' }), await rgbOf(page, { token: GROUND_TOKEN["2"] }), "opening 3 after the jump");
  });
});

test.describe("landing acts — the rail instrument reads the act", () => {
  test("its plate takes each act's ground, and the opening's next act once mixed", async ({ page }) => {
    const viewport = page.viewportSize();
    test.skip(!viewport || viewport.width < 1181 || viewport.height < 720, "the instrument is part of the rich profile only");
    await gotoAndSettle(page, "/");
    await landingReady(page);
    const instrument = page.locator(".tl-aa");
    await expect(instrument).toHaveCount(1);

    const readAt = async (selector: string) => {
      // Put the element under the instrument's reading line (75% down).
      const y = await page.evaluate((sel) => {
        const element = document.querySelector<HTMLElement>(sel);
        if (!element) throw new Error(`no ${sel}`);
        const top = element.getBoundingClientRect().top + window.scrollY;
        return top + Math.min(element.offsetHeight / 2, 200) - window.innerHeight * 0.75;
      }, selector);
      await jumpTo(page, y);
      return instrument;
    };

    await expect(await readAt(".tl-root .tl-process")).toHaveAttribute("data-ground", "paper");
    await expect(await readAt(".tl-root .tl-manifesto")).toHaveAttribute("data-ground", "bronze");
    await expect(await readAt(".tl-root .tl-faq-band")).toHaveAttribute("data-ground", "paper");

    await coverWithOpening(page, 1, "end");
    await expect(instrument).toHaveAttribute("data-ground", "bronze");
    await coverWithOpening(page, 1, "start");
    await expect(instrument).toHaveAttribute("data-ground", "paper");
  });
});
