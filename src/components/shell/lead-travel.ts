/* ══════════════════════════════════════════════════════════════════════════
   LEAD TRAVEL — the footer’s closing statement: touch, carry, fit, seat
   (`band-lead.css` TRAVEL; docs/lean/07)

   The footer’s lead is the sheet’s last sentence: "Toleransı siz yazın, /
   gerisini ölçelim." Its two maxi lines used to glide across the screen and
   leave it one after the other. Now they do what the sentence says:

     TEMAS    the first line rises, read across as every lead line is, and
              touches a datum just under the fixed header. It never goes
              under it: the touch stops it and presses it into the column
              (maxi size → the size at which both lines fit), with a short
              squash against the datum and a hairline drawn where it touched;
     TAŞIMA   the page scrolls on and the line is dragged down against it;
     GEÇME    the second line, rising, meets it and is taken: from then on
              the two are one block;
     OTURMA   the footer’s conversion row rises under the block and it
              settles in its seat, the row’s first cell: beside the actions
              its two lines span the two buttons (top with "Hemen Teklif Al",
              bottom with "Bize Ulaşın"); where the cells stack it sits on the
              buttons' edge just above them. From there it leaves with the page.

   HOW: one `ViewTimeline` on the lead (its `cover` range). The path is
   sampled into keyframes here, from the lead’s own geometry, and the browser
   runs them against the scroll — on the compositor in Chromium, so the line
   held at the datum does not shake under a touch scroll, and no script runs
   on scroll. Scrolling back rewinds it. The ground and the ink are the
   lead’s own ramp (`band-lead.css`), which the lines inherit wherever they
   are: the lead is one flat colour while it covers the screen.

   Rebuilt on resize, font swap and language change (the lines' sizes).
   Where it cannot run — readers who reduce motion, engines without
   `ViewTimeline` — the statement is placed in the same seat with no motion
   (`attachLeadSeat`), so the footer ends the same for every reader.
   ══════════════════════════════════════════════════════════════════════════ */

/** The path’s proportions, as shares of the screen’s height (vh) unless noted. */
export const TRAVEL = {
  /** The datum’s distance below the fixed header’s bottom edge. */
  datumGap: 0.03,
  /** Scroll over which the touch presses the line into the column. */
  press: 0.12,
  /** The squash at the touch, as a share of the line’s height. */
  squash: 0.07,
  /** Softening of the touch’s corner (it stays a corner: a touch). */
  touchSoft: 0.012,
  /** Scroll over which the drag gathers its speed. */
  pull: 0.22,
  /** The drag’s speed, as a share of the scroll’s. */
  drag: 0.45,
  /** Softening where the second line is taken. */
  takeSoft: 0.05,
  /** The second line starts fitting the block this far below its slot. */
  takeReach: 0.3,
  /** Softening of the landing. */
  seatSoft: 0.1,
  /** The block starts shrinking to seat size this far above its seat. */
  seatReach: 0.4,
} as const;

export interface TravelGeometry {
  /** The scrollport’s height. */
  vh: number;
  /** Screen y of the datum the first line’s top stops at. */
  datum: number;
  leadH: number;
  /** The column: the title’s content-box width. */
  col: number;
  /** Each line’s natural top, from the lead’s top. */
  top: readonly [number, number];
  /** Each line’s box at maxi size. */
  w: readonly [number, number];
  h: readonly [number, number];
  /** The seated block’s scale (never above the fit). */
  seatScale: number;
  /** The seated block’s top, from the lead’s top. */
  seatTop: number;
  /** The seated block’s left edge, from the column’s. */
  seatX: number;
  /** The scroll at which the page ends, from the lead’s top (`travelAt`’s `p`). */
  endP?: number;
}

export interface LineState {
  /** Transform, from the line’s own box (origin top left). */
  x: number;
  y: number;
  sx: number;
  sy: number;
  opacity: number;
  /** Where its top is drawn on the screen. */
  top: number;
}

export interface TravelState {
  lines: [LineState, LineState];
  /** The touch hairline: drawn share and opacity. */
  rule: { draw: number; opacity: number };
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const lerp = (from: number, to: number, t: number) => from + (to - from) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
const easeOut = (t: number) => 1 - (1 - t) ** 3;
/* Polynomial smooth max/min: exact once the two are `k` apart, so the path
   is exactly the datum, exactly the slot, exactly the seat away from the
   joints. */
const smax = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + (h * h * k) / 4;
};
const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - (h * h * k) / 4;
};

/** Scale at which both lines fit the column, and the seated block’s scale. */
export function travelScales(g: TravelGeometry) {
  const fit = Math.min(1, g.col / g.w[0], g.col / g.w[1]);
  return { fit, seat: Math.min(fit, g.seatScale) };
}

/* The glide every lead line runs (`tl-lead-drift` / `tl-lead-read` in
   `band-lead.css`), as a function of the line’s top on the screen `n`:
   below the screen it rests right-aligned; it enters 12% of the column to
   the right and dim, stands on the column’s left edge once fully on screen
   (contain 8%), and has read across to its last letter by contain 78%.
   Here it does not leave: past contain 78% it holds there. */
function glide(g: TravelGeometry, n: number, w: number, h: number) {
  const rest = Math.min(0, g.col - w);
  if (n >= g.vh) return { x: rest, opacity: 1 };
  const full = 0.92 * (g.vh - h);
  const read = 0.22 * (g.vh - h);
  let x = rest;
  if (n >= full) x = lerp(0.12 * g.col, 0, (g.vh - n) / Math.max(1, g.vh - full));
  else if (n >= read) x = lerp(0, rest, (full - n) / Math.max(1, full - read));
  return { x, opacity: n > g.vh - h ? lerp(0.22, 1, (g.vh - n) / h) : 1 };
}

/** The first line’s top on the screen at scroll `p` before it seats: TEMAS —
 *  it meets the datum and is held there; TAŞIMA — then it is dragged down. */
function freeTop(g: TravelGeometry, p: number) {
  const press = TRAVEL.press * g.vh;
  const pull = TRAVEL.pull * g.vh;
  const dragging = Math.max(0, p - (g.top[0] - g.datum) - press);
  const drag = TRAVEL.drag * (dragging < pull ? (dragging * dragging) / (2 * pull) : dragging - pull / 2);
  return smax(g.top[0] - p, g.datum + drag, TRAVEL.touchSoft * g.vh);
}

/** The state at scroll `p`, measured from the lead’s top (its top is on the screen at −p). */
export function travelAt(g: TravelGeometry, p: number): TravelState {
  const { vh, datum, col } = g;
  const { fit, seat } = travelScales(g);
  const press = TRAVEL.press * vh;
  const pull = TRAVEL.pull * vh;
  const natural1 = g.top[0] - p;
  const natural2 = g.top[1] - p;

  // TEMAS — the first line’s top meets the datum; TAŞIMA — then it is dragged down.
  const since = p - (g.top[0] - datum);
  const t = clamp01(since / press);
  const pressed = easeOut(t);
  const dragging = Math.max(0, since - press);
  const free = freeTop(g, p);

  // OTURMA — the seat (the conversion row’s first cell) rises under the block.
  // The landing’s softening never outlasts the page: it is no wider than the
  // way the free path has gone past the seat when the page ends, so the block
  // is seated exactly by then (a shorter first row — the poster’s tier,
  // 2026-11-01 — touches later and leaves less of that way).
  const seatTop = g.seatTop - p;
  const seated = smooth(clamp01(1 - (seatTop - free) / (TRAVEL.seatReach * vh)));
  const past = g.endP === undefined ? Infinity : freeTop(g, g.endP) - (g.seatTop - g.endP);
  const top1 = smin(free, seatTop, Math.max(1, Math.min(TRAVEL.seatSoft * vh, past)));
  const scale1 = lerp(lerp(1, fit, pressed), seat, seated);
  const squash = 1 - TRAVEL.squash * (27 / 4) * t * (1 - t) ** 2;
  const glide1 = glide(g, Math.max(natural1, datum), g.w[0], g.h[0]);
  // A line wider than the column is pressed with its right edge held; one
  // that already fits keeps its left edge (the poster's first row is a tier
  // narrower than the column, 2026-11-01: held right it swung across and
  // back). Then the block's left edge is the column's, and in its seat the
  // seat's (never past the column).
  const pressX = Math.min(0, col - fit * g.w[0]);
  const seatX = Math.min(Math.max(0, g.seatX), col - seat * Math.max(g.w[0], g.w[1]));
  const x1 = lerp(lerp(lerp(glide1.x, pressX, pressed), 0, smooth(clamp01(dragging / pull))), seatX, seated);

  // GEÇME — the second line rises into the slot under the first and is taken.
  const slot = top1 + scale1 * g.h[0];
  const top2 = smax(natural2, slot, TRAVEL.takeSoft * vh);
  const taken = smooth(clamp01(1 - (natural2 - slot) / (TRAVEL.takeReach * vh)));
  const glide2 = glide(g, natural2, g.w[1], g.h[1]);
  const scale2 = lerp(1, scale1, taken);

  return {
    lines: [
      { x: x1, y: top1 - natural1, sx: scale1, sy: scale1 * squash, opacity: glide1.opacity, top: top1 },
      { x: lerp(glide2.x, x1, taken), y: top2 - natural2, sx: scale2, sy: scale2, opacity: lerp(glide2.opacity, 1, taken), top: top2 },
    ],
    rule: {
      draw: easeOut(clamp01((since + 0.005 * vh) / (0.4 * press))),
      opacity: since < -0.005 * vh ? 0 : 1 - smooth(clamp01(dragging / (0.5 * pull))),
    },
  };
}

const SAMPLES = 240;
/** How far a dropped sample may lie from the straight run that replaces it: x, y (px), scale x, scale y, opacity. */
const TOLERANCE = [0.3, 0.3, 0.002, 0.002, 0.01];

/* Every keyframe is a value the browser parses and resolves in its style
   pass, and the sampled path is ~300 of them per track, most on straight
   stretches (the approach, the hold, the seated end). Keep only the samples
   a straight run between their neighbours cannot reproduce within the
   tolerance: the path’s corners and curves. */
function simplify(offsets: number[], values: number[][]) {
  const keep = [0];
  let anchor = 0;
  for (let end = 2; end < offsets.length; end += 1) {
    const span = offsets[end] - offsets[anchor];
    const fits = values.slice(anchor + 1, end).every((value, i) => {
      const t = (offsets[anchor + 1 + i] - offsets[anchor]) / span;
      return value.every((v, k) => Math.abs(v - lerp(values[anchor][k], values[end][k], t)) <= TOLERANCE[k]);
    });
    if (!fits) keep.push((anchor = end - 1));
  }
  keep.push(offsets.length - 1);
  return keep;
}

/** The path sampled over the lead’s `cover` range, as keyframes for the two lines and the hairline. */
export function travelKeyframes(g: TravelGeometry) {
  const from = -g.vh;
  const span = g.leadH + g.vh;
  const marks: number[] = [];
  for (let i = 0; i <= SAMPLES; i += 1) marks.push(from + (span * i) / SAMPLES);
  // The touch is the path’s one corner: sample it densely.
  const touch = g.top[0] - g.datum;
  for (let p = touch - 0.02 * g.vh; p <= touch + TRAVEL.press * g.vh; p += 2) marks.push(p);
  // Each line takes up its glide where it crosses the screen’s bottom edge,
  // a jump the reader cannot see: two marks a hair apart.
  for (const top of g.top) marks.push(top - g.vh, top - g.vh + 0.01);
  const points = [...new Set(marks.filter((p) => p >= from && p <= from + span))].sort((a, b) => a - b);
  const offsets = points.map((p) => (p - from) / span);
  const states = points.map((p) => travelAt(g, p));

  const track = (i: 0 | 1): Keyframe[] => {
    const values = states.map(({ lines: l }) => [l[i].x, l[i].y, l[i].sx, l[i].sy, l[i].opacity]);
    return simplify(offsets, values).map((k) => {
      const [x, y, sx, sy, opacity] = values[k];
      return { offset: offsets[k], transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`, opacity: Number(opacity.toFixed(3)) };
    });
  };
  const ruleValues = states.map(({ rule: r }) => [0, 0, r.draw, 1, r.opacity]);
  const rule = simplify(offsets, ruleValues).map((k) => ({
    offset: offsets[k],
    transform: `scaleX(${ruleValues[k][2].toFixed(3)})`,
    opacity: Number(ruleValues[k][4].toFixed(3)),
  }));
  return { lines: [track(0), track(1)] as [Keyframe[], Keyframe[]], rule };
}

type ViewTimelineConstructor = new (options: { subject: Element; axis?: "block" | "inline" }) => AnimationTimeline;

interface LeadParts {
  lead: HTMLElement;
  title: HTMLElement;
  lines: [HTMLElement, HTMLElement];
  header: HTMLElement | null;
  /** The seat: the conversion row’s first cell, and the actions beside or under it. */
  seat: HTMLElement | null;
  actions: HTMLElement | null;
}

function leadParts(lead: HTMLElement): LeadParts | null {
  const title = lead.querySelector<HTMLElement>(".tl-lead-title");
  const lines = [...lead.querySelectorAll<HTMLElement>(".tl-lead-line")];
  if (!title || lines.length !== 2) return null;
  return {
    lead,
    title,
    lines: [lines[0], lines[1]],
    header: document.querySelector<HTMLElement>("[data-fullscreen-header]"),
    seat: lead.parentElement?.querySelector<HTMLElement>("[data-footer-seat]") ?? null,
    actions: lead.parentElement?.querySelector<HTMLElement>("[data-footer-cta]") ?? null,
  };
}

/** The lead’s geometry and its seat, from the layout as it stands (transforms do not count). */
function measureLead({ lead, title, lines, header, seat, actions }: LeadParts): TravelGeometry | null {
  const box = lead.getBoundingClientRect();
  const titleStyle = getComputedStyle(title);
  const col = title.clientWidth - parseFloat(titleStyle.paddingLeft) - parseFloat(titleStyle.paddingRight);
  /* The maxi size is on the rows (`band-lead.css`, THE ROWS): the title
     itself is set small. The larger row's — the second, the first being the
     poster's small tier — so the seat cap holds both. */
  const size = Math.max(...lines.map((line) => parseFloat(getComputedStyle(line).fontSize)));
  const seatSize = parseFloat(getComputedStyle(lead).getPropertyValue("--lead-seat-size"));
  const w = [lines[0].offsetWidth, lines[1].offsetWidth] as const;
  if (!box.height || col <= 0 || !size || !w[0] || !w[1]) return null;
  const vh = window.innerHeight;
  const h = [lines[0].offsetHeight, lines[1].offsetHeight] as const;
  const colLeft = title.getBoundingClientRect().left + parseFloat(titleStyle.paddingLeft);
  const fits = Math.min(1, col / w[0], col / w[1]);
  const capped = Math.min(fits, seatSize > 0 ? seatSize / size : 1);
  let scale = capped;
  // No seat on the page: the block settles at the lead’s own bottom.
  let seatTop = box.height - scale * (h[0] + h[1]);
  let seatX = 0;
  const cell = seat?.getBoundingClientRect();
  const first = actions?.firstElementChild?.getBoundingClientRect();
  const last = actions?.lastElementChild?.getBoundingClientRect();
  if (seat && cell?.width && first && last && actions) {
    const cellStyle = getComputedStyle(seat);
    const left = cell.left + parseFloat(cellStyle.paddingLeft);
    const room = cell.right - parseFloat(cellStyle.paddingRight) - left;
    if (actions.getBoundingClientRect().left >= cell.right - 1) {
      // Beside the actions its two lines span the two buttons: the span sets
      // the size, not the cap (`--tl-type-lead-seat`); centred on them if the
      // cell is too narrow for that. With two rows of one size the span always
      // bound first; the poster's first row is a smaller tier (2026-11-01), so
      // the block is lower for its size and the cap would leave it a few px
      // short of the buttons' edges at the narrowest desktops.
      const span = last.bottom - first.top;
      scale = Math.min(fits, room / Math.max(w[0], w[1]), span / (h[0] + h[1]));
      seatTop = first.top + (span - scale * (h[0] + h[1])) / 2 - box.top;
    } else {
      // Stacked: on the buttons' edge, just above them (the cell’s content bottom), at the cap.
      scale = Math.min(capped, room / Math.max(w[0], w[1]));
      seatTop = cell.bottom - parseFloat(cellStyle.paddingBottom) - scale * (h[0] + h[1]) - box.top;
    }
    seatX = left - colLeft;
  }
  return {
    vh,
    datum: Math.max(0, header?.getBoundingClientRect().bottom ?? 0) + TRAVEL.datumGap * vh,
    leadH: box.height,
    col,
    top: [lines[0].offsetTop - lead.offsetTop, lines[1].offsetTop - lead.offsetTop],
    w,
    h,
    seatScale: scale,
    seatTop,
    seatX,
    // What lies below the lead (the footer's body) sets it, not what lies
    // above: bands laid out late move the lead and the page's end together.
    endP: document.documentElement.scrollHeight - vh - (box.top + window.scrollY),
  };
}

/** Calls `build` now and on every change of the sizes it reads; returns the unsubscribe. */
function watch({ lead, title, lines, header, seat, actions }: LeadParts, build: () => void) {
  let frame = 0;
  let live = true;
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      if (live) build();
    });
  };
  build();
  const resize = new ResizeObserver(schedule);
  // Border boxes: a padding change (the lead seating) leaves its content box as it was.
  for (const element of [lead, title, ...lines, header, seat, actions]) if (element) resize.observe(element, { box: "border-box" });
  window.addEventListener("resize", schedule);
  void document.fonts?.ready.then(schedule);
  return () => {
    live = false;
    cancelAnimationFrame(frame);
    resize.disconnect();
    window.removeEventListener("resize", schedule);
  };
}

/** Runs the travel on a footer lead; returns its teardown, or null where it cannot run. */
export function attachLeadTravel(lead: HTMLElement): (() => void) | null {
  const Timeline = (window as unknown as { ViewTimeline?: ViewTimelineConstructor }).ViewTimeline;
  const parts = leadParts(lead);
  // The running layout it measures (`band-lead.css` RUNNING) needs CSS scroll timelines too.
  if (!Timeline || !parts || !CSS.supports("animation-timeline: view()")) return null;
  const { lines } = parts;

  lead.setAttribute("data-travel", "");
  parts.seat?.setAttribute("data-held", "");
  const animations: Animation[] = [];
  try {
    const options: KeyframeAnimationOptions = { timeline: new Timeline({ subject: lead, axis: "block" }), fill: "both", easing: "linear" };
    animations.push(lines[0].animate(null, options));
    animations.push(lines[1].animate(null, options));
    animations.push(lines[0].animate(null, { ...options, pseudoElement: "::before" }));
  } catch {
    animations.forEach((animation) => animation.cancel());
    lead.removeAttribute("data-travel");
    parts.seat?.removeAttribute("data-held");
    return null;
  }

  let built = "";
  const unwatch = watch(parts, () => {
    const geometry = measureLead(parts);
    // The same geometry builds the same keyframes: leave them resolved.
    if (!geometry || JSON.stringify(geometry) === built) return;
    built = JSON.stringify(geometry);
    const { lines: lineFrames, rule } = travelKeyframes(geometry);
    // The hairline is drawn inside the pressed line: undo its scale.
    lead.style.setProperty("--lead-fit", travelScales(geometry).fit.toFixed(4));
    (animations[0].effect as KeyframeEffect).setKeyframes(lineFrames[0]);
    (animations[1].effect as KeyframeEffect).setKeyframes(lineFrames[1]);
    (animations[2].effect as KeyframeEffect).setKeyframes(rule);
  });

  return () => {
    unwatch();
    animations.forEach((animation) => animation.cancel());
    lead.removeAttribute("data-travel");
    parts.seat?.removeAttribute("data-held");
    lead.style.removeProperty("--lead-fit");
  };
}

/* SEATED — where the travel does not run (reduced motion, engines without
   `ViewTimeline`), the statement is simply placed in its seat: the same
   final state, with no motion. The lead is left as the drawn ramp between
   the acts (`band-lead.css` SEATED). */
export function attachLeadSeat(lead: HTMLElement): () => void {
  const parts = leadParts(lead);
  if (!parts) return () => {};
  const { lines } = parts;

  lead.setAttribute("data-seated", "");
  parts.seat?.setAttribute("data-held", "");
  const unwatch = watch(parts, () => {
    const geometry = measureLead(parts);
    if (!geometry) return;
    const { seatScale: scale, seatTop, seatX, top, h } = geometry;
    lines[0].style.transform = `translate(${seatX}px, ${seatTop - top[0]}px) scale(${scale})`;
    lines[1].style.transform = `translate(${seatX}px, ${seatTop + scale * h[0] - top[1]}px) scale(${scale})`;
  });

  return () => {
    unwatch();
    for (const line of lines) line.style.removeProperty("transform");
    lead.removeAttribute("data-seated");
    parts.seat?.removeAttribute("data-held");
  };
}
