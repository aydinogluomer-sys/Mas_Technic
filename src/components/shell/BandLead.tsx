import { useEffect, useRef, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { usePrefersReducedMotion } from "@/hooks/use-reduced-motion";
import type { ResponsiveImage } from "@/components/BlurImage";
import { posterWords, type PosterFit } from "./poster-words";
import { POSTER_FIT } from "./poster-fit";
import "@/styles/band-lead.css";

/* ══════════════════════════════════════════════════════════════════════════
   BAND LEAD — a band's own heading set as a one-screen typographic poster
   (`src/styles/band-lead.css`; the footer's lead is on every page that has
   the site footer)

   The landing reads in four acts. The band that opens an act does not get a
   separate interstitial in front of it (those were sheets outside the
   fourteen); it grows: its heading becomes a poster in the poster face,
   Round 8, set on the master columns, and the band's top runs through the
   warm ramp from the act behind it to its own.

   It is the band's real heading — the same `h2` (or, in the footer, the
   same closing statement) a reader and a screen reader met before, its
   text whole and in reading order — so the document outline and the copy
   do not change. Each clause is a line that fills its columns: its words
   are sized by the line's precomputed fit (`poster-fit.ts`, measured once
   from the face's ink by `scripts/fonts/poster-fit.mjs`), so nothing is
   measured in the page and no script runs on scroll. The poster's index
   register (the steps, the sector names, the questions) repeats, in type,
   what the band's body already reads out; it is hidden from assistive
   technology for that reason.

   `travel` (the footer's lead only): the lines do not leave with the band;
   they touch, are carried, fit and seat in the conversion row
   (`lead-travel.ts`). Where that cannot run — reduced motion, no
   `ViewTimeline` — they are placed in the same seat with no motion. Either
   is attached only once the lead comes within a screen of the viewport:
   measured at mount it forced extra full-page style passes during load
   (measured +270 ms of style at 4x CPU), work every reader paid and most
   never reached.

   `plate`: a lead may carry one photograph — the sectors' lead opens on the
   first sector's plate, a small square at the poster's foot (`band-lead.css`).
   ══════════════════════════════════════════════════════════════════════════ */

/** From-act and to-act of the ramp: 1 graphite · 2 paper · 3 bronze · 4 paper. */
export type LeadRamp = "1-2" | "2-3" | "3-4" | "4-1";
/** The composition (`band-lead.css`): where the head, the index and the plate stand. */
export type LeadPoster = "process" | "sectors" | "faq" | "footer";
export type LeadIndexItem = { no?: string; label: string };

/** The face is warmed once it is idle: the posters paint with `font-display:
 *  block`, and the first one is five bands down. */
let warmed = false;

const fitVars = (fit: PosterFit | undefined, suffix = ""): CSSProperties | undefined =>
  fit ? ({ [`--fit${suffix}`]: fit.fit, [`--above${suffix}`]: fit.above, [`--below${suffix}`]: fit.below } as CSSProperties) : undefined;

/** One clause: a line on the columns, its words inline (a phone stands the
 *  first clause's words one a line, each its own container). With no fit
 *  for the language the clause is one maxi line that wraps. */
function PosterLine({ part, text, fits }: { part: "first" | "second"; text: string; fits: Record<string, PosterFit> | undefined }) {
  const fit = fits?.[text];
  if (!fit) return <span className="tl-lead-line tl-poster-line" data-part={part} data-fit="none">{text}</span>;
  const words = posterWords(text);
  return (
    <span className="tl-lead-line tl-poster-line" data-part={part} style={fitVars(fit)}>
      {words.map((word, i) => (
        <span key={`${i}-${word}`} className="tl-poster-word" style={fitVars(fits?.[word], "-word")}>
          <span className="tl-poster-text">{word}</span>{i < words.length - 1 ? " " : null}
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
  index,
  as: Title = "h2",
  travel = false,
  plate,
}: {
  /** The id the band's `aria-labelledby` points at. */
  id?: string;
  poster: LeadPoster;
  ramp: LeadRamp;
  /** Turkish keys of the two clauses; each is set as one line. */
  first: string;
  second: string;
  /** The poster's index register: the band's own list, in type (aria-hidden:
   *  the body reads the same items). `sentences`: questions, set in the sans. */
  index?: { items: readonly LeadIndexItem[]; sentences?: boolean };
  as?: "h2" | "p";
  travel?: boolean;
  /** One photograph at the poster's foot; decorative, the lines name the band. */
  plate?: ResponsiveImage;
}) {
  const { t, i18n } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const fits = POSTER_FIT.lines[(i18n.language || "tr").split("-")[0]];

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

  return (
    <div ref={ref} className="tl-lead tl-poster" data-ramp={ramp} data-poster={poster}>
      <Title id={id} className="tl-lead-title tl-poster-head">
        <PosterLine part="first" text={t(first)} fits={fits} />{" "}
        <PosterLine part="second" text={t(second)} fits={fits} />
      </Title>
      {index && (
        <ol className="tl-poster-index" aria-hidden="true">
          {index.items.map((item) => (
            <li key={item.label} className={index.sentences ? "tl-poster-item tl-poster-question" : "tl-poster-item"}>
              {item.no && <span className="tl-poster-no">{item.no}</span>}
              {t(item.label)}
            </li>
          ))}
        </ol>
      )}
      {plate && (
        <figure className="tl-lead-plate">
          <img
            src={plate.src}
            srcSet={plate.srcSet}
            sizes="(max-width: 1180px) 50vw, 16vw"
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
