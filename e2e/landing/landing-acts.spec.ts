import { expect, test, type Page } from "@playwright/test";
import { gotoAndSettle, landingReady } from "../helpers";

/**
 * PERDE YAPISI (`src/styles/landing-acts.css`). The landing reads in four
 * acts, each with one ground. No band is added between the acts: the band
 * that opens an act grows a LEAD (`BandLead`) — its own heading as a
 * one-screen poster — and the lead's ground runs a five-step warm ramp from
 * the act behind it to its own, bronze in the middle, where the text
 * changes side.
 *
 *   I graphite (02–04) · II paper (05–07) · III bronze (08–11) · IV paper (12–13) · 14 graphite
 *
 * The posters of 05, 08 and 12 stand on a STAGE that is held while the lead
 * runs (`band-lead.css` RUNNING): their rows APPROACH and seat over the first
 * 70% of the run (the ramp runs over the same stretch), HOLD — nothing moves
 * — over the rest, and leave with the page (RELEASE). The footer's lead keeps
 * the ramp over its whole run; its lines travel (`footer-lead-travel.spec.ts`).
 *
 * Colours are compared as rendered sRGB bytes (a 1×1 canvas resolves
 * `color-mix()`/`oklab()` and hex alike), within a small tolerance.
 */

/** `seat`: where the ramp ends, as contain progress (0: the lead's top at the
 *  screen's top, 1: its bottom at the screen's bottom). */
const LEADS = [
  { band: ".tl-process", ramp: "1-2", title: "#tl-process-title", seat: 0.7, from: "--tl-ground-graphite", to: "--tl-ground-paper", fromInk: "--tl-white", toInk: "--tl-ink" },
  { band: ".tl-sectors", ramp: "2-3", title: "#tl-sectors-title", seat: 0.7, from: "--tl-ground-paper", to: "--tl-ground-bronze", fromInk: "--tl-ink", toInk: "--tl-white" },
  { band: ".tl-faq-band", ramp: "3-4", title: "#tl-faq-title", seat: 0.7, from: "--tl-ground-bronze", to: "--tl-ground-paper", fromInk: "--tl-white", toInk: "--tl-ink" },
  { band: "footer.tl-footer", ramp: "4-1", title: null, seat: 1, from: "--tl-ground-paper", to: "--tl-ground-graphite", fromInk: "--tl-ink", toInk: "--tl-white" },
] as const;
const STAGED = LEADS.filter((lead) => lead.title);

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
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

/** Scrolls so a lead covers the screen at contain progress `p` (0: its top at
 *  the screen's top, 1: its bottom at the screen's bottom; past 1, the screens
 *  beyond). Settles on the lead first: bands above it lay out as they come
 *  near (`content-visibility`) and move it. */
async function coverWithLead(page: Page, band: string, p: number) {
  for (let pass = 0; pass < 3; pass += 1) {
    const y = await page.evaluate(([sel, progress]) => {
      const lead = document.querySelector<HTMLElement>(`${sel} > .tl-lead`);
      if (!lead) throw new Error(`no lead in ${sel}`);
      const top = lead.getBoundingClientRect().top + window.scrollY;
      const run = Math.max(0, lead.offsetHeight - window.innerHeight);
      const progress_ = progress as number;
      return progress_ <= 1 ? top + progress_ * run : top + run + (progress_ - 1) * window.innerHeight;
    }, [band, p] as const);
    await jumpTo(page, y);
  }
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
      // The lead IS the band's heading: same h2, same aria-labelledby, on its stage.
      const title = page.locator(`${lead.band} > .tl-lead > .tl-poster-stage > h2${lead.title}`);
      await expect(title).toHaveCount(1);
      await expect(page.locator(lead.band)).toHaveAttribute("aria-labelledby", lead.title.slice(1));
    }

    // On `/` the footer's closing statement is its lead, not a second copy; it has no stage (its lines travel).
    await expect(page.locator("footer.tl-footer > .tl-lead > p.tl-lead-title")).toHaveCount(1);
    await expect(page.locator("footer.tl-footer > .tl-lead .tl-poster-stage")).toHaveCount(0);
    await expect(page.locator(".pl-close-statement")).toHaveCount(0);
  });

  /* THE NOTE (`PosterNote`): the poster's small register says what the
     band's body does not, so it is read, not hidden — 05 the record each
     step leaves, 08 the families the sheets are filed under (doors to their
     category pages), 12 the register's other questions (doors to `/sss`). */
  test("each staged poster carries its own note: read by assistive technology, its links real", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);

    const notes = page.locator(".tl-lead .tl-poster-note");
    await expect(notes).toHaveCount(STAGED.length);
    expect(await notes.evaluateAll((list) => list.filter((note) => note.closest("[aria-hidden='true']")).length), "no note is hidden from assistive technology").toBe(0);
    await expect(page.locator(".tl-process > .tl-lead p.tl-poster-note")).toHaveText(/Kontrol planı\. Kurulum onayı\. İlk parça kaydı\. Teslim dosyası\./);

    const families = page.locator(".tl-sectors > .tl-lead ul.tl-poster-note");
    await expect(families).toHaveAttribute("aria-label", /\S/);
    expect(await families.locator("a").evaluateAll((links) => links.map((link) => link.getAttribute("href")))).toEqual([
      "/endustriyel/kategori/yuksek-teknoloji",
      "/endustriyel/kategori/seri-uretim-endustriyel",
      "/endustriyel/kategori/endustriyel-sistemler",
      "/endustriyel/kategori/enerji-altyapi",
    ]);

    const more = page.locator(".tl-faq-band > .tl-lead ul.tl-poster-note");
    await expect(more).toHaveAttribute("aria-label", /\S/);
    await expect(more.locator("a")).toHaveCount(4);
    for (const href of await more.locator("a").evaluateAll((links) => links.map((link) => link.getAttribute("href")))) expect(href).toBe("/sss");
    // None of the four this band answers is repeated as a door.
    const answered = await page.locator(".tl-faq summary").allTextContents();
    for (const question of await more.locator("a").allTextContents()) {
      for (const summary of answered) expect(summary.includes(question.replace(/\s*→$/, "").trim()), `"${question}" is not one of the band's own questions`).toBe(false);
    }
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
  test("ground: the previous act, bronze halfway through the ramp, the band's own act at its end and after; the text changes side at bronze", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);
    test.skip(!(await scrollTimelines(page)), "no scroll-driven animations in this engine; the at-rest test covers it");

    const bronze = await rgbOf(page, { token: "--tl-bronze" });
    for (const lead of LEADS) {
      const selector = `${lead.band} > .tl-lead`;
      await coverWithLead(page, lead.band, 0);
      expectClose(await rgbOf(page, { selector }), await rgbOf(page, { token: lead.from }), `${lead.ramp} at the start`);
      await coverWithLead(page, lead.band, lead.seat / 2);
      expectClose(await rgbOf(page, { selector }), bronze, `${lead.ramp} halfway through the ramp`, 6);
      await coverWithLead(page, lead.band, lead.seat);
      expectClose(await rgbOf(page, { selector }), await rgbOf(page, { token: lead.to }), `${lead.ramp} at the ramp's end`);
      await coverWithLead(page, lead.band, 1);
      expectClose(await rgbOf(page, { selector }), await rgbOf(page, { token: lead.to }), `${lead.ramp} through the hold`);

      await coverWithLead(page, lead.band, lead.seat * 0.4);
      expectClose(await rgbOf(page, { selector, prop: "color" }), await rgbOf(page, { token: lead.fromInk }), `${lead.ramp} ink before bronze`);
      await coverWithLead(page, lead.band, lead.seat * 0.6);
      expectClose(await rgbOf(page, { selector, prop: "color" }), await rgbOf(page, { token: lead.toInk }), `${lead.ramp} ink after bronze`);
    }
  });

  /* APPROACH → SEAT → HOLD → RELEASE. The stage is held at the screen's top
     from the lead's top meeting it to its bottom meeting the screen's
     bottom. Over the approach the rows move along their own row only, cut at
     the head's gutter, so no row can meet another and moving type never
     crosses the column line; from the seat on nothing moves, while the reader
     scrolls on; past the run the stage leaves with the page. */
  test("a staged poster approaches, seats, holds still while the page scrolls, and leaves with the page", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);
    test.skip(!(await scrollTimelines(page)), "no scroll-driven animations in this engine: the poster stands at rest");

    const read = (band: string) => page.evaluate((sel) => {
      const lead = document.querySelector<HTMLElement>(`${sel} > .tl-lead`)!;
      const stage = lead.querySelector<HTMLElement>(".tl-poster-stage")!;
      const head = lead.querySelector<HTMLElement>(".tl-poster-head")!;
      const style = getComputedStyle(head);
      const box = head.getBoundingClientRect();
      const moved = (el: Element) => { const t = getComputedStyle(el).transform; return t !== "none" && t !== "matrix(1, 0, 0, 1, 0, 0)"; };
      const parts = [...head.querySelectorAll<HTMLElement>(".tl-poster-line"), lead.querySelector<HTMLElement>(".tl-poster-note")!];
      return {
        stageTop: stage.getBoundingClientRect().top,
        position: getComputedStyle(stage).position,
        clip: style.clipPath,
        gutter: parseFloat(style.paddingLeft),
        colLeft: box.left + parseFloat(style.paddingLeft),
        colRight: box.right - parseFloat(style.paddingRight),
        parts: parts.map((el) => {
          const r = el.getBoundingClientRect();
          return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, moved: moved(el), opacity: parseFloat(getComputedStyle(el).opacity) };
        }),
      };
    }, band);

    for (const lead of STAGED) {
      // APPROACH — held, the rows still on their way, each on its own row, cut at the gutter.
      await coverWithLead(page, lead.band, lead.seat / 2);
      const approach = await read(lead.band);
      expect(approach.position, `${lead.ramp}: the stage is sticky`).toBe("sticky");
      expect(Math.abs(approach.stageTop), `${lead.ramp}: held at the screen's top while it approaches`).toBeLessThanOrEqual(1);
      expect(approach.parts.slice(0, 2).some((part) => part.moved), `${lead.ramp}: the rows are moving`).toBe(true);
      expect(approach.clip, `${lead.ramp}: moving type is cut at the head's gutter`).toMatch(new RegExp(`inset\\(-60% ${approach.gutter}px`));
      expect(approach.parts[0].bottom, `${lead.ramp}: the rows never meet`).toBeLessThanOrEqual(approach.parts[1].top + 1);

      // SEAT and HOLD — nothing moves while the page scrolls on.
      const holds = [];
      for (const p of [lead.seat + 0.02, (lead.seat + 1) / 2, 0.99]) {
        await coverWithLead(page, lead.band, p);
        holds.push(await read(lead.band));
      }
      for (const [i, hold] of holds.entries()) {
        expect(Math.abs(hold.stageTop), `${lead.ramp} hold ${i}: the stage is held at the screen's top`).toBeLessThanOrEqual(1);
        for (const part of hold.parts) {
          expect(part.moved, `${lead.ramp} hold ${i}: seated, not moving`).toBe(false);
          expect(part.opacity, `${lead.ramp} hold ${i}: fully in`).toBe(1);
        }
        for (const [k, part] of hold.parts.entries()) {
          expect(Math.abs(part.top - holds[0].parts[k].top), `${lead.ramp} hold ${i}: no drift`).toBeLessThanOrEqual(0.5);
          expect(Math.abs(part.left - holds[0].parts[k].left), `${lead.ramp} hold ${i}: no drift`).toBeLessThanOrEqual(0.5);
        }
      }

      // RELEASE — the stage leaves with the page, its composition whole.
      await coverWithLead(page, lead.band, 1.3);
      const release = await read(lead.band);
      expect(release.stageTop, `${lead.ramp}: the stage leaves with the page`).toBeLessThan(-0.2 * page.viewportSize()!.height);
      for (const part of release.parts) expect(part.moved, `${lead.ramp}: it leaves seated`).toBe(false);
    }
  });

  /* THE POSTER (`band-lead.css`): each clause is a row sized by the
     precomputed fit of its text (`poster-fit.ts`) over the width it has
     inside its columns' gutter; in a STACK each word is a row with its own
     fit. What a box gets may differ from what its fit asks — a GROUP (08,
     12) sets both clauses at the smaller fit, the cap (a share of the
     screen's height, or what the screen's room leaves) holds a row back —
     and the check follows: the ink reaches the share of its box that its
     size over its own fit-size gives, and never passes the box. A row that
     falls short of that is a stale fit (re-run `scripts/fonts/poster-fit.mjs`).
     A row held UP at the floor (a long German clause on a narrow phone)
     breaks at a space instead and is only held to its box. 05's note line
     is held to the same rule. A staged poster is one screen exactly — its
     stage never shorter, never grown by a poster that does not fit — and
     the footer's lead is a screen tall between its legs. */
  test("every poster row fills its share of its width and never passes it; a staged poster is one screen and holds its poster", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);
    // Every lead renders (content-visibility) before its rows are read.
    for (const lead of LEADS) await page.locator(`${lead.band} > .tl-lead`).scrollIntoViewIfNeeded();
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));

    const posters = await page.locator(".tl-lead").evaluateAll((leads) => leads.map((lead) => {
      const ink = (el: Element) => { const range = document.createRange(); range.selectNodeContents(el); return range.getBoundingClientRect(); };
      const fillOf = (box: HTMLElement, fit: number, slack: number) => {
        // The fill is a ratio of drawn boxes (a travelling footer row may be
        // scaled); its own fit-size is read from the laid-out width.
        const rect = box.getBoundingClientRect();
        const size = parseFloat(getComputedStyle(box).fontSize);
        const own = (fit * box.offsetWidth) / 100;
        return {
          text: (box.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 30),
          fill: (ink(box).right - rect.left) / rect.width,
          expected: Math.min(1, size / own) * 0.995 - slack,
          // On the floor (wider than its box at its size), or broken over two lines.
          loose: size > own + 0.5 || box.offsetHeight > size * 1.5,
        };
      };
      const rows = [...lead.querySelectorAll<HTMLElement>(".tl-poster-head .tl-poster-line")].filter((line) => line.dataset.fit !== "none").flatMap((line) => {
        const standing = [...line.querySelectorAll<HTMLElement>(".tl-poster-word")].filter((word) => getComputedStyle(word).display === "block");
        /* A Range sees the glyphs' advances; the oblique's last glyph leans
           past its advance by up to ~.14em, a larger share of a word
           standing alone than of a whole row. */
        if (standing.length) return standing.map((word) => fillOf(word, parseFloat(word.style.getPropertyValue("--fit-w")), 0.075));
        return [fillOf(line, parseFloat(line.style.getPropertyValue("--fit")), 0.035)];
      });
      const fitline = lead.querySelector<HTMLElement>(".tl-poster-fitline:not([data-fit='none'])");
      const notes = fitline ? [fillOf(fitline, parseFloat(fitline.style.getPropertyValue("--fit")), 0.035)] : [];
      const stage = lead.querySelector<HTMLElement>(".tl-poster-stage");
      const style = getComputedStyle(lead);
      const stageBox = stage?.getBoundingClientRect();
      return {
        ramp: (lead as HTMLElement).dataset.ramp,
        rows,
        notes,
        staged: Boolean(stage),
        poster: stageBox ? stageBox.height : lead.getBoundingClientRect().height - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom),
        overhang: stage && stageBox ? Math.max(...[...stage.children].map((child) => child.getBoundingClientRect().bottom)) - stageBox.bottom : 0,
        vh: window.innerHeight,
      };
    }));
    for (const poster of posters) {
      expect(poster.rows.length, `${poster.ramp}: its rows are set in the face (a language with no fit wraps instead)`).toBeGreaterThan(0);
      if (poster.staged) {
        expect(Math.abs(poster.poster - poster.vh), `${poster.ramp}: the stage is one screen — never grown by a poster that does not fit`).toBeLessThanOrEqual(1);
        expect(poster.overhang, `${poster.ramp}: the poster ends on its stage`).toBeLessThanOrEqual(1);
      } else {
        expect(poster.poster, `${poster.ramp}: the poster stands a screen tall`).toBeGreaterThanOrEqual(poster.vh - 1);
      }
      for (const row of [...poster.rows, ...poster.notes]) {
        expect(row.fill, `${poster.ramp} "${row.text}": the ink never passes its box`).toBeLessThanOrEqual(1.01);
        if (!row.loose) expect(row.fill, `${poster.ramp} "${row.text}": the ink reaches its share of the box (a stale fit?)`).toBeGreaterThanOrEqual(row.expected);
      }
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
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    expectClose(await rgbOf(page, { selector: ".tl-faq-band > .tl-lead" }), await rgbOf(page, { token: "--tl-ground-bronze" }), "#sss");
  });
});

test.describe("landing acts — at rest", () => {
  /* The footer's lead is not here: at rest its statement is placed in its
     seat in the conversion row and the lead is the ramp alone
     (`e2e/footer-lead-travel.spec.ts`). */
  test("reduced motion: the ramp is drawn, the poster stands on the bronze plateau, nothing is held and nothing moves", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoAndSettle(page, "/");
    await landingReady(page);
    for (const lead of LEADS) await page.locator(`${lead.band} > .tl-lead`).scrollIntoViewIfNeeded();
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));

    const states = await page.locator(".tl-band:not(.tl-footer) > .tl-lead").evaluateAll((leads) => leads.map((lead) => {
      const stage = lead.querySelector<HTMLElement>(".tl-poster-stage")!;
      const box = lead.getBoundingClientRect();
      const style = getComputedStyle(lead);
      const lines = [...lead.querySelectorAll<HTMLElement>(".tl-lead-line")];
      const note = lead.querySelector<HTMLElement>(".tl-poster-note")!;
      const ink = (el: Element) => { const range = document.createRange(); range.selectNodeContents(el); return range.getBoundingClientRect(); };
      const parts = [lead.querySelector(".tl-lead-title")!, note].map((el) => el.getBoundingClientRect());
      return {
        ramp: (lead as HTMLElement).dataset.ramp,
        held: getComputedStyle(stage).position,
        animated: [lead, ...lines, note].filter((el) => getComputedStyle(el).animationName !== "none").length,
        moved: [...lines, note].filter((el) => getComputedStyle(el).transform !== "none").length,
        drawn: style.backgroundImage.includes("linear-gradient"),
        /* The plateau is bronze between the two legs (`--lead-pad`, the lead's padding). */
        pad: parseFloat(style.paddingTop) / box.height,
        top: (Math.min(...parts.map((r) => r.top)) - box.top) / box.height,
        bottom: (Math.max(...parts.map((r) => r.bottom)) - box.top) / box.height,
        overflow: lines.filter((el) => ink(el).right > el.getBoundingClientRect().right + 1).length,
      };
    }));
    for (const state of states) {
      expect(state.held, `${state.ramp}: nothing is held`).toBe("static");
      expect(state.animated, `${state.ramp}: nothing animates`).toBe(0);
      expect(state.moved, `${state.ramp}: no row is displaced`).toBe(0);
      expect(state.drawn, `${state.ramp}: the ramp is drawn`).toBe(true);
      expect(state.overflow, `${state.ramp}: no row's ink passes its box`).toBe(0);
      expect(state.top, `${state.ramp}: the poster starts on the plateau`).toBeGreaterThanOrEqual(state.pad - 0.005);
      expect(state.bottom, `${state.ramp}: the poster ends on the plateau`).toBeLessThanOrEqual(1 - state.pad + 0.005);
    }
  });
});

test.describe("landing acts — the rail instrument reads the act", () => {
  test("its plate takes each act's ground, and over a lead flips where the lead's ink does, at bronze", async ({ page }) => {
    const viewport = page.viewportSize();
    test.skip(!viewport || viewport.width < 1181 || viewport.height < 720, "the instrument is part of the rich profile only");
    await gotoAndSettle(page, "/");
    await landingReady(page);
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

    // Either side of bronze, where the lead's ink changes side.
    const staged = await scrollTimelines(page);
    const bronzeAt = staged ? STAGED[1].seat / 2 : 0.5;
    await coverWithLead(page, ".tl-sectors", bronzeAt + 0.08);
    await expect(instrument).toHaveAttribute("data-ground", "bronze");
    await coverWithLead(page, ".tl-sectors", bronzeAt - 0.08);
    await expect(instrument).toHaveAttribute("data-ground", "paper");

    // A jump inside the lead (its end to its start) carries the flip across
    // the screen without crossing an observed edge; the plate must still follow.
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
