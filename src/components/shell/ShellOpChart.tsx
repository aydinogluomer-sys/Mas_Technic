import type { CSSProperties } from "react";

/* ══════════════════════════════════════════════════════════════════════════
   OPERATION CHART (iç pafta seti, M04)

   A service page's process steps, in the page's own order, as an operation
   chart: boxes on a datum, joined by connectors drawn one after another on
   arrival (G1, `shell-moments.css`). The step that measures the part is
   framed in the accent, so the chart shows where in the work the
   measurement sits. It is an ordered list underneath; the connectors and
   the datum are drawing, not content.

   Wide (≥ 1181px) the chart runs along the datum; narrower it runs down the
   page, the datum at its left edge.
   ══════════════════════════════════════════════════════════════════════════ */

/** A step is the measurement step when its own words say so. */
const MEASURES = /ölçüm|kontrol|muayene|doğrulama/i;

export function ShellOpChart({ steps, ariaLabel }: { steps: string[]; ariaLabel: string }) {
  return (
    <div className="shell-ops" style={{ "--n": steps.length } as CSSProperties}>
      <ol className="shell-ops-list" aria-label={ariaLabel}>
        {steps.map((step, index) => (
          <li key={step + index} data-measure={MEASURES.test(step) || undefined} style={{ "--i": index } as CSSProperties}>
            <span className="shell-ops-no" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            <span className="shell-ops-title">{step}</span>
          </li>
        ))}
      </ol>
      <p className="shell-ops-datum" aria-hidden="true">DATUM · TEKNİK RESİM</p>
    </div>
  );
}
