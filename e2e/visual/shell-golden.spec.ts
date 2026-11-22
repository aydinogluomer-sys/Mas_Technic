import { expect, test } from "@playwright/test";
import { freezeVisualState, gotoAndSettle } from "../helpers";
import { awaitRealFaces, installFontRetry } from "./fonts";
import { hideForeignOverlays } from "./overlays";
import { closeGate, stripGateRules } from "../landing/ground-helpers";

/* ══════════════════════════════════════════════════════════════════════════
   SHELL GOLDEN SCREENSHOTS — one shell, proved by pictures

   `landing-golden.spec.ts` pins the whole landing page and
   `navigation-golden.spec.ts` pins the header and the open menu on `/`. Until
   Phase 04 there was nothing at all pinning what an INNER page looks like, and
   that is precisely where the three parallel shells lived
   (`reports/baseline/shell-inventory.md` §5).

   WHAT IS CAPTURED, AND WHAT IS DELIBERATELY NOT
   ----------------------------------------------
   The two shell surfaces every public page shares — the global bar and the
   footer — on one representative of each page family. Page BODIES are not
   captured: Phases 07 and 08 own them and will rewrite them, and a golden that
   fails on every content edit teaches people to run `--update-snapshots`
   without looking, which is exactly what `IMPLEMENTATION.md` §12 forbids.

   These captures do fail if a page reintroduces its own header, its own
   footer, its own type scale, its own rail or its own accent — the failure
   mode this phase exists to prevent.

   Deterministic by construction: `visual-*` projects declare
   `reducedMotion: "reduce"`, so the route curtain is not rendered at all and
   the footer has no entrance to race.
   ══════════════════════════════════════════════════════════════════════════ */

const SURFACES = [
  { slug: "home", path: "/" },
  { slug: "service", path: "/hizmetler/cnc-frezeleme" },
  { slug: "about", path: "/hakkimizda" },
  { slug: "journal", path: "/blog" },
  /* Round 2 (item 5): the quote studio is footerless by design; its header is
     still the shared chrome and is captured. */
  { slug: "rfq", path: "/teklif-al", footer: false },
  { slug: "notfound", path: "/__phase04-not-a-route__" },
] as { slug: string; path: string; footer?: false }[];

test.describe("shell golden screenshots", () => {
  for (const surface of SURFACES) {
    test(`${surface.slug} carries the same shell chrome`, async ({ page }) => {
      await installFontRetry(page);
      await page.emulateMedia({ reducedMotion: "reduce" });
      /* On '/' the fixed ground follows the scroll, and a capture taller than
         the screen enlarges the screen while it is taken, so the state turns
         under it. '/' is captured with the ground's gate closed, as the
         landing baseline is: each band its own reading tone and scheme
         (SANAT-YONU §2.4). The live ground is `ground-state.spec.ts`'s. */
      const home = surface.path === "/";
      if (home) await closeGate(page);
      await gotoAndSettle(page, surface.path);
      await expect(page.locator(".shell-root")).toBeVisible({ timeout: 20_000 });
      if (home) expect(await stripGateRules(page), "the ground's gate block").toBe(1);
      await freezeVisualState(page);
      await awaitRealFaces(page);
      /* A2: the launcher is a foreign fixed overlay and does not belong in a
         page-content baseline. `/` legitimately mounts none. */
      await hideForeignOverlays(page);

      const header = page.locator("[data-fullscreen-header]");
      await expect(header).toBeVisible();
      await expect(header).toHaveScreenshot(`shell-header-${surface.slug}.png`, {
        animations: "disabled",
        caret: "hide",
        maxDiffPixels: 200,
        timeout: 30_000,
      });

      const footer = page.locator("footer.tl-footer");
      if (surface.footer === false) {
        await expect(footer).toHaveCount(0);
        return;
      }
      /* Every footer opens with its lead (the closing statement in maxi type,
         two screens tall — `band-lead.css`), so the capture is taller than
         the viewport. The header was captured above; here it would only be
         stitched into the middle of the footer. */
      await page.addStyleTag({ content: "[data-fullscreen-header] { visibility: hidden !important; }" });
      await footer.scrollIntoViewIfNeeded();
      await expect(footer).toBeVisible();
      await expect(footer).toHaveScreenshot(`shell-footer-${surface.slug}.png`, {
        animations: "disabled",
        caret: "hide",
        maxDiffPixels: 200,
        timeout: 30_000,
      });
    });
  }
});

/* ══════════════════════════════════════════════════════════════════════════
   THE PAGES WITHOUT THE SHARED HEADER — art direction, Phase 6, U00

   `/giris` renders in `AuthLayout` with no shared header, and `/admin/login`
   is on the panel branch, which keeps its own chrome (`App.tsx`). Neither has
   `.shell-root`'s header or footer, so the captures above never saw them.
   The landing's art direction must leave both exactly as they are
   (uygulama-paketi §0.5 #4; the panels are out of scope, CLAUDE.md), so they
   are pinned, banked from the clean snapshot of 8e9c509.

   `/giris` is pinned as the whole viewport; `cursor-overlay-guard.spec.ts`
   measures that route (PAGE_SCOPED_GOLDENS). `/admin/login` is pinned as its
   login card, not the viewport: on the panel branch the custom cursor's two
   layers are opaque before the first `pointermove`, parked over the viewport
   origin, so a viewport capture there would bake a foreign fixed overlay into
   the baseline (the defect A2 removed). The card stands in the middle of the
   page, clear of the corner, and holds everything the page draws.

   The wall clock is fixed like the other captures that could print a time;
   reduced motion keeps every entrance at rest. `/giris` embeds the hCaptcha
   widget, a third-party frame whose content depends on the network (today it
   prints its own initialisation error), so its requests are refused and the
   capture holds the page alone.
   ══════════════════════════════════════════════════════════════════════════ */

const BARE_PAGES = [
  { slug: "giris", path: "/giris", ready: "form.shell-auth-form", frame: null },
  { slug: "admin-login", path: "/admin/login", ready: "form", frame: "div:has(> form)" },
] as const;

test.describe("pages without the shared header, golden screenshots", () => {
  for (const bare of BARE_PAGES) {
    test(`${bare.slug} keeps its own page`, async ({ page }) => {
      await installFontRetry(page);
      await page.route(/hcaptcha\.com/, (route) => route.abort());
      await page.clock.setFixedTime(new Date("2026-10-19T09:00:00+03:00"));
      await page.emulateMedia({ reducedMotion: "reduce" });
      await gotoAndSettle(page, bare.path);
      await expect(page.locator(bare.ready).first()).toBeVisible({ timeout: 20_000 });
      await expect(page.locator("[data-fullscreen-header]")).toHaveCount(0);
      await freezeVisualState(page);
      await awaitRealFaces(page);
      await hideForeignOverlays(page);

      const options = { animations: "disabled", caret: "hide", maxDiffPixels: 200, timeout: 30_000 } as const;
      if (bare.frame) {
        const frame = page.locator(bare.frame);
        await expect(frame).toHaveCount(1);
        await expect(frame).toHaveScreenshot(`shell-page-${bare.slug}.png`, options);
      } else {
        await expect(page).toHaveScreenshot(`shell-page-${bare.slug}.png`, options);
      }
    });
  }
});
