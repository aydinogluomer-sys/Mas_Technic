/* ══════════════════════════════════════════════════════════════════════════
   QA-OWNED NEGATIVE CONTROL — PHASE 07 CORRECTION #1, F4

   F4's original defect was a SILENT NO-OP: `installFontRetry()` registered
   `page.route("https://fonts.g*", …)`, Playwright's `*` does not cross a `/`,
   so the route matched nothing and the retry never ran — and nothing noticed,
   because a route that matches nothing behaves exactly like a route that was
   never needed.

   The correction's answer is to COUNT interceptions and fail at zero. A fix
   against a silent no-op is only closed if the new failure path is itself
   live. So this file does not assert that the guard passes — the visual suite
   already does that 64 times over. It asserts that the guard FAILS, on
   purpose, for the stated reason:

     1. armed            counter > 0 on a real load
     2. faces silenced   awaitRealFaces THROWS naming /fonts/
     3. faces blackholed awaitRealFaces THROWS naming the fallback stack

   Case 2 reproduces the F4 defect exactly. A `page.route()` registered AFTER
   `installFontRetry()` takes precedence (Playwright matches handlers
   last-registered-first), so the retry's handler never runs and its counter
   stays at 0 — precisely what a mis-globbed pattern does.

   Since 2026-10-29 the faces are the page's own (`public/fonts/`), so there
   is one pattern and one counter where there were two hosts; the three cases
   above are the two-host set with the stylesheet host folded away.

   If either red case ever goes green, the no-op has come back and the 64
   green captures stop being evidence of anything.
   ══════════════════════════════════════════════════════════════════════════ */
import { expect, test } from "@playwright/test";
import { gotoAndSettle } from "../helpers";
import { awaitRealFaces, installFontRetry } from "./fonts";

const ROUTE = "/hizmetler/cnc-frezeleme";
const FACES = "**/fonts/*.woff2";

test.describe("F4 — the font-retry guard is falsifiable", () => {
  test("armed: a real load intercepts the face files", async ({ page }) => {
    const counts = await installFontRetry(page);
    // `gotoAndSettle`, the same call the four golden specs make — not a bare
    // `goto`. The face files are fetched lazily once the text that needs them
    // is laid out, so a probe that asserts straight after `load` can see 0.
    await gotoAndSettle(page, ROUTE);
    await awaitRealFaces(page);
    expect(counts.faces, "the face files must be intercepted").toBeGreaterThan(0);
  });

  test("red: silencing /fonts/ fails with the /fonts/ reason", async ({ page }) => {
    const counts = await installFontRetry(page);
    // Registered second, so it wins: the retry handler never sees the faces.
    // This is what the broken `https://fonts.g*` glob did to both hosts.
    await page.route(FACES, (route) => route.continue());
    await gotoAndSettle(page, ROUTE);

    expect(counts.faces, "the simulation must actually silence the pattern").toBe(0);
    const err = await awaitRealFaces(page).then(
      () => null,
      (e: Error) => e.message,
    );
    expect(err, "awaitRealFaces must THROW when the faces were never intercepted").not.toBeNull();
    expect(err).toContain("intercepted 0 requests on /fonts/");
  });

  test("red: blackholing the faces fails with the fallback-stack reason", async ({ page }) => {
    // PART 2 in isolation. `installFontRetry()` is deliberately NOT called, so
    // `awaitRealFaces()` skips the counter block (`if (counts)`) and the
    // FontFaceSet proof is the only thing left standing. Without it, a capture
    // of the fallback stack would be compared — or banked — as if it were the
    // site's typefaces, and both `document.fonts.ready` and `.check()` say yes
    // to a fallback, which is why the proof enumerates the face set instead.
    await page.route(FACES, (route) => route.abort());
    await page.goto(ROUTE, { waitUntil: "domcontentloaded" });

    const err = await awaitRealFaces(page).then(
      () => null,
      (e: Error) => e.message,
    );
    expect(err, "awaitRealFaces must THROW when the real faces never loaded").not.toBeNull();
    expect(err).toContain("the web fonts never loaded");
  });
});
