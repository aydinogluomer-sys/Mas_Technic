import { gsap, ScrollTrigger } from "@/hooks/use-gsap";
import { AA_RICH_QUERY } from "../aa-profile";
import { setupSectionStage } from "../webgl/section-stage/host";

/* ══════════════════════════════════════════════════════════════════════════
   LANDING-RICH — the A-A layer’s only JavaScript

   An async chunk, imported by `TechnicalLanding` only when `AA_RICH_QUERY`
   matches (≥1181 × ≥720, motion allowed), after the entry cover has handed
   off and the browser has had an idle slice. Phones, tablets, short windows
   and reduced-motion readers never request it; the in-flow landing they get
   is complete without it.

   WHAT IT OWNS — and nothing else:
     · the hero scrub: `--cut` (section line descends) and `--dock` (the
       drawing lands in the passport), plus the title block’s depth DRO;
     · the instrument: sheet depth readout, the ground it sits on, the pulse
       when a band crosses the line;
     · the hero’s pointer sway (one plane, ±3° / ±2°, gone during the dock);
     · the marquee’s breathing with scroll velocity;
     · the gates of the opt-in WebGL stage (`webgl/section-stage/host.ts`),
       which loads `three` in a chunk of its own only behind the flag.

   RULES IT KEEPS (CLAUDE.md, docs/lean/14): one `gsap.context` scoped to the
   landing root and reverted on unmount; plugins registered only in
   `use-gsap.ts`; no element here is animated by Framer; no pins — the hero
   holds with CSS sticky and ScrollTrigger only reads progress; everything
   written is a CSS custom property, a transform, an opacity or a text node.
   ══════════════════════════════════════════════════════════════════════════ */

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const ramp = (value: number, from: number, to: number) => clamp01((value - from) / (to - from));

/* The act each band belongs to decides the instrument’s ground
   (`landing-acts.css`): II and IV are paper, III is bronze graphite. */
const PAPER_BANDS = ["tl-process", "tl-nexus", "tl-projects", "tl-faq-band", "tl-rfq"];
const BRONZE_BANDS = ["tl-sectors", "tl-manifesto", "tl-quality", "tl-references"];

/** Hero scrub windows, in hero progress (0 = band top at viewport top). */
const CUT_FROM = 0.1;
const CUT_TO = 0.65;
const DOCK_FROM = 0.65;
const DOCK_TO = 0.95;
/** The example part’s front-view height in the drawing, mm (passport ÖLÇÜLER). */
const PART_HEIGHT_MM = 72;

export type LandingRichHandle = () => void;

export function startLandingRich(root: HTMLElement): LandingRichHandle {
  const disposers: Array<() => void> = [];
  const mm = gsap.matchMedia();

  const ctx = gsap.context(() => {
    mm.add(AA_RICH_QUERY, () => {
      const local: Array<() => void> = [];
      setupHero(root, local);
      const instrument = setupInstrument(root, local);
      setupSectors(root, local, instrument);
      setupManifesto(root, local, instrument);
      setupRfq(root, local);
      setupMarquee(root, local);
      local.push(setupSectionStage(root));
      const refresh = () => ScrollTrigger.refresh();
      void document.fonts?.ready.then(refresh);
      const heroImage = root.querySelector<HTMLImageElement>(".tl-part-frame img");
      void heroImage?.decode?.().then(refresh, () => undefined);
      ScrollTrigger.refresh();
      return () => local.forEach((dispose) => dispose());
    });
  }, root);

  disposers.push(() => mm.revert());
  return () => {
    disposers.forEach((dispose) => dispose());
    ctx.revert();
  };
}

/* ── 02 HERO ──────────────────────────────────────────────────────────────── */
function setupHero(root: HTMLElement, local: Array<() => void>) {
  const hero = root.querySelector<HTMLElement>(".tl-hero");
  const cut = hero?.querySelector<HTMLElement>(".tl-cut");
  const cutDrawing = cut?.querySelector<SVGSVGElement>(".tl-cut-drawing svg");
  const passportDrawing = hero?.querySelector<SVGSVGElement>(".tl-pp-drawing");
  const holder = hero?.querySelector<HTMLElement>(".tl-part-holder");
  const dro = hero?.querySelector<HTMLElement>(".tl-hero-dro");
  if (!hero || !cut || !cutDrawing || !passportDrawing || !holder) return;

  const setCut = gsap.quickSetter(hero, "--cut") as (value: number) => void;
  const setDock = gsap.quickSetter(hero, "--dock") as (value: number) => void;
  const writeDro = dro ? textWriter(dro) : () => undefined;
  let lastDro = "";
  let dockProgress = 0;

  /* Dock geometry: where the cut layer’s drawing must go to sit exactly on
     the passport’s drawing. Measured with the dock at rest; both boxes live in
     the sticky stage, so their relative position is constant while it holds. */
  const measureDock = () => {
    const previous = hero.style.getPropertyValue("--dock");
    hero.style.setProperty("--dock", "0");
    const layer = cut.getBoundingClientRect();
    const from = cutDrawing.getBoundingClientRect();
    const to = passportDrawing.getBoundingClientRect();
    if (previous) hero.style.setProperty("--dock", previous);
    else hero.style.removeProperty("--dock");
    if (!from.width || !to.width) return;
    const scale = to.width / from.width;
    const dx = to.left - layer.left - scale * (from.left - layer.left);
    const dy = to.top - layer.top - scale * (from.top - layer.top);
    hero.style.setProperty("--dock-x", `${dx.toFixed(2)}px`);
    hero.style.setProperty("--dock-y", `${dy.toFixed(2)}px`);
    hero.style.setProperty("--dock-s", scale.toFixed(4));
  };

  const trigger = ScrollTrigger.create({
    trigger: hero,
    start: "top top",
    end: "bottom bottom",
    onRefresh: measureDock,
    onUpdate: (self) => {
      const p = self.progress;
      const cutValue = ramp(p, CUT_FROM, CUT_TO);
      dockProgress = ramp(p, DOCK_FROM, DOCK_TO);
      setCut(cutValue);
      setDock(dockProgress);
      hero.toggleAttribute("data-docked", dockProgress >= 0.98);
      if (dro) {
        /* Zero-padded, unitless: the label cell names the quantity, and a
           rendered "0.000 mm" would read as a tolerance (claims gate). */
        const z = (PART_HEIGHT_MM * (1 - cutValue)).toFixed(3).padStart(7, "0");
        const text = `Z ${z}`;
        if (text !== lastDro) { writeDro(text); lastDro = text; }
      }
    },
  });
  local.push(() => trigger.kill());
  measureDock();

  /* Pointer sway — the part’s plane turns a few degrees toward the pointer,
     never during the dock (the dock is measured in an unrotated frame). */
  if (window.matchMedia("(pointer: fine)").matches) {
    const rotateY = gsap.quickTo(holder, "rotationY", { duration: 0.35, ease: "power2.out" });
    const rotateX = gsap.quickTo(holder, "rotationX", { duration: 0.35, ease: "power2.out" });
    const onMove = (event: PointerEvent) => {
      const box = hero.getBoundingClientRect();
      const nx = (event.clientX - box.left) / box.width - 0.5;
      const ny = (event.clientY - Math.max(box.top, 0)) / Math.min(box.height, window.innerHeight) - 0.5;
      const weight = 1 - dockProgress;
      rotateY(nx * 6 * weight);
      rotateX(-ny * 4 * weight);
    };
    const onLeave = () => { rotateY(0); rotateX(0); };
    hero.addEventListener("pointermove", onMove, { passive: true });
    hero.addEventListener("pointerleave", onLeave);
    local.push(() => {
      hero.removeEventListener("pointermove", onMove);
      hero.removeEventListener("pointerleave", onLeave);
      gsap.set(holder, { clearProps: "transform" });
    });
  }
}

/* ── THE INSTRUMENT ───────────────────────────────────────────────────────── */
/** A band that reads something other than depth while it is under the line
    owns an override; overrides are keyed by band so one band clearing its
    own never erases another’s. The most recent owner wins. */
type Instrument = { setReading: (owner: string, text: string | null) => void };

/* A readout's digits go into its one text node. `textContent =` replaces the
   node, and a childList mutation makes Chrome re-evaluate the page's `:has()`
   rules; `html:has(…) :is(a, …)` and `.shell-sheet:not(:has(…)) .tl-lead` then
   invalidate their whole subtree. Measured: a full style pass of 2295 elements
   on every scroll frame, for one changing number. */
function textWriter(element: HTMLElement) {
  const only = element.childNodes.length === 1 ? element.firstChild : null;
  const node = only instanceof Text ? only : document.createTextNode(element.textContent ?? "");
  if (node !== only) element.replaceChildren(node);
  return (text: string) => { node.data = text; };
}

function setupInstrument(root: HTMLElement, local: Array<() => void>): Instrument {
  const instrument = root.querySelector<HTMLElement>(".tl-aa");
  const value = instrument?.querySelector<HTMLElement>(".tl-aa-value");
  const unit = instrument?.querySelector<HTMLElement>(".tl-aa-readout");
  if (!instrument || !value || !unit) return { setReading: () => undefined };
  const overrides = new Map<string, string>();

  /* Sheet depth at ÖLÇEK 1:1 — one CSS pixel scrolled is one millimetre of
     sheet read. Five digits cover the whole landing. A band that reads
     something else while it is under the line (08: the sector sheet) sets an
     override; the depth returns when it clears it. */
  const writeValue = textWriter(value);
  let last = "";
  const write = (text: string) => {
    if (text !== last) { writeValue(text); last = text; }
  };
  const onScroll = () => {
    if (overrides.size) return;
    write(String(Math.max(0, Math.round(window.scrollY))).padStart(5, "0"));
  };
  const setReading = (owner: string, text: string | null) => {
    overrides.delete(owner);
    if (text !== null) overrides.set(owner, text);
    const latest = [...overrides.values()].pop();
    unit.toggleAttribute("data-override", latest !== undefined);
    if (latest !== undefined) write(latest);
    else onScroll();
  };
  const lenis = window.__lenis;
  if (lenis) {
    lenis.on("scroll", onScroll);
    local.push(() => lenis.off("scroll", onScroll));
  } else {
    window.addEventListener("scroll", onScroll, { passive: true });
    local.push(() => window.removeEventListener("scroll", onScroll));
  }
  onScroll();

  /* A band's label rises through the line on its way to its sticky seat, and
     the plate cut it in half on the way. It steps aside 20 px before the plate
     (half a plate is 20 px), and comes back past it. */
  const labels = root.querySelectorAll<HTMLElement>(".tl-band > .tl-band-index > :is(span, small)");
  const LABEL_CLEARANCE = 40;
  let atLine: IntersectionObserver | null = null;
  const watchLine = () => {
    atLine?.disconnect();
    const line = instrument.getBoundingClientRect().top;
    atLine = new IntersectionObserver((entries) => {
      for (const entry of entries) entry.target.toggleAttribute("data-at-line", entry.isIntersecting);
    }, { rootMargin: `${LABEL_CLEARANCE - line}px 0px ${LABEL_CLEARANCE - (window.innerHeight - line)}px 0px` });
    labels.forEach((label) => atLine?.observe(label));
  };
  watchLine();
  window.addEventListener("resize", watchLine, { passive: true });
  local.push(() => {
    atLine?.disconnect();
    window.removeEventListener("resize", watchLine);
    labels.forEach((label) => label.removeAttribute("data-at-line"));
  });

  /* The ground under the line, and the stamp when a band crosses it: a
     0.1%-tall observation strip at 75% of the viewport. */
  let pulseTimer = 0;
  /* Over a band lead (`landing-acts.css`) the ground is the act the lead
     has reached: it flips together with the lead’s text, where its ramp
     passes bronze. On a staged poster that runs (`band-lead.css` RUNNING)
     it is halfway through the approach, `--lead-approach` / 2 after the
     lead’s top has met the screen’s (read resolved, on every refresh); at
     rest, and on the footer’s lead, it is the plateau’s middle: the lead’s
     midpoint at the middle of the screen. A ScrollTrigger keeps that rule,
     not an observer: a lead is two screens tall, so a jump inside it (its
     end to its start) carries the flip from above the screen to below it
     without crossing any observed edge. A lead is observed after its band
     (document order), so when both cross the line at once the lead wins. */
  const staged = CSS.supports("animation-timeline: view()");
  const ACT_GROUND: Record<string, string> = { 1: "graphite", 2: "paper", 3: "bronze", 4: "paper" };
  let lead: HTMLElement | null = null;
  const readLead = () => {
    if (!lead) return;
    const [from, to] = (lead.dataset.ramp ?? "1-1").split("-");
    instrument.dataset.ground = ACT_GROUND[lead.hasAttribute("data-mixed") ? to : from] ?? "graphite";
  };
  root.querySelectorAll<HTMLElement>(".tl-lead").forEach((node) => {
    const mix = (on: boolean) => {
      node.toggleAttribute("data-mixed", on);
      if (node === lead) readLead();
    };
    const bronze = () => {
      const approach = parseFloat(getComputedStyle(node).getPropertyValue("--lead-approach"));
      return staged && approach > 0 && node.querySelector(":scope > .tl-poster-stage") ? `top+=${approach / 2} top` : "50% 50%";
    };
    const trigger = ScrollTrigger.create({
      trigger: node,
      start: bronze,
      end: "max",
      onToggle: (self) => mix(self.isActive),
    });
    mix(trigger.isActive);
    local.push(() => { trigger.kill(); node.removeAttribute("data-mixed"); });
  });
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const band = entry.target as HTMLElement;
      if (band.classList.contains("tl-lead")) {
        lead = band;
        readLead();
        continue;
      }
      lead = null;
      const paper = PAPER_BANDS.some((name) => band.classList.contains(name));
      const bronze = BRONZE_BANDS.some((name) => band.classList.contains(name));
      instrument.dataset.ground = paper ? "paper" : bronze ? "bronze" : "graphite";
      instrument.removeAttribute("data-pulse");
      void instrument.offsetWidth;
      instrument.setAttribute("data-pulse", "");
      window.clearTimeout(pulseTimer);
      pulseTimer = window.setTimeout(() => instrument.removeAttribute("data-pulse"), 260);
    }
  }, { rootMargin: "-75% 0px -24.9% 0px", threshold: 0 });
  root.querySelectorAll(".tl-band, .tl-lead").forEach((band) => observer.observe(band));
  local.push(() => { observer.disconnect(); window.clearTimeout(pulseTimer); });
  return { setReading };
}

/* ── 08 SEKTÖRLER — the row under the line is the active sheet ────────────── */
const SECTOR_SELECT_EVENT = "mas:sector-select";
/** A row must be this far past its edge before it takes the line: rows do
    not flicker when the line sits on a hairline between two of them. */
const SECTOR_DEAD_ZONE = 12;

function setupSectors(root: HTMLElement, local: Array<() => void>, instrument: Instrument) {
  const body = root.querySelector<HTMLElement>(".tl-sx");
  const list = body?.querySelector<HTMLElement>(".tl-sx-list");
  if (!body || !list) return;
  const rows = [...list.querySelectorAll<HTMLElement>(".tl-sx-row")];
  if (!rows.length) return;

  let offsets: Array<{ top: number; bottom: number }> = [];
  const measure = () => {
    const origin = list.getBoundingClientRect().top;
    offsets = rows.map((row) => {
      const box = row.getBoundingClientRect();
      return { top: box.top - origin, bottom: box.bottom - origin };
    });
  };

  let current = -1;
  const total = String(rows.length).padStart(2, "0");
  const update = () => {
    if (!offsets.length) measure();
    const line = window.innerHeight * 0.75 - list.getBoundingClientRect().top;
    const within = line >= offsets[0].top && line < offsets[offsets.length - 1].bottom;
    instrument.setReading("sectors", within && current >= 0 ? `S ${String(current + 1).padStart(2, "0")}/${total}` : null);
    if (!within && current >= 0) return;
    let index = offsets.findIndex(({ top, bottom }) => line >= top && line < bottom);
    if (index < 0) index = line < offsets[0].top ? 0 : rows.length - 1;
    if (index === current) return;
    if (current >= 0) {
      const edge = index > current ? offsets[index].top : offsets[index].bottom;
      if (Math.abs(line - edge) < SECTOR_DEAD_ZONE) return;
    }
    current = index;
    body.dispatchEvent(new CustomEvent(SECTOR_SELECT_EVENT, { detail: { index } }));
    if (within) instrument.setReading("sectors", `S ${String(index + 1).padStart(2, "0")}/${total}`);
  };

  const trigger = ScrollTrigger.create({
    trigger: list,
    start: "top bottom",
    end: "bottom top",
    onRefresh: measure,
    onUpdate: update,
    onLeave: () => instrument.setReading("sectors", null),
    onLeaveBack: () => instrument.setReading("sectors", null),
  });
  local.push(() => { trigger.kill(); instrument.setReading("sectors", null); });
}

/* ── 09 MANİFESTO — the curtains open from the reading line ───────────────── */
function setupManifesto(root: HTMLElement, local: Array<() => void>, instrument: Instrument) {
  const band = root.querySelector<HTMLElement>(".tl-manifesto");
  if (!band) return;
  const setOpen = gsap.quickSetter(band, "--mp") as (value: number) => void;
  /* Closed until the hold begins, open by the middle of it; the second half
     of the hold is reading time. The band holds while its top is above the
     header line and its bottom below the viewport’s. */
  const trigger = ScrollTrigger.create({
    trigger: band,
    start: () => `top ${window.innerHeight * 0.75}px`,
    end: "bottom bottom",
    onUpdate: (self) => setOpen(ramp(self.progress, 0.18, 0.6)),
    onToggle: (self) => instrument.setReading("manifesto", self.isActive ? "A-A" : null),
  });
  setOpen(ramp(trigger.progress, 0.18, 0.6));
  local.push(() => { trigger.kill(); band.style.removeProperty("--mp"); });
}

/* ── 13 RFQ — the probe’s rule reaches the drop zone ──────────────────────── */
function setupRfq(root: HTMLElement, local: Array<() => void>) {
  const band = root.querySelector<HTMLElement>(".tl-rfq");
  if (!band) return;
  const setReach = gsap.quickSetter(band, "--rp") as (value: number) => void;
  const trigger = ScrollTrigger.create({
    trigger: band,
    start: "top bottom",
    end: () => `top ${window.innerHeight * 0.6}px`,
    onUpdate: (self) => setReach(self.progress),
  });
  setReach(trigger.progress);
  local.push(() => { trigger.kill(); band.style.removeProperty("--rp"); });
}

/* ── 04 MARQUEE — breathing with the reader ───────────────────────────────── */
function setupMarquee(root: HTMLElement, local: Array<() => void>) {
  const track = root.querySelector<HTMLElement>(".tl-marquee-track");
  const band = root.querySelector<HTMLElement>(".tl-marquee");
  const lenis = window.__lenis;
  if (!track || !band || !lenis || typeof track.getAnimations !== "function") return;
  /* `getAnimations` flushes style, so the belt's animations are taken once and
     only asked for again while there are none yet. */
  let belt: Animation[] = [];
  const animations = () => (belt.length ? belt : (belt = track.getAnimations()));
  const write = (rate: number) => animations().forEach((animation) => { animation.playbackRate = rate; });
  const proxy = { rate: 1 };
  let written = 1;
  let target = 1;
  const apply = () => {
    if (proxy.rate !== target && Math.abs(proxy.rate - written) < 0.005) return;
    written = proxy.rate;
    write(written);
  };
  const rateTo = gsap.quickTo(proxy, "rate", { duration: 0.4, ease: "power2.out", onUpdate: apply });
  const onScroll = () => {
    /* ×0.7–1.3 around the CSS speed, by direction: scrolling down pulls the
       belt along, scrolling back holds it — a belt the reader is handling,
       not a race. Lenis eases its velocity to 0, so the rate settles at 1.
       Off screen the belt is paused (`.tl-onscreen`), nothing to write. */
    const next = band.classList.contains("tl-onscreen")
      ? Math.round((1 + Math.max(-0.3, Math.min(0.3, lenis.velocity / 60))) * 50) / 50
      : 1;
    if (next === target) return;
    target = next;
    rateTo(next);
  };
  lenis.on("scroll", onScroll);
  local.push(() => {
    lenis.off("scroll", onScroll);
    gsap.killTweensOf(proxy);
    write(1);
  });
}
