import { useSyncExternalStore } from "react";

/**
 * THE RICH PROFILE — where the A-A reading line, the sticky stages and the
 * scrubbed choreography run.
 *
 *   ≥1181px wide   the three-column hero composition exists (tablet stacks it)
 *   ≥720px tall    a sticky stage holds the hero copy, the part and the
 *                  passport above the line without clipping; shorter windows
 *                  (the suite’s 1440×650 and 844×390 lanes) stay in flow
 *   motion allowed reduced motion is a complete alternate state, not a
 *                  slower one
 *
 * The SAME query gates the CSS (`landing-aa.css`), the instrument’s mount and
 * the async `landing-rich` chunk, so the three can never disagree about which
 * page the reader is on. Everything outside it is the in-flow landing with
 * its IntersectionObserver grammar — zero motion JS on phones.
 */
export const AA_RICH_QUERY = "(min-width: 1181px) and (min-height: 720px) and (prefers-reduced-motion: no-preference)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(AA_RICH_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function useAaRichProfile(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(AA_RICH_QUERY).matches,
    () => false,
  );
}
