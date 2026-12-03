import { expect, test, type Page } from "@playwright/test";
import { gotoAndSettle, landingReady } from "../helpers";
import {
  GROUND_BANDS,
  LOCK_CHANGES,
  LOCK_FRAME_MS,
  LOCK_WINDOW_MS,
  datumTone,
  groundTone,
  inkFor,
  lockDecision,
  wantedSteps,
  type Ink,
  type Passed,
  type Steps,
  type Tone,
} from "../../src/components/technical-landing/ground-state";
import { T, contrast, gated, groundNow, jumpTo, placeAt, shortfalls, simulateNoGate, stepsNow, stripTimelineRules, textOnScreen, type Rgb } from "./ground-helpers";

/**
 * THE GROUND'S STATE (`src/components/technical-landing/ground-state.ts`,
 * SANAT-YONU §2.4 «Durum makinesi», «Mürekkep durumları»; uygulama-paketi U04).
 *
 * Seven opaque layers: the base 0B, three ramps on the view timelines of 03,
 * 05 and 08, and three steps (Z4 D9, Z5 FF, Z7 0B) that only a state machine
 * switches — forward at the reading line OÇ (50svh), back at OÇ + ½h, never
 * more than three visible changes in a second. The ink of each band near the
 * screen follows the state: its scheme on its own side, single-ink on the
 * other. Where scroll timelines are missing nothing of this runs.
 */

const TONE_RGB: Record<Tone, Rgb> = T;
const H = 0.125; /* h = 12.5svh */

/** §2.4's role table: ink / body / meta on each reading tone, in the scheme. */
const SCHEME_ROLES: Record<Tone, Tone[]> = {
  "0b": ["ff", "d9", "d9"],
  "1a": ["ff", "d9", "d9"],
  "33": ["ff", "d9", "d9"],
  "6b": ["ff", "ff", "ff"],
  d9: ["0b", "1a", "33"],
  ff: ["0b", "1a", "33"],
};
const rolesOf = (read: Tone, ink: Ink): Tone[] => (ink === "k1" ? ["ff", "ff", "ff"] : ink === "a1" ? ["0b", "0b", "0b"] : SCHEME_ROLES[read]);

/** The markers in page order and the state after each, forward. */
const ORDER: (keyof Passed)[] = ["m08", "m09", "m10", "m12", "m14"];
const passedUpTo = (count: number): Passed => Object.fromEntries(ORDER.map((name, i) => [name, i < count])) as Passed;

test.describe("the state, as pure logic", () => {
  test("forward, the steps give the reading tones of 08 to 14, and nothing else", () => {
    const tones = [0, 1, 2, 3, 4, 5].map((count) => groundTone(wantedSteps(passedUpTo(count))));
    /* none · 08 passed · 09 (Z4) · 10 (Z5) · 12 (Z6) · 14 (Z7) */
    expect(tones).toEqual(["6b", "6b", "d9", "ff", "d9", "0b"]);
    expect(wantedSteps(passedUpTo(0))).toEqual({ z4: false, z5: false, z7: false });
    expect(wantedSteps(passedUpTo(5))).toEqual({ z4: true, z5: false, z7: true });
  });

  test("the ink rule: scheme on its own side, single-ink on the other, the dark-single from 08's top for 05 on", () => {
    const at = (count: number) => {
      const passed = passedUpTo(count);
      const steps = wantedSteps(passed);
      return Object.fromEntries(GROUND_BANDS.map((band, index) => [band.no, inkFor(band.read, index, steps, passed.m08)]));
    };
    /* Before 08: every dark band reads its scheme; a light band near is dark-single. */
    expect(at(0)).toMatchObject({ "02": "scheme", "05": "scheme", "07": "scheme", "08": "scheme", "09": "k1" });
    /* 08's top at OÇ: 05–08 turn dark-single; 03–04 keep their scheme. */
    expect(at(1)).toMatchObject({ "03": "scheme", "04": "scheme", "05": "k1", "07": "k1", "08": "k1", "09": "k1" });
    /* Z4: light. Every dark band is light-single, every light band reads its scheme. */
    for (const count of [2, 3, 4]) {
      expect(at(count), `after ${ORDER[count - 1]}`).toMatchObject({ "07": "a1", "08": "a1", "09": "scheme", "10": "scheme", "12": "scheme", "13": "scheme", "14": "a1" });
    }
    /* Z7: dark again. 14 enters on D9 light-single and turns dark-single, its
       own side now; 13 is dark-single (§2.4: "Z7'de koyu-tek olur"). */
    expect(at(5)).toMatchObject({ "13": "k1", "14": "k1" });
  });

  test("at every state, every band that can stand on screen reads at ≥ 4.5:1 on the ground under it", () => {
    /* Which bands can share the screen at each stage, and the ground under them.
       Stage 0 spans the ramps, so it is read on the darkest and lightest grounds
       its bands meet; at 08's top on OÇ the ground is halfway along R3 (#4F). */
    const R3_HALF: Rgb = [79, 79, 79];
    const stages: { count: number; bands: string[]; grounds: Rgb[] }[] = [
      { count: 0, bands: ["02", "03", "04"], grounds: [T["0b"], T["1a"]] },
      { count: 0, bands: ["04", "05", "06", "07"], grounds: [T["1a"], T["33"], R3_HALF] },
      { count: 1, bands: ["07", "08", "09"], grounds: [R3_HALF, T["6b"]] },
      { count: 2, bands: ["08", "09", "10"], grounds: [T.d9] },
      { count: 3, bands: ["09", "10", "11", "12"], grounds: [T.ff] },
      { count: 4, bands: ["11", "12", "13", "14"], grounds: [T.d9] },
      { count: 5, bands: ["13", "14"], grounds: [T["0b"]] },
    ];
    const short: string[] = [];
    for (const { count, bands, grounds } of stages) {
      const passed = passedUpTo(count);
      const steps = wantedSteps(passed);
      for (const no of bands) {
        const index = GROUND_BANDS.findIndex((band) => band.no === no);
        const band = GROUND_BANDS[index];
        const ink = inkFor(band.read, index, steps, passed.m08);
        for (const ground of grounds) {
          for (const role of rolesOf(band.read, ink)) {
            const ratio = contrast(TONE_RGB[role], ground);
            if (ratio < 4.5) short.push(`${no} (${ink}) ${role} on rgb(${ground}) after ${count} markers: ${ratio.toFixed(2)}:1`);
          }
        }
      }
    }
    expect(short).toEqual([]);
  });

  test("the lock: three visible changes in a second, the fourth waits for the oldest to age out (a frame of slack)", () => {
    expect(LOCK_CHANGES).toBe(3);
    expect(LOCK_WINDOW_MS).toBe(1000);
    expect(LOCK_FRAME_MS).toBe(17);
    expect(lockDecision([], 0)).toEqual({ allowed: true, retryAt: 0 });
    expect(lockDecision([0, 100], 150).allowed).toBe(true);
    expect(lockDecision([0, 100, 200], 300)).toEqual({ allowed: false, retryAt: 1017 });
    expect(lockDecision([0, 100, 200], 1017).allowed).toBe(true);
    expect(lockDecision([0, 100, 200], 1016.9).allowed).toBe(false);
  });

  test("rocked over a step at 4 Hz for 3 s, the lock applies ≤ 3 changes in any second and ends on the wanted state", () => {
    /* The policy alone, on a clock: a wanted state that flips every 125 ms (a
       ± ¾h rock at 4 Hz crosses both lines each half period), run through the
       lock with its one timer, as `apply` runs it. */
    for (const period of [125, 100, 62.5]) {
      let wanted = false;
      let applied = false;
      const changes: number[] = [];
      const log: number[] = [];
      let timerAt = Infinity;
      const apply = (now: number) => {
        if (wanted === applied) return;
        while (changes.length && now - changes[0] >= LOCK_WINDOW_MS) changes.shift();
        const decision = lockDecision(changes, now);
        if (!decision.allowed) {
          if (timerAt === Infinity) timerAt = decision.retryAt + 1;
          return;
        }
        applied = wanted;
        changes.push(now);
        log.push(now);
      };
      for (let now = 0; now <= 3000 + LOCK_WINDOW_MS; now += 1) {
        if (now >= timerAt) { timerAt = Infinity; apply(now); }
        if (now <= 3000 && now % period < 1 && now > 0) { wanted = !wanted; apply(now); }
      }
      for (const start of log) expect(log.filter((time) => time >= start && time < start + 1000).length, `period ${period}`).toBeLessThanOrEqual(3);
      expect(applied, `period ${period}: the end state is the wanted one`).toBe(wanted);
    }
  });

  test("the rail datum takes the line of the band under A-A, in that band's ink", () => {
    expect(datumTone("33", "scheme")).toBe("d9");
    expect(datumTone("6b", "scheme")).toBe("d9");
    expect(datumTone("0b", "scheme")).toBe("6b");
    expect(datumTone("d9", "scheme")).toBe("6b");
    expect(datumTone("ff", "scheme")).toBe("6b");
    expect(datumTone("33", "k1")).toBe("ff");
    expect(datumTone("6b", "a1")).toBe("0b");
    /* Every pairing stands at ≥ 3:1 on the ground it is drawn over. */
    for (const read of Object.keys(SCHEME_ROLES) as Tone[]) {
      expect(contrast(TONE_RGB[datumTone(read, "scheme")], TONE_RGB[read]), `on ${read}`).toBeGreaterThanOrEqual(3);
    }
  });
});

/* ── IN THE PAGE ─────────────────────────────────────────────────────────── */

const ready = async (page: Page) => {
  await gotoAndSettle(page, "/");
  await landingReady(page);
};

/** The markers' document positions are only right once the bands above have laid out. */
const settle = async (page: Page) => {
  for (const selector of [".tl-sectors", ".tl-manifesto", ".tl-faq-band", "footer.tl-footer"]) await placeAt(page, selector, 0.5);
  await jumpTo(page, 0);
};

/** The applied state reaches `want` (the lock may hold it up to a second). */
const expectSteps = (page: Page, want: Steps, label: string) =>
  expect.poll(() => stepsNow(page), { message: label, timeout: 3_000, intervals: [50, 100, 200] }).toEqual(want);

/** Every band that intersects the screen carries the ink the rule gives it. */
const inkOnScreen = (page: Page) => page.evaluate((list) => {
  const out: { no: string; ink: string; top: number }[] = [];
  for (const { no, selector } of list) {
    const node = document.querySelector<HTMLElement>(`.tl-root ${selector}`);
    if (!node) continue;
    const box = node.getBoundingClientRect();
    if (box.bottom <= 0 || box.top >= window.innerHeight) continue;
    out.push({ no, ink: node.dataset.ink ?? "scheme", top: box.top / window.innerHeight });
  }
  const sectors = document.querySelector<HTMLElement>(".tl-root .tl-sectors")!.getBoundingClientRect().top / window.innerHeight;
  return { bands: out, sectorsTop: sectors };
}, GROUND_BANDS.map(({ no, selector }) => ({ no, selector })));

test.describe("the ground's state in the page", () => {
  test.beforeEach(async ({ page }) => {
    await ready(page);
    test.skip(!(await gated(page)), "no scroll timelines in this engine: the fallback is tested below");
    await settle(page);
  });

  test("seven opaque layers, the steps 0 or 1, and no transition starts when the state turns", async ({ page }) => {
    const layers = await page.locator(".tl-ground, .tl-ground > *").evaluateAll((nodes) => nodes.map((node) => {
      const style = getComputedStyle(node);
      return { l: node.getAttribute("data-l") ?? "base", colour: style.backgroundColor, transition: style.transitionDuration };
    }));
    expect(layers.map((layer) => layer.l)).toEqual(["base", "r1", "r2", "r3", "z4", "z5", "z7"]);
    const tones = Object.values(T).map((rgb) => `rgb(${rgb.join(", ")})`);
    for (const layer of layers) {
      expect(tones, `${layer.l} is one of the six tones, opaque`).toContain(layer.colour);
      expect(layer.transition, `${layer.l}: no transition`).toBe("0s");
    }

    for (const [selector, want] of [
      [".tl-manifesto", { z4: true, z5: false, z7: false }],
      [".tl-quality", { z4: true, z5: true, z7: false }],
      [".tl-faq-band", { z4: true, z5: false, z7: false }],
      [".tl-hero", { z4: false, z5: false, z7: false }],
    ] as const) {
      await placeAt(page, selector, 0.3);
      await expectSteps(page, want, `${selector} at 30%`);
    }

    /* A state turn writes the steps, the bands' ink and the datum's; none of
       it may start a transition. Turned here in place, at rest, so nothing
       else (a scroll, a selection) starts one in the same frames. */
    for (const selector of [".tl-process", ".tl-sectors", ".tl-manifesto", ".tl-faq-band", "footer.tl-footer"]) {
      await placeAt(page, selector, 0.3);
      await page.waitForTimeout(1100);
      const runs = await page.evaluate(async () => {
        const seen: string[] = [];
        const listen = (event: Event) => {
          const target = event.target as Element;
          if (target.closest?.(".tl-root")) seen.push(`${target.getAttribute("class") ?? target.tagName} ${(event as TransitionEvent).propertyName}`);
        };
        document.addEventListener("transitionrun", listen);
        const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        const bands = [...document.querySelectorAll<HTMLElement>(".tl-root .tl-band")].filter((band) => {
          const box = band.getBoundingClientRect();
          return box.bottom > 0 && box.top < window.innerHeight;
        });
        const before = bands.map((band) => band.getAttribute("data-ink"));
        const layers = [...document.querySelectorAll<HTMLElement>(".tl-ground > [data-on]")];
        const on = layers.map((layer) => layer.getAttribute("data-on"));
        const datum = document.querySelector<HTMLElement>(".tl-aa");
        const datumInk = datum?.style.getPropertyValue("--datum-ink") ?? "";
        for (const ink of ["k1", "a1", null]) {
          for (const band of bands) if (ink) band.setAttribute("data-ink", ink); else band.removeAttribute("data-ink");
          for (const layer of layers) layer.setAttribute("data-on", layer.getAttribute("data-on") === "1" ? "0" : "1");
          datum?.style.setProperty("--datum-ink", ink === "k1" ? "var(--t-0b)" : "var(--t-ff)");
          await frames();
        }
        bands.forEach((band, i) => (before[i] ? band.setAttribute("data-ink", before[i]!) : band.removeAttribute("data-ink")));
        layers.forEach((layer, i) => layer.setAttribute("data-on", on[i]!));
        if (datum) datum.style.setProperty("--datum-ink", datumInk);
        await frames();
        document.removeEventListener("transitionrun", listen);
        return seen;
      });
      expect(runs, `transitions started by a state turn with ${selector} in view`).toEqual([]);
    }
  });

  test("hysteresis: a step is taken at OÇ going forward and given back only below OÇ + ½h", async ({ page }) => {
    const off = { z4: false, z5: false, z7: false };
    const on = { z4: true, z5: false, z7: false };
    await placeAt(page, ".tl-manifesto", 0.4);
    await expectSteps(page, on, "09's top above OÇ");
    await page.waitForTimeout(1100);
    await placeAt(page, ".tl-manifesto", 0.53);
    await expectSteps(page, on, "09's top between OÇ and OÇ + ½h, coming back: still taken");
    await placeAt(page, ".tl-manifesto", 0.6);
    await expectSteps(page, off, "09's top below OÇ + ½h: given back");
    await page.waitForTimeout(1100);
    await placeAt(page, ".tl-manifesto", 0.53);
    await expectSteps(page, off, "09's top between the lines, coming forward: not taken");
    await placeAt(page, ".tl-manifesto", 0.45);
    await expectSteps(page, on, "09's top past OÇ: taken");
  });

  test("a jump applies the forward rule and writes one change", async ({ page }) => {
    const record = () => page.evaluate(() => {
      const w = window as unknown as { __steps: string[]; __observer?: MutationObserver };
      w.__steps = [];
      w.__observer?.disconnect();
      const read = () => [...document.querySelectorAll(".tl-ground > [data-on]")].map((node) => `${node.getAttribute("data-l")}${node.getAttribute("data-on")}`).join(" ");
      let last = read();
      w.__observer = new MutationObserver(() => {
        const now = read();
        if (now !== last) { w.__steps.push(now); last = now; }
      });
      w.__observer.observe(document.querySelector(".tl-ground")!, { subtree: true, attributes: true, attributeFilter: ["data-on"] });
    });
    const recorded = () => page.evaluate(() => {
      const w = window as unknown as { __steps: string[] };
      return w.__steps;
    });
    await page.waitForTimeout(1100);
    await record();
    await jumpTo(page, await page.evaluate(() => document.documentElement.scrollHeight));
    await expectSteps(page, { z4: true, z5: false, z7: true }, "at the end");
    await page.waitForTimeout(300);
    /* Each write is one frame's: a change of more than one layer in one
       frame is one visible change. */
    expect(await recorded(), "top → end").toHaveLength(1);
    await page.waitForTimeout(1100);
    await record();
    await jumpTo(page, 0);
    await expectSteps(page, { z4: false, z5: false, z7: false }, "at the top");
    await page.waitForTimeout(300);
    expect(await recorded(), "end → top").toHaveLength(1);
  });

  for (const reduced of [false, true]) {
    test(`WCAG 2.3.1: rocked over each step at 4 Hz, ± ¾h and ± 1h, ≤ 3 changes in any second${reduced ? " (reduced motion)" : ""}`, async ({ page }) => {
      test.setTimeout(180_000);
      if (reduced) {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await ready(page);
        await settle(page);
      }
      /* Each step's marker, centred between its two lines (OÇ and OÇ + ½h). */
      const seams = [
        { name: "Z4 (09)", selector: ".tl-manifesto", line: 0.5 },
        { name: "Z5 (10)", selector: ".tl-quality", line: 0.5 },
        { name: "Z6 (12)", selector: ".tl-faq-band", line: 0.5 },
      ];
      const results: string[] = [];
      const rock = async (centre: number, amplitude: number) => page.evaluate(async ([c, a]) => {
        const changes: number[] = [];
        const read = () => [...document.querySelectorAll(".tl-ground > [data-on]")].map((node) => node.getAttribute("data-on")).join("");
        let last = read();
        const observer = new MutationObserver(() => {
          const now = read();
          if (now !== last) { changes.push(performance.now()); last = now; }
        });
        observer.observe(document.querySelector(".tl-ground")!, { subtree: true, attributes: true, attributeFilter: ["data-on"] });
        const lenis = (window as Window & { __lenis?: { scrollTo: (to: number, o: object) => void } }).__lenis;
        const start = performance.now();
        await new Promise<void>((done) => {
          const frame = (time: number) => {
            const t = (time - start) / 1000;
            const y = (c as number) + (a as number) * Math.sin(2 * Math.PI * 4 * t);
            if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
            else window.scrollTo({ top: y, behavior: "instant" });
            if (t < 3) requestAnimationFrame(frame);
            else done();
          };
          requestAnimationFrame(frame);
        });
        await new Promise((done) => setTimeout(done, 1200));
        observer.disconnect();
        let worst = 0;
        for (const time of changes) worst = Math.max(worst, changes.filter((other) => other >= time && other < time + 1000).length);
        return { count: changes.length, worst };
      }, [centre, amplitude] as const);

      for (const seam of seams) {
        await placeAt(page, seam.selector, seam.line + H / 4);
        const centre = await page.evaluate(() => window.scrollY);
        const vh = await page.evaluate(() => window.innerHeight);
        for (const amplitude of [0.75 * H, H]) {
          const { count, worst } = await rock(centre, amplitude * vh);
          results.push(`${seam.name} ±${(amplitude / H).toFixed(2)}h: ${count} changes, worst second ${worst}`);
          expect(worst, results.at(-1)).toBeLessThanOrEqual(3);
          expect(count, `${results.at(-1)}: the rock crosses the step`).toBeGreaterThan(0);
        }
      }
      /* Z7: 13's lowest text line between the header line G and G + ½h, read
         as the module reads it. */
      await placeAt(page, ".tl-root .tl-rfq", 0.5);
      const z7 = await page.evaluate(() => {
        const quote = document.querySelector<HTMLElement>(".tl-root .tl-rfq")!;
        const g = parseFloat(getComputedStyle(document.querySelector(".tl-root")!).getPropertyValue("--tl-g")) || 0;
        let lowest = -Infinity;
        const walker = document.createTreeWalker(quote, NodeFilter.SHOW_TEXT);
        const range = document.createRange();
        while (walker.nextNode()) {
          if (!walker.currentNode.textContent?.trim()) continue;
          range.selectNodeContents(walker.currentNode);
          const box = range.getBoundingClientRect();
          if (box.width > 1 && box.height > 1) lowest = Math.max(lowest, box.bottom);
        }
        return lowest + window.scrollY - (g + (0.0625 * window.innerHeight) / 2);
      });
      const vh = await page.evaluate(() => window.innerHeight);
      for (const amplitude of [0.75 * H, H]) {
        const { count, worst } = await rock(z7, amplitude * vh);
        results.push(`Z7 (14) ±${(amplitude / H).toFixed(2)}h: ${count} changes, worst second ${worst}`);
        expect(worst, results.at(-1)).toBeLessThanOrEqual(3);
        expect(count, `${results.at(-1)}: the rock crosses the step`).toBeGreaterThan(0);
      }
      test.info().annotations.push({ type: "2.3.1", description: results.join(" · ") });
    });
  }

  test("the ink of every band on screen is the rule's, forward and back", async ({ page }) => {
    const positions: [string, number][] = [
      [".tl-process", 0.2], [".tl-projects", 0.3], [".tl-sectors", 0.7], [".tl-sectors", 0.3], [".tl-manifesto", 0.3],
      [".tl-quality", 0.3], [".tl-references", 0.3], [".tl-faq-band", 0.3], [".tl-rfq", 0.3], ["footer.tl-footer", 0.1],
    ];
    const problems: string[] = [];
    for (const sequence of [positions, [...positions].reverse()]) {
      for (const [selector, fraction] of sequence) {
        await placeAt(page, selector, fraction);
        await page.waitForTimeout(1100);
        const steps = await stepsNow(page);
        const { bands, sectorsTop } = await inkOnScreen(page);
        /* The dark-single of seam 3 follows 08's top; between the lines either side is right. */
        if (sectorsTop > 0.5 && sectorsTop < 0.5625) continue;
        for (const band of bands) {
          const index = GROUND_BANDS.findIndex((entry) => entry.no === band.no);
          const want = inkFor(GROUND_BANDS[index].read, index, steps, sectorsTop <= 0.5);
          if (band.ink !== want) problems.push(`${band.no} reads ${band.ink}, the rule says ${want}, with ${selector} at ${fraction} (steps ${JSON.stringify(steps)})`);
        }
        /* And every text on screen reads against the ground under it. */
        for (const short of shortfalls(await textOnScreen(page, await groundNow(page)))) problems.push(`${selector} at ${fraction}: ${short}`);
      }
    }
    expect([...new Set(problems)]).toEqual([]);
  });

  test("the rail datum takes the line of the band under A-A", async ({ page }) => {
    const viewport = page.viewportSize();
    test.skip(!viewport || viewport.width < 1181 || viewport.height < 720, "the instrument is part of the rich profile only");
    await expect(page.locator(".tl-aa")).toHaveCount(1);
    for (const [selector, fraction] of [[".tl-process", 0.5], [".tl-sectors", 0.6], [".tl-manifesto", 0.5], [".tl-quality", 0.5], [".tl-faq-band", 0.5], [".tl-hero", 0]] as const) {
      await placeAt(page, selector, fraction);
      await page.waitForTimeout(1100);
      const reading = await page.evaluate((list) => {
        const y = window.innerHeight * 0.75;
        const under = list.find(({ selector: sel }) => {
          const box = document.querySelector(`.tl-root ${sel}`)?.getBoundingClientRect();
          return box && box.top <= y && box.bottom > y;
        });
        const node = under ? document.querySelector<HTMLElement>(`.tl-root ${under.selector}`)! : null;
        return { no: under?.no, ink: node?.dataset.ink ?? "scheme", colour: getComputedStyle(document.querySelector(".tl-aa")!).color };
      }, GROUND_BANDS.map(({ no, selector: sel }) => ({ no, selector: sel })));
      const band = GROUND_BANDS.find((entry) => entry.no === reading.no)!;
      const want = TONE_RGB[datumTone(band.read, reading.ink as Ink)];
      expect(reading.colour, `over ${reading.no} (${reading.ink})`).toBe(`rgb(${want.join(", ")})`);
    }
  });
});

/* ── THE FALLBACK ────────────────────────────────────────────────────────── */

test.describe("the gate's fallback, simulated", () => {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    test(`${viewport.width}: every band paints its reading tone and reads its scheme; no ink state, no layer`, async ({ page }) => {
      test.setTimeout(180_000);
      await page.setViewportSize(viewport);
      await simulateNoGate(page);
      await ready(page);
      expect(await gated(page), "the simulated engine answers no").toBe(false);
      expect(await stripTimelineRules(page), "timeline blocks removed").toBeGreaterThan(0);
      await expect(page.locator(".tl-ground")).toBeHidden();

      for (const { no, selector, read } of GROUND_BANDS) {
        await placeAt(page, selector, 0.25);
        await stripTimelineRules(page);
        await page.waitForTimeout(300);
        const state = await page.evaluate((list) => list.map(({ no: n, selector: sel }) => {
          const node = document.querySelector<HTMLElement>(`.tl-root ${sel}`)!;
          return { no: n, ink: node.dataset.ink ?? null, background: getComputedStyle(node).backgroundColor };
        }), GROUND_BANDS.map(({ no: n, selector: sel }) => ({ no: n, selector: sel })));
        for (const band of state) expect(band.ink, `${band.no}: no ink state with ${no} in view`).toBeNull();
        expect(state.find((band) => band.no === no)!.background, `${no} paints ${read}`).toBe(`rgb(${TONE_RGB[read].join(", ")})`);
        expect(shortfalls(await textOnScreen(page, null)), `${no} in view`).toEqual([]);

        /* The pixels agree: the band's rail — its own ground, which no content
           covers but the sheet number — shows the band's tone and no grey
           between (the rule on its right edge left out). */
        const box = await page.locator(`.tl-root ${selector}`).evaluate((node) => {
          const rect = node.getBoundingClientRect();
          const rail = parseFloat(getComputedStyle(node).gridTemplateColumns.split(" ")[0]) || 0;
          const top = Math.max(rect.top, 0);
          const bottom = Math.min(rect.bottom, window.innerHeight);
          return { x: Math.max(rect.left, 0) + 1, y: top, width: Math.max(0, rail - 4), height: bottom - top };
        });
        if (box.width < 8) continue;
        if (box.height < 40) continue;
        const shot = await page.screenshot({ clip: box, type: "png" });
        const share = await page.evaluate(async ([data, target]) => {
          const image = new Image();
          image.src = `data:image/png;base64,${data}`;
          await image.decode();
          const canvas = document.createElement("canvas");
          canvas.width = image.width;
          canvas.height = image.height;
          const context = canvas.getContext("2d", { willReadFrequently: true })!;
          context.drawImage(image, 0, 0);
          const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
          let near = 0;
          for (let i = 0; i < pixels.length; i += 4) {
            let far = 0;
            for (let c = 0; c < 3; c += 1) far = Math.max(far, Math.abs(pixels[i + c] - (target as number[])[c]));
            if (far <= 10) near += 1;
          }
          return near / (pixels.length / 4);
        }, [shot.toString("base64"), TONE_RGB[read]] as const);
        expect(share, `${no}: the share of its rail's pixels within 10 levels of ${read}`).toBeGreaterThan(0.6);
      }
    });
  }
});
