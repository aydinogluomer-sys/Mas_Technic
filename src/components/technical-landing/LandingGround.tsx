import { Z } from "@/styles/z-index";

/* The six layers over the base (0B): three ramps that run on the view timeline
   of the band they lead into, and three steps the state machine switches
   (`ground-state.ts`). SANAT-YONU §2.4: R1 1A, R2 33, R3 6B · Z4 D9, Z5 FF, Z7 0B. */
const LAYERS = ["r1", "r2", "r3", "z4", "z5", "z7"] as const;

/**
 * THE GROUND — seven opaque layers behind every band (`landing-tones.css`).
 *
 * Paint only, no measuring. The ramps' opacity runs on the compositor; a step
 * is an opacity of 0 or 1 written with the state, never a transition. Each
 * layer carries the page's one texture, the master grid's column lines, placed
 * in CSS from the ground's own width (SANAT-YONU §2.6): no script measures a
 * column, and a resize moves the lines in the frame it lays out. Where scroll
 * timelines are missing the layer is not shown and each band paints its own
 * tone, plain.
 */
export function LandingGround() {
  return (
    <div className="tl-ground" aria-hidden="true" style={{ zIndex: Z.ground }}>
      {LAYERS.map((layer) => <i key={layer} data-l={layer} />)}
    </div>
  );
}
