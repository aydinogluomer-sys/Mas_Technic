import { expect, test } from "@playwright/test";
import { freezeVisualState, gotoAndSettle, landingReady } from "../helpers";
import { awaitRealFaces, installFontRetry } from "./fonts";
import { hideForeignOverlays } from "./overlays";
import { closeGate, stripGateRules } from "../landing/ground-helpers";

/**
 * GLOBAL NAVIGATION — golden screenshots, closed and open.
 *
 * The landing golden (`landing-golden.spec.ts`) captures the closed bar only as
 * a 72px strip at the top of a 4000px page, where a 200-pixel budget cannot see
 * it. The menu is not in that capture at all, because it only exists while
 * open. These two captures are what make the navigation's appearance a
 * regression contract rather than a promise.
 *
 * Deterministic by construction: `visual-*` projects declare
 * `reducedMotion: "reduce"`, and under reduced motion the menu mounts in its
 * final state (`initial="visible"`), so there is no entrance to race.
 */
test.describe("global navigation golden screenshots", () => {
  test.beforeEach(async ({ page }) => {
    await installFontRetry(page);
    /* The open menu carries the sheet note (`NavSheetNote`): the workshop's
       local time, ticking by the minute. A capture at the live time banks the
       minute it was taken (00:54 against 23:31 was the only change between
       two banks of `navigation-open` at 1280 and 1440), so the clock is
       fixed, as the contact studio's golden fixes its own. */
    await page.clock.setFixedTime(new Date("2026-10-19T09:00:00+03:00"));
    await page.emulateMedia({ reducedMotion: "reduce" });
    /* The header stands over the fixed ground, whose first ramp may already
       have begun at the top of a phone's page; '/' is captured with the
       ground's gate closed, as the landing baseline is (SANAT-YONU §2.4). */
    await closeGate(page);
    await gotoAndSettle(page, "/");
    await landingReady(page);
    expect(await stripGateRules(page), "the ground's gate block").toBe(1);
    await freezeVisualState(page);
    await awaitRealFaces(page);
    /* A2: see landing-golden — `/` mounts no launcher today. */
    await hideForeignOverlays(page);
  });

  test("matches the closed header baseline", async ({ page }) => {
    const header = page.locator("[data-fullscreen-header]");
    await expect(header).toBeVisible();
    // The bar is fixed, so an element screenshot is the whole contract: brand
    // plate, context readout, trigger and RFQ button on their master columns.
    await expect(header).toHaveScreenshot("navigation-closed.png", {
      animations: "disabled",
      caret: "hide",
      maxDiffPixels: 200,
      timeout: 30_000,
    });
  });

  test("matches the open menu baseline", async ({ page }) => {
    await page.locator("[data-menu-trigger]").click();
    const menu = page.locator("[data-fullscreen-menu]");
    await expect(menu).toBeVisible();
    // Below 768 (and on short viewports) the accordion opens closed by design,
    // so the capture would otherwise never contain a detail list on mobile.
    // Open the first category explicitly and assert the same expanded state at
    // every width — the golden then compares like with like.
    const firstCategory = menu.locator("[data-nav-category]").first();
    if (await firstCategory.getAttribute("aria-expanded") === "false") await firstCategory.click();
    await expect(firstCategory).toHaveAttribute("aria-expanded", "true");
    await expect(menu.locator("[data-nav-detail-list] a[href]").first()).toBeVisible();
    await expect(menu).toHaveScreenshot("navigation-open.png", {
      animations: "disabled",
      caret: "hide",
      maxDiffPixels: 200,
      timeout: 30_000,
    });
  });
});

/**
 * THE OPEN MENU ON AN INNER PAGE — art direction, Phase 6, U00.
 *
 * The landing's art direction (`docs/landing-redesign/24-sanat-yonu`) changes
 * the menu on `/` only, until the owner widens it (SANAT-YONU §6.3 #2, K-027).
 * The captures above are both on `/`, so nothing pinned the menu everywhere
 * else: a change meant for `/` that leaked into the shared menu would have
 * passed every gate. This capture is that contract — banked from the clean
 * snapshot of 8e9c509 before the first art-direction commit, and expected to
 * stay byte-for-byte through all of them.
 *
 * Same determinism as above: reduced motion mounts the menu at rest, and the
 * workshop clock in the sheet note is fixed.
 */
test.describe("global navigation golden screenshot on an inner page", () => {
  test("matches the open menu baseline on /hakkimizda", async ({ page }) => {
    await installFontRetry(page);
    await page.clock.setFixedTime(new Date("2026-10-19T09:00:00+03:00"));
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoAndSettle(page, "/hakkimizda");
    await expect(page.locator(".shell-root")).toBeVisible({ timeout: 20_000 });
    await freezeVisualState(page);
    await awaitRealFaces(page);
    await hideForeignOverlays(page);

    await page.locator("[data-menu-trigger]").click();
    const menu = page.locator("[data-fullscreen-menu]");
    await expect(menu).toBeVisible();
    /* On an inner page the menu opens on the page's own family — Kurumsal,
       whose seven pages are direct links with no categories to expand — so
       the capture is the menu exactly as a reader on /hakkimizda opens it. */
    await expect(menu.locator('a[href="/hakkimizda"]')).toBeVisible();
    await expect(menu).toHaveScreenshot("navigation-open-inner.png", {
      animations: "disabled",
      caret: "hide",
      maxDiffPixels: 200,
      timeout: 30_000,
    });
  });
});
