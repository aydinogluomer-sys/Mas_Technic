import { useEffect } from "react";
import { HERO_PAINTED_EVENT } from "@/lib/hero-shell";

/**
 * Tells the `index.html` entry cover that the real hero is on screen.
 *
 * The cover paints the hero’s photograph from static HTML at first byte (that
 * paint IS the page’s LCP on a slow phone, seconds before React runs) and
 * holds it until the React hero has painted underneath, so the hand-off is a
 * cross-fade between two identical pictures rather than a blank frame. Two
 * animation frames after mount is "painted": the first frame commits the
 * layout, the second guarantees it has been presented.
 */
export function useHeroPaintedSignal() {
  useEffect(() => {
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        document.dispatchEvent(new CustomEvent(HERO_PAINTED_EVENT));
      });
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, []);
}
