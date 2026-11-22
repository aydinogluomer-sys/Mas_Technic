import { Z } from "@/styles/z-index";

/**
 * THE A-A READING LINE — the instrument in the rail.
 *
 * A bronze tick, the section letter and a depth readout, fixed at
 * `--aa-line` (75svh) in the rail column for the whole sheet. Every band is
 * cut into view where it crosses this line (the one-way observer is aimed at
 * it), every scrubbed effect is measured against it, and it reads what it
 * passes: sheet depth in millimetres at the sheet’s declared ÖLÇEK 1:1.
 *
 * Paint only: `aria-hidden`, no pointer events, no focusable content. It is
 * rendered in the rich profile only (`useAaRichProfile`); the readout and
 * its plate follows the tone behind it on the bands' own timelines
 * (`landing-tones.css`).
 *
 * `position: fixed` with `left: auto` keeps the element at its STATIC
 * position — the inline start of the sheet's sibling layer box
 * (`PageShell` `layers`), which repeats the sheet's width, centre and side
 * rule, so it is the sheet’s rail — so it follows the centred ≤1600px sheet
 * without measuring it, and a Windows scrollbar cannot push it off the rail.
 */
export function RailInstrument() {
  return (
    <div className="tl-aa" aria-hidden="true" style={{ zIndex: Z.dotNav }}>
      <i className="tl-aa-line" />
      <i className="tl-aa-tick" />
      <b className="tl-aa-glyph">A</b>
      <span className="tl-aa-readout"><span className="tl-aa-value">00000</span><span className="tl-aa-unit"> mm</span></span>
    </div>
  );
}
