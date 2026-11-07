import { expect, test, type Page } from "@playwright/test";
import { gotoAndSettle, landingReady } from "../helpers";

/* Every band's label rises through the A-A line on its way to its sticky seat.
   The datum box stands on that line, so a label used to pass under it, cut in
   half: "A 01449 mm" over "05 PROCESS". The test goes to where a label really
   meets the line, three positions per band, not to evenly spaced offsets that
   would almost never catch one. */

type RailWindow = Window & { __lenis?: { resize?: () => void; scrollTo: (y: number, o: object) => void } };

const jumpTo = (page: Page, y: number) => page.evaluate(async (top) => {
  const lenis = (window as RailWindow).__lenis!;
  lenis.resize?.();
  lenis.scrollTo(top, { immediate: true, force: true });
  /* Two frames for the page, one for the observer's report. */
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done))));
}, y);

/** The labels that can be seen and overlap the datum's plate (a little over the plate's own 40 px). */
const collisions = (page: Page) => page.evaluate(() => {
  const line = document.querySelector(".tl-aa")!.getBoundingClientRect().top;
  const plate = { top: line - 20, bottom: line + 20 };
  return [...document.querySelectorAll<HTMLElement>(".tl-band > .tl-band-index > :is(span, small)")]
    .filter((label) => {
      const box = label.getBoundingClientRect();
      return box.height > 0 && box.bottom > plate.top && box.top < plate.bottom && Number(getComputedStyle(label).opacity) > 0.01;
    })
    .map((label) => label.textContent);
});

test.describe("the rail's labels and the datum", () => {
  test("no label can be seen under the datum box, wherever the page stands", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "critical-1280", "the instrument is the rich profile's");
    await gotoAndSettle(page, "/");
    await landingReady(page);
    await page.waitForFunction(() => !!(window as RailWindow).__lenis && !!document.querySelector(".tl-aa"));

    const positions = await page.evaluate(() => {
      const line = document.querySelector(".tl-aa")!.getBoundingClientRect().top;
      const bands = [...document.querySelectorAll<HTMLElement>(".tl-band > .tl-band-index")];
      return bands.flatMap((index) => {
        const pad = parseFloat(getComputedStyle(index).paddingTop);
        const label = index.getBoundingClientRect().top + window.scrollY + pad;
        return [-14, 0, 14].map((k) => Math.max(0, Math.round(label - line + k)));
      });
    });
    expect(positions.length).toBeGreaterThanOrEqual(36);

    let met = 0;
    for (const y of positions) {
      await jumpTo(page, y);
      const near = await page.evaluate(() => {
        const line = document.querySelector(".tl-aa")!.getBoundingClientRect().top;
        return [...document.querySelectorAll(".tl-band > .tl-band-index > span")].some((label) => {
          const box = label.getBoundingClientRect();
          return box.bottom > line - 20 && box.top < line + 20;
        });
      });
      if (near) met += 1;
      await expect.poll(() => collisions(page), { message: `at y=${y}`, timeout: 2_000, intervals: [50, 100, 200] }).toEqual([]);
    }
    /* A walk that never met a label would prove nothing. */
    expect(met, "the walk must really put labels on the line").toBeGreaterThanOrEqual(20);

    /* And past the line it is back. */
    await jumpTo(page, positions[positions.length - 1] + 400);
    await expect.poll(() => page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>(".tl-band > .tl-band-index > span")]
        .filter((label) => {
          const box = label.getBoundingClientRect();
          return box.top >= 0 && box.bottom <= window.innerHeight && Number(getComputedStyle(label).opacity) === 1;
        }).length), { timeout: 2_000 }).toBeGreaterThan(0);
  });
});
