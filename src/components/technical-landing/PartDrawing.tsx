/**
 * The example part’s orthographic sheet — FRONT VIEW (left) and RIGHT VIEW
 * (right), third angle, 1:2 — drawn once and used twice:
 *
 *   `tl-pp`  inside the hero passport, where the four groups are the
 *            hover-correlation keys the motion grammar pins
 *            (`e2e/landing/motion-grammar.spec.ts`, `technical-landing.css`
 *            ZİRVE 1 block). These class names must not change.
 *   `tl-cd`  inside the A-A section layer over the photograph, where the
 *            same drawing replaces the steel as the section line descends
 *            and then docks into the passport — the passport drawing and
 *            the docked one are the same geometry by construction.
 *
 * The prefix keeps the second copy out of the correlation selectors.
 */
export function PartDrawing({ prefix, className }: { prefix: "tl-pp" | "tl-cd"; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 240 176" aria-hidden="true">
      <g className={`${prefix}-center`}>
        <path d="M16 70H150M83 22V128M186 70H232M209 30V120" />
      </g>
      <g className={`${prefix}-body`}>
        <path d="M28 34H138V112H28Z" />
        <path d="M28 46H138M28 100H138" />
        <path d="M44 112V124H122V112" />
        <path d="M190 34H228V112H190Z" />
        <path d="M190 46H228M190 100H228" />
      </g>
      <g className={`${prefix}-hidden`}>
        <path d="M190 58H228M190 82H228M200 34V112M218 34V112" />
      </g>
      <g className={`${prefix}-bore`}>
        <circle cx="83" cy="70" r="22" />
        <circle cx="83" cy="70" r="16" />
        <circle cx="121" cy="92" r="9" />
      </g>
      <g className={`${prefix}-holes`}>
        <circle cx="42" cy="44" r="4" /><circle cx="124" cy="44" r="4" />
        <circle cx="42" cy="102" r="4" /><circle cx="124" cy="102" r="4" />
        <circle cx="62" cy="40" r="2.6" /><circle cx="104" cy="40" r="2.6" />
      </g>
      <g className={`${prefix}-dim`}>
        <path d="M28 146H138M28 140V152M138 140V152" />
        <path d="M12 34V112M6 34H18M6 112H18" />
        <path d="M190 146H228M190 140V152M228 140V152" />
      </g>
      <g className={`${prefix}-text`}>
        <text x="83" y="162" textAnchor="middle">120.00</text>
        <text x="209" y="162" textAnchor="middle">68.00</text>
        <text x="8" y="76" textAnchor="middle" transform="rotate(-90 8 73)">72.00</text>
        <text x="83" y="16" textAnchor="middle">Ø 28.000</text>
      </g>
    </svg>
  );
}
