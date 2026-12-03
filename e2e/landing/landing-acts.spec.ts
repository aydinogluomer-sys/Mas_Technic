import { expect, test, type Page } from "@playwright/test";
import { gotoAndSettle, landingReady } from "../helpers";
import { gated, groundNow, stepsNow } from "./ground-helpers";

/**
 * THE LEADS (`band-lead.css`). No band is added at a change of ground: the band
 * that opens one grows a LEAD (`BandLead`), its own heading as a one-screen poster.
 * The tones themselves are `landing-tones.css` (`landing-tones.spec.ts`) and
 * the state that steps them `ground-state.ts` (`ground-state.spec.ts`),
 * SANAT-YONU §2.4: the leads have no ground of their own and no ramp. 05's
 * ground ramps 1A → 33 (R2) and 08's 33 → 6B (R3) on their bands' view
 * timelines; 12's is a step, FF → D9, where its top meets the reading line.
 * The lead writes its band's ink, whatever state the ground is in.
 *
 * The posters of 05, 08 and 12 stand on a STAGE that is held while the lead
 * runs (`band-lead.css` RUNNING): their rows APPROACH and seat over the first
 * 70% of the run, HOLD — nothing moves — over the rest, and leave with the page
 * (RELEASE). The footer's lines travel (`footer-lead-travel.spec.ts`).
 *
 * Colours are compared as rendered sRGB bytes (a 1×1 canvas resolves
 * `color-mix()`/`oklab()` and hex alike), within a small tolerance.
 */

/** `seat`: where the ramp ends, as contain progress (0: the lead's top at the
 *  screen's top, 1: its bottom at the screen's bottom). */
const LEADS = [
  { band: ".tl-process", ramp: "1-2", title: "#tl-process-title", seat: 0.7 },
  { band: ".tl-sectors", ramp: "2-3", title: "#tl-sectors-title", seat: 0.7 },
  { band: ".tl-faq-band", ramp: "3-4", title: "#tl-faq-title", seat: 0.7 },
  { band: "footer.tl-footer", ramp: "4-1", title: null, seat: 1 },
] as const;
const STAGED = LEADS.filter((lead) => lead.title);

const T1A: [number, number, number] = [26, 26, 26];
const T33: [number, number, number] = [51, 51, 51];
const TD9: [number, number, number] = [217, 217, 217];
const TFF: [number, number, number] = [255, 255, 255];
const T6B: [number, number, number] = [107, 107, 107];
const T0B: [number, number, number] = [11, 11, 11];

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

/** Scrolls so the band's top stands at `fraction` of the screen's height. */
async function topAt(page: Page, band: string, fraction: number) {
  for (let pass = 0; pass < 3; pass += 1) {
    const y = await page.evaluate(([sel, f]) => {
      const node = document.querySelector<HTMLElement>(sel as string)!;
      return node.getBoundingClientRect().top + window.scrollY - (f as number) * window.innerHeight;
    }, [band, fraction] as const);
    await jumpTo(page, y);
  }
}

/** The state settles: the lock holds a step at most a second. */
const settleState = (page: Page) => page.waitForTimeout(1100);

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
      const title = page.locator(`${lead.band} > .tl-lead > .tl-poster-stage h2${lead.title}`);
      await expect(title).toHaveCount(1);
      await expect(page.locator(lead.band)).toHaveAttribute("aria-labelledby", lead.title.slice(1));
    }

    // On `/` the footer's closing statement is its lead, not a second copy; it has no stage (its lines travel).
    await expect(page.locator("footer.tl-footer > .tl-lead > p.tl-lead-title")).toHaveCount(1);
    await expect(page.locator("footer.tl-footer > .tl-lead .tl-poster-stage")).toHaveCount(0);
    await expect(page.locator(".pl-close-statement")).toHaveCount(0);
  });

  /* THE SMALL REGISTER (third round, plan 16): what the band's body does not
     say, read and not hidden — 05 a kicker and the byline (the record each
     step leaves), 08 the families the sheets are filed under (doors to their
     category pages, each with its sheet count), 12 the index: where the
     answers are, the four topics answered below (each opens its question),
     the other doors (to `/sss`). */
  test("each staged poster carries its own small register: read by assistive technology, its links real", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);

    const register = page.locator(".tl-lead :is(.tl-poster-kicker, .tl-poster-byline, .tl-credits-list, .tl-poster-index)");
    await expect(register).toHaveCount(4);
    expect(await register.evaluateAll((list) => list.filter((el) => el.closest("[aria-hidden='true']")).length), "no register is hidden from assistive technology").toBe(0);

    // 05 — the heading in rows, the kicker before it, the record after it.
    await expect(page.locator(".tl-process > .tl-lead .tl-poster-kicker")).toHaveText(/Kanıtla ilerleyen üretim/);
    await expect(page.locator("#tl-process-title")).toHaveText(/Karardan parçaya: analiz, tasarım, üretim, kalite ve teslimat\./);
    await expect(page.locator(".tl-process > .tl-lead .tl-poster-byline")).toHaveText(/Kontrol planı\. Kurulum onayı\. İlk parça kaydı\. Teslim dosyası\./);

    // 08 — the heading, its second clause on the right shoulder, then the families in
    // the credits' order.
    await expect(page.locator("#tl-sectors-title")).toHaveText(/Çalıştığımız sektörler,\s*pafta pafta\./);
    const families = page.locator(".tl-sectors > .tl-lead ul.tl-credits-list");
    await expect(families).toHaveAttribute("aria-label", /\S/);
    expect(await families.locator("a").evaluateAll((links) => links.map((link) => link.getAttribute("href")))).toEqual([
      "/endustriyel/kategori/yuksek-teknoloji",
      "/endustriyel/kategori/endustriyel-sistemler",
      "/endustriyel/kategori/seri-uretim-endustriyel",
      "/endustriyel/kategori/enerji-altyapi",
    ]);
    expect(await families.locator(".tl-credits-label[data-side='start']").allTextContents()).toEqual(["01", "02", "03", "04"]);
    // Each family carries the band's own sectors filed under it, small on a shoulder:
    // right of the first two rows, left of the last two (the owner's ask, 2026-11-03).
    const sectors = await families.locator(".tl-credits-sectors").evaluateAll((spans) => spans.map((span) => ({ side: span.getAttribute("data-side"), text: span.textContent ?? "" })));
    expect(sectors.map((sector) => sector.side)).toEqual(["end", "end", "start", "start"]);
    expect(sectors[0].text).toContain("HAVACILIK & UZAY");
    expect(sectors[3].text).toContain("MADENCİLİK EKİPMANLARI");
    expect(sectors.reduce((sum, sector) => sum + sector.text.split("·").length, 0), "the thirteen sheets, each once").toBe(13);
    await expect(page.locator(".tl-sectors > .tl-lead .tl-credits-label[data-side='end']").first()).toHaveText(/pafta pafta\./i);

    // 12 — the index: topics that open the band's own questions, doors to the register.
    const topics = page.locator(".tl-faq-band > .tl-lead ol.tl-poster-index-col");
    await expect(topics).toHaveAttribute("aria-label", /\S/);
    const targets = await topics.locator("a").evaluateAll((links) => links.map((link) => link.getAttribute("href")));
    expect(targets).toHaveLength(await page.locator(".tl-faq details").count());
    for (const href of targets) await expect(page.locator(`.tl-faq details${href}`), `${href} is one of the band's questions`).toHaveCount(1);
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

  test("a topic in 12's index opens the question it names", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);
    const topic = page.locator(".tl-faq-band > .tl-lead ol.tl-poster-index-col a").nth(2);
    const target = (await topic.getAttribute("href"))!;
    await expect(page.locator(target)).not.toHaveAttribute("open", "");
    await topic.evaluate((link) => (link as HTMLAnchorElement).click());
    await expect(page.locator(target)).toHaveAttribute("open", "");
  });

});

test.describe("the leads — on the ground's seams", () => {
  test("05 and 08 ramp under their tops from 75 to 25svh, 12 steps where its top meets the reading line; the lead writes its band's ink", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);
    test.skip(!(await gated(page)), "no scroll-driven animations in this engine; each band paints its own tone");

    /* Seams 1 and 2 overlap (03 and 04 together are shorter than the reading
       zone, K-017): before 05's ramp the ground is still on its way 0B → 1A. */
    await topAt(page, ".tl-process", 0.8);
    const before = await groundNow(page);
    expect(before[0], "05 before its ramp: between 0B and 1A").toBeGreaterThanOrEqual(T0B[0]);
    expect(before[0], "05 before its ramp: between 0B and 1A").toBeLessThanOrEqual(T1A[0] + 1);
    /* Seam 2 (R2) ends at 33; seam 3 (R3, 33 → 6B) is linear between 75 and 25svh. */
    for (const seam of [{ band: ".tl-process", from: null, to: T33 }, { band: ".tl-sectors", from: T33, to: T6B }]) {
      if (seam.from) {
        const from = seam.from;
        await topAt(page, seam.band, 0.8);
        expectClose(await groundNow(page), from, `${seam.band} before the ramp`);
        await topAt(page, seam.band, 0.5);
        const half = from.map((value, i) => Math.round((value + seam.to[i]) / 2)) as Rgb;
        expectClose(await groundNow(page), half, `${seam.band} halfway`, 3);
      }
      await topAt(page, seam.band, 0.2);
      expectClose(await groundNow(page), seam.to, `${seam.band} at the ramp's end`);
      await coverWithLead(page, seam.band, 1);
      await settleState(page);
      expectClose(await groundNow(page), seam.to, `${seam.band} through the hold`);
      expectClose(await rgbOf(page, { selector: `${seam.band} > .tl-lead`, prop: "color" }), TFF, `${seam.band}: the lead's ink`);
    }

    /* Seam 6 (Z5 closes): FF until 12's top meets OÇ, D9 from there, in one step. */
    await topAt(page, ".tl-faq-band", 0.6);
    await settleState(page);
    expect(await stepsNow(page), "12 below the line: still FF").toEqual({ z4: true, z5: true, z7: false });
    expectClose(await groundNow(page), TFF, "12 below the line");
    await topAt(page, ".tl-faq-band", 0.45);
    await settleState(page);
    expectClose(await groundNow(page), TD9, "12 past the line");
    await coverWithLead(page, ".tl-faq-band", 1);
    await settleState(page);
    expectClose(await groundNow(page), TD9, "12 through the hold");
    expectClose(await rgbOf(page, { selector: ".tl-faq-band > .tl-lead", prop: "color" }), T0B, "12: the lead's ink");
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
      // The composition: 05's and 12's stair, 08's credits.
      const head = lead.querySelector<HTMLElement>(".tl-poster-stair, .tl-poster-credits")!;
      const style = getComputedStyle(head);
      const box = head.getBoundingClientRect();
      const moved = (el: Element) => { const t = getComputedStyle(el).transform; return t !== "none" && t !== "matrix(1, 0, 0, 1, 0, 0)"; };
      const parts = [
        ...head.querySelectorAll<HTMLElement>(".tl-poster-line"),
        ...lead.querySelectorAll<HTMLElement>(".tl-poster-note, .tl-poster-kicker, .tl-poster-byline, .tl-credits-label:not(:empty), .tl-poster-index-col"),
      ];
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
      expect(approach.parts[0].bottom, `${lead.ramp}: the rows' boxes never meet`).toBeLessThanOrEqual(approach.parts[1].top + 1);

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
      /* A Range sees the glyphs' advances; the oblique's last glyph leans past
         its advance, a larger share of a short row than of a long one. */
      const rows = [...lead.querySelectorAll<HTMLElement>(":is(.tl-poster-head, .tl-poster-stair, .tl-poster-credits) .tl-poster-line")]
        .filter((line) => line.dataset.fit !== "none")
        .map((line) => fillOf(line, parseFloat(line.style.getPropertyValue("--fit")), 0.06));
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

  /* THE MEASURED COMPOSITIONS (2026-11-04): the owner measured the rows against
     the face and chose its own proportion. No row is stretched, every poster is
     one size, its rows on one even pitch: 05 .88em, 08 1.078em, 12 .902em. */
  test("every poster stands at the face's own proportion, at one size, on an even pitch", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);
    test.skip((page.viewportSize()?.width ?? 0) < 1181, "the measured pitches are the twelve columns'");

    const pitches: Record<string, number> = { process: 0.88, sectors: 1.078, faq: 0.902 };
    const posters = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>(".tl-poster:not([data-poster='footer'])")].map((lead) => {
      const rows = [...lead.querySelectorAll<HTMLElement>(".tl-poster-line:not([data-fit='none'])")];
      return {
        poster: lead.dataset.poster!,
        scales: rows.map((row) => getComputedStyle(row).scale),
        sizes: rows.map((row) => parseFloat(getComputedStyle(row).fontSize)),
        tops: rows.map((row) => {
          /* The row's own place, whatever its entrance has done to it. */
          const range = document.createRange(); range.selectNodeContents(row);
          const shift = new DOMMatrixReadOnly(getComputedStyle(row).transform === "none" ? undefined : getComputedStyle(row).transform).f;
          return range.getClientRects()[0].top - shift;
        }),
      };
    }));
    expect(posters.map((poster) => poster.poster).sort()).toEqual(Object.keys(pitches).sort());
    for (const { poster, scales, sizes, tops } of posters) {
      expect(new Set(scales), `${poster}: no row is stretched`).toEqual(new Set(["none"]));
      expect(Math.max(...sizes) - Math.min(...sizes), `${poster}: one size`).toBeLessThan(0.01);
      for (let i = 1; i < tops.length; i += 1) {
        expect(Math.abs((tops[i] - tops[i - 1]) / sizes[0] - pitches[poster]), `${poster}: row ${i} on the pitch`).toBeLessThan(0.012);
      }
    }
  });

  /* THE DATUM (plan 16, the approved prototype). Late in the hold a hairline
     is drawn under the composition, a foot row above the stage's foot; it
     never crosses the type, and — drawn at the stage's foot — when the stage
     leaves with the page it is the body's top edge, the body's rules growing down from it
     (12's datum opens out of its arrow, down a leader). */
  test("the datum is drawn late in the hold, under the type, and stays as the body's top edge", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);
    test.skip(!(await scrollTimelines(page)), "no scroll-driven animations in this engine: the body's top edge is the datum at rest");

    const read = (band: string) => page.evaluate((sel) => {
      const lead = document.querySelector<HTMLElement>(`${sel} > .tl-lead`)!;
      const stage = lead.querySelector<HTMLElement>(".tl-poster-stage")!;
      const datums = [...lead.querySelectorAll<HTMLElement>(".tl-poster-datum")].filter((el) => getComputedStyle(el).display !== "none");
      const scale = (el: Element) => { const t = getComputedStyle(el).transform; return t === "none" ? 1 : new DOMMatrixReadOnly(t).a; };
      /* A row's ink ends near its baseline: the face's content area is 1em,
         its baseline .75em down, its cedilla .13em under that. The small
         register's blocks stand as they are. */
      const rowInk = [...lead.querySelectorAll<HTMLElement>(".tl-poster-line")].map((el) => {
        const range = document.createRange(); range.selectNodeContents(el);
        return Math.max(...[...range.getClientRects()].map((r) => r.top + 0.88 * r.height));
      });
      const ink = [...rowInk, ...[...lead.querySelectorAll<HTMLElement>(".tl-poster-note, .tl-poster-kicker, .tl-poster-byline, .tl-credits-label, .tl-credits-sectors, .tl-poster-index-col")]
        .map((el) => el.getBoundingClientRect().bottom)];
      const body = lead.parentElement!.querySelector<HTMLElement>(":scope > .tl-lead ~ div")!;
      const box = (el: Element) => el.getBoundingClientRect();
      return {
        scales: datums.map(scale),
        datumTop: Math.min(...datums.map((el) => box(el).top)),
        datumLeft: Math.min(...datums.map((el) => box(el).left)),
        datumRight: Math.max(...datums.map((el) => box(el).right)),
        stageLeft: box(stage).left,
        stageRight: box(stage).right,
        stageBottom: box(stage).bottom,
        inkBottom: Math.max(...ink),
        bodyTop: box(body).top,
      };
    }, band);

    for (const lead of STAGED) {
      await coverWithLead(page, lead.band, lead.seat + 0.02);
      const before = await read(lead.band);
      for (const scale of before.scales) expect(scale, `${lead.ramp}: not yet drawn as the hold begins`).toBeLessThan(0.05);

      await coverWithLead(page, lead.band, 0.99);
      const drawn = await read(lead.band);
      for (const scale of drawn.scales) expect(scale, `${lead.ramp}: drawn by the hold's end`).toBeGreaterThan(0.98);
      expect(Math.abs(drawn.datumLeft - drawn.stageLeft), `${lead.ramp}: from the rail`).toBeLessThanOrEqual(1);
      expect(Math.abs(drawn.datumRight - drawn.stageRight), `${lead.ramp}: to the sheet's edge`).toBeLessThanOrEqual(1);
      expect(drawn.datumTop, `${lead.ramp}: under the type, never through it`).toBeGreaterThan(drawn.inkBottom);
      expect(drawn.datumTop, `${lead.ramp}: on the stage`).toBeLessThan(drawn.stageBottom);

      await coverWithLead(page, lead.band, 1.3);
      const released = await read(lead.band);
      // Drawn at the stage's foot: when the stage leaves, it is the body's top edge.
      expect(Math.abs(released.bodyTop - released.datumTop - 1), `${lead.ramp}: it stays as the body's top edge`).toBeLessThanOrEqual(1.5);
    }
  });

  test("the body's vertical rules grow down from the datum, and the sheet number travels with its band", async ({ page }) => {
    const viewport = page.viewportSize()!;
    await gotoAndSettle(page, "/");
    await landingReady(page);
    test.skip(!(await scrollTimelines(page)), "no scroll-driven animations in this engine");

    // EXTENSION LINES — on the twelve columns only, where the rules stand upright.
    if (viewport.width >= 1181) {
      const lines = (band: string) => page.evaluate((sel) => [...document.querySelectorAll<HTMLElement>(`${sel} .tl-lead-ext > i`)].map((line) => {
        const t = getComputedStyle(line).transform;
        return { display: getComputedStyle(line).display, scale: t === "none" ? 1 : new DOMMatrixReadOnly(t).d };
      }), band);
      await coverWithLead(page, ".tl-process", 0.99);
      // They start as the body comes on screen, under the datum's end.
      for (const line of await lines(".tl-process")) expect(line.scale, "05: barely begun while the poster holds").toBeLessThan(0.2);
      await coverWithLead(page, ".tl-process", 1.75);
      const grown = await lines(".tl-process");
      expect(grown.length, "05: the three step rules").toBe(3);
      for (const line of grown) expect(line.scale, "05: grown once the body is in").toBeGreaterThan(0.98);
      expect(await page.locator(".tl-process-body > ol > li").first().evaluate((li) => getComputedStyle(li).getPropertyValue("--sep").trim()), "the rule it stands for is clear").toBe("transparent");
    }

    // THE SHEET NUMBER — held under the header while its band passes.
    const header = await page.locator("[data-fullscreen-header]").evaluate((element) => element.getBoundingClientRect().height);
    for (const p of [0.3, 0.9, 1.2]) {
      await coverWithLead(page, ".tl-process", p);
      const top = await page.locator(".tl-process > .tl-band-index > span").evaluate((span) => span.getBoundingClientRect().top);
      expect(top, `05 at ${p}: its number stays under the header`).toBeGreaterThanOrEqual(header);
      expect(top, `05 at ${p}: its number stays under the header`).toBeLessThanOrEqual(header + 32);
    }
  });

  test("a deep link lands at the lead's start, in the ink of the tone behind it", async ({ page }) => {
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
    expectClose(await rgbOf(page, { selector: ".tl-faq-band > .tl-lead", prop: "color" }), T0B, "#sss: the ink has not turned");
    expect((await groundNow(page))[0], "#sss: the ground is still on the light side of bronze").toBeGreaterThan(170);
  });
});

test.describe("the leads — at rest", () => {
  /* The footer's lead is not here: at rest its statement is placed in its
     seat in the conversion row and the lead is the ramp alone
     (`e2e/footer-lead-travel.spec.ts`). */
  test("reduced motion: the lead paints no ground of its own, the poster stands on its plateau, nothing is held and nothing moves", async ({ page }) => {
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
      const small = [...lead.querySelectorAll<HTMLElement>(".tl-poster-note, .tl-poster-kicker, .tl-poster-byline, .tl-credits-label:not(:empty), .tl-poster-index-col")];
      const ink = (el: Element) => { const range = document.createRange(); range.selectNodeContents(el); return range.getBoundingClientRect(); };
      const parts = [lead.querySelector(".tl-lead-title")!, ...small].map((el) => el.getBoundingClientRect());
      return {
        ramp: (lead as HTMLElement).dataset.ramp,
        held: getComputedStyle(stage).position,
        animated: [lead, ...lines, ...small, ...lead.querySelectorAll(".tl-poster-datum, .tl-poster-leader")].filter((el) => getComputedStyle(el).animationName !== "none").length,
        moved: [...lines, ...small].filter((el) => getComputedStyle(el).transform !== "none").length,
        datum: [...lead.querySelectorAll(".tl-poster-datum, .tl-poster-leader")].filter((el) => getComputedStyle(el).display !== "none").length,
        ground: style.backgroundColor,
        /* Its one image is the rail's rule: no ramp. */
        images: style.backgroundImage.split("linear-gradient(").length - 1,
        /* The plateau lies between the two legs (`--lead-pad`, the lead's padding). */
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
      expect(state.datum, `${state.ramp}: at rest the datum is the body's top edge, not drawn on the stage`).toBe(0);
      expect(state.ground, `${state.ramp}: no ground of its own`).toBe("rgba(0, 0, 0, 0)");
      expect(state.images, `${state.ramp}: the rail's rule and nothing else`).toBe(1);
      expect(state.overflow, `${state.ramp}: no row's ink passes its box`).toBe(0);
      expect(state.top, `${state.ramp}: the poster starts on the plateau`).toBeGreaterThanOrEqual(state.pad - 0.005);
      expect(state.bottom, `${state.ramp}: the poster ends on the plateau`).toBeLessThanOrEqual(1 - state.pad + 0.005);
    }
  });
});

test.describe("the rail instrument stands on the ground", () => {
  test("it has no plate of its own, and draws in the line of the band under A-A", async ({ page }) => {
    const viewport = page.viewportSize();
    test.skip(!viewport || viewport.width < 1181 || viewport.height < 720, "the instrument is part of the rich profile only");
    await gotoAndSettle(page, "/");
    await landingReady(page);
    test.skip(!(await scrollTimelines(page)), "no scroll-driven animations in this engine");
    const instrument = page.locator(".tl-aa");
    await expect(instrument).toHaveCount(1);
    const ink = () => rgbOf(page, { selector: ".tl-aa", prop: "color" });

    expect(await instrument.evaluate((node) => getComputedStyle(node, "::before").backgroundColor)).toBe("rgba(0, 0, 0, 0)");

    const under = async (selector: string) => {
      const y = await page.evaluate((sel) => {
        const element = document.querySelector<HTMLElement>(sel)!;
        return element.getBoundingClientRect().top + window.scrollY + Math.min(element.offsetHeight / 2, 200) - window.innerHeight * 0.75;
      }, selector);
      await jumpTo(page, y);
    };
    /* The band's meaningful line in its ink state (`datumTone`): D9 over 33 and
       6B, 6B over the others, FF where the band reads dark-single, 0B where it
       reads light-single. */
    await under(".tl-root .tl-process-body");
    await settleState(page);
    expectClose(await ink(), TD9, "over 05 (33, its scheme)");
    await topAt(page, ".tl-root .tl-manifesto", 0.4);
    await settleState(page);
    expectClose(await ink(), T6B, "over 09 (D9, its scheme)");
    await under(".tl-root .tl-faq-body");
    await settleState(page);
    expectClose(await ink(), T6B, "over 12's body (D9, its scheme)");
    await coverWithLead(page, ".tl-sectors", 1);
    await settleState(page);
    expectClose(await ink(), TFF, "over 08, dark-single");

    // And back over all of it.
    await jumpTo(page, 0);
    await settleState(page);
    expectClose(await ink(), T6B, "home again (0B, its scheme)");
  });
});
