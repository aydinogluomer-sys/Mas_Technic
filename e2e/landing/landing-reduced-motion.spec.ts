import { expect, test } from "@playwright/test";
import { gotoAndSettle, landingReady, measureHorizontalOverflow, waitForHeroShellTeardown } from "../helpers";

/**
 * `prefers-reduced-motion: reduce` altında landing eksiksiz ve statik olmalı.
 * Giriş sekansı bu modda hiç kurulmaz — dolayısıyla `#hero-shell` React
 * render'dan önce kaldırılır (`src/lib/hero-shell.ts`).
 */
test.describe("production landing under reduced motion", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
  });

  test("renders a complete, static landing and removes the intro shell at once", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);
    await waitForHeroShellTeardown(page);

    await expect(page.getByTestId("technical-landing-root")).toHaveAttribute("data-motion", "reduced");
    await expect(page.getByTestId("technical-hero-title")).toBeVisible();
    // R1 (5 Oct): 14 sheets — the reference marquee and manifesto bands are back.
    await expect(page.locator(".tl-band-index span")).toHaveCount(14);
    await expect(page.getByRole("contentinfo")).toBeVisible();

    /* The fixed ground's three ramps are the one allowed exception: a ground
       colour tied to the scroll is not motion, so both modes read the same
       ground (SANAT-YONU §2.4, U04). Nothing else may run. */
    const running = await page.locator(".tl-root *").evaluateAll((elements) =>
      elements
        .filter((element) => getComputedStyle(element).animationName !== "none")
        .map((element) => `${element.getAttribute("class") || element.tagName.toLowerCase()}[${element.getAttribute("data-l") ?? ""}] ${getComputedStyle(element).animationName}`));
    const ramps = running.filter((entry) => /^i\[r[123]\] tg-in$/.test(entry));
    expect(running.filter((entry) => !ramps.includes(entry)), "no CSS animation may run under reduced motion but the ground's ramps").toEqual([]);
    const gated = await page.evaluate(() => CSS.supports("(animation-timeline: view()) and (timeline-scope: --a)"));
    expect(ramps.length, "the ramps run wherever the gate does").toBe(gated ? 3 : 0);
    /* Nor is a step eased: the reduced-motion rule in `src/index.css` gives
       every element a 0.01 ms transition, which would hold a step's opacity a
       frame behind the ink (`landing-tones.css` counters it). */
    const eased = await page.locator(".tl-ground, .tl-ground > *").evaluateAll((nodes) =>
      nodes.filter((node) => getComputedStyle(node).transitionDuration.split(",").some((value) => parseFloat(value) > 0)).length);
    expect(eased, "no transition on the ground's layers").toBe(0);

    expect(await measureHorizontalOverflow(page)).toBeLessThanOrEqual(1);
  });

  test("keeps every band measurable — nothing collapses to zero height", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);

    const collapsed = await page.locator(".tl-band").evaluateAll((bands) =>
      bands
        .filter((band) => band.getBoundingClientRect().height <= 0)
        .map((band) => band.className));
    expect(collapsed).toEqual([]);
  });
});
