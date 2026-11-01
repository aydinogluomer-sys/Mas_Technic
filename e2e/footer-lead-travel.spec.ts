import { expect, test, type Page } from "@playwright/test";
import { gotoAndSettle, landingReady } from "./helpers";

/**
 * THE FOOTER'S CLOSING STATEMENT TRAVELS (`src/components/shell/lead-travel.ts`).
 *
 * "Toleransı siz yazın, / gerisini ölçelim." does not leave the screen. Read
 * by scrolling through the footer's lead, step by step:
 *
 *   TEMAS    the first line rises to a datum just under the fixed header and
 *            never goes under it; it holds there a moment, pressed into the
 *            column;
 *   TAŞIMA   it is then dragged down while the page scrolls on;
 *   GEÇME    the second line meets it and stays under it, on the same edge;
 *   OTURMA   the block seats in the conversion row's first cell, smaller than
 *            it travelled: beside the actions its two lines span the two
 *            buttons (top with the first, bottom with the last); where the
 *            cells stack it sits just above them, on their left edge. From
 *            there it leaves with the page.
 *
 * Scrolling back rewinds it. Readers who reduce motion get the lead at rest.
 */

const ROUTES = ["/sss", "/"] as const;

interface Frame {
  scrollY: number;
  vh: number;
  header: number;
  colLeft: number;
  colRight: number;
  /** The seat cell's content box, and the actions' first and last buttons. */
  seat: { left: number; right: number; bottom: number };
  buttons: { top: number; bottom: number; left: number };
  beside: boolean;
  lines: Array<{ top: number; bottom: number; left: number; right: number; height: number }>;
}

/** Jumps to `y` (through Lenis where it runs) and waits for two frames. */
async function jumpTo(page: Page, y: number) {
  await expect.poll(() => page.evaluate((target) => {
    const top = Math.min(Math.max(0, target), document.documentElement.scrollHeight - window.innerHeight);
    if (Math.abs(window.scrollY - top) > 1) {
      const lenis = (window as Window & { __lenis?: { resize?: () => void; scrollTo: (to: number, options: { immediate: boolean; force: boolean }) => void } }).__lenis;
      lenis?.resize?.();
      lenis?.scrollTo(top, { immediate: true, force: true });
      if (Math.abs(window.scrollY - top) > 1) window.scrollTo({ top, behavior: "instant" });
    }
    return Math.abs(window.scrollY - top);
  }, y), { timeout: 5_000 }).toBeLessThanOrEqual(1);
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

const read = (page: Page) => page.evaluate((): Frame => {
  const lead = document.querySelector<HTMLElement>("footer.tl-footer > .tl-lead")!;
  const title = lead.querySelector<HTMLElement>(".tl-lead-title")!;
  const style = getComputedStyle(title);
  const box = title.getBoundingClientRect();
  const seat = document.querySelector<HTMLElement>("footer.tl-footer [data-footer-seat]")!;
  const actions = document.querySelector<HTMLElement>("footer.tl-footer [data-footer-cta]")!;
  const cell = seat.getBoundingClientRect();
  const cellStyle = getComputedStyle(seat);
  const first = actions.firstElementChild!.getBoundingClientRect();
  const last = actions.lastElementChild!.getBoundingClientRect();
  return {
    scrollY: window.scrollY,
    vh: window.innerHeight,
    header: document.querySelector<HTMLElement>("[data-fullscreen-header]")!.getBoundingClientRect().bottom,
    colLeft: box.left + parseFloat(style.paddingLeft),
    colRight: box.right - parseFloat(style.paddingRight),
    seat: {
      left: cell.left + parseFloat(cellStyle.paddingLeft),
      right: cell.right - parseFloat(cellStyle.paddingRight),
      bottom: cell.bottom - parseFloat(cellStyle.paddingBottom),
    },
    buttons: { top: first.top, bottom: last.bottom, left: first.left },
    beside: actions.getBoundingClientRect().left >= cell.right - 1,
    lines: [...lead.querySelectorAll<HTMLElement>(".tl-lead-line")].map((line) => {
      const r = line.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, height: r.height };
    }),
  };
});

/** Scrolls through the lead from its top at the screen's top to as far as the page goes, reading each step. */
async function walk(page: Page) {
  // Bands above may render as the lead comes near (`content-visibility`) and
  // move it: settle on the lead's start before walking, as the landing's specs do.
  const leadTop = () => page.evaluate(() => document.querySelector<HTMLElement>("footer.tl-footer > .tl-lead")!.getBoundingClientRect().top + window.scrollY);
  for (let pass = 0, top = await leadTop(); pass < 5; pass += 1) {
    await jumpTo(page, top);
    const next = await leadTop();
    if (Math.abs(next - top) <= 1) break;
    top = next;
  }
  const { start, end, step } = await page.evaluate(() => {
    const lead = document.querySelector<HTMLElement>("footer.tl-footer > .tl-lead")!;
    const top = lead.getBoundingClientRect().top + window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    return { start: top, end: Math.min(top + lead.offsetHeight, max), step: Math.round(window.innerHeight * 0.025) };
  });
  const frames: Frame[] = [];
  for (let y = start; y <= end; y += step) {
    await jumpTo(page, y);
    frames.push(await read(page));
  }
  return frames;
}

/** The statement in its seat: the conversion row's first cell, aligned with the actions. */
function expectSeated(frame: Frame) {
  const [line1, line2] = frame.lines;
  expect(Math.abs(line2.top - line1.bottom), "one block").toBeLessThanOrEqual(2);
  expect(Math.abs(line1.left - frame.seat.left), "on the seat's edge").toBeLessThanOrEqual(2);
  for (const line of frame.lines) expect(line.right, "inside the seat").toBeLessThanOrEqual(frame.seat.right + 1);
  if (frame.beside) {
    // Its two lines span the two buttons — centred on them where the cell is too narrow for that.
    const span = frame.buttons.bottom - frame.buttons.top;
    const centre = (line1.top + line2.bottom) / 2 - (frame.buttons.top + frame.buttons.bottom) / 2;
    expect(Math.abs(centre), "centred on the buttons").toBeLessThanOrEqual(2);
    expect(line2.bottom - line1.top, "no taller than the buttons").toBeLessThanOrEqual(span + 2);
    const narrow = Math.max(line1.right, line2.right) >= frame.seat.right - 2;
    if (!narrow) {
      expect(Math.abs(line1.top - frame.buttons.top), "top with the first button").toBeLessThanOrEqual(2);
      expect(Math.abs(line2.bottom - frame.buttons.bottom), "bottom with the last button").toBeLessThanOrEqual(2);
    }
  } else {
    expect(Math.abs(line2.bottom - frame.seat.bottom), "just above the buttons").toBeLessThanOrEqual(2);
    expect(line2.bottom, "above the buttons").toBeLessThanOrEqual(frame.buttons.top);
    expect(Math.abs(line1.left - frame.buttons.left), "on the buttons' left edge").toBeLessThanOrEqual(2);
  }
}

for (const route of ROUTES) {
  test(`${route}: the closing statement touches the datum, is dragged down, takes its second line and seats`, async ({ page }) => {
    await gotoAndSettle(page, route);
    if (route === "/") await landingReady(page);
    const lead = page.locator("footer.tl-footer > .tl-lead[data-ramp='4-1']");
    await expect(lead).toHaveCount(1);
    test.skip(!(await page.evaluate(() => "ViewTimeline" in window)), "no scroll-driven animations in this engine: the lead is drawn at rest");
    // Nothing is measured while the footer is far: the travel attaches as the lead comes within a screen.
    await expect(lead).not.toHaveAttribute("data-travel", "");
    /* Approached in passes: bands skipped by `content-visibility: auto` stand
       at placeholder heights until they are near, so the footer's position
       moves as a jump lays them out. */
    for (let pass = 0; pass < 4; pass += 1) {
      const y = await page.evaluate(() => document.querySelector<HTMLElement>("footer.tl-footer > .tl-lead")!.getBoundingClientRect().top + window.scrollY - window.innerHeight);
      if (Math.abs(y - (await page.evaluate(() => window.scrollY))) <= 2) break;
      await jumpTo(page, y);
    }
    await expect(lead).toHaveAttribute("data-travel", "");

    const frames = await walk(page);
    const docTop = (frame: Frame, i: number) => frame.lines[i].top + frame.scrollY;

    // OTURMA is where the block stops moving against the page: find it from the end.
    const last = frames[frames.length - 1];
    let seated = frames.length - 1;
    while (seated > 0 && Math.abs(docTop(frames[seated - 1], 0) - docTop(last, 0)) <= 1) seated -= 1;
    expect(seated, "the block is seated before the page ends, and stays").toBeLessThan(frames.length - 3);

    const travelling = frames.slice(0, seated).filter((frame) => frame.lines[0].bottom > 0 && frame.lines[0].top < frame.vh);
    const highest = Math.min(...travelling.map((frame) => frame.lines[0].top));
    const touch = travelling.findIndex((frame) => frame.lines[0].top <= highest + 1);
    const header = frames[0].header;

    // TEMAS — right up to the header, never under it, held there, pressed into the column.
    for (const frame of travelling) {
      expect(frame.lines[0].top, "the first line never goes under the header").toBeGreaterThanOrEqual(frame.header - 1);
    }
    expect(highest, "it rises right up to the header").toBeLessThanOrEqual(header + frames[0].vh * 0.06);
    expect(travelling.filter((frame) => Math.abs(frame.lines[0].top - highest) <= 1).length, "it holds at the datum while pressed").toBeGreaterThanOrEqual(2);
    for (const frame of travelling.slice(touch + 6)) {
      expect(frame.lines[0].right, "pressed into the column").toBeLessThanOrEqual(frame.colRight + 1);
    }
    /* From the touch on the block stays on the column: the first line keeps
       its left edge until it seats (the poster's first row is a tier narrower
       than the column — held by its right edge it swung across and back,
       2026-11-01), and no line passes the column's right edge. */
    const restLeft = Math.max(frames[0].colLeft, last.seat.left);
    for (const frame of travelling.slice(touch)) {
      expect(frame.lines[0].left, "the first line keeps its left edge").toBeGreaterThanOrEqual(frame.colLeft - 2);
      expect(frame.lines[0].left, "the first line keeps its left edge").toBeLessThanOrEqual(restLeft + 2);
      for (const line of frame.lines) expect(line.right, "no line passes the column").toBeLessThanOrEqual(frame.colRight + 1);
    }

    // TAŞIMA — after the touch it is dragged down while the page scrolls on.
    const lowest = Math.max(...travelling.slice(touch).map((frame) => frame.lines[0].top));
    expect(lowest - highest, "dragged down after the touch").toBeGreaterThan(frames[0].vh * 0.1);

    // GEÇME — from some step on, the second line sits under the first, on its edge.
    const stacked = (frame: Frame) =>
      Math.abs(frame.lines[1].top - frame.lines[0].bottom) <= 3 && Math.abs(frame.lines[1].left - frame.lines[0].left) <= 2;
    let taken = frames.length - 1;
    while (taken > 0 && stacked(frames[taken - 1])) taken -= 1;
    expect(taken, "the second line is taken before the block seats").toBeLessThan(seated);
    expect(frames[taken].lines[1].top, "and is taken on the screen").toBeLessThan(frames[taken].vh);

    // OTURMA — in the conversion row's first cell, aligned with the actions.
    expectSeated(last);
    expect(last.lines[0].height, "smaller in its seat than where it touched").toBeLessThanOrEqual(travelling[touch].lines[0].height + 1);

    // Scrolling back rewinds it: the touch reads the same on the way back.
    await jumpTo(page, frames[0].scrollY);
    await jumpTo(page, travelling[touch].scrollY);
    const again = await read(page);
    expect(Math.abs(again.lines[0].top - travelling[touch].lines[0].top), "rewound to the touch").toBeLessThanOrEqual(1);
    expect(Math.abs(again.lines[0].left - travelling[touch].lines[0].left), "rewound to the touch").toBeLessThanOrEqual(1);
  });
}

for (const route of ROUTES) {
  test(`${route}, reduced motion: the statement is placed in its seat with no motion, the lead is the ramp alone`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoAndSettle(page, route);
    if (route === "/") await landingReady(page);
    const lead = page.locator("footer.tl-footer > .tl-lead[data-ramp='4-1']");
    await expect(lead).toHaveCount(1);
    await expect(lead).not.toHaveAttribute("data-seated", "");
    await page.locator("footer.tl-footer [data-footer-cta]").scrollIntoViewIfNeeded();
    await expect(lead).toHaveAttribute("data-seated", "");
    await expect(lead).not.toHaveAttribute("data-travel", "");
    expect(await lead.evaluate((element) => element.getAnimations({ subtree: true }).filter((animation) => !(animation instanceof CSSTransition)).length), "nothing animates").toBe(0);
    // The seat follows the layout once it settles (reduced motion turns every style change into a .01ms transition).
    await expect.poll(async () => {
      const frame = await read(page);
      return Math.abs(frame.lines[1].top - frame.lines[0].bottom) <= 2 && Math.abs(frame.lines[0].left - frame.seat.left) <= 2;
    }, { timeout: 5_000 }).toBe(true);
    const seated = await read(page);
    expectSeated(seated);
    /* The seat cap holds through the poster markup: the rows carry the size
       and `lead-travel.ts` reads it there, so where the cells stack a seated
       line is at most the seat size plus its .88 box and overhang spacers
       (2026-10-30). Beside the actions the buttons' span sets the size
       (2026-11-01), and `expectSeated` holds the block to it. */
    const seatSize = await lead.evaluate((element) => parseFloat(getComputedStyle(element).getPropertyValue("--lead-seat-size")));
    expect(seatSize, "the seat size is registered").toBeGreaterThan(0);
    if (!seated.beside) for (const line of seated.lines) expect(line.height, "a seated line is no taller than the seat size allows").toBeLessThanOrEqual(seatSize * 1.2 + 2);
    // The lead keeps only the ramp between the acts: no text stands in it.
    const ramp = await lead.evaluate((element) => ({ drawn: getComputedStyle(element).backgroundImage.includes("linear-gradient"), height: element.getBoundingClientRect().height, vh: window.innerHeight }));
    expect(ramp.drawn, "the ramp is drawn").toBe(true);
    expect(ramp.height, "the ramp alone, no plateau for text").toBeLessThan(ramp.vh * 0.5);
  });
}
