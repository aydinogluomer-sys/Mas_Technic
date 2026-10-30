import { expect, test, type Page } from "@playwright/test";
import { gotoAndSettle, landingReady } from "../helpers";

/**
 * PERDE YAPISI (`src/styles/landing-acts.css`). The landing reads in four
 * acts, each with one ground. No band is added between the acts: the band
 * that opens an act grows a LEAD (`BandLead`) — its own heading in maxi
 * lines — and the lead's ground runs a five-step warm ramp from the act
 * behind it to its own, bronze in the middle, where the text changes side.
 *
 *   I graphite (02–04) · II paper (05–07) · III bronze (08–11) · IV paper (12–13) · 14 graphite
 *
 * Colours are compared as rendered sRGB bytes (a 1×1 canvas resolves
 * `color-mix()`/`oklab()` and hex alike), within a small tolerance.
 */

const LEADS = [
  { band: ".tl-process", ramp: "1-2", title: "#tl-process-title", from: "--tl-ground-graphite", to: "--tl-ground-paper", fromInk: "--tl-white", toInk: "--tl-ink" },
  { band: ".tl-sectors", ramp: "2-3", title: "#tl-sectors-title", from: "--tl-ground-paper", to: "--tl-ground-bronze", fromInk: "--tl-ink", toInk: "--tl-white" },
  { band: ".tl-faq-band", ramp: "3-4", title: "#tl-faq-title", from: "--tl-ground-bronze", to: "--tl-ground-paper", fromInk: "--tl-white", toInk: "--tl-ink" },
  { band: "footer.tl-footer", ramp: "4-1", title: null, from: "--tl-ground-paper", to: "--tl-ground-graphite", fromInk: "--tl-ink", toInk: "--tl-white" },
] as const;

const PAPER_ACT_BANDS = ["tl-process", "tl-nexus", "tl-projects", "tl-faq-band", "tl-rfq"];
const BRONZE_ACT_BANDS = ["tl-sectors", "tl-manifesto", "tl-quality", "tl-references"];

type Rgb = [number, number, number];

/** Renders a colour property of an element (or a `var(--token)` read inside `.tl-root`) to sRGB bytes. */
async function rgbOf(page: Page, target: { selector: string; prop?: "backgroundColor" | "color" } | { token: string }): Promise<Rgb> {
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
      colour = getComputedStyle(element)[input.prop ?? "backgroundColor"];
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

function expectClose(actual: Rgb, expected: Rgb, label: string, tolerance = 3) {
  const delta = Math.max(...actual.map((channel, i) => Math.abs(channel - expected[i])));
  expect(delta, `${label}: rendered rgb(${actual}) vs expected rgb(${expected})`).toBeLessThanOrEqual(tolerance);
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

/** Scrolls so a lead covers the screen at progress `p` (0: its top at the
 *  screen's top, 1: its bottom at the screen's bottom). */
async function coverWithLead(page: Page, band: string, p: number) {
  const y = await page.evaluate(([sel, progress]) => {
    const lead = document.querySelector<HTMLElement>(`${sel} > .tl-lead`);
    if (!lead) throw new Error(`no lead in ${sel}`);
    const top = lead.getBoundingClientRect().top + window.scrollY;
    return top + (progress as number) * Math.max(0, lead.offsetHeight - window.innerHeight);
  }, [band, p] as const);
  await jumpTo(page, y);
}

const scrollTimelines = (page: Page) => page.evaluate(() => CSS.supports("animation-timeline: view()"));

test.describe("landing acts — structure", () => {
  test("no band is added: the act-opening bands carry the leads, and the register still counts fourteen", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);

    await expect(page.locator(".tl-act")).toHaveCount(0);
    await expect(page.locator(".tl-band-index span")).toHaveCount(14);
    await expect(page.locator(".tl-lead")).toHaveCount(LEADS.length);

    for (const lead of LEADS) {
      await expect(page.locator(`${lead.band} > .tl-lead[data-ramp="${lead.ramp}"]`), `${lead.band} opens its act`).toHaveCount(1);
      if (!lead.title) continue;
      // The lead IS the band's heading: same h2, same aria-labelledby.
      const title = page.locator(`${lead.band} > .tl-lead > h2${lead.title}`);
      await expect(title).toHaveCount(1);
      await expect(page.locator(lead.band)).toHaveAttribute("aria-labelledby", lead.title.slice(1));
    }

    // On `/` the footer's closing statement is its lead, not a second copy.
    await expect(page.locator("footer.tl-footer > .tl-lead > p.tl-lead-title")).toHaveCount(1);
    await expect(page.locator(".pl-close-statement")).toHaveCount(0);
  });

  test("every band of an act paints that act's ground", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);

    const paper = await rgbOf(page, { token: "--tl-ground-paper" });
    const bronze = await rgbOf(page, { token: "--tl-ground-bronze" });
    for (const band of PAPER_ACT_BANDS) expectClose(await rgbOf(page, { selector: `.tl-root .${band}` }), paper, band);
    for (const band of BRONZE_ACT_BANDS) expectClose(await rgbOf(page, { selector: `.tl-root .${band}` }), bronze, band);
  });
});

test.describe("landing acts — the lead runs the ramp while it covers the screen", () => {
  test("ground: the previous act, bronze at the middle, the band's own act at the end; the text changes side at bronze", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);
    test.skip(!(await scrollTimelines(page)), "no scroll-driven animations in this engine; the at-rest test covers it");

    const bronze = await rgbOf(page, { token: "--tl-bronze" });
    for (const lead of LEADS) {
      const selector = `${lead.band} > .tl-lead`;
      await coverWithLead(page, lead.band, 0);
      expectClose(await rgbOf(page, { selector }), await rgbOf(page, { token: lead.from }), `${lead.ramp} at the start`);
      await coverWithLead(page, lead.band, 0.5);
      expectClose(await rgbOf(page, { selector }), bronze, `${lead.ramp} at the middle`, 6);
      await coverWithLead(page, lead.band, 1);
      expectClose(await rgbOf(page, { selector }), await rgbOf(page, { token: lead.to }), `${lead.ramp} at the end`);

      await coverWithLead(page, lead.band, 0.4);
      expectClose(await rgbOf(page, { selector, prop: "color" }), await rgbOf(page, { token: lead.fromInk }), `${lead.ramp} ink before bronze`);
      await coverWithLead(page, lead.band, 0.6);
      expectClose(await rgbOf(page, { selector, prop: "color" }), await rgbOf(page, { token: lead.toInk }), `${lead.ramp} ink after bronze`);
    }
  });

  /* THE POSTER (`band-lead.css`): each clause of a heading is a line that
     fills its master columns — its font-size is the line's precomputed fit
     × 1cqi (`poster-fit.ts`) — and on a phone the first clause's words stand
     one a line, each filling the width. The check is the fit's: the ink
     reaches the span's right edge and never passes it. A line whose size
     sits on the cap (`--tl-type-poster-max`, the screen's height) is
     allowed to fall short; a line under the cap that falls short is a stale
     fit (the copy, the face or the word-space changed: re-run
     `scripts/fonts/poster-fit.mjs`). The footer's lead is measured too: its
     lines travel later, but they are set the same way. */
  test("every poster line fills its columns: the ink reaches the span's edge and never passes it; a poster stands at least a screen tall", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);
    // Every lead renders (content-visibility) before its lines are read.
    for (const lead of LEADS) await page.locator(`${lead.band} > .tl-lead`).scrollIntoViewIfNeeded();
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));

    const posters = await page.locator(".tl-lead").evaluateAll((leads) => leads.map((lead) => {
      const probe = document.createElement("i");
      probe.style.cssText = "position:absolute;width:var(--tl-type-poster-max)";
      lead.appendChild(probe);
      const cap = parseFloat(getComputedStyle(probe).width);
      probe.remove();
      const ink = (el: Element) => { const range = document.createRange(); range.selectNodeContents(el); return range.getBoundingClientRect(); };
      const lines = [...lead.querySelectorAll<HTMLElement>(".tl-poster-line")].flatMap((line) => {
        if (line.dataset.fit === "none") return [];
        const standing = [...line.querySelectorAll<HTMLElement>(".tl-poster-word")].filter((word) => getComputedStyle(word).display === "block");
        return (standing.length ? standing : [line]).map((box) => {
          const rect = box.getBoundingClientRect();
          const size = parseFloat(getComputedStyle(box.querySelector(".tl-poster-text") ?? box).fontSize);
          /* A Range sees the glyphs' advances; the oblique's last glyph leans
             past its advance by up to ~.14em, a larger share of a short word
             standing alone than of a whole line. */
          return { text: (box.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 30), fill: (ink(box).right - rect.left) / rect.width, capped: size >= cap - 0.5, floor: standing.length ? 0.92 : 0.96 };
        });
      });
      const style = getComputedStyle(lead);
      return { ramp: (lead as HTMLElement).dataset.ramp, lines, poster: lead.getBoundingClientRect().height - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom), vh: window.innerHeight };
    }));
    for (const poster of posters) {
      expect(poster.lines.length, `${poster.ramp}: its lines are set in the face (a language with no fit wraps instead)`).toBeGreaterThan(0);
      expect(poster.poster, `${poster.ramp}: the poster between the legs stands at least a screen tall`).toBeGreaterThanOrEqual(poster.vh - 1);
      for (const line of poster.lines) {
        expect(line.fill, `${poster.ramp} "${line.text}": the ink never passes the span`).toBeLessThanOrEqual(1.01);
        if (!line.capped) expect(line.fill, `${poster.ramp} "${line.text}": the ink reaches the span's edge (a stale fit?)`).toBeGreaterThanOrEqual(line.floor);
      }
    }
  });

  test("a deep link lands at the lead's start, on the act behind it", async ({ page }) => {
    await gotoAndSettle(page, "/#sss");
    await landingReady(page);
    test.skip(!(await scrollTimelines(page)), "no scroll-driven animations in this engine");
    // As `landing-anchors.spec.ts` does: the band settles clear of the fixed
    // header once the bands above it have rendered (`content-visibility`).
    const headerHeight = await page.locator("[data-fullscreen-header]").evaluate((element) => element.getBoundingClientRect().height);
    await expect.poll(async () => {
      const top = await page.locator("#sss").evaluate((element) => element.getBoundingClientRect().top);
      return top >= headerHeight - 4 && top <= headerHeight + 32;
    }, { timeout: 15_000, intervals: [200, 400, 800] }).toBe(true);
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    expectClose(await rgbOf(page, { selector: ".tl-faq-band > .tl-lead" }), await rgbOf(page, { token: "--tl-ground-bronze" }), "#sss");
  });
});

test.describe("landing acts — at rest", () => {
  /* The footer's lead is not here: at rest its statement is placed in its
     seat in the conversion row and the lead is the ramp alone
     (`e2e/footer-lead-travel.spec.ts`). */
  test("reduced motion: the ramp is drawn, the poster stands on the bronze plateau, nothing moves", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoAndSettle(page, "/");
    await landingReady(page);
    for (const lead of LEADS) await page.locator(`${lead.band} > .tl-lead`).scrollIntoViewIfNeeded();
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));

    const states = await page.locator(".tl-band:not(.tl-footer) > .tl-lead").evaluateAll((leads) => leads.map((lead) => {
      const title = lead.querySelector<HTMLElement>(".tl-lead-title")!;
      const box = lead.getBoundingClientRect();
      const style = getComputedStyle(lead);
      const text = title.getBoundingClientRect();
      const lines = [...lead.querySelectorAll<HTMLElement>(".tl-lead-line")];
      const ink = (el: Element) => { const range = document.createRange(); range.selectNodeContents(el); return range.getBoundingClientRect(); };
      return {
        ramp: (lead as HTMLElement).dataset.ramp,
        animated: [lead, ...lines].filter((el) => getComputedStyle(el).animationName !== "none").length,
        moved: lines.filter((el) => getComputedStyle(el).transform !== "none").length,
        drawn: style.backgroundImage.includes("linear-gradient"),
        /* The plateau is bronze between the two legs (`--lead-pad`, the lead's padding). */
        pad: parseFloat(style.paddingTop) / box.height,
        top: (text.top - box.top) / box.height,
        bottom: (text.bottom - box.top) / box.height,
        overflow: lines.filter((el) => ink(el).right > el.getBoundingClientRect().right + 1).length,
      };
    }));
    for (const state of states) {
      expect(state.animated, `${state.ramp}: nothing animates`).toBe(0);
      expect(state.moved, `${state.ramp}: no line is displaced`).toBe(0);
      expect(state.drawn, `${state.ramp}: the ramp is drawn`).toBe(true);
      expect(state.overflow, `${state.ramp}: no line's ink passes its column`).toBe(0);
      expect(state.top, `${state.ramp}: the heading starts on the plateau`).toBeGreaterThanOrEqual(state.pad - 0.005);
      expect(state.bottom, `${state.ramp}: the heading ends on the plateau`).toBeLessThanOrEqual(1 - state.pad + 0.005);
    }
  });
});

test.describe("landing acts — the rail instrument reads the act", () => {
  test("its plate takes each act's ground, and over a lead flips at the lead's midpoint", async ({ page }) => {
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

    await expect(await readAt(".tl-root .tl-process-body")).toHaveAttribute("data-ground", "paper");
    await expect(await readAt(".tl-root .tl-manifesto")).toHaveAttribute("data-ground", "bronze");
    await expect(await readAt(".tl-root .tl-faq-body")).toHaveAttribute("data-ground", "paper");

    // A jump inside the two-screen lead (its end to its start) carries the
    // midpoint across the screen without crossing an observed edge; the
    // plate must still follow.
    await coverWithLead(page, ".tl-sectors", 1);
    await expect(instrument).toHaveAttribute("data-ground", "bronze");
    await coverWithLead(page, ".tl-sectors", 0);
    await expect(instrument).toHaveAttribute("data-ground", "paper");

    // And a jump back over the whole lead: past it, Home, then its start.
    await coverWithLead(page, ".tl-sectors", 1);
    const faqTop = await page.evaluate(() => document.querySelector(".tl-root .tl-faq-band")!.getBoundingClientRect().top + window.scrollY);
    await jumpTo(page, faqTop);
    await jumpTo(page, 0);
    await coverWithLead(page, ".tl-sectors", 0);
    await expect(page.locator(".tl-sectors > .tl-lead")).not.toHaveAttribute("data-mixed", "");
    await expect(instrument).toHaveAttribute("data-ground", "paper");
  });
});
