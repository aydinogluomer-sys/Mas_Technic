import { expect, test, type Page } from "@playwright/test";
import { gotoAndSettle } from "../helpers";
import { awaitRealFaces, installFontRetry } from "./fonts";
import { hideForeignOverlays } from "./overlays";

/* ══════════════════════════════════════════════════════════════════════════
   INNER-PAGE GOLDEN SCREENSHOTS — Phase 07

   WHAT WAS AND WAS NOT PINNED BEFORE
   ----------------------------------
   `landing-golden.spec.ts` pins the whole landing. `navigation-golden.spec.ts`
   pins the header and the open menu. `shell-golden.spec.ts` pins the header
   and the footer on one representative of each page family — and says, in its
   own header, that page BODIES are deliberately not captured because "Phases
   07 and 08 own them and will rewrite them".

   Phase 07 has now rewritten them, and its acceptance criteria are visual in
   two specific ways that a DOM assertion cannot reach:

     · "Core pages visually and structurally belong to the landing family."
     · "Each service/sector page has a meaningful next-step/RFQ path."
     · "Desktop/tablet/mobile golden snapshots exist for representative routes."

   So this file captures exactly two elements per route: the page's opening
   band, which is where family membership is decided (rail index, mono eyebrow,
   editorial title, hairline rule, the measured metadata run, the 12/6/4 master
   columns), and the closing RFQ band on the routes whose criterion names it.

   WHY ELEMENTS AND NOT FULL PAGES
   -------------------------------
   Two reasons, both measured rather than aesthetic.

   1. `/malzemeler` mounted `MaterialMorphScroll`, a 300vh scroll-driven canvas
      backed by an 80-frame image sequence. A full-page capture there meant
      driving the whole sequence and waiting on 80 network images, which is the
      exact class of nondeterminism `helpers.freezeVisualState` was written to
      contain — and containing it cost a full-document scroll pass per
      capture, per viewport. (2026-10-26: the scene was replaced by the
      material map; the element-level contract stays, for reason 2.)

   2. A golden that fails on every copy edit teaches people to run
      `--update-snapshots` without looking, which `IMPLEMENTATION.md` §12
      forbids by name. These two bands change when the SYSTEM changes.

   The captured elements contain no `<img>` at all, so the freeze below does
   not need `freezeVisualState`'s lazy-image sweep: pausing animation, stopping
   video, and waiting for fonts plus two paint frames is the whole
   determinism requirement for text and rules.

   TABLET
   ------
   The visual matrix was `[375, 1280, 1440]`. There was no tablet width in it,
   so "desktop/tablet/mobile golden snapshots exist" could not be satisfied at
   all. `playwright.config.ts` now carries 768 as well, at 768×1024 with touch
   emulation — the same shape the `tablet-768` regression project uses, so the
   two lanes describe the same device rather than two different ones.
   ══════════════════════════════════════════════════════════════════════════ */

const ROUTES = [
  { slug: "about", path: "/hakkimizda" },
  /* Round 2 (item 18): the contact page is a booking studio; its opening is
     `.contact-studio`, not the shared `.shell-hero` band.
     Its booking strip prints the next seven workdays from `new Date()`
     (`Iletisim.tsx` `upcomingWorkdays`), so a baseline banked on one day was
     wrong on the next. The capture pins the page's wall clock to a fixed
     Monday; only `Date` is fixed, timers and frames keep running. */
  { slug: "contact", path: "/iletisim", hero: ".contact-studio", clock: "2026-10-19T09:00:00+03:00", tall: true },
  { slug: "materials", path: "/malzemeler" },
  { slug: "material-family", path: "/malzemeler/aluminyum" },
  { slug: "service-category", path: "/hizmetler/kategori/talasli-imalat" },
  { slug: "service-detail", path: "/hizmetler/cnc-frezeleme" },
  { slug: "sector-detail", path: "/endustriyel/havacilik-uzay" },
] as { slug: string; path: string; hero?: string; clock?: string; tall?: boolean }[];

/** The routes whose acceptance criterion is about the next step itself. */
const NEXT_STEP = new Set(["service-category", "service-detail", "sector-detail"]);

async function freezeForCapture(page: Page) {
  await page.addStyleTag({
    content: `
      *, *::before, *::after {
        animation-play-state: paused !important;
        transition-duration: 0s !important;
        scroll-behavior: auto !important;
        caret-color: transparent !important;
      }
    `,
  });
  await page.evaluate(() => {
    document.querySelectorAll("video").forEach((video) => { video.pause(); video.currentTime = 0; });
  });
  /* Not `document.fonts.ready` alone — see `./fonts.ts` for the measured race
     it does not cover. */
  await awaitRealFaces(page);
  /* A2: every route in this spec mounts the chat launcher, so `require`
     stays on — a count of zero here means the selector drifted. */
  await hideForeignOverlays(page);
}

test.describe("inner-page golden screenshots", () => {
  for (const route of ROUTES) {
    test(`${route.slug} opens and closes in the landing's language`, async ({ page }) => {
      await installFontRetry(page);
      if (route.clock) await page.clock.setFixedTime(new Date(route.clock));
      await page.emulateMedia({ reducedMotion: "reduce" });
      await gotoAndSettle(page, route.path);
      await expect(page.locator(".shell-root")).toBeVisible({ timeout: 20_000 });
      await freezeForCapture(page);

      /* The opening band. It is also the assertion that closes blocker I4 at
         the picture level: on the two detail routes this element carries the
         `<h1>`, and at 375 the previous hero clipped that `<h1>` away
         entirely. A golden of an empty band would be visible at a glance. */
      /* A capture taller than the viewport (the contact studio is ~1950px at
         375) is taken at a scroll offset that varies by a few pixels between
         runs, and the FIXED header bar lands inside it at that varying offset
         (measured: 64px vs 80px from the crop's top, alternating). The bar is
         pinned by `shell-golden.spec.ts`; here it is hidden so the band alone
         is compared. */
      if (route.tall) {
        await page.addStyleTag({ content: "[data-fullscreen-header] { visibility: hidden !important; }" });
      }
      const hero = page.locator(route.hero ?? ".shell-hero");
      await expect(hero).toHaveCount(1);
      await expect(hero).toBeVisible();
      await expect(hero).toHaveScreenshot(`inner-hero-${route.slug}.png`, {
        animations: "disabled",
        caret: "hide",
        maxDiffPixels: 120,
        timeout: 30_000,
      });

      if (!NEXT_STEP.has(route.slug)) return;

      const next = page.locator(".shell-next");
      await expect(next).toHaveCount(1);
      /* The detail and category templates skip off-screen bands
         (`shell.css`), so the bands above this one take their real height
         only as the scroll reaches them, and the band settled at an offset
         that varied between runs: by a pixel row, and far enough at 1440 and
         768 for the fixed bar and the scroll-top control to land in the crop.
         This golden compares the band's look, not first-render skipping
         (`inner-pages-moments.spec.ts` pins that), so the page is laid out
         whole first and the fixed controls, pinned by `shell-golden.spec.ts`,
         are hidden. */
      await page.addStyleTag({
        content: ".tl-band { content-visibility: visible !important; }"
          + " [data-fullscreen-header], .floating-scroll-top { visibility: hidden !important; }",
      });
      await next.scrollIntoViewIfNeeded();
      await expect(next).toBeVisible();
      await expect(next).toHaveScreenshot(`inner-next-${route.slug}.png`, {
        animations: "disabled",
        caret: "hide",
        maxDiffPixels: 120,
        timeout: 30_000,
      });
    });
  }
});
