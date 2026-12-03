import { expect, type Page } from "@playwright/test";

/* Shared by the specs of the landing's ground (`landing-tones.spec.ts`,
   `ground-state.spec.ts`, `landing-acts.spec.ts`): SANAT-YONU §2.4, U04. */

export type Rgb = [number, number, number];

export const HEX = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
export const T = { "0b": HEX("#0b0b0b"), "1a": HEX("#1a1a1a"), "33": HEX("#333333"), "6b": HEX("#6b6b6b"), d9: HEX("#d9d9d9"), ff: HEX("#ffffff") } as const;

/** The gate `landing-tones.css` and `ground-state.ts` share. */
export const GATE = "(animation-timeline: view()) and (timeline-scope: --a)";
export const gated = (page: Page) => page.evaluate((gate) => CSS.supports(gate), GATE);

/** WCAG 2.x contrast of two sRGB colours. */
export const contrast = (a: number[], b: number[]) => {
  const lum = (rgb: number[]) => {
    const f = (v: number) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

/** Jumps the document to `y` — through Lenis where the rich profile runs it,
 *  since Lenis would otherwise ease back to its own target — and waits there. */
export async function jumpTo(page: Page, y: number) {
  await expect.poll(() => page.evaluate((target) => {
    const top = Math.min(Math.max(0, target), document.documentElement.scrollHeight - window.innerHeight);
    if (Math.abs(window.scrollY - top) > 1) {
      const lenis = (window as Window & { __lenis?: { resize?: () => void; scrollTo: (to: number, options: { immediate: boolean; force: boolean }) => void } }).__lenis;
      if (lenis) { lenis.resize?.(); lenis.scrollTo(top, { immediate: true, force: true }); } else window.scrollTo({ top, behavior: "instant" });
    }
    return Math.abs(window.scrollY - top);
  }, y), { timeout: 5_000 }).toBeLessThanOrEqual(1);
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

/** Scrolls so `selector`'s top edge (plus `offset` px) stands at `fraction` of
 *  the screen's height. Three passes: the bands above lay out as they come near
 *  (`content-visibility`) and move it. */
export async function placeAt(page: Page, selector: string, fraction: number, offset = 0) {
  for (let pass = 0; pass < 3; pass += 1) {
    const y = await page.evaluate(([sel, f, o]) => {
      const node = document.querySelector<HTMLElement>(sel as string);
      if (!node) throw new Error(`no ${sel}`);
      return node.getBoundingClientRect().top + window.scrollY + (o as number) - (f as number) * window.innerHeight;
    }, [selector, fraction, offset] as const);
    await jumpTo(page, y);
  }
}

/** The fixed ground as the screen shows it: the base and its six layers, composited. */
export const groundNow = (page: Page) => page.evaluate((): Rgb => {
  const ground = document.querySelector<HTMLElement>(".tl-ground");
  const parse = (value: string) => (value.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
  let colour = ground ? parse(getComputedStyle(ground).backgroundColor) : [11, 11, 11];
  for (const layer of document.querySelectorAll(".tl-ground > [data-l]")) {
    const style = getComputedStyle(layer);
    const alpha = parseFloat(style.opacity);
    const rgb = parse(style.backgroundColor);
    colour = colour.map((value, i) => value + (rgb[i] - value) * alpha);
  }
  return colour.map(Math.round) as Rgb;
});

/** The applied steps, as the layers show them. */
export const stepsNow = (page: Page) => page.evaluate(() => {
  const on = (name: string) => document.querySelector(`.tl-ground > [data-l="${name}"]`)?.getAttribute("data-on") === "1";
  return { z4: on("z4"), z5: on("z5"), z7: on("z7") };
});

/**
 * THE GATE'S FALLBACK, SIMULATED (uygulama-paketi U04; C060: no Chrome flag
 * closes the gate). Before any page script: `CSS.supports` answers no to every
 * scroll-timeline question and the two timeline interfaces are gone, as in an
 * engine without them (Firefox ESR, Safari 18). After load, `stripTimelineRules`
 * removes every `@supports` block that asks for them, so the fallback rules —
 * the unconditional ones — are what paints.
 */
export async function simulateNoGate(page: Page) {
  await page.addInitScript(() => {
    const timelines = /animation-timeline|timeline-scope|view-timeline|scroll-timeline/;
    const native = CSS.supports.bind(CSS) as (a: string, b?: string) => boolean;
    (CSS as { supports: (a: string, b?: string) => boolean }).supports = (a: string, b?: string) => {
      if (timelines.test(b === undefined ? a : `${a}:${b}`)) return false;
      return b === undefined ? native(a) : native(a, b);
    };
    const scope = window as unknown as Record<string, unknown>;
    delete scope.ViewTimeline;
    delete scope.ScrollTimeline;
  });
}

/**
 * The gate alone closed, as uygulama-paketi U04 defines the simulation: the
 * script's own question (`CSS.supports(GATE)`) answers no, so the state machine
 * never starts, and `stripGateRules` removes the ground's `@supports` block, so
 * every band paints its reading tone. Everything else runs as it would.
 */
export async function closeGate(page: Page) {
  await page.addInitScript((gate) => {
    const native = CSS.supports.bind(CSS) as (a: string, b?: string) => boolean;
    (CSS as { supports: (a: string, b?: string) => boolean }).supports = (a: string, b?: string) =>
      (b === undefined && a === gate ? false : b === undefined ? native(a) : native(a, b));
  }, GATE);
}

export const stripGateRules = (page: Page) => page.evaluate(() => {
  let removed = 0;
  const walk = (owner: CSSStyleSheet | CSSGroupingRule) => {
    for (let i = owner.cssRules.length - 1; i >= 0; i -= 1) {
      const rule = owner.cssRules[i];
      if (rule instanceof CSSSupportsRule && rule.conditionText.includes("timeline-scope")) {
        owner.deleteRule(i);
        removed += 1;
      } else if (rule instanceof CSSGroupingRule) walk(rule);
    }
  };
  for (const sheet of document.styleSheets) {
    try { walk(sheet); } catch { /* a sheet from another origin has no rules to read */ }
  }
  return removed;
});

export const stripTimelineRules = (page: Page) => page.evaluate(() => {
  const timelines = /animation-timeline|timeline-scope|view-timeline|scroll-timeline/;
  let removed = 0;
  const walk = (owner: CSSStyleSheet | CSSGroupingRule) => {
    for (let i = owner.cssRules.length - 1; i >= 0; i -= 1) {
      const rule = owner.cssRules[i];
      if (rule instanceof CSSSupportsRule && timelines.test(rule.conditionText) && !/^\s*not\b/.test(rule.conditionText)) {
        owner.deleteRule(i);
        removed += 1;
      } else if (rule instanceof CSSGroupingRule) walk(rule);
    }
  };
  for (const sheet of document.styleSheets) {
    try { walk(sheet); } catch { /* a sheet from another origin has no rules to read */ }
  }
  return removed;
});

/**
 * Every visible text in the bands that intersect the screen, against what it
 * stands on: the nearest box with a background of its own, or — where the
 * bands are transparent — the fixed ground (`ground`). Large text (≥ 24 px, or
 * ≥ 18.66 px bold) needs 3:1, the rest 4.5:1. A colour with alpha fails as such.
 */
export const textOnScreen = (page: Page, ground: Rgb | null) => page.evaluate((under) => {
  /* Any CSS colour (rgb, color(srgb), oklab from a color-mix) to sRGB bytes and alpha, through a canvas. */
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  const parse = (value: string) => {
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = "rgba(0, 0, 0, 0)";
    context.fillStyle = value;
    context.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
    return { rgb: [r, g, b], alpha: a / 255 };
  };
  const out: { text: string; band: string; rgb: number[]; on: number[]; alpha: number; large: boolean }[] = [];
  const vh = window.innerHeight;
  const bands = [...document.querySelectorAll<HTMLElement>(".tl-root .tl-band")].filter((band) => {
    const box = band.getBoundingClientRect();
    return box.bottom > 0 && box.top < vh;
  });
  for (const band of bands) {
    const walker = document.createTreeWalker(band, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      const text = node.textContent?.trim();
      const parent = node.parentElement;
      if (!text || !parent) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const box = range.getBoundingClientRect();
      if (box.width < 1 || box.height < 1 || box.bottom <= 0 || box.top >= vh) continue;
      const style = getComputedStyle(parent);
      if (style.visibility !== "visible") continue;
      /* Not painted: transparent, undisplayed, or a screen reader's only (a box of 1 px that clips). */
      let hidden = false;
      for (let el: HTMLElement | null = parent; el && el !== band.parentElement; el = el.parentElement) {
        const s = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        if (parseFloat(s.opacity) === 0 || s.display === "none" || s.clip !== "auto" || ((r.width <= 1 || r.height <= 1) && /hidden|clip/.test(s.overflow))) { hidden = true; break; }
      }
      if (hidden) continue;
      /* What it stands on: the translucent boxes under it, composited down to the
         first opaque one, or to the ground where the bands are transparent. */
      const layers: { rgb: number[]; alpha: number }[] = [];
      let base: number[] | null = null;
      for (let el: HTMLElement | null = parent; el && !el.classList.contains("tl-root"); el = el.parentElement) {
        const bg = parse(getComputedStyle(el).backgroundColor);
        if (bg.alpha >= 1) { base = bg.rgb; break; }
        if (bg.alpha > 0) layers.push(bg);
      }
      if (!base) base = under;
      if (!base) continue;
      const on = layers.reverse().reduce((below, layer) => below.map((value, i) => value + (layer.rgb[i] - value) * layer.alpha), base).map(Math.round);
      /* SVG type is painted by its fill; HTML type by its text fill colour. */
      const svg = parent instanceof SVGElement;
      if (svg && (style.fill === "none" || style.fill.startsWith("url("))) continue;
      const colour = parse(svg ? style.fill : style.webkitTextFillColor || style.color);
      if (colour.alpha === 0) continue;
      const size = parseFloat(style.fontSize);
      const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
      out.push({ text: text.slice(0, 32), band: band.className.split(" ").find((c) => c !== "tl-band") ?? band.className, rgb: colour.rgb, on, alpha: colour.alpha, large });
    }
  }
  return out;
}, ground);

/** The texts of `textOnScreen` that fall short. */
export const shortfalls = (texts: Awaited<ReturnType<typeof textOnScreen>>) => texts
  .filter((t) => t.alpha < 1 || contrast(t.rgb, t.on) < (t.large ? 3 : 4.5))
  .map((t) => `${t.band} "${t.text}" rgb(${t.rgb}) a${t.alpha} on rgb(${t.on}) ${contrast(t.rgb, t.on).toFixed(2)}:1`);
