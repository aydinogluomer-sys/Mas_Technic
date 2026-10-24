import { useTranslation } from "react-i18next";
import "@/styles/band-lead.css";

/* ══════════════════════════════════════════════════════════════════════════
   BAND LEAD — a band's own heading, read across the screen while the band's
   ground arrives (`src/styles/band-lead.css`; the footer's lead is on every
   page that has the site footer)

   The landing reads in four acts. The band that opens an act does not get a
   separate interstitial in front of it (those were sheets outside the
   fourteen); it grows: its heading becomes two maxi lines, set wider than
   the screen, with a long gap between them, and the band's top runs through
   the warm ramp from the act behind it to its own.

   It is the band's real heading — the same `h2` (or, in the footer, the same
   closing statement) a reader and a screen reader met before — so the
   document outline and the copy do not change.
   ══════════════════════════════════════════════════════════════════════════ */

/** From-act and to-act of the ramp: 1 graphite · 2 paper · 3 bronze · 4 paper. */
export type LeadRamp = "1-2" | "2-3" | "3-4" | "4-1";

export function BandLead({
  id,
  ramp,
  first,
  second,
  as: Title = "h2",
}: {
  /** The id the band's `aria-labelledby` points at. */
  id?: string;
  ramp: LeadRamp;
  /** Turkish keys of the two parts; the second is set in italic. */
  first: string;
  second: string;
  as?: "h2" | "p";
}) {
  const { t } = useTranslation();
  return (
    <div className="tl-lead" data-ramp={ramp}>
      <Title id={id} className="tl-lead-title">
        <span className="tl-lead-line">{t(first)}</span>{" "}
        <span className="tl-lead-line"><em>{t(second)}</em></span>
      </Title>
    </div>
  );
}
