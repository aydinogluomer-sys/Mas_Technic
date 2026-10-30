import { expect, test, type Page } from "@playwright/test";
import { gotoAndSettle, landingReady } from "../helpers";

/**
 * PERDE YAPISI (`src/styles/landing-acts.css`). The landing reads in four
 * acts, each with one ground. No band is added between the acts: the band
 * that opens an act grows a LEAD (`BandLead`) — its own heading in maxi
 * lines — and the lead's ground runs a five-step warm ramp from the act
 * behind it to its own, bronze in the middle, where the text changes side.
 *
 *   I graphite (02–04) · II paper (05–07) · III bronze (08–11) · IV paper (12–13) · 14 graphite
 *
 * Colours are compared as rendered sRGB bytes (a 1×1 canvas resolves
 * `color-mix()`/`oklab()` and hex alike), within a small tolerance.
 */

const LEADS = [
  { band: ".tl-process", ramp: "1-2", title: "#tl-process-title", from: "--tl-ground-graphite", to: "--tl-ground-paper", fromInk: "--tl-white", toInk: "--tl-ink" },
  { band: ".tl-sectors", ramp: "2-3", title: "#tl-sectors-title", from: "--tl-ground-paper", to: "--tl-ground-bronze", fromInk: "--tl-ink", toInk: "--tl-white" },
  { band: ".tl-faq-band", ramp: "3-4", title: "#tl-faq-title", from: "--tl-ground-bronze", to: "--tl-ground-paper", fromInk: "--tl-white", toInk: "--tl-ink" },
  { band: "footer.tl-footer", ramp: "4-1", title: null, from: "--tl-ground-paper", to: "--tl-ground-graphite", fromInk: "--tl-ink", toInk: "--tl-white" },
] as const;

const PAPER_ACT_BANDS = ["tl-process", "tl-nexus", "tl-projects", "tl-faq-band", "tl-rfq"];
const BRONZE_ACT_BANDS = ["tl-sectors", "tl-manifesto", "tl-quality", "tl-references"];

type Rgb = [number, number, number];

/** Renders a colour property of an element (or a `var(--token)` read inside `.tl-root`) to sRGB bytes. */
async function rgbOf(page: Page, target: { selector: string; prop?: "backgroundColor" | "color" } | { token: string }): Promise<Rgb> {
  return page.evaluate((input) => {
    const root = document.querySelector<HTMLElement>(".tl-root");
    if (!root) throw new Error("no .tl-root");
    let colour: string;
    if ("token" in input) {
      const probe = document.createElement("i");
      probe.style.cssText = `position:absolute;width:1px;height:1px;background-color:var(${input.token})`;
      root.appendChild(probe);
      colour = getComputedStyle(probe).backgroundColor;
      probe.remove();
    } else {
      const element = document.querySelector(input.selector);
      if (!element) throw new Error(`no ${input.selector}`);
      colour = getComputedStyle(element)[input.prop ?? "backgroundColor"];
    }
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("no 2d context");
    context.fillStyle = colour;
    context.fillRect(0, 0, 1, 1);
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
    return [r, g, b] as [number, number, number];
  }, target);
}

function expectClose(actual: Rgb, expected: Rgb, label: string, tolerance = 3) {
  const delta = Math.max(...actual.map((channel, i) => Math.abs(channel - expected[i])));
  expect(delta, `${label}: rendered rgb(${actual}) vs expected rgb(${expected})`).toBeLessThanOrEqual(tolerance);
}

/** Jumps the document to `y` — through Lenis where the rich profile runs it,
 *  since Lenis would otherwise ease back to its own target — and waits there. */
async function jumpTo(page: Page, y: number) {
  await expect.poll(() => page.evaluate((target) => {
    const top = Math.min(Math.max(0, target), document.documentElement.scrollHeight - window.innerHeight);
    if (Math.abs(window.scrollY - top) > 1) {
      const lenis = (window as Window & { __lenis?: { scrollTo: (to: number, options: { immediate: boolean; force: boolean }) => void } }).__lenis;
      if (lenis) lenis.scrollTo(top, { immediate: true, force: true });
      else window.scrollTo({ top, behavior: "instant" });
    }
    return Math.abs(window.scrollY - top);
  }, y), { timeout: 5_000 }).toBeLessThanOrEqual(1);
  /* A jump into a band that was skipped (`content-visibility: auto`) lays it
     out on arrival, and its lines' view timelines are re-evaluated on the
     next scroll: the scroll is nudged a px and back before anything is read. */
  await page.evaluate(() => new Promise((resolve) => {
    window.scrollBy(0, 1);
    requestAnimationFrame(() => { window.scrollBy(0, -1); requestAnimationFrame(() => requestAnimationFrame(resolve)); });
  }));
}

/** Scrolls so a lead covers the screen at progress `p` (0: its top at the
 *  screen's top, 1: its bottom at the screen's bottom). */
async function coverWithLead(page: Page, band: string, p: number) {
  /* Laid out first: a band skipped by `content-visibility: auto` stands at
     its placeholder height until it is near, and a stack is taller. */
  await page.locator(`${band} > .tl-lead`).scrollIntoViewIfNeeded();
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const y = await page.evaluate(([sel, progress]) => {
    const lead = document.querySelector<HTMLElement>(`${sel} > .tl-lead`);
    if (!lead) throw new Error(`no lead in ${sel}`);
    const top = lead.getBoundingClientRect().top + window.scrollY;
    return top + (progress as number) * Math.max(0, lead.offsetHeight - window.innerHeight);
  }, [band, p] as const);
  await jumpTo(page, y);
}

/** Every lead line that glides: the footer's travel instead (`e2e/footer-lead-travel.spec.ts`). */
const GLIDING = ".tl-band:not(.tl-footer) > .tl-lead .tl-lead-line";

/* A stack's size is measured once its lead is laid out (`BandLead` writes
   `--lead-fit` and `data-fit` on the title): each lead is brought into view
   and its measurement waited for, then the page is back at the top. */
async function fitLeads(page: Page) {
  for (const lead of LEADS) {
    if (lead.title === null) continue;
    await page.locator(lead.title).scrollIntoViewIfNeeded();
    await expect(page.locator(`${lead.title}[data-fit]`)).toHaveCount(1);
  }
  await jumpTo(page, 0);
}

const scrollTimelines = (page: Page) => page.evaluate(() => CSS.supports("animation-timeline: view()"));

test.describe("landing acts — structure", () => {
  test("no band is added: the act-opening bands carry the leads, and the register still counts fourteen", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);

    await expect(page.locator(".tl-act")).toHaveCount(0);
    await expect(page.locator(".tl-band-index span")).toHaveCount(14);
    await expect(page.locator(".tl-lead")).toHaveCount(LEADS.length);

    for (const lead of LEADS) {
      await expect(page.locator(`${lead.band} > .tl-lead[data-ramp="${lead.ramp}"]`), `${lead.band} opens its act`).toHaveCount(1);
      if (!lead.title) continue;
      // The lead IS the band's heading: same h2, same aria-labelledby.
      const title = page.locator(`${lead.band} > .tl-lead > h2${lead.title}`);
      await expect(title).toHaveCount(1);
      await expect(page.locator(lead.band)).toHaveAttribute("aria-labelledby", lead.title.slice(1));
    }

    // On `/` the footer's closing statement is its lead, not a second copy.
    await expect(page.locator("footer.tl-footer > .tl-lead > p.tl-lead-title")).toHaveCount(1);
    await expect(page.locator(".pl-close-statement")).toHaveCount(0);
  });

  test("every band of an act paints that act's ground", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);

    const paper = await rgbOf(page, { token: "--tl-ground-paper" });
    const bronze = await rgbOf(page, { token: "--tl-ground-bronze" });
    for (const band of PAPER_ACT_BANDS) expectClose(await rgbOf(page, { selector: `.tl-root .${band}` }), paper, band);
    for (const band of BRONZE_ACT_BANDS) expectClose(await rgbOf(page, { selector: `.tl-root .${band}` }), bronze, band);
  });
});

test.describe("landing acts — the lead runs the ramp while it covers the screen", () => {
  test("ground: the previous act, bronze at the middle, the band's own act at the end; the text changes side at bronze", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);
    test.skip(!(await scrollTimelines(page)), "no scroll-driven animations in this engine; the at-rest test covers it");
    await fitLeads(page);

    const bronze = await rgbOf(page, { token: "--tl-bronze" });
    for (const lead of LEADS) {
      const selector = `${lead.band} > .tl-lead`;
      await coverWithLead(page, lead.band, 0);
      expectClose(await rgbOf(page, { selector }), await rgbOf(page, { token: lead.from }), `${lead.ramp} at the start`);
      await coverWithLead(page, lead.band, 0.5);
      expectClose(await rgbOf(page, { selector }), bronze, `${lead.ramp} at the middle`, 6);
      await coverWithLead(page, lead.band, 1);
      expectClose(await rgbOf(page, { selector }), await rgbOf(page, { token: lead.to }), `${lead.ramp} at the end`);

      await coverWithLead(page, lead.band, 0.4);
      expectClose(await rgbOf(page, { selector, prop: "color" }), await rgbOf(page, { token: lead.fromInk }), `${lead.ramp} ink before bronze`);
      await coverWithLead(page, lead.band, 0.6);
      expectClose(await rgbOf(page, { selector, prop: "color" }), await rgbOf(page, { token: lead.toInk }), `${lead.ramp} ink after bronze`);
    }
  });

  /* The footer's lead is not in this walk: its lines do not glide off the
     screen, they travel to a seat (`e2e/footer-lead-travel.spec.ts`). */
  test("every line is read whole inside the readable band and keeps gliding: first letter on the left edge when fully on screen, last letter in before the header, never frozen", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);
    test.skip(!(await scrollTimelines(page)), "no scroll-driven animations in this engine");

    const header = await page.locator("[data-fullscreen-header]").evaluate((element) => element.getBoundingClientRect().bottom);
    await fitLeads(page);
    const count = await page.locator(GLIDING).count();
    /* One line per word: the three headings' words, counted from their text. */
    const words = await page.locator(".tl-band:not(.tl-footer) > .tl-lead .tl-lead-title").evaluateAll((titles) =>
      titles.reduce((sum, title) => sum + (title.textContent?.trim().split(/\s+/).length ?? 0), 0));
    expect(count).toBe(words);

    /* Scrolls line `index` to progress `p` of its `contain` range (0: its
       bottom on the screen's bottom edge, 1: its top on the top edge) and
       reads it. Re-measured until the position holds, since bands above may
       render (content-visibility) and move it. */
    const at = async (index: number, p: number) => {
      let off = Infinity;
      for (let pass = 0; pass < 4; pass += 1) {
        const y = await page.evaluate(([sel, i, progress]) => {
          const el = document.querySelectorAll<HTMLElement>(sel as string)[i as number];
          const r = el.getBoundingClientRect();
          return r.top + window.scrollY - (window.innerHeight - r.height) * (1 - (progress as number));
        }, [GLIDING, index, p] as const);
        await jumpTo(page, y);
        off = await page.evaluate(([sel, i, progress]) => {
          const r = document.querySelectorAll<HTMLElement>(sel as string)[i as number].getBoundingClientRect();
          return Math.abs(r.top - (window.innerHeight - r.height) * (1 - (progress as number)));
        }, [GLIDING, index, p] as const);
        if (off <= 2) break;
      }
      const seen = await page.evaluate(([sel, i]) => {
        const el = document.querySelectorAll<HTMLElement>(sel as string)[i as number];
        const title = el.closest<HTMLElement>(".tl-lead-title")!;
        const cs = getComputedStyle(title);
        const box = title.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        return {
          text: el.textContent?.trim() ?? "",
          left: r.left, right: r.right, top: r.top, width: r.width, height: r.height, vh: window.innerHeight,
          colLeft: box.left + parseFloat(cs.paddingLeft),
          colRight: box.right - parseFloat(cs.paddingRight),
        };
      }, [GLIDING, index] as const);
      /* The residual of the hold, in px of scroll: the line is read through
         it, so an assertion on its x allows what that scroll moves it. */
      return { ...seen, off };
    };

    for (let index = 0; index < count; index += 1) {
      const fullyIn = await at(index, 0.08);
      expect(Math.abs(fullyIn.left - fullyIn.colLeft), `"${fullyIn.text}": first letter on the column's left edge once fully on screen`).toBeLessThanOrEqual(2);
      /* The reading end is the stylesheet's (`--lead-read-end`: .78, and .6 on
         a screen under 520px tall, where a line read by 78% is under the header). */
      const readEnd = await page.evaluate(([sel, i]) =>
        parseFloat(getComputedStyle(document.querySelectorAll<HTMLElement>(sel as string)[i as number].closest<HTMLElement>(".tl-lead")!).getPropertyValue("--lead-read-end")) || 0.78,
      [GLIDING, index] as const);
      const read = await at(index, readEnd);
      /* The reading travel is the line's overflow over (readEnd − .08) of its
         passage; on a short screen that is more than a px of x per px of
         scroll (measured 1.9 at 844×390), so the hold's residual is allowed. */
      const perPx = Math.max(0, read.width - (read.colRight - read.colLeft)) / ((readEnd - 0.08) * (read.vh - read.height));
      expect(read.right, `"${read.text}": last letter inside the column`).toBeLessThanOrEqual(read.colRight + 1 + read.off * perPx);
      expect(read.top, `"${read.text}": read whole while still below the fixed header`).toBeGreaterThan(header + 24);
      const after = await at(index, 0.95);
      expect(read.left - after.left, `"${read.text}": still gliding after it has been read`).toBeGreaterThan(4);
    }
  });

  test("a deep link lands at the lead's start, on the act behind it", async ({ page }) => {
    await gotoAndSettle(page, "/#sss");
    await landingReady(page);
    test.skip(!(await scrollTimelines(page)), "no scroll-driven animations in this engine");
    // As `landing-anchors.spec.ts` does: the band settles clear of the fixed
    // header once the bands above it have rendered (`content-visibility`).
    const headerHeight = await page.locator("[data-fullscreen-header]").evaluate((element) => element.getBoundingClientRect().height);
    await expect.poll(async () => {
      const top = await page.locator("#sss").evaluate((element) => element.getBoundingClientRect().top);
      return top >= headerHeight - 4 && top <= headerHeight + 32;
    }, { timeout: 15_000, intervals: [200, 400, 800] }).toBe(true);
    /* The band was laid out on arrival (`content-visibility: auto` below the
       rich profile) and its lead's view timeline re-evaluates on the next
       scroll: a px and back, as `jumpTo` does, before the ground is read. */
    await page.evaluate(() => new Promise((resolve) => {
      window.scrollBy(0, 1);
      requestAnimationFrame(() => { window.scrollBy(0, -1); requestAnimationFrame(() => requestAnimationFrame(resolve)); });
    }));
    const where = await page.evaluate(() => {
      const lead = document.querySelector<HTMLElement>(".tl-faq-band > .tl-lead")!;
      const r = lead.getBoundingClientRect();
      return `lead top ${Math.round(r.top)}, height ${Math.round(r.height)}, scrollY ${Math.round(window.scrollY)}, vh ${window.innerHeight}, fit ${lead.querySelector<HTMLElement>(".tl-lead-title")?.style.getPropertyValue("--lead-fit") || "-"}`;
    });
    expectClose(await rgbOf(page, { selector: ".tl-faq-band > .tl-lead" }), await rgbOf(page, { token: "--tl-ground-bronze" }), `#sss (${where})`);
  });
});

test.describe("landing acts — at rest", () => {
  /* The footer's lead is not here: at rest its statement is placed in its
     seat in the conversion row and the lead is the ramp alone
     (`e2e/footer-lead-travel.spec.ts`). */
  test("reduced motion: the ramp is drawn, the stack stands on the bronze plateau, nothing moves", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoAndSettle(page, "/");
    await landingReady(page);
    await fitLeads(page);

    /* Each lead is measured while it is in view: below the rich profile the
       bands are `content-visibility: auto`, and a skipped band's boxes are the
       boxes of its last layout, not of this one. */
    const states = [];
    for (const lead of LEADS) {
      if (lead.title === null) continue;
      await page.locator(`${lead.band} > .tl-lead`).scrollIntoViewIfNeeded();
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      states.push(await page.locator(`${lead.band} > .tl-lead`).evaluate((lead) => {
      const title = lead.querySelector<HTMLElement>(".tl-lead-title")!;
      const box = lead.getBoundingClientRect();
      const text = title.getBoundingClientRect();
      const lines = [...lead.querySelectorAll<HTMLElement>(".tl-lead-line")];
      /* The plateau's colour as the gradient serialises it. */
      const probe = document.createElement("i");
      probe.style.backgroundColor = "var(--tl-bronze)";
      lead.appendChild(probe);
      const bronze = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return {
        ramp: (lead as HTMLElement).dataset.ramp,
        animated: [lead, ...lines].filter((el) => getComputedStyle(el).animationName !== "none").length,
        moved: lines.filter((el) => getComputedStyle(el).transform !== "none").length,
        drawn: getComputedStyle(lead).backgroundImage.includes("linear-gradient"),
        plateau: getComputedStyle(lead).backgroundImage.split(bronze).length - 1,
        pad: parseFloat(getComputedStyle(lead).paddingTop) / box.height,
        top: (text.top - box.top) / box.height,
        bottom: (text.bottom - box.top) / box.height,
        overflow: lines.filter((el) => el.scrollWidth > title.clientWidth + 1).length,
      };
      }));
    }
    for (const state of states) {
      expect(state.animated, `${state.ramp}: nothing animates`).toBe(0);
      expect(state.moved, `${state.ramp}: no line is displaced`).toBe(0);
      expect(state.drawn, `${state.ramp}: the ramp is drawn`).toBe(true);
      expect(state.overflow, `${state.ramp}: every word fits its column`).toBe(0);
      // The plateau is the stack: bronze from the top padding to the bottom
      // padding (`band-lead.css`, AT REST), and the stack lies inside the padding.
      expect(state.plateau, `${state.ramp}: a bronze plateau is drawn (two bronze stops)`).toBeGreaterThanOrEqual(2);
      expect(state.top, `${state.ramp}: heading starts on the plateau`).toBeGreaterThanOrEqual(state.pad - 0.005);
      expect(state.bottom, `${state.ramp}: heading ends on the plateau`).toBeLessThanOrEqual(1 - state.pad + 0.005);
    }
  });
});

test.describe("landing acts — the rail instrument reads the act", () => {
  test("its plate takes each act's ground, and over a lead flips at the lead's midpoint", async ({ page }) => {
    const viewport = page.viewportSize();
    test.skip(!viewport || viewport.width < 1181 || viewport.height < 720, "the instrument is part of the rich profile only");
    await gotoAndSettle(page, "/");
    await landingReady(page);
    await fitLeads(page);
    const instrument = page.locator(".tl-aa");
    await expect(instrument).toHaveCount(1);

    const readAt = async (selector: string) => {
      // Put the element under the instrument's reading line (75% down).
      const y = await page.evaluate((sel) => {
        const element = document.querySelector<HTMLElement>(sel);
        if (!element) throw new Error(`no ${sel}`);
        const top = element.getBoundingClientRect().top + window.scrollY;
        return top + Math.min(element.offsetHeight / 2, 200) - window.innerHeight * 0.75;
      }, selector);
      await jumpTo(page, y);
      return instrument;
    };

    await expect(await readAt(".tl-root .tl-process-body")).toHaveAttribute("data-ground", "paper");
    await expect(await readAt(".tl-root .tl-manifesto")).toHaveAttribute("data-ground", "bronze");
    await expect(await readAt(".tl-root .tl-faq-body")).toHaveAttribute("data-ground", "paper");

    // A jump inside the two-screen lead (its end to its start) carries the
    // midpoint across the screen without crossing an observed edge; the
    // plate must still follow.
    await coverWithLead(page, ".tl-sectors", 1);
    await expect(instrument).toHaveAttribute("data-ground", "bronze");
    await coverWithLead(page, ".tl-sectors", 0);
    await expect(instrument).toHaveAttribute("data-ground", "paper");

    // And a jump back over the whole lead: past it, Home, then its start.
    await coverWithLead(page, ".tl-sectors", 1);
    const faqTop = await page.evaluate(() => document.querySelector(".tl-root .tl-faq-band")!.getBoundingClientRect().top + window.scrollY);
    await jumpTo(page, faqTop);
    await jumpTo(page, 0);
    await coverWithLead(page, ".tl-sectors", 0);
    await expect(page.locator(".tl-sectors > .tl-lead")).not.toHaveAttribute("data-mixed", "");
    await expect(instrument).toHaveAttribute("data-ground", "paper");
  });
});
