import { expect, test, type Page } from "@playwright/test";
import { gotoAndSettle, landingReady } from "../helpers";

/* The whole page by the real Tab key. Every stop must be on screen, clear of the
   fixed header, and carry a ring that shows on any ground: two rings of opposite
   tones. At a contrast of at least 9:1 between them, one of the two reaches 3:1
   against any colour there is. */

type Stop = {
  name: string;
  outline: string;
  inset: boolean;
  width: number;
  colors: [number, number, number][];
  top: number;
  bottom: number;
  left: number;
  right: number;
  header: number;
  vw: number;
  vh: number;
};

const readStop = (page: Page) => page.evaluate((): Stop | null => {
  const node = document.activeElement as HTMLElement | null;
  if (!node || node === document.body) return null;
  const box = node.getBoundingClientRect();
  const style = getComputedStyle(node);
  const parse = (color: string) => (color.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number) as [number, number, number];
  /* An inset ring stands on the element's own fill, or on the band's ground where
     it has none, so it is judged against that. */
  const inset = parseFloat(style.outlineOffset) < 0;
  const groundUnder = () => {
    const probe = document.createElement("i");
    probe.style.background = "var(--ground)";
    (node.closest("[data-tone]") ?? document.body).appendChild(probe);
    const colour = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return colour;
  };
  const shadow = inset
    ? (style.backgroundColor === "rgba(0, 0, 0, 0)" ? groundUnder() : style.backgroundColor)
    : style.boxShadow.match(/rgba?\([^)]+\)(?= 0px 0px 0px 4px)/)?.[0];
  return {
    name: `${node.tagName.toLowerCase()} "${(node.getAttribute("aria-label") ?? node.textContent ?? "").trim().slice(0, 36)}"`,
    outline: style.outlineStyle,
    inset,
    width: parseFloat(style.outlineWidth),
    colors: [parse(style.outlineColor), ...(shadow ? [parse(shadow)] : [])],
    top: box.top,
    bottom: box.bottom,
    left: box.left,
    right: box.right,
    header: node.closest("[data-fullscreen-header]") || node.matches("[href='#main-content']") ? 0 : document.querySelector("[data-fullscreen-header]")?.getBoundingClientRect().bottom ?? 0,
    vw: window.innerWidth,
    vh: window.innerHeight,
  };
});

const luminance = ([r, g, b]: [number, number, number]) => {
  const f = (v: number) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const contrast = (a: [number, number, number], b: [number, number, number]) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

test.describe("the landing by keyboard", () => {
  test("every tab stop is on screen with a ring that shows on any ground", async ({ page }) => {
    test.setTimeout(180_000);
    await gotoAndSettle(page, "/");
    await landingReady(page);
    await page.waitForTimeout(1000);

    const problems: string[] = [];
    let stops = 0;
    for (let i = 0; i < 160; i += 1) {
      await page.keyboard.press("Tab");
      /* Focus scrolls the page, and on a wide screen Lenis follows. */
      await page.waitForTimeout(60);
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      const stop = await readStop(page);
      if (!stop) { if (stops > 3) break; continue; }
      stops += 1;
      if (stop.outline === "none" || stop.width < 2) problems.push(`${stop.name}: no ring (${stop.outline} ${stop.width})`);
      if (stop.colors.length > 1 && contrast(stop.colors[0], stop.colors[1]) < (stop.inset ? 3 : 9)) problems.push(`${stop.name}: rings too close`);
      const onScreen = stop.bottom > stop.header && stop.top < stop.vh && stop.right > 0 && stop.left < stop.vw;
      if (!onScreen) problems.push(`${stop.name}: off screen (${Math.round(stop.top)}..${Math.round(stop.bottom)}, header ${stop.header})`);
    }
    expect(stops, "the walk must really visit the page").toBeGreaterThan(20);
    expect(problems).toEqual([]);
  });
});

test("the footer renders one structure, so each group's heading exists once", async ({ page }) => {
  await gotoAndSettle(page, "/");
  await landingReady(page);
  const headings = await page.locator("footer :is(h2, h3)").evaluateAll((nodes) => nodes.map((node) => node.textContent?.trim() ?? ""));
  expect(headings.filter((text) => text === "HİZMETLER" || text === "Hizmetler").length).toBe(1);
  const phone = (page.viewportSize()?.width ?? 0) <= 767;
  await expect(page.locator(".shell-footer-disclosures")).toHaveCount(phone ? 1 : 0);
  await expect(page.locator("footer nav[aria-label]")).toHaveCount(phone ? 0 : 1);
});
