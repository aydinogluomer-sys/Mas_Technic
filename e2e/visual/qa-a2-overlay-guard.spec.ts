/* ══════════════════════════════════════════════════════════════════════════
   QA-OWNED NEGATIVE CONTROL — advisory A2, third shape (2026-10-29)

   A2 found 25 baselines with a foreign fixed overlay (the chat launcher)
   painted into them, and `hideForeignOverlays()` was made to FAIL when it
   found nothing to hide, so that a drifted selector could not quietly let the
   overlay back in. This file showed that failure happening.

   The launcher no longer floats. It opens from the SSS hero and the contact
   studio as an in-flow action, under the same `data-chat-launcher` hook. So
   the guard's job inverted: it now REFUSES a fixed launcher on any route and
   still hides, and requires, the skip link. Each of those is shown here from
   both sides — green on the real page, red when the condition is forced.
   ══════════════════════════════════════════════════════════════════════════ */

import { expect, test } from "@playwright/test";
import { gotoAndSettle } from "../helpers";
import { hideForeignOverlays } from "./overlays";

test.describe("A2 — the foreign-overlay guard is falsifiable", () => {
  for (const route of ["/", "/hakkimizda", "/hizmetler/cnc-frezeleme"]) {
    test(`green: nothing floats on ${route}, and the guard resolves`, async ({ page }) => {
      await gotoAndSettle(page, route);
      const fixed = await page.locator("[data-chat-launcher]").evaluateAll((nodes) =>
        nodes.filter((node) => getComputedStyle(node).position === "fixed").length);
      expect(fixed, "no fixed chat launcher on the route").toBe(0);
      await expect(hideForeignOverlays(page)).resolves.toBe(0);
    });
  }

  test("green: the SSS entry is in the page's flow and opens the chat", async ({ page }) => {
    await gotoAndSettle(page, "/sss");
    const entry = page.locator("[data-chat-launcher]");
    await expect(entry).toHaveCount(1);
    expect(await entry.evaluate((node) => getComputedStyle(node).position)).not.toBe("fixed");
    await expect(hideForeignOverlays(page)).resolves.toBe(0);
    await entry.click();
    await expect(page.getByRole("dialog", { name: /sohbet asistanı/i })).toBeVisible();
  });

  test("red: a fixed launcher put back makes the guard throw", async ({ page }) => {
    await gotoAndSettle(page, "/hakkimizda");
    await page.evaluate(() => {
      const node = document.createElement("button");
      node.setAttribute("data-chat-launcher", "");
      node.style.cssText = "position:fixed;right:16px;bottom:16px;width:56px;height:56px";
      document.body.appendChild(node);
    });
    const err = await hideForeignOverlays(page).then(() => null, (e: Error) => e.message);
    expect(err, "hideForeignOverlays must THROW over a fixed launcher").not.toBeNull();
    expect(err).toContain("fixed-positioned [data-chat-launcher]");
  });

  test("red: the skip link missing makes the guard throw", async ({ page }) => {
    await gotoAndSettle(page, "/hakkimizda");
    await expect(page.locator(".shared-skip-link")).toHaveCount(1);
    await page.evaluate(() => document.querySelectorAll(".shared-skip-link").forEach((node) => node.remove()));
    const err = await hideForeignOverlays(page).then(() => null, (e: Error) => e.message);
    expect(err, "the skip link is on every route; its absence is a drifted selector").not.toBeNull();
    expect(err).toContain("no .shared-skip-link was found to hide");
  });
});
