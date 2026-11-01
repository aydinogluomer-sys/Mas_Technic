import { useEffect, useRef, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { usePrefersReducedMotion } from "@/hooks/use-reduced-motion";
import { canStack, fitVars, groupFits, posterWords, type PosterFit } from "./poster-words";
import { POSTER_FIT } from "./poster-fit";
import { PosterNote, type LeadNote } from "./PosterNote";
import "@/styles/band-lead.css";

/* ══════════════════════════════════════════════════════════════════════════
   BAND LEAD — a band's own heading set as a one-screen typographic poster
   (`src/styles/band-lead.css`; the footer's lead is on every page that has
   the site footer)

   The landing reads in four acts. The band that opens an act does not get a
   separate interstitial in front of it; it grows: its heading becomes a
   poster in the poster face, Round 8, set on the master columns, and the
   band's top runs through the warm ramp from the act behind it to its own.

   It is the band's real heading — the same `h2` (or, in the footer, the
   same closing statement) a reader and a screen reader met before, its
   text whole and in reading order — so the document outline and the copy
   do not change. Each clause is a row sized by its precomputed fit
   (`poster-fit.ts`, measured once from the face's ink by
   `scripts/fonts/poster-fit.mjs`); a GROUP (08, 12) sets its two clauses
   at one size, the smaller of the two fits (`groupFits`), so nothing is
   measured in the page and no script runs on scroll.

   `note`: the poster's small register, content of its own — the band's
   body does not say it — so it is read, not hidden: one line set at its
   fit (05: the record each step leaves), or a short list of doors (08: the
   families the sheets are filed under; 12: the register's other
   questions).

   The posters of 05, 08 and 12 stand on a STAGE: one screen, held while
   the lead runs (`band-lead.css` RUNNING). The footer's lead has none:
   its lines do not leave with the band; they touch, are carried, fit and
   seat in the conversion row (`lead-travel.ts`). Where that cannot run —
   reduced motion, no `ViewTimeline` — they are placed in the same seat with
   no motion. Either is attached only once the lead comes within a screen of
   the viewport: measured at mount it forced extra full-page style passes
   during load (measured +270 ms of style at 4x CPU), work every reader paid
   and most never reached.
   ══════════════════════════════════════════════════════════════════════════ */

/** From-act and to-act of the ramp: 1 graphite · 2 paper · 3 bronze · 4 paper. */
export type LeadRamp = "1-2" | "2-3" | "3-4" | "4-1";
/** The composition (`band-lead.css`): where the head and the note stand. */
export type LeadPoster = "process" | "sectors" | "faq" | "footer";
export type { LeadLink, LeadNote } from "./PosterNote";

/** The posters whose clauses share one size. */
const GROUPED: Record<LeadPoster, boolean> = { process: false, sectors: true, faq: true, footer: false };

/** The face is warmed once it is idle: the posters paint with `font-display:
 *  block`, and the first one is five bands down. */
let warmed = false;

/** One clause: a row, its words inline, each carrying its own trailing space
 *  (so the space is set at the row's size) and its own fit for a stack
 *  (`stack`: the clause may stand a word a row, `canStack`). With no fit for
 *  the language the clause is one maxi line that wraps. */
function PosterLine({ part, text, fits, stack = false }: { part: "first" | "second"; text: string; fits: Record<string, PosterFit> | undefined; stack?: boolean }) {
  const fit = fits?.[text];
  if (!fit) return <span className="tl-lead-line tl-poster-line" data-part={part} data-fit="none">{text}</span>;
  const words = posterWords(text);
  return (
    <span className="tl-lead-line tl-poster-line" data-part={part} data-stack={stack ? "" : undefined} style={fitVars(fit) as CSSProperties}>
      {words.map((word, i) => (
        <span key={`${i}-${word}`} className="tl-poster-word" style={fitVars(fits?.[word], "-w") as CSSProperties}>
          {i < words.length - 1 ? `${word} ` : word}
        </span>
      ))}
    </span>
  );
}

export function BandLead({
  id,
  poster,
  ramp,
  first,
  second,
  note,
  as: Title = "h2",
  travel = false,
}: {
  /** The id the band's `aria-labelledby` points at. */
  id?: string;
  poster: LeadPoster;
  ramp: LeadRamp;
  /** Turkish keys of the two clauses; each is set as one row. */
  first: string;
  second: string;
  note?: LeadNote;
  as?: "h2" | "p";
  travel?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const fits = POSTER_FIT.lines[(i18n.language || "tr").split("-")[0]];
  const firstText = t(first);
  const secondText = t(second);
  /* The footer's first clause never stacks (its rows travel whole); 05's
     words each take their own fit, the groups' share one. */
  const stack = poster !== "footer" && canStack(firstText, fits, poster === "process");
  const group = GROUPED[poster] ? groupFits(firstText, secondText, fits, stack) : undefined;

  useEffect(() => {
    if (warmed || typeof document === "undefined" || !("fonts" in document)) return;
    warmed = true;
    const warm = () => void document.fonts.load(`500 1em "${POSTER_FIT.family}"`).catch(() => undefined);
    if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(warm);
    else window.setTimeout(warm, 1);
  }, []);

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

  const content = (
    <>
      <Title
        id={id}
        className="tl-lead-title tl-poster-head"
        data-group={group ? "" : undefined}
        style={group ? ({ "--f1-line": group.line1, "--f2-line": group.line2, "--f1-stack": group.stack1 } as CSSProperties) : undefined}
      >
        <PosterLine part="first" text={firstText} fits={fits} stack={stack} />{" "}
        <PosterLine part="second" text={secondText} fits={fits} />
      </Title>
      {note && <PosterNote note={note} fits={fits} />}
    </>
  );

  return (
    <div ref={ref} className="tl-lead tl-poster" data-ramp={ramp} data-poster={poster}>
      {poster === "footer" ? content : <div className="tl-poster-stage">{content}</div>}
    </div>
  );
}
