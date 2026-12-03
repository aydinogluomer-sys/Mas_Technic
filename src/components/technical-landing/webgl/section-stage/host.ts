import { getCSSVar } from "@/utils/cssVar";
import type { SectionStage } from "./sectionStage";

/* ══════════════════════════════════════════════════════════════════════════
   SECTION STAGE HOST — the gates, and nothing that imports `three`

   The shipped definition of done is the CSS/SVG stage. The WebGL stage is an
   OPT-IN behind `data-stage="three"` on <html>, so it can be measured on a
   desktop (Lighthouse) before the landing’s "no canvas on /" lock is lifted.
   It is switched on by the owner in `index.html`, or for one visit with
   `?stage=three`.

   Every gate, in order — the first one that fails leaves the CSS stage:
     1. this module only runs inside `landing-rich`: ≥1181 × ≥720, motion
        allowed, after the entry cover handed off and an idle slice;
     2. the flag;
     3. `WebGL2RenderingContext` exists;
     4. the document has finished loading (`readyState === "complete"`);
     5. the part frame is on screen (IntersectionObserver — the canvas is
        never mounted without one, CLAUDE.md);
     6. the browser grants a hardware context (`failIfMajorPerformanceCaveat`
        in `sectionStage.ts`; a refusal sets `data-stage="fallback"`).

   This file must never import `three` at value position: `sectionStage` is
   reached only through the dynamic `import()` below, which is what keeps
   `vendor-three` out of every first visit (`check-landing-bundle.mjs`).
   ══════════════════════════════════════════════════════════════════════════ */

const FLAG = "three";

export function stageRequested(): boolean {
  const html = document.documentElement;
  try {
    if (new URLSearchParams(window.location.search).get("stage") === FLAG) html.dataset.stage = FLAG;
  } catch {
    /* a malformed query is not a request */
  }
  return html.dataset.stage === FLAG;
}

export function setupSectionStage(root: HTMLElement): () => void {
  const noop = () => undefined;
  if (!stageRequested() || !("WebGL2RenderingContext" in window)) return noop;
  const hero = root.querySelector<HTMLElement>(".tl-hero");
  const frame = root.querySelector<HTMLElement>(".tl-part-frame");
  if (!hero || !frame) return noop;

  let disposed = false;
  let stage: SectionStage | null = null;
  const cleanups: Array<() => void> = [];

  const mount = () => {
    void import("./sectionStage")
      .then(({ createSectionStage }) => createSectionStage(frame, {
        steel: getCSSVar("--tl-chrome"),
        edge: getCSSVar("--tl-bronze-light"),
      }))
      .then((created) => {
        if (!created) { if (!disposed) hero.dataset.stage = "fallback"; return; }
        if (disposed) { created.dispose(); return; }
        stage = created;
        hero.dataset.stage = FLAG;

        const resizer = new ResizeObserver(() => stage?.resize());
        resizer.observe(frame);
        cleanups.push(() => resizer.disconnect());

        if (window.matchMedia("(pointer: fine)").matches) {
          const onMove = (event: PointerEvent) => {
            const box = hero.getBoundingClientRect();
            const x = ((event.clientX - box.left) / box.width) * 2 - 1;
            const y = ((event.clientY - Math.max(box.top, 0)) / Math.min(box.height, window.innerHeight)) * 2 - 1;
            stage?.sway(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y)));
          };
          const onLeave = () => stage?.sway(0, 0);
          hero.addEventListener("pointermove", onMove, { passive: true });
          hero.addEventListener("pointerleave", onLeave);
          cleanups.push(() => {
            hero.removeEventListener("pointermove", onMove);
            hero.removeEventListener("pointerleave", onLeave);
          });
        }
      })
      .catch(() => { if (!disposed) hero.dataset.stage = "fallback"; });
  };

  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    mount();
  });
  const arm = () => observer.observe(frame);
  if (document.readyState === "complete") arm();
  else {
    window.addEventListener("load", arm, { once: true });
    cleanups.push(() => window.removeEventListener("load", arm));
  }

  return () => {
    disposed = true;
    observer.disconnect();
    cleanups.forEach((cleanup) => cleanup());
    stage?.dispose();
    stage = null;
    delete hero.dataset.stage;
  };
}
