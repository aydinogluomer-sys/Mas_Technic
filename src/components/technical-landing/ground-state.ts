/* ═══════════════════════════════════════════════════════════════════════════
   THE GROUND'S STATE — steps Z4 / Z5 / Z7, hysteresis, one time lock, ink
   (SANAT-YONU §2.4 «Durum makinesi», «Mürekkep durumları»; K-047, K-052)

   Four of the seams change the screen's luminance by 0.31–0.69 at once, so
   they are steps, not ramps, and a reader who rocks the wheel over one would
   flash the whole screen (WCAG 2.3.1). Three parts, one module:

     1. THE WANTED STATE, from position. Forward, a step is taken where its
        marker crosses the reading line OÇ (50svh); back, only once it has
        gone back below OÇ + ½h (56.25svh). A jump applies the forward rule:
        a marker past the line counts as passed, and only the end state is
        written.
     2. ONE TIME LOCK. The applied state follows the wanted one while the last
        1000 ms hold ≤ 3 visible changes; a fourth waits on a single timer,
        set to the oldest change + 1000 ms, which then re-reads the wanted
        state. Timestamps only (`performance.now()`), no layout read.
     3. GROUND AND INK TOGETHER. The step layer's opacity and the ink of the
        bands that intersect the screen are written in the same pass; an off-
        screen neighbour and the rest are written when the browser is idle
        (timeout 250 ms) — writing them all in the scroll frame cost 52–59 ms
        tasks in the prototype (E036, E059). A band coming on screen takes its
        ink in its own observer callback.

   The state is written only on the step layers, the bands within half a
   screen of the viewport (≤ 3) and the rail instrument; never on the root and
   never into a `:has()` argument (a `:has()` toggle cost a near-whole-page
   style pass, `band-lead.css`).

   TEMPORARY TRIGGERS (uygulama-paketi U04). Z4 is taken where 09's top meets
   OÇ (the H rule) until U28 binds 09's light marker; Z7 where 13's last line
   meets the header line G (the A rule) until U34 binds 14's TEMAS marker.

   ONE GATE: nothing here runs unless `CSS.supports` passes the stylesheet's
   own gate; without it every band keeps its scheme and paints its own tone.
   ═══════════════════════════════════════════════════════════════════════════ */

export type Tone = "0b" | "1a" | "33" | "6b" | "d9" | "ff";
export type Ink = "scheme" | "k1" | "a1";
export type Steps = { z4: boolean; z5: boolean; z7: boolean };
export type Marker = "m08" | "m09" | "m10" | "m12" | "m14";
export type Passed = Record<Marker, boolean>;

/** The same question `landing-tones.css` asks before it draws the layers. */
export const GROUND_GATE = "(animation-timeline: view()) and (timeline-scope: --a)";

/** The bands in page order and their reading tones (SANAT-YONU §2.4). */
export const GROUND_BANDS: readonly { no: string; selector: string; read: Tone }[] = [
  { no: "02", selector: ".tl-hero", read: "0b" },
  { no: "03", selector: ".tl-proof", read: "1a" },
  { no: "04", selector: ".tl-marquee", read: "1a" },
  { no: "05", selector: ".tl-process", read: "33" },
  { no: "06", selector: ".tl-nexus", read: "33" },
  { no: "07", selector: ".tl-projects", read: "33" },
  { no: "08", selector: ".tl-sectors", read: "6b" },
  { no: "09", selector: ".tl-manifesto", read: "d9" },
  { no: "10", selector: ".tl-quality", read: "ff" },
  { no: "11", selector: ".tl-references", read: "ff" },
  { no: "12", selector: ".tl-faq-band", read: "d9" },
  { no: "13", selector: ".tl-rfq", read: "d9" },
  { no: "14", selector: ".tl-footer", read: "0b" },
];

const LIGHT: ReadonlySet<Tone> = new Set<Tone>(["d9", "ff"]);
const NO_STEPS: Steps = { z4: false, z5: false, z7: false };
export const LOCK_WINDOW_MS = 1000;
export const LOCK_CHANGES = 3;
/** A change is seen at the frame that paints it, up to one frame after it is
 *  written; the lock keeps a frame of slack so no second of painted frames
 *  holds a fourth. */
export const LOCK_FRAME_MS = 17;
const LOCK_SPAN_MS = LOCK_WINDOW_MS + LOCK_FRAME_MS;

/** §2.4 madde 1: the steps the markers ask for. Z6 is Z5 closing at 12. */
export function wantedSteps(passed: Passed): Steps {
  return { z4: passed.m09, z5: passed.m10 && !passed.m12, z7: passed.m14 };
}

/** The tone the ground shows in a state, once the ramps have run. */
export function groundTone(steps: Steps): Tone {
  if (steps.z7) return "0b";
  if (steps.z5) return "ff";
  if (steps.z4) return "d9";
  return "6b";
}

/**
 * §2.4 «Mürekkep durumları»: a band on its own side of the ground reads its
 * scheme; on the other side it turns single-ink — FF on a dark ground (k1),
 * 0B on a light one (a1). Seam 3's dark-single starts where 08's top meets
 * OÇ, for the bands from 05 on (index 3): the ground is ramping 33 → 6B under
 * them and D9 roles would fall to 3.78:1.
 */
export function inkFor(read: Tone, index: number, steps: Steps, passedM08: boolean): Ink {
  const readLight = LIGHT.has(read);
  const light = steps.z4 && !steps.z7;
  if (light) return readLight ? "scheme" : "a1";
  if (readLight) return "k1";
  if (passedM08 && index >= 3) return "k1";
  return "scheme";
}

/**
 * The rail datum's ink: the line of the band under A-A, in that band's ink
 * state — its meaningful line (§2.4's role table: D9 on 33 and 6B, 6B on the
 * others), FF when it reads dark-single, 0B when light-single. As the approved
 * prototype draws it (`sanat.ts`, «the ink of the band under A-A»).
 */
export function datumTone(read: Tone, ink: Ink): Tone {
  if (ink === "k1") return "ff";
  if (ink === "a1") return "0b";
  return read === "33" || read === "6b" ? "d9" : "6b";
}

/**
 * §2.4 madde 2, pure: may a visible change be applied now, given the times of
 * the changes already applied? If not, when should the state be re-read.
 */
export function lockDecision(changes: readonly number[], now: number): { allowed: boolean; retryAt: number } {
  const recent = changes.filter((time) => now - time < LOCK_SPAN_MS);
  if (recent.length < LOCK_CHANGES) return { allowed: true, retryAt: 0 };
  return { allowed: false, retryAt: recent[0] + LOCK_SPAN_MS };
}

const sameSteps = (a: Steps, b: Steps) => a.z4 === b.z4 && a.z5 === b.z5 && a.z7 === b.z7;

type IdleWindow = Window & {
  requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
  cancelIdleCallback?: (handle: number) => void;
};

/**
 * Runs the state machine on the landing's root. Returns its teardown, which
 * disconnects every observer, clears the timer and the idle pass, and removes
 * every attribute and property it wrote.
 */
export function startGroundState(root: HTMLElement): () => void {
  if (typeof window === "undefined" || !window.CSS?.supports?.(GROUND_GATE)) return () => undefined;
  const ground = root.querySelector<HTMLElement>(".tl-ground");
  if (!ground) return () => undefined;
  const layer = (name: "z4" | "z5" | "z7") => ground.querySelector<HTMLElement>(`[data-l="${name}"]`);
  const layers = { z4: layer("z4"), z5: layer("z5"), z7: layer("z7") };
  const bands = GROUND_BANDS.map(({ selector }) => root.querySelector<HTMLElement>(selector));
  const bandAt = (no: string) => bands[GROUND_BANDS.findIndex((band) => band.no === no)] ?? null;
  const instrument = () => root.querySelector<HTMLElement>(".tl-aa");
  const win = window as IdleWindow;

  const passed: Passed = { m08: false, m09: false, m10: false, m12: false, m14: false };
  const near = new Set<number>();
  const onScreen = new Set<number>();
  let applied: Steps = NO_STEPS;
  const changes: number[] = [];
  let timer = 0;
  let idle = 0;
  let idleIsTimeout = false;
  let aaBand = -1;

  /* Every write compares first: an attribute or property set to the value it
     already has still costs a style pass. */
  const write = (all = false) => {
    for (const name of ["z4", "z5", "z7"] as const) {
      const node = layers[name];
      const on = applied[name] ? "1" : "0";
      if (node && node.dataset.on !== on) node.dataset.on = on;
    }
    let later = false;
    bands.forEach((band, index) => {
      if (!band) return;
      const ink = near.has(index) ? inkFor(GROUND_BANDS[index].read, index, applied, passed.m08) : "scheme";
      const current = (band.dataset.ink as Ink | undefined) ?? "scheme";
      if (current === ink) return;
      if (!all && !onScreen.has(index)) {
        later = true;
        return;
      }
      if (ink === "scheme") delete band.dataset.ink;
      else band.dataset.ink = ink;
    });
    if (later && !idle) {
      const run = () => {
        idle = 0;
        write(true);
      };
      idleIsTimeout = !win.requestIdleCallback;
      idle = win.requestIdleCallback ? win.requestIdleCallback(run, { timeout: 250 }) : window.setTimeout(run, 250);
    }
    const datum = instrument();
    if (datum && aaBand >= 0 && bands[aaBand]) {
      const ink = (bands[aaBand]!.dataset.ink as Ink | undefined) ?? "scheme";
      const value = `var(--t-${datumTone(GROUND_BANDS[aaBand].read, ink)})`;
      if (datum.style.getPropertyValue("--datum-ink") !== value) datum.style.setProperty("--datum-ink", value);
    }
  };

  const apply = (fromTimer = false) => {
    if (fromTimer) timer = 0;
    const wanted = wantedSteps(passed);
    if (!sameSteps(wanted, applied)) {
      const now = performance.now();
      while (changes.length && now - changes[0] >= LOCK_SPAN_MS) changes.shift();
      const decision = lockDecision(changes, now);
      if (!decision.allowed) {
        if (!timer) timer = window.setTimeout(() => apply(true), Math.max(1, decision.retryAt - now + 1));
        write();
        return;
      }
      applied = wanted;
      changes.push(now);
    }
    write();
  };

  /* The markers' observers only note what crossed; the state is applied once,
     at the start of the next frame. Their callbacks run after a frame has
     painted, so whatever they write is painted in the next one anyway: one
     frame applies a jump's every crossing as one change (§2.4 madde 1, "tek
     değişim yazılır") and the lock counts it once. */
  let frame = 0;
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      apply();
    });
  };

  const observers: IntersectionObserver[] = [];
  const watch = (callback: IntersectionObserverCallback, init: IntersectionObserverInit, targets: (Element | null)[]) => {
    const observer = new IntersectionObserver(callback, init);
    for (const target of targets) if (target) observer.observe(target);
    observers.push(observer);
    return observer;
  };
  const markerOf = (target: Element) => (target as HTMLElement).dataset.groundMarker as Marker | undefined;

  /* The bands that intersect the screen, no margin: they take their ink at once. */
  watch((entries) => {
    for (const entry of entries) {
      const index = bands.indexOf(entry.target as HTMLElement);
      if (index < 0) continue;
      if (entry.isIntersecting) onScreen.add(index);
      else onScreen.delete(index);
    }
    write();
    onQuote();
  }, { threshold: [0] }, bands);

  /* The bands on screen and half a screen around it get the ink; the rest keep their scheme. */
  watch((entries) => {
    for (const entry of entries) {
      const index = bands.indexOf(entry.target as HTMLElement);
      if (index < 0) continue;
      if (entry.isIntersecting) near.add(index);
      else near.delete(index);
    }
    write();
  }, { rootMargin: "50% 0px 50% 0px" }, bands);

  /* OÇ and OÇ + ½h, each reaching far above the screen, so a jump still
     crosses it. A band box is never skipped by `content-visibility` (what is
     inside an off-screen band may be), so the markers are band boxes: 08's,
     09's (H rule), 10's and 12's tops. */
  const topMarkers: [Marker, HTMLElement | null][] = [["m08", bandAt("08")], ["m09", bandAt("09")], ["m10", bandAt("10")], ["m12", bandAt("12")]];
  for (const [name, band] of topMarkers) if (band) band.dataset.groundMarker = name;
  const markerTargets = topMarkers.map(([, band]) => band);
  watch((entries) => {
    for (const entry of entries) {
      const name = markerOf(entry.target);
      if (name && entry.isIntersecting) passed[name] = true;
    }
    schedule();
  }, { rootMargin: "1000000px 0px -50% 0px", threshold: [0] }, markerTargets);
  watch((entries) => {
    for (const entry of entries) {
      const name = markerOf(entry.target);
      if (name && !entry.isIntersecting) passed[name] = false;
    }
    schedule();
  }, { rootMargin: "1000000px 0px -43.75% 0px", threshold: [0] }, markerTargets);

  /* Z7, the A rule: 13's last line meets the header line G going forward and
     leaves G + ½h going back. 13's own box is the target, its lowest line
     `gap` px above its foot — measured once 13 is on screen (laid out) and
     again when the screen changes size; the two margins are pixels, so the
     pair is re-made then. */
  const quote = bandAt("13");
  const quoteIndex = GROUND_BANDS.findIndex((band) => band.no === "13");
  let gap = 0;
  let measured = false;
  let edge: IntersectionObserver[] = [];
  const measureGap = () => {
    if (!quote) return;
    let lowest = -Infinity;
    const walker = document.createTreeWalker(quote, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (walker.nextNode()) {
      if (!walker.currentNode.textContent?.trim()) continue;
      range.selectNodeContents(walker.currentNode);
      const box = range.getBoundingClientRect();
      if (box.width > 1 && box.height > 1) lowest = Math.max(lowest, box.bottom);
    }
    if (lowest > -Infinity) gap = Math.max(0, Math.round(quote.getBoundingClientRect().bottom - lowest));
  };
  const buildEdge = () => {
    for (const observer of edge) observer.disconnect();
    edge = [];
    if (!quote) return;
    const header = parseFloat(getComputedStyle(root).getPropertyValue("--tl-g")) || 0;
    const halfH = Math.round(window.innerHeight * 0.0625);
    const forward = new IntersectionObserver((entries) => {
      for (const entry of entries) if (!entry.isIntersecting) passed.m14 = true;
      schedule();
    }, { rootMargin: `${-(header + gap)}px 0px 1000000px 0px`, threshold: [0] });
    const back = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) passed.m14 = false;
      schedule();
    }, { rootMargin: `${-(header + gap + halfH)}px 0px 1000000px 0px`, threshold: [0] });
    forward.observe(quote);
    back.observe(quote);
    edge = [forward, back];
  };
  buildEdge();
  const onQuote = () => {
    if (measured || !onScreen.has(quoteIndex)) return;
    measured = true;
    const before = gap;
    measureGap();
    if (gap !== before) buildEdge();
  };
  let resizeFrame = 0;
  const onResize = () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => {
      measured = false;
      buildEdge();
      onQuote();
    });
  };
  window.addEventListener("resize", onResize);

  /* The band under A-A (75svh) gives the rail instrument its ink. */
  watch((entries) => {
    for (const entry of entries) if (entry.isIntersecting) aaBand = bands.indexOf(entry.target as HTMLElement);
    write();
  }, { rootMargin: "-75% 0px -24.9% 0px" }, bands);

  return () => {
    for (const observer of [...observers, ...edge]) observer.disconnect();
    window.removeEventListener("resize", onResize);
    cancelAnimationFrame(resizeFrame);
    cancelAnimationFrame(frame);
    window.clearTimeout(timer);
    if (idle) {
      if (idleIsTimeout) window.clearTimeout(idle);
      else win.cancelIdleCallback?.(idle);
    }
    for (const name of ["z4", "z5", "z7"] as const) delete layers[name]?.dataset.on;
    for (const band of bands) {
      if (!band) continue;
      delete band.dataset.ink;
      delete band.dataset.groundMarker;
    }
    instrument()?.style.removeProperty("--datum-ink");
  };
}
