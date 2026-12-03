import { expect, test } from "@playwright/test";
import { gotoAndSettle, landingReady, settleRendering } from "../helpers";

/* ══════════════════════════════════════════════════════════════════════════
   MOTION GRAMMAR — the four claims of Phase 05b that a screenshot cannot make

   `landing-reduced-motion.spec.ts` already pins the reduced-motion path, and
   the golden captures pin the resting picture. Neither can see any of this,
   because all four claims are about what happens BETWEEN two resting states,
   and three of them are about motion being ABSENT where it should be.

     1. Nothing re-hides on scroll-back.        (defect I4)
     2. Mobile arms fewer elements than desktop, rather than the same
        choreography played slower.
     3. Nothing animates while it is off screen.
     4. Content types do not share one generic reveal.

   Claim 1 is the one that would be a live content defect if it broke, so it
   is asserted the strict way: the heading must be opaque at EVERY scroll
   offset where it is on screen, not merely at the start and the end.
   ══════════════════════════════════════════════════════════════════════════ */

/** Effective opacity, multiplied down the ancestor chain — a transparent
    section makes its opaque paragraph invisible just the same. */
const EFFECTIVE_OPACITY = (selector: string) => {
  const el = document.querySelector(selector);
  if (!el) return -1;
  let node: Element | null = el;
  let opacity = 1;
  while (node && node !== document.documentElement) {
    const style = getComputedStyle(node);
    if (style.visibility === "hidden" || style.display === "none") return -1;
    opacity *= Number.parseFloat(style.opacity);
    node = node.parentElement;
  }
  return opacity;
};

test.describe("motion grammar", () => {
  test("I4 — scroll position never takes opacity away from the service-detail heading", async ({ page }) => {
    /* WHAT THIS ASSERTS, AND WHAT IT DELIBERATELY DOES NOT
       ----------------------------------------------------
       The motion defect was a scroll-linked `useTransform(progress, [0, 0.6],
       [1, 0])` on the block holding the breadcrumb, the eyebrow and the h1.
       Scroll position runs both ways, so the page title dissolved under the
       reader and came back when they scrolled up. That binding is gone, and
       what pins it gone is the shape of the curve: opacity must be MONOTONIC
       NON-DECREASING as you scroll away. A reveal may finish; nothing may
       un-finish.

       It does NOT assert that the heading is visible, because at 375 it is
       not, and that is a LAYOUT defect this phase must not paper over.
       Measured at 375: the hero is 320px (viewport y 96..416) but the
       `absolute bottom-0` block inside it is 424px tall, so it spans y
       -8..416 and its top 104px — the eyebrow and the whole h1, at y 32..92 —
       are clipped away by the hero's `overflow: hidden`. Being clipped, the
       block never intersects, so its `whileInView` never fires either and it
       also sits at `opacity: 0`. At 1280 the same block is 229px inside a
       440px hero and everything works.

       Verified pre-existing: the identical measurement on base commit a2b4c20
       reports the same two hidden elements. Asserting visibility here would
       either fail on a defect this packet may not touch, or tempt someone to
       force `opacity: 1` on text that is still clipped — a number that looks
       fixed over a title the reader still cannot see. Phase 07 owns this
       page's body; the layout is its to correct, and when it is, this test
       keeps the motion half honest. */
    await gotoAndSettle(page, "/hizmetler/cnc-frezeleme");
    const heading = page.locator("h1").first();

    const readings: Array<{ y: number; opacity: number }> = [];
    for (let y = 0; y <= 400; y += 20) {
      await page.evaluate((top) => window.scrollTo(0, top), y);
      await page.waitForTimeout(90);
      readings.push({
        y,
        opacity: await heading.evaluate((el) => {
          let node: Element | null = el;
          let opacity = 1;
          while (node && node !== document.documentElement) {
            opacity *= Number.parseFloat(getComputedStyle(node).opacity);
            node = node.parentElement;
          }
          return opacity;
        }),
      });
    }

    expect(readings.length).toBeGreaterThan(10);
    const regressions = readings.filter((r, i) => i > 0 && r.opacity < readings[i - 1].opacity - 0.01);
    expect(
      regressions,
      `scrolling must never reduce the heading's opacity — readings: ${JSON.stringify(readings)}`,
    ).toEqual([]);

    // And scrolling far past it and back leaves it no worse than it was.
    const before = readings[readings.length - 1].opacity;
    await page.evaluate(() => window.scrollTo(0, 2400));
    await page.waitForTimeout(250);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(400);
    const after = await page.evaluate(EFFECTIVE_OPACITY, "h1");
    expect(after, "the heading must not be dimmer after a round trip").toBeGreaterThanOrEqual(before - 0.01);
  });

  test("no landing band un-arrives once it has arrived", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(800);
    const arrived = await page.locator(".tl-band.tl-inview").count();

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(800);
    const stillArrived = await page.locator(".tl-band.tl-inview").count();

    /* `.tl-inview` is deliberately one-way. If it were two-way, scrolling back
       up would re-hide bands the reader had already read — I4's defect, spread
       across the whole landing. */
    expect(stillArrived, "an entrance must not re-arm on scroll-back").toBe(arrived);
    expect(arrived).toBeGreaterThan(0);
  });

  test("nothing animates while it is off screen", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(700);
    /* The capability marquee (back in R1) is the landing's one `linear
       infinite` animation, and it pauses off screen (`.tl-onscreen`). At the
       bottom of the page nothing may run an endless animation. */
    const endless = await page.evaluate(() =>
      document.getAnimations()
        .filter((animation) => animation.playState === "running")
        .filter((animation) => animation.effect?.getComputedTiming().iterations === Infinity)
        .map((animation) => (animation.effect as KeyframeEffect | null)?.target?.className ?? "?"));
    expect(endless, "no endless animation may run on the landing").toEqual([]);
  });

  test("when the hero's stage lets go, the section stands where the part stood", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "critical-1280", "the hold is the rich profile's");
    await gotoAndSettle(page, "/");
    await landingReady(page);
    await page.waitForFunction(() => (window as unknown as { __lenis?: unknown }).__lenis
      && getComputedStyle(document.querySelector(".tl-cut-rest")!).display !== "none");
    await page.evaluate(() => {
      const hero = document.querySelector(".tl-hero")!.getBoundingClientRect();
      const lenis = (window as unknown as { __lenis: { resize?: () => void; scrollTo: (y: number, o: object) => void } }).__lenis;
      lenis.resize?.();
      lenis.scrollTo(hero.bottom + window.scrollY - window.innerHeight + 150, { immediate: true, force: true });
    });
    const rest = page.locator(".tl-cut-rest");
    await expect.poll(() => rest.evaluate((node) => Number(getComputedStyle(node).opacity)), { timeout: 10_000 }).toBe(1);

    const floor = await page.evaluate(() => {
      const box = document.querySelector(".tl-part-holder")!.getBoundingClientRect();
      const drawing = document.querySelector(".tl-cut-rest svg")!.getBoundingClientRect();
      const cells = [...document.querySelectorAll<HTMLElement>(".tl-hero-titleblock p")].map((cell) => {
        const own = cell.getBoundingClientRect();
        return Math.max(
          cell.firstElementChild!.getBoundingClientRect().top - own.top,
          own.bottom - cell.lastElementChild!.getBoundingClientRect().bottom,
        );
      });
      return { aboveDrawing: drawing.top - box.top, belowDrawing: box.bottom - drawing.bottom, cells };
    });
    /* The package's bar: no floor taller than 200 px anywhere in the band. */
    expect(floor.aboveDrawing).toBeLessThan(200);
    expect(floor.belowDrawing).toBeLessThan(200);
    /* Five cells: the scale cell ("ÖLÇEK 1:2") left the title block in the art
       direction's U03; the drawing is not to scale (SANAT-YONU §6.2 #3). */
    expect(floor.cells.length).toBe(5);
    for (const gap of floor.cells) expect(gap).toBeLessThan(200);
  });

  test("08's index starts level with its plate, and the plate has no floor", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "critical-1280", "the index under the probe is the rich profile's");
    await gotoAndSettle(page, "/");
    await landingReady(page);
    await page.waitForFunction(() => (window as unknown as { __lenis?: unknown }).__lenis
      && !!document.querySelector(".tl-sx-plate"));
    await page.evaluate(() => {
      const top = document.querySelector(".tl-sx")!.getBoundingClientRect().top + window.scrollY;
      const lenis = (window as unknown as { __lenis: { resize?: () => void; scrollTo: (y: number, o: object) => void } }).__lenis;
      lenis.resize?.();
      lenis.scrollTo(top - 300, { immediate: true, force: true });
    });
    await expect(page.locator(".tl-sx-plate")).toBeVisible();
    const measured = await page.evaluate(() => {
      const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const column = [".tl-sx-dro", ".tl-sx-name", ".tl-sx-meta", ".tl-sx-cta", ".tl-sx-controls"].map(rect);
      const gaps = column.slice(1).map((box, i) => box.top - column[i].bottom);
      return { gaps, indexTop: rect(".tl-sx-legend").top, plateTop: rect(".tl-sx-plate").top };
    });
    expect(Math.abs(measured.indexTop - measured.plateTop), "the index and the plate start on one line").toBeLessThan(12);
    for (const gap of measured.gaps) expect(gap).toBeLessThan(120);
  });

  test("the rail's readouts change digits, never nodes", async ({ page }, testInfo) => {
    /* A replaced text node is a childList mutation: Chrome re-evaluates the
       page's `:has()` rules and two of them restyle the whole sheet, 2295
       elements per scroll frame. This one test is what stands in front of 15 fps. */
    test.skip(testInfo.project.name !== "critical-1280", "the rail readout is the rich profile's");
    await gotoAndSettle(page, "/");
    await landingReady(page);
    await page.waitForFunction(() => document.querySelector(".tl-aa-value") && (window as unknown as { __lenis?: unknown }).__lenis);
    await page.evaluate(() => {
      const value = document.querySelector(".tl-aa-value")!;
      const dro = document.querySelector(".tl-hero-dro")!;
      const w = window as unknown as Record<string, unknown>;
      w.__valueNode = value.firstChild;
      w.__droNode = dro.firstChild;
      w.__valueBefore = value.textContent;
    });
    await page.evaluate(() => {
      const lenis = (window as unknown as { __lenis: { resize?: () => void; scrollTo: (y: number, o: object) => void } }).__lenis;
      lenis.resize?.();
      lenis.scrollTo(900, { immediate: true, force: true });
    });
    await expect.poll(() => page.evaluate(() => {
      const w = window as unknown as Record<string, unknown>;
      return document.querySelector(".tl-aa-value")!.textContent !== w.__valueBefore;
    })).toBe(true);
    const kept = await page.evaluate(() => {
      const w = window as unknown as Record<string, unknown>;
      return {
        value: document.querySelector(".tl-aa-value")!.firstChild === w.__valueNode,
        dro: document.querySelector(".tl-hero-dro")!.firstChild === w.__droNode,
      };
    });
    expect(kept).toEqual({ value: true, dro: true });
  });

  test("no :has() is armed on an element that holds the whole page", async ({ page }) => {
    /* Armed on `html` or the sheet with a descendant after it, any node inserted
       anywhere restyles every element below: a 90 ms frame for one row's change. */
    await gotoAndSettle(page, "/");
    await landingReady(page);
    const offenders = await page.evaluate(() => {
      const found: string[] = [];
      const walk = (rules: CSSRuleList) => {
        for (const rule of Array.from(rules)) {
          if (rule instanceof CSSStyleRule && /(^|,\s*)(html|body|\.shell-root|\.tl-sheet|\.shell-sheet)(:not\()?:has\(/.test(rule.selectorText)) found.push(rule.selectorText);
          if ("cssRules" in rule) walk((rule as CSSGroupingRule).cssRules);
        }
      };
      for (const sheet of Array.from(document.styleSheets)) {
        try { walk(sheet.cssRules); } catch { /* a cross-origin sheet has no rules to read */ }
      }
      return found;
    });
    expect(offenders).toEqual([]);
  });

  test("mobile arms fewer elements than desktop", async ({ page }) => {
    /* Deliberately measured inside ONE test at two widths rather than as two
       per-project assertions with hardcoded thresholds. The claim is a
       COMPARISON — "mobile is not the desktop layer scaled down" — and a
       threshold per project would drift into passing while the two converged. */
    const armed = async (width: number, height: number) => {
      await page.setViewportSize({ width, height });
      await gotoAndSettle(page, "/");
      await landingReady(page);
      await settleRendering(page);
      return page.evaluate(() => {
        let transitioned = 0;
        let animated = 0;
        for (const el of document.querySelectorAll(".tl-root *")) {
          const box = el.getBoundingClientRect();
          if (box.width <= 0 && box.height <= 0) continue;
          const style = getComputedStyle(el);
          if (style.transitionDuration.split(",").some((v) => Number.parseFloat(v) > 0)) transitioned += 1;
          if (style.animationName !== "none") animated += 1;
        }
        return { transitioned, animated };
      });
    };

    const desktop = await armed(1280, 900);
    const mobile = await armed(375, 812);

    test.skip(desktop.transitioned === 0, "motion layer is off (reduced motion) — nothing to compare");
    expect(
      mobile.transitioned,
      `mobile should arm materially fewer elements (desktop=${desktop.transitioned} mobile=${mobile.transitioned})`,
    ).toBeLessThan(desktop.transitioned * 0.75);
  });

  test("content types do not share one generic reveal", async ({ page }) => {
    /* Read at the PROJECT's own viewport rather than resizing to 1280.
       The first version resized, and it passed in isolation and failed inside
       the full suite: a resize plus a reload is two more things that have to
       settle, and under load they did not. The claim is width-dependent by
       design — the rich grammars live in `min-width: 768px` — so each width
       asserts its own half instead of one of them faking the other's. */
    await gotoAndSettle(page, "/");
    await landingReady(page);
    await settleRendering(page);

    // Every element read below must exist before anything is concluded from
    // it, so a missing node fails loudly instead of reading as "no transition".
    /* 08 imagery: the card track below the rich profile, the index plate's
       photograph inside it (A-A redesign). Either one carries the reveal. */
    const SECTOR_IMAGERY = ".tl-sector-card, .tl-sx-photo";
    for (const selector of [".tl-proof-grid article", ".tl-cert", ".tl-nexus-app", SECTOR_IMAGERY]) {
      await expect(page.locator(selector).first(), `${selector} should be in the DOM`).toBeAttached();
    }

    const { width, grammars } = await page.evaluate((sectorImagery) => {
      /* What each band's entrance actually MOVES, read off the resting
         declarations rather than off the stylesheet source. A curtain shows up
         as a transform on a pseudo-element. */
      const read = (selector: string, pseudo?: string) => {
        const el = document.querySelector(selector);
        if (!el) return "missing";
        const style = getComputedStyle(el, pseudo);
        return style.transitionProperty
          .split(",")
          .map((p) => p.trim())
          .filter((p) => p !== "none" && p !== "all")
          .sort()
          .join("+") || "-";
      };
      return {
        width: window.innerWidth,
        grammars: {
          proof: read(".tl-proof-grid article"),
          paperCurtain: read(".tl-cert", "::after"),
          panelCurtain: read(".tl-nexus-app", "::after"),
          tableVerify: read(".tl-nexus td span[data-status]"),
          imagery: read(sectorImagery),
          paperContainer: read(".tl-quality-strip"),
          panelContainer: read(".tl-nexus-app"),
        },
      };
    }, SECTOR_IMAGERY);

    test.skip(grammars.proof === "-", "motion layer is off (reduced motion) — nothing to compare");
    const seen = JSON.stringify(grammars);

    if (width >= 768) {
      // The quiet default is opacity; the other content types must not be it.
      expect(grammars.proof, seen).toBe("opacity");
      expect(grammars.paperCurtain, `paper evidence prints — a curtain transform · ${seen}`).toContain("transform");
      expect(grammars.panelCurtain, `the dark panel exposes — a curtain transform · ${seen}`).toContain("transform");
      // NEXUS01 removed the masked order table, and with it the status-cell "verify" grammar.
      expect(grammars.imagery, `imagery is revealed — clip-path curtain · ${seen}`).toContain("clip-path");
      expect(new Set(Object.values(grammars)).size, `every band moved the same way · ${seen}`).toBeGreaterThan(2);
      return;
    }

    /* Below 768 the animated UNIT is the container, not its children — the
       concrete form of "mobile is not the desktop layer scaled down". The
       curtains must be absent, and the containers must carry the transition
       the children no longer have. */
    expect(grammars.paperCurtain, `no paper curtain below 768 · ${seen}`).toBe("-");
    expect(grammars.panelCurtain, `no panel curtain below 768 · ${seen}`).toBe("-");
    expect(grammars.paperContainer, `the container carries it instead · ${seen}`).toBe("opacity");
    expect(grammars.panelContainer, `the container carries it instead · ${seen}`).toBe("opacity");
  });

  test("hovering a measurement lights its guide line and its passport counterpart", async ({ page }) => {
    /* WHY A TEST AND NOT A SCREENSHOT
       -------------------------------
       This interaction shipped once already as a stylesheet that read
       correctly and did nothing. Two separate cascade facts defeated it:

         (a) `tl-label-lock-{down,up}` ended on `opacity: 1` under
             `fill-mode: both`, and an animation's fill state is applied in
             the animation origin, which outranks every normal declaration —
             so the six boxes were frozen opaque in every state;
         (b) `:is()` takes the specificity of its MOST SPECIFIC argument, so
             one element selector (`.tl-dim-line path`) inside the isolation
             list made it (0,4,1) against the correlation's (0,4,0) and the
             isolation won although it comes first in the file.

       Neither is visible in a diff and neither changes the resting picture,
       so only a reading of computed opacity under a real pointer can tell
       the working version from the dead one. That is what this does.

       The surface-finish measurement (`Ra 0.4 µm`) left the drawing in the
       art direction's U03: USER_INPUTS supplies no such value (SANAT-YONU
       §6.2 #4). Its case went with it. */
    const CASES = [
      { hover: ".tl-measure-top", line: ".tl-dim--bore", passport: ".tl-pp-bore", receded: ".tl-measure-left" },
      { hover: ".tl-fcf-top", line: ".tl-dim--tol", passport: ".tl-pp-holes", receded: ".tl-measure-top" },
      { hover: ".tl-measure-left", line: ".tl-dim--height", passport: ".tl-pp-dim", receded: ".tl-measure-top" },
      { hover: ".tl-fcf-bottom", line: ".tl-dim--perp", passport: ".tl-pp-body", receded: ".tl-measure-top" },
      { hover: ".tl-datum", line: ".tl-dim--datum", passport: ".tl-pp-dim", receded: ".tl-measure-top" },
    ];

    await gotoAndSettle(page, "/");
    await landingReady(page);
    await settleRendering(page);

    /* Below 768 the dimension lines and two of the callouts are deliberately
       dropped and the pointer is coarse, so there is no correlation to read.
       That is a design decision, not a skipped assertion: the desktop project
       asserts it and the mobile project asserts its own absence. */
    const fine = await page.evaluate(() => matchMedia("(hover:hover) and (pointer:fine)").matches);
    if (!fine) {
      /* The drop is a WIDTH decision (`technical-landing.css`, max-width:767px),
         not a pointer one: a touch tablet at 768 or a phone held landscape at
         844 keeps the full drawing, just without hover correlation. This
         branch used to assume coarse ⇒ narrow and failed on both projects. */
      const narrow = await page.evaluate(() => matchMedia("(max-width: 767px)").matches);
      if (narrow) await expect(page.locator(".tl-dimension-lines")).toBeHidden();
      else await expect(page.locator(".tl-dimension-lines")).toBeVisible();
      return;
    }

    /** Own opacity, to two decimals — the isolation value is `.34`. */
    const opacity = (selector: string) => page.evaluate((sel) => {
      const nodes = Array.from(document.querySelectorAll(sel));
      if (!nodes.length) return -1;
      return Math.min(...nodes.map((n) => Number.parseFloat(getComputedStyle(n).opacity)));
    }, selector);

    // Nothing is dimmed until a pointer asks for something.
    for (const c of CASES) expect(await opacity(c.hover), `${c.hover} at rest`).toBeCloseTo(1, 2);

    for (const c of CASES) {
      await page.hover(c.hover);
      await page.waitForTimeout(350);

      /* Assert the SELECTOR matched before reading any number from it: a
         renamed class would otherwise read as "nothing dimmed" and pass. */
      const matched = await page.evaluate(
        (sel) => !!document.querySelector(`.tl-hero:has(${sel}:hover)`),
        c.hover,
      );
      expect(matched, `${c.hover} must actually be hovered`).toBe(true);

      const seen = {
        measurement: await opacity(c.hover),
        line: await opacity(c.line),
        passport: await opacity(c.passport),
        receded: await opacity(c.receded),
      };
      const why = `${c.hover} · ${JSON.stringify(seen)}`;
      expect(seen.measurement, `the hovered measurement stays lit · ${why}`).toBeCloseTo(1, 2);
      expect(seen.line, `its guide line lights · ${why}`).toBeCloseTo(1, 2);
      expect(seen.passport, `its passport counterpart lights · ${why}`).toBeCloseTo(1, 2);
      expect(seen.receded, `everything else recedes · ${why}`).toBeLessThan(0.5);

      await page.mouse.move(2, 2);
      await page.waitForTimeout(250);
    }

    // And the page returns to one flat resting state when the pointer leaves.
    for (const c of CASES) expect(await opacity(c.hover), `${c.hover} back at rest`).toBeCloseTo(1, 2);
  });
});
