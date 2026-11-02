import { expect, test, type Page } from "@playwright/test";
import { gotoAndSettle, landingReady } from "../helpers";

/**
 * THE LEAD POSTERS IN EVERY ENGINE (`src/styles/band-lead.css`).
 *
 * Chromium's gates hold the posters' choreography step by step
 * (`e2e/landing/landing-acts.spec.ts`). Here each engine is held to what it
 * gets:
 *   - without scroll timelines (Firefox today) the poster stands AT REST: its
 *     stage is not held, nothing on it animates, the ramp is drawn and the
 *     poster stands on its bronze plateau;
 *   - with them (WebKit / Safari 26, Chromium) it RUNS: in the hold the stage
 *     is held at the screen's top and every row and the note stand seated in
 *     it, whole, on one screen.
 */

const STAGED = [".tl-process", ".tl-sectors", ".tl-faq-band"] as const;

/** Jumps to `y` (through Lenis where the rich profile runs it) and waits two frames. */
async function jumpTo(page: Page, y: number) {
  await expect.poll(() => page.evaluate((target) => {
    const top = Math.min(Math.max(0, target), document.documentElement.scrollHeight - window.innerHeight);
    if (Math.abs(window.scrollY - top) > 1) {
      const lenis = (window as Window & { __lenis?: { resize?: () => void; scrollTo: (to: number, options: { immediate: boolean; force: boolean }) => void } }).__lenis;
      lenis?.resize?.();
      lenis?.scrollTo(top, { immediate: true, force: true });
      if (Math.abs(window.scrollY - top) > 1) window.scrollTo({ top, behavior: "instant" });
    }
    return Math.abs(window.scrollY - top);
  }, y), { timeout: 5_000 }).toBeLessThanOrEqual(1);
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

test("the staged posters stand at rest without scroll timelines and hold seated with them", async ({ page }) => {
  await gotoAndSettle(page, "/");
  await landingReady(page);
  const timelines = await page.evaluate(() => CSS.supports("animation-timeline: view()"));

  for (const band of STAGED) {
    const lead = page.locator(`${band} > .tl-lead`);
    await expect(lead.locator(".tl-poster-stage")).toHaveCount(1);
    // Bands outside the rich profile render as they come near (`content-visibility`).
    await lead.scrollIntoViewIfNeeded();
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));

    if (!timelines) {
      const rest = await lead.evaluate((element) => {
        const stage = element.querySelector<HTMLElement>(".tl-poster-stage")!;
        const box = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        // The composition (12's head, 05's stair, 08's credits) and its small register.
        const parts = [element.querySelector(".tl-poster-head, .tl-poster-stair, .tl-poster-credits")!, ...element.querySelectorAll(".tl-poster-note, .tl-poster-kicker, .tl-poster-byline, .tl-poster-index-col")].map((part) => part.getBoundingClientRect());
        return {
          held: getComputedStyle(stage).position,
          running: element.getAnimations({ subtree: true }).filter((animation) => animation instanceof CSSAnimation).length,
          drawn: style.backgroundImage.includes("linear-gradient"),
          pad: parseFloat(style.paddingTop) / box.height,
          top: (Math.min(...parts.map((rect) => rect.top)) - box.top) / box.height,
          bottom: (Math.max(...parts.map((rect) => rect.bottom)) - box.top) / box.height,
        };
      });
      expect(rest.held, `${band}: nothing is held`).toBe("static");
      expect(rest.running, `${band}: nothing animates`).toBe(0);
      expect(rest.drawn, `${band}: the ramp is drawn`).toBe(true);
      expect(rest.top, `${band}: the poster starts on the plateau`).toBeGreaterThanOrEqual(rest.pad - 0.005);
      expect(rest.bottom, `${band}: the poster ends on the plateau`).toBeLessThanOrEqual(1 - rest.pad + 0.005);
      continue;
    }

    // RUNNING: into the hold (the seat is at 70% of the run).
    const y = await lead.evaluate((element) => element.getBoundingClientRect().top + window.scrollY + 0.86 * Math.max(0, element.getBoundingClientRect().height - window.innerHeight));
    await jumpTo(page, y);
    await expect.poll(() => lead.evaluate((element) => Math.abs(element.querySelector(".tl-poster-stage")!.getBoundingClientRect().top)), {
      message: `${band}: the stage is held at the screen's top`,
      timeout: 5_000,
    }).toBeLessThanOrEqual(1);
    const hold = await lead.evaluate((element) => {
      const moved = (node: Element) => { const transform = getComputedStyle(node).transform; return transform !== "none" && transform !== "matrix(1, 0, 0, 1, 0, 0)"; };
      const parts = [...element.querySelectorAll(".tl-poster-line, .tl-poster-note, .tl-poster-kicker, .tl-poster-byline, .tl-credits-label:not(:empty), .tl-poster-index-col")];
      const rects = parts.map((part) => part.getBoundingClientRect());
      return {
        moved: parts.filter(moved).length,
        faint: parts.filter((part) => parseFloat(getComputedStyle(part).opacity) < 1).length,
        top: Math.min(...rects.map((rect) => rect.top)),
        bottom: Math.max(...rects.map((rect) => rect.bottom)),
        vh: window.innerHeight,
      };
    });
    expect(hold.moved, `${band}: every row and the note stand seated`).toBe(0);
    expect(hold.faint, `${band}: fully in`).toBe(0);
    expect(hold.top, `${band}: the poster is on the screen`).toBeGreaterThanOrEqual(0);
    expect(hold.bottom, `${band}: the poster is whole on one screen`).toBeLessThanOrEqual(hold.vh + 1);
  }
});
