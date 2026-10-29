import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { usePrefersReducedMotion } from "@/hooks/use-reduced-motion";
import type { ResponsiveImage } from "@/components/BlurImage";
import "@/styles/band-lead.css";

/* ══════════════════════════════════════════════════════════════════════════
   BAND LEAD — a band’s own heading, read across the screen while the band’s
   ground arrives (`src/styles/band-lead.css`; the footer’s lead is on every
   page that has the site footer)

   The landing reads in four acts. The band that opens an act does not get a
   separate interstitial in front of it (those were sheets outside the
   fourteen); it grows: its heading becomes two maxi lines, set wider than
   the screen, one a line under the other, and the band’s top runs through
   the warm ramp from the act behind it to its own.

   It is the band’s real heading — the same `h2` (or, in the footer, the same
   closing statement) a reader and a screen reader met before — so the
   document outline and the copy do not change.

   `travel` (the footer’s lead only): the lines do not glide off the screen;
   they touch, are carried, fit and seat in the conversion row
   (`lead-travel.ts`). Where that cannot run — reduced motion, no
   `ViewTimeline` — they are placed in the same seat with no motion. Either
   is attached only once the lead comes within a screen of the viewport:
   measured at mount it forced extra full-page style passes during load
   (measured +270 ms of style at 4x CPU), work every reader paid and most
   never reached.

   `plate` (2026-10-29): a lead may carry one photograph — the sectors' lead
   opens on the first sector's plate, so the act's imagery starts with its
   heading. It stands three master columns from the right, beside the lines,
   which keep the columns to its left (`band-lead.css`).

   The block (2026-10-29): the two lines are set as one block under a
   headline rule, in the serif's display cut, and glide a line apart. The
   closing statement (`travel`) is marked `data-closing`: it keeps the
   screen between its lines, which its travel needs, and carries no rule
   of its own above (`band-lead.css`).
   ══════════════════════════════════════════════════════════════════════════ */

/** From-act and to-act of the ramp: 1 graphite · 2 paper · 3 bronze · 4 paper. */
export type LeadRamp = "1-2" | "2-3" | "3-4" | "4-1";

export function BandLead({
  id,
  ramp,
  first,
  second,
  as: Title = "h2",
  travel = false,
  plate,
}: {
  /** The id the band’s `aria-labelledby` points at. */
  id?: string;
  ramp: LeadRamp;
  /** Turkish keys of the two parts; the second is set in italic. */
  first: string;
  second: string;
  as?: "h2" | "p";
  travel?: boolean;
  /** One photograph beside the lines; decorative, the lines name the band. */
  plate?: ResponsiveImage;
}) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const lead = ref.current;
    if (!travel || !lead) return;
    let detach: (() => void) | undefined;
    let cancelled = false;
    const near = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      near.disconnect();
      void import("./lead-travel").then(({ attachLeadTravel, attachLeadSeat }) => {
        if (cancelled) return;
        detach = (!reducedMotion && attachLeadTravel(lead)) || attachLeadSeat(lead);
      });
    }, { rootMargin: "100% 0px" });
    near.observe(lead);
    return () => {
      cancelled = true;
      near.disconnect();
      detach?.();
    };
  }, [travel, reducedMotion]);

  return (
    <div ref={ref} className="tl-lead" data-ramp={ramp} data-closing={travel ? "" : undefined}>
      <Title id={id} className="tl-lead-title">
        <span className="tl-lead-line">{t(first)}</span>{" "}
        <span className="tl-lead-line"><em>{t(second)}</em></span>
      </Title>
      {plate && (
        <figure className="tl-lead-plate">
          <img
            src={plate.src}
            srcSet={plate.srcSet}
            sizes="(max-width: 1180px) calc(100vw - 32px), 25vw"
            alt=""
            width={plate.width}
            height={plate.height}
            loading="lazy"
            decoding="async"
          />
        </figure>
      )}
    </div>
  );
}
