import { useEffect, type RefObject } from "react";
import { AA_RICH_QUERY } from "@/components/technical-landing/aa-profile";

/**
 * The landing's motion switchboard. It owns two class contracts, and the fact
 * that there are two is the point.
 *
 * `.tl-inview` — ONE-WAY, set once and never removed.
 *   Entrance choreography. A band that has already arrived must stay arrived:
 *   re-running an entrance because the reader scrolled back up would hide
 *   content they had already read, which is the same class of defect as the
 *   service-detail heading that faded out on scroll (I4).
 *
 * `.tl-onscreen` — TWO-WAY, toggled as the band enters and leaves.
 *   Continuous, non-terminating effects, which `.tl-inview` cannot express.
 *   The capability marquee is `animation: tl-marquee 34s linear infinite`, so
 *   under a one-way class it kept compositing a `max-content`-wide track for
 *   the entire session — including while it sat far above the viewport with
 *   the reader down at the RFQ band. Work outside the viewport is work nobody
 *   can see, so the stylesheet parks it with `animation-play-state: paused`
 *   whenever this class is absent.
 *
 * A-A REDESIGN — WHERE A BAND ARRIVES. In the rich profile (`AA_RICH_QUERY`)
 * the one-way observer is aimed at the reading line: a band arrives when its
 * top crosses 75% of the viewport — the instrument's line — so curtains lift,
 * strokes draw and the rail numeral stamps exactly there. Elsewhere the old
 * −8% margin stands. Two refinements keep the metaphor honest:
 *
 *   · REVEAL UNITS. A tall band (05's steps, 07's three sheets) would print
 *     its lower blocks while they are still below the screen. Those blocks
 *     are observed on their own and take `.tl-unit-in` when THEY cross the
 *     line, so each prints in front of the reader.
 *   · PAGE END. A block that sits in the last quarter of the document can
 *     never cross a 75% line. When the reader reaches the end, everything
 *     still waiting is armed at once.
 *
 * The 12% `rootMargin` on the two-way observer means the marquee is already
 * moving by the time it is genuinely readable, so gating it never reads as a
 * jerk into motion.
 *
 * Under `prefers-reduced-motion` neither observer is created: the root is
 * marked `reduced`, every band and unit is marked arrived, and
 * `technical-landing.css` switches the whole layer off. Nothing is ever left
 * hidden waiting for an intersection that will not come.
 */
const UNIT_SELECTOR = ".tl-process ol li, .tl-project-grid > article";

export function useTechnicalLandingMotion(rootRef: RefObject<HTMLElement>) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const bands = [...root.querySelectorAll<HTMLElement>(".tl-band")];
    const units = [...root.querySelectorAll<HTMLElement>(UNIT_SELECTOR)];
    if (reduce) {
      root.dataset.motion = "reduced";
      bands.forEach((band) => band.classList.add("tl-inview"));
      units.forEach((unit) => unit.classList.add("tl-unit-in"));
      return;
    }

    root.dataset.motion = "ready";
    const atLine = window.matchMedia(AA_RICH_QUERY).matches;
    const arrival: IntersectionObserverInit = atLine
      ? { threshold: 0, rootMargin: "0px 0px -25% 0px" }
      : { threshold: 0.12, rootMargin: "0px 0px -8%" };

    const entrance = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const target = entry.target as HTMLElement;
        target.classList.add(target.classList.contains("tl-band") ? "tl-inview" : "tl-unit-in");
        entrance.unobserve(target);
      });
    }, arrival);
    bands.forEach((band) => entrance.observe(band));
    units.forEach((unit) => entrance.observe(unit));

    const live = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle("tl-onscreen", entry.isIntersecting);
      });
    }, { rootMargin: "12% 0px" });
    bands.forEach((band) => live.observe(band));

    const onScroll = () => {
      const end = document.documentElement.scrollHeight - 2;
      if (window.scrollY + window.innerHeight < end) return;
      bands.forEach((band) => band.classList.add("tl-inview"));
      units.forEach((unit) => unit.classList.add("tl-unit-in"));
      window.removeEventListener("scroll", onScroll);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      entrance.disconnect();
      live.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [rootRef]);
}
