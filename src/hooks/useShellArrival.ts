import { useEffect, type RefObject } from "react";

/* ══════════════════════════════════════════════════════════════════════════
   SHELL ARRIVAL — the landing's one-way arrival, on the inner pages

   `useTechnicalLandingMotion` gives each landing band `.tl-inview` once, when
   it reaches the reader, and the landing's grammar (`technical-landing.css`)
   plays on that class. The inner pages are built from the shell's primitives
   instead of the landing's bands, so the same contract is set on those:

     main .tl-band       its rail numeral is stamped (landing 431)
     .shell-table        G4 RESOLVE → VERIFY: rows resolve, values are written
     .shell-index        G2 PRINT: each register row is printed where it
                         stands, left to right, a bronze edge on the head
     .shell-set          G2 PRINT: the family's sheets, previous first
     .shell-envelope     G1 DRAW → LOCK: the envelope, then its dimensions
     .shell-ops          G1 DRAW → LOCK: steps settle, connectors drawn in order
     .shell-chain        G1 DRAW → LOCK: the rail, the links, then each stamp
     .shell-register     G2 PRINT: the sector's requirement lines, in order
     .shell-docs         G2 PRINT: the published documents, sheet by sheet
     .shell-map          G1 + G2: the material map's axes, then its marks
     .shell-coord        G1 DRAW → LOCK: the datum cross, then the address

   (G1 DRAW → LOCK, the process run, and the plate signatures already run on
   their own view timelines in `shell-moments.css`.)

   Each unit takes `data-arrived` when its top crosses the reading line (80%
   of the viewport) and never loses it: an entrance that re-ran on scrolling
   back would hide what was already read. A unit found above the line is
   arrived at once, so the first screen is never hidden and re-shown. At the foot of the page everything
   still waiting is armed at once, since a unit in the last fifth of the
   document can never cross the line.

   REST. Under reduced motion, without an observer, or in the test lanes
   (`mas_prose_reveal = "off"`, which `useProseReveal` reads for the same
   reason: audits and goldens measure the page at rest), every unit is marked
   arrived on sight and the sheet is `data-arrival="rest"`. Hidden first
   states exist only under `data-arrival="ready"` (`shell-moments.css`), so
   nothing is hidden without the code that will show it.
   ══════════════════════════════════════════════════════════════════════════ */
const UNIT_SELECTOR = "main .tl-band, main .shell-table, main .shell-index, main .shell-set, main .shell-envelope, main .shell-ops, main .shell-chain, main .shell-register, main .shell-docs, main .shell-map, main .shell-coord";

export function useShellArrival(sheetRef: RefObject<HTMLElement>, enabled: boolean) {
  useEffect(() => {
    const sheet = sheetRef.current;
    if (!enabled || !sheet) return;
    let rest = window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window);
    try {
      if (window.localStorage.getItem("mas_prose_reveal") === "off") rest = true;
    } catch { /* storage blocked: arrival still runs */ }

    const arrive = (element: Element) => element.setAttribute("data-arrived", "");
    const observer = rest
      ? null
      : new IntersectionObserver((entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            arrive(entry.target);
            observer?.unobserve(entry.target);
          }
        }, { rootMargin: "0px 0px -20% 0px", threshold: 0 });

    /* A unit already above the reading line when it is found (the first
       screen, a restored scroll) has arrived: it is never hidden first. */
    const watched = new WeakSet<Element>();
    const scan = () => {
      const line = window.innerHeight * 0.8;
      sheet.querySelectorAll(UNIT_SELECTOR).forEach((element) => {
        if (watched.has(element)) return;
        watched.add(element);
        if (observer && element.getBoundingClientRect().top >= line) observer.observe(element);
        else arrive(element);
      });
    };
    scan();
    sheet.dataset.arrival = rest ? "rest" : "ready";

    const onScroll = () => {
      const end = document.documentElement.scrollHeight - 2;
      if (window.scrollY + window.innerHeight < end) return;
      sheet.querySelectorAll(UNIT_SELECTOR).forEach(arrive);
    };
    if (observer) window.addEventListener("scroll", onScroll, { passive: true });

    // Lazily rendered bodies (route data, filters) are picked up as they land.
    let frame = 0;
    const mutations = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(scan);
    });
    const main = sheet.querySelector("main");
    if (main) mutations.observe(main, { childList: true, subtree: true });

    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      mutations.disconnect();
      window.removeEventListener("scroll", onScroll);
      delete sheet.dataset.arrival;
    };
  }, [sheetRef, enabled]);
}
