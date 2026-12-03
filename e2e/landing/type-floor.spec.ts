import { expect, test } from "@playwright/test";
import { gotoAndSettle, landingReady } from "../helpers";

/* Nothing a reader can reach is under 11 px, and every link and button is at
   least 24 px in both directions (WCAG 2.5.8). Ornament that is aria-hidden may
   stay smaller, as long as it stays rare. */
test.describe("the landing's type floor", () => {
  test("no reachable text under 11 px, no target under 24 px", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);
    /* Skipped bands report nothing. */
    await page.addStyleTag({ content: ".tl-band,.tl-footer{content-visibility:visible!important}" });

    const found = await page.evaluate(() => {
      const text = "p,span,li,a,small,label,dt,dd,figcaption,time,th,td,h1,h2,h3,h4,button";
      const small = [...document.querySelectorAll<HTMLElement>(text)]
        .filter((node) => node.offsetParent && node.textContent!.trim().length > 3 && parseFloat(getComputedStyle(node).fontSize) < 11);
      const tiny = [...document.querySelectorAll<HTMLElement>("a,button")].filter((node) => {
        const box = node.getBoundingClientRect();
        return node.offsetParent && box.width > 0 && (box.width < 24 || box.height < 24);
      });
      const name = (node: HTMLElement) => `${node.tagName.toLowerCase()} "${node.textContent!.trim().slice(0, 28)}"`;
      return {
        reachable: small.filter((node) => !node.closest('[aria-hidden="true"]')).map(name),
        ornament: small.filter((node) => node.closest('[aria-hidden="true"]')).map(name),
        tiny: tiny.map(name),
      };
    });
    expect(found.reachable).toEqual([]);
    expect(found.ornament.length, found.ornament.join(", ")).toBeLessThanOrEqual(5);
    expect(found.tiny).toEqual([]);
  });
});
