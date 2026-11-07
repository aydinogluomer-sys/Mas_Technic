import { Z } from "@/styles/z-index";

/* The stack of tones over the page's first, in the order the page reaches them,
   each with its texture. 08 and 12 run four steps through bronze, the others one
   (`landing-tones.css`). */
const TONES = ["05", "07", "08a", "08b", "08c", "08d", "10", "12a", "12b", "12c", "12d", "13", "14"];

/**
 * THE GROUND — the tone and the texture behind every band while motion is allowed.
 *
 * Paint only: no script, no measuring. Each layer's opacity runs on the view
 * timeline of the band that owns the change, so the compositor carries it and the
 * band's own ink cannot part from it. Where this is not shown (reduced motion, an
 * engine without scroll timelines) the bands paint their own grounds.
 */
export function LandingGround() {
  return (
    <div className="tl-ground" aria-hidden="true" style={{ zIndex: Z.ground }}>
      {TONES.map((tone) => <i key={tone} data-t={tone} />)}
    </div>
  );
}
