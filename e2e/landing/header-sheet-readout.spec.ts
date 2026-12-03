import { expect, test, type Page } from "@playwright/test";
import { gotoAndSettle, landingReady } from "../helpers";

/* ══════════════════════════════════════════════════════════════════════════
   THE HEADER'S SHEET READOUT — "PAFTA 05/14 · SÜREÇ"

   The rule: the last sheet whose top has reached the header line (bar + 8px);
   an inner page's first band until it does; the last sheet at the foot of the
   page. `Header.tsx` used to answer it by reading every sheet on every scroll
   frame (`perf-wheel --deep`: 300-550 ms per 4 s leg, each read flushing the
   style the scroll-driven animations had just dirtied). Now it reads the
   sheets once and a scroll compares numbers.

   So three things are pinned here. The cost: a burst of scroll frames does not
   read the sheets per frame. The answer: wherever the page is, however it got
   there, the readout says what the rule says when read from live rects, and
   the numbers do not go stale behind the reader's back. And the way there: what
   a move prints on its way to the right answer, because a settled read cannot
   see a wrong sheet that stood for one frame.
   ══════════════════════════════════════════════════════════════════════════ */

type Lenis = { resize?: () => void; scrollTo: (to: number, options: { immediate: boolean; force: boolean }) => void };
type ReadoutWindow = Window & { __lenis?: Lenis; __sheetRects?: { reads: number }; __prints?: string[] };

const READOUT = ".tl-header-context > span:first-child";
const ZONE = ".tl-header-zone";

/** From here on, every text the readout prints, in order. It reads nothing but the text. */
const recordPrints = (page: Page) => page.evaluate(() => {
  const read = () => document.querySelector(".tl-header-context")?.textContent ?? "";
  const prints = [read()];
  (window as ReadoutWindow).__prints = prints;
  new MutationObserver(() => {
    if (read() !== prints[prints.length - 1]) prints.push(read());
  }).observe(document.getElementById("shared-header-host")!, { subtree: true, childList: true, characterData: true });
});
const printed = (page: Page) => page.evaluate(() => (window as ReadoutWindow).__prints!);
/** "PAFTA 05/14 · SÜREÇ" is 05 on the landing, and no sheet of the landing's on any other page. */
const landingSheetOf = (print: string) => print.match(/^PAFTA (\d\d)\/14 /)?.[1];
/** The zone is the last run of the readout: "PAFTA 02/25 · HİZMETLER › CNC FREZELEME · 01 HİZMET" is 01 HİZMET. */
const zoneOf = (print: string) => print.match(/· (\d\d\b.*)$/)?.[1];

/** Opens the menu where the page stands and presses one of its links, recording from the press on. */
async function leaveThroughMenu(page: Page, href: string) {
  await page.locator("[data-menu-trigger]").first().dispatchEvent("click");
  const menu = page.locator("[data-fullscreen-menu]");
  await expect(menu).toBeVisible();
  const link = menu.locator(`a[href="${href}"]`).first();
  /* Phones and short screens open with the categories folded. */
  if (!await link.count()) await menu.locator("[data-nav-category]").first().dispatchEvent("click");
  await link.waitFor({ state: "attached" });
  await recordPrints(page);
  await link.dispatchEvent("click");
}

/** Before the page's own code runs: every rect read of a sheet, by anyone. */
const countSheetRects = () => {
  const read = Element.prototype.getBoundingClientRect;
  const counter = { reads: 0 };
  (window as ReadoutWindow).__sheetRects = counter;
  Element.prototype.getBoundingClientRect = function getBoundingClientRect(this: Element) {
    if (this.hasAttribute("data-sheet-no")) counter.reads += 1;
    return read.call(this);
  };
};

/** The page, its bands and the scroller that owns it (Lenis lands after the first paint on wide screens). */
async function open(page: Page, path = "/") {
  await gotoAndSettle(page, path);
  if (path === "/") await landingReady(page);
  await page.locator("[data-fullscreen-header]").waitFor({ state: "attached" });
  if ((page.viewportSize()?.width ?? 0) > 768) {
    await page.waitForFunction(() => !!(window as ReadoutWindow).__lenis);
  }
}

/** Jumps to `y` through Lenis where it runs (it would ease back otherwise), then waits for two frames. */
async function jumpTo(page: Page, y: number) {
  await page.evaluate(async (top) => {
    const lenis = (window as ReadoutWindow).__lenis;
    if (lenis) {
      lenis.resize?.();
      lenis.scrollTo(top, { immediate: true, force: true });
    }
    /* After a lazy route Lenis can hold a stale limit and silently stop short. */
    if (!lenis || Math.abs(window.scrollY - top) > 2) window.scrollTo(0, top);
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  }, y);
}

/**
 * The scroll position at which `selector`'s top meets the header line. A band
 * above it may still take its real height from `content-visibility`, so this
 * goes there and reads again until the answer holds.
 */
async function edgeOf(page: Page, selector: string) {
  let edge = Number.NaN;
  await expect.poll(async () => {
    const next = await page.locator(selector).first().evaluate((band) => {
      const line = document.querySelector("[data-fullscreen-header]")!.getBoundingClientRect().height + 8;
      return band.getBoundingClientRect().top + window.scrollY - line;
    });
    const held = Math.abs(next - edge) < 1;
    edge = next;
    if (!held) await jumpTo(page, Math.round(next));
    return held;
  }, { timeout: 15_000, intervals: [300, 400, 600] }).toBe(true);
  return edge;
}

/** The rule, read from live rects: what the readout must say right now. */
const ruleAnswer = (page: Page) => page.evaluate(() => {
  const onLanding = window.location.pathname === "/";
  const sheets = [...document.querySelectorAll<HTMLElement>(
    onLanding ? "main [data-sheet-no], footer[data-sheet-no]" : "main [data-sheet-no]",
  )];
  const line = document.querySelector("[data-fullscreen-header]")!.getBoundingClientRect().height + 8;
  let current: HTMLElement | null = onLanding ? null : sheets[0];
  for (const sheet of sheets) if (sheet.getBoundingClientRect().top <= line) current = sheet;
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) current = sheets[sheets.length - 1];
  return current?.dataset.sheetNo ?? null;
});

const expectSheet = (page: Page, no: string, label?: string) =>
  expect(page.locator(READOUT)).toHaveText(label ? `PAFTA ${no}/14 · ${label}` : new RegExp(`^PAFTA ${no}/14 · `));

test.describe("the header's sheet readout", () => {
  test("a burst of scroll frames does not read the sheets per frame", async ({ page }) => {
    await page.addInitScript(countSheetRects);
    await open(page);
    const sheets = await page.locator("main [data-sheet-no], footer[data-sheet-no]").count();
    const reads = () => page.evaluate(() => (window as ReadoutWindow).__sheetRects!.reads);
    expect(await reads(), "the counter sees the page's own measurement").toBeGreaterThanOrEqual(sheets);

    /* What Lenis moves per frame under a wheel. A jump of hundreds of pixels
       per frame re-enters every band at full cost: its long frames would each
       end a burst by the clock, and the code under test would not be told apart. */
    const FRAMES = 60;
    const STEP = 16;
    const burst = () => page.evaluate(async ({ frames, step }) => {
      const scope = window as ReadoutWindow;
      const readout = document.querySelector(".tl-header-context > span:first-child")!;
      const seen = new Set<string>();
      const start = window.scrollY;
      let y = start;
      let gaps = 0;
      let last = performance.now();
      scope.__sheetRects!.reads = 0;
      for (let i = 0; i < frames; i += 1) {
        y += step;
        if (scope.__lenis) scope.__lenis.scrollTo(y, { immediate: true, force: true });
        else window.scrollTo(0, y);
        await new Promise(requestAnimationFrame);
        const now = performance.now();
        /* A frame this long ends a burst by the clock (the quiet time is 200 ms),
           and the next scroll starts a new one: two more reads, by design. */
        if (now - last > 180) gaps += 1;
        last = now;
        seen.add(readout.textContent ?? "");
      }
      return { reads: scope.__sheetRects!.reads, gaps, seen: seen.size, moved: window.scrollY - start };
    }, { frames: FRAMES, step: STEP });

    /* The first pass walks the stretch: a skipped band that takes its real
       height moves the page, and that is a reason to read. The second is
       the same stretch with nothing left to report. */
    const start = Math.max(0, Math.round(await edgeOf(page, "#surec")) - (FRAMES * STEP) / 2);
    await jumpTo(page, start);
    await burst();
    await jumpTo(page, start);
    await page.waitForTimeout(500);
    const measured = await burst();
    expect(measured.moved, "the burst really scrolled").toBeGreaterThan((FRAMES - 2) * STEP);
    expect(measured.seen, "the readout followed the page during the burst").toBeGreaterThanOrEqual(2);
    expect(
      measured.reads,
      `${measured.reads} rect reads over ${FRAMES} frames, ${sheets} sheets, ${measured.gaps} long frames`,
    ).toBeLessThanOrEqual(sheets * (2 + 2 * measured.gaps));

    await expect.poll(async () => {
      const answer = await ruleAnswer(page);
      return (await page.locator(READOUT).textContent())?.includes(`${answer}/14`);
    }).toBe(true);
  });

  test("names the sheet under the line on either side of an edge, after a jump, both ways", async ({ page }) => {
    await open(page);
    await expectSheet(page, "02", "AÇILIŞ");
    const EDGES = [
      { band: "#iletisim", before: "12", beforeLabel: "SSS", no: "13", label: "TEKLİF" },
      { band: "#surec", before: "04", beforeLabel: "HİZMET ŞERİDİ", no: "05", label: "SÜREÇ" },
      { band: "#kalite", before: "09", beforeLabel: "MANİFESTO", no: "10", label: "KALİTE" },
      { band: "#nexus", before: "05", beforeLabel: "SÜREÇ", no: "06", label: "NEXUS" },
      { band: "#sektorler", before: "07", beforeLabel: "PROJELER", no: "08", label: "SEKTÖRLER" },
    ];
    for (const { band, before, beforeLabel, no, label } of EDGES) {
      const edge = await edgeOf(page, band);
      await jumpTo(page, Math.ceil(edge) + 1);
      await expectSheet(page, no, label);
      await jumpTo(page, Math.floor(edge) - 3);
      await expectSheet(page, before, beforeLabel);
      expect(await ruleAnswer(page)).toBe(before);
    }
    await jumpTo(page, 0);
    await expectSheet(page, "02", "AÇILIŞ");
  });

  test("at the foot of the page the last sheet is read, even one too short to reach the line", async ({ page }) => {
    await open(page);
    const foot = () => page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
    /* Skipped bands take their real heights on the way, and the foot moves. */
    await expect.poll(async () => {
      const y = await foot();
      await jumpTo(page, y);
      await page.waitForTimeout(250);
      return Math.abs(y - await foot()) < 1;
    }, { timeout: 15_000 }).toBe(true);
    await expectSheet(page, "14", "ALT BİLGİ");

    /* The footer is outside `<main>`, and it is what makes the page end. A
       short one: its top stays below the line, only the foot rule can name it. */
    await page.addStyleTag({ content: "footer[data-sheet-no] { height: 240px !important; min-height: 0 !important; overflow: hidden !important; }" });
    await expect.poll(async () => {
      const y = await foot();
      await jumpTo(page, y);
      await page.waitForTimeout(250);
      return Math.abs(y - await foot()) < 1;
    }, { timeout: 15_000 }).toBe(true);
    const top = await page.locator("footer[data-sheet-no]").evaluate((footer) => footer.getBoundingClientRect().top);
    expect(top, "the footer's top has not reached the line").toBeGreaterThan(100);
    await expectSheet(page, "14", "ALT BİLGİ");

    const end = await foot();
    await jumpTo(page, end - 2);
    await expectSheet(page, "14", "ALT BİLGİ");
    await jumpTo(page, end - 3);
    const above = await ruleAnswer(page);
    expect(above).not.toBe("14");
    await expectSheet(page, above!);
    await jumpTo(page, end);
    await expectSheet(page, "14", "ALT BİLGİ");
  });

  test("the open menu moves neither the page nor the readout, and the numbers live on after it", async ({ page }) => {
    await open(page);
    const edge = await edgeOf(page, "#sektorler");
    await jumpTo(page, Math.round(edge) + 200);
    await expectSheet(page, "08", "SEKTÖRLER");
    const y = await page.evaluate(() => window.scrollY);

    await page.locator("[data-menu-trigger]").first().dispatchEvent("click");
    const menu = page.locator("[data-fullscreen-menu]");
    await expect(menu).toBeVisible();
    for (let sample = 0; sample < 5; sample += 1) {
      await expect(page.locator(READOUT)).toHaveText("PAFTA 08/14 · SEKTÖRLER", { timeout: 1 });
      expect(await page.evaluate(() => window.scrollY)).toBe(y);
      await page.waitForTimeout(200);
    }

    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
    await expect(page.locator(READOUT)).toHaveText("PAFTA 08/14 · SEKTÖRLER", { timeout: 1 });
    expect(await page.evaluate(() => window.scrollY)).toBe(y);
    await page.waitForTimeout(400);
    await expect(page.locator(READOUT)).toHaveText("PAFTA 08/14 · SEKTÖRLER", { timeout: 1 });

    const next = await edgeOf(page, "#kalite");
    await jumpTo(page, Math.ceil(next) + 1);
    await expectSheet(page, "10", "KALİTE");
  });

  test("a route change, back and forward read the new page's sheets", async ({ page }) => {
    await open(page, "/hizmetler/cnc-frezeleme");
    await page.locator("main [data-sheet-no]").nth(2).waitFor();
    const zone = page.locator(ZONE);
    await expect(zone, "the first band is read until it reaches the line").toHaveText(/· 01 /);
    const third = await edgeOf(page, 'main [data-sheet-no="03"]');
    await jumpTo(page, Math.ceil(third) + 1);
    await expect(zone).toHaveText(/· 03 /);
    await jumpTo(page, Math.floor(third) - 3);
    await expect(zone).toHaveText(/· 02 /);

    await page.locator(".tl-brand").first().dispatchEvent("click");
    await expect(page.getByTestId("technical-landing-root")).toBeVisible({ timeout: 20_000 });
    await expectSheet(page, "02", "AÇILIŞ");
    await expect(zone, "the landing names no zone").toHaveCount(0);
    const quality = await edgeOf(page, "#kalite");
    await jumpTo(page, Math.ceil(quality) + 1);
    await expectSheet(page, "10", "KALİTE");

    await page.goBack();
    await expect(zone).toHaveText(/· 01 /, { timeout: 20_000 });
    await page.goForward();
    await expect(page.getByTestId("technical-landing-root")).toBeVisible({ timeout: 20_000 });
    await expectSheet(page, "02", "AÇILIŞ");
  });

  /* The new page's header mounts while the page still stands at the old page's
     offset: the open menu kept Lenis from going to the top, and the lock's
     release writes the offset back. A sheet read at that offset is queued, and
     it must be replaced before React prints it. It stood for one frame, with the
     curtain not yet over the bar, and every settled read says the right thing. */
  /* The rule is `top <= line`: a sheet whose top stands exactly at the line is the
     current one. A band's top can be fractional and a scroll offset cannot, so the
     band is nudged to a whole pixel first; the readout re-reads on its own, since
     the sheet changed size. */
  test("a sheet whose top is exactly at the line is the one read", async ({ page }) => {
    await open(page);
    const edge = await edgeOf(page, "#surec");
    await page.locator("#surec").evaluate((band, fraction) => {
      (band as HTMLElement).style.marginTop = `${fraction}px`;
    }, Math.ceil(edge) - edge);
    const whole = await edgeOf(page, "#surec");
    expect(Number.isInteger(whole), `edge at ${whole}`).toBe(true);

    /* From below the edge, so the frame that lands on it is the answer. */
    await jumpTo(page, whole - 1);
    await expectSheet(page, "04", "HİZMET ŞERİDİ");
    await jumpTo(page, whole);
    expect(await page.evaluate(() => window.scrollY)).toBe(whole);
    await expectSheet(page, "05", "SÜREÇ");
    expect(await ruleAnswer(page)).toBe("05");
  });

  test("a route change through the menu from mid page prints no sheet of the old offset", async ({ page }) => {
    await open(page);
    await jumpTo(page, Math.round(await edgeOf(page, "#sektorler")) + 200);
    await expectSheet(page, "08", "SEKTÖRLER");

    await leaveThroughMenu(page, "/hizmetler/cnc-frezeleme");
    const zone = page.locator(ZONE);
    await expect(zone).toHaveText(/· \d\d /, { timeout: 20_000 });
    await page.waitForTimeout(800);
    const toDetail = await printed(page);
    const zones = toDetail.filter((print) => print.includes("CNC FREZELEME")).map(zoneOf).filter(Boolean);
    expect(new Set(zones).size, toDetail.join(" > ")).toBe(1);

    await jumpTo(page, Math.round(await edgeOf(page, 'main [data-sheet-no="05"]')) + 200);
    await expect(zone).toHaveText(/· 05 /);

    await leaveThroughMenu(page, "/");
    await expect(page.getByTestId("technical-landing-root")).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(800);
    /* 02 is what the bar prints before it has any answer. The last one is where
       the page really stands. Anything else is a sheet of the old offset. */
    const toLanding = (await printed(page)).map(landingSheetOf).filter(Boolean);
    const last = toLanding[toLanding.length - 1];
    expect(toLanding.filter((no) => no !== "02" && no !== last), toLanding.join(" > ")).toEqual([]);
  });

  /* Below the rich profile the bands are `content-visibility: auto`, and their
     tops are estimates until they are rendered. The bands above take their real
     height under the jump, and scroll anchoring moves the page in that layout:
     tops and `scrollY` move together, and the first must not be compared with the
     old value of the other. */
  test("a jump into bands never laid out names no sheet twice", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "critical-1280", "needs a desktop width below the rich profile, once is enough");
    await page.setViewportSize({ width: 1440, height: 650 });
    await open(page);
    /* Far enough into the band that its estimate names it, and near enough to
       its top that the page moving up under the jump takes it off the line. */
    const y = await page.locator('main [data-sheet-no="07"]').evaluate((band) =>
      Math.round(band.getBoundingClientRect().top + window.scrollY) + 308);
    await recordPrints(page);
    await page.evaluate((top) => {
      (window as ReadoutWindow).__lenis!.scrollTo(top, { immediate: true, force: true });
    }, y);
    await page.waitForTimeout(1200);
    const sheets = (await printed(page)).map(landingSheetOf);
    expect(new Set(sheets).size, sheets.join(" > ")).toBe(sheets.length);
    expect(sheets[sheets.length - 1]).toBe(await ruleAnswer(page));
  });

  test("a band that grows above the line changes the answer with no scroll", async ({ page }) => {
    await open(page);
    const edge = await edgeOf(page, "#iletisim");
    await jumpTo(page, Math.ceil(edge) + 4);
    await expectSheet(page, "13", "TEKLİF");
    const y = await page.evaluate(() => window.scrollY);
    await page.evaluate(() => {
      /* Scroll anchoring would follow the band; the question is the page staying put. */
      document.documentElement.style.overflowAnchor = "none";
      document.querySelector<HTMLElement>("#sss")!.style.paddingBottom = "600px";
    });
    await expectSheet(page, "12", "SSS");
    expect(await page.evaluate(() => window.scrollY)).toBe(y);
    await page.evaluate(() => { document.querySelector<HTMLElement>("#sss")!.style.paddingBottom = ""; });
    await expectSheet(page, "13", "TEKLİF");
  });

  test("a shift nothing reports heals with the next scroll", async ({ page }) => {
    await open(page);
    const edge = await edgeOf(page, ".tl-references");
    await jumpTo(page, Math.ceil(edge) + 4);
    await expectSheet(page, "11", "REFERANSLAR");
    /* Band 11 moves down and band 12 takes the space back: the sheet keeps its
       size, so no observer fires, and the numbers are wrong until they are read. */
    await page.evaluate(() => {
      document.documentElement.style.overflowAnchor = "none";
      document.querySelector<HTMLElement>(".tl-references")!.style.marginTop = "300px";
      document.querySelector<HTMLElement>(".tl-faq-band")!.style.marginTop = "-300px";
    });
    await jumpTo(page, Math.ceil(edge) + 6);
    await expectSheet(page, "10", "KALİTE");
    expect(await ruleAnswer(page)).toBe("10");
  });
});
