import { useEffect, type RefObject } from "react";

/**
 * The fallback driver. Where scroll timelines run (and motion is allowed) the
 * CSS animation owns `--act-mix` and this attribute is overridden. Elsewhere,
 * and under reduced motion, an opening is "mixed" once its midpoint has
 * passed the middle of the screen — the opening covers the viewport then, so
 * the switch is never seen against a band.
 *
 * Two observers feed one rule. The midpoint against the top half of the
 * screen catches the switch itself; the opening against the whole screen
 * re-reads the rule whenever it comes into view, because a jump that carries
 * the midpoint from above the screen to below it (Home, an anchor link, a
 * fling) crosses neither edge of the top half and would leave a stale state.
 */
export function useActOpenings(rootRef: RefObject<HTMLElement>) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const openings = [...root.querySelectorAll<HTMLElement>(".tl-act")];
    if (!openings.length) return;
    const settle = (opening: HTMLElement, midTop: number) => {
      opening.toggleAttribute("data-mixed", midTop < window.innerHeight / 2);
    };
    const midpoints = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const opening = (entry.target as HTMLElement).closest<HTMLElement>(".tl-act");
        if (opening) settle(opening, entry.boundingClientRect.top);
      }
    }, { rootMargin: "0px 0px -50% 0px", threshold: 0 });
    const arrivals = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const box = entry.boundingClientRect;
        settle(entry.target as HTMLElement, box.top + box.height / 2);
      }
    }, { threshold: 0 });
    for (const opening of openings) {
      const mid = opening.querySelector<HTMLElement>(".tl-act-mid");
      if (mid) midpoints.observe(mid);
      arrivals.observe(opening);
    }
    return () => { midpoints.disconnect(); arrivals.disconnect(); };
  }, [rootRef]);
}
