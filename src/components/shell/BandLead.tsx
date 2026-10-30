import { Fragment, useEffect, useRef } from "react";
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
   fourteen); it grows: its heading becomes maxi lines, set wider than the
   screen, and the band’s top runs through the warm ramp from the act behind
   it to its own.

   It is the band’s real heading — the same `h2` (or, in the footer, the same
   closing statement) a reader and a screen reader met before — so the
   document outline and the copy do not change.

   THE STACK (2026-10-30): a band’s lead sets its heading one word per line,
   every line at one size — the size at which its longest word fills the
   column — stacked with no gap, so the words fill the lead instead of its
   padding (the specimen the owner pointed at: atipo’s Round 8). The size is
   measured here, not guessed from a character count (glyph widths differ by
   a third between “ilerleyen” and “Çalıştığımız”): each line’s width per px
   of its font size, the widest sets `--lead-fit` on the title, and the
   stylesheet sets every line from it — a quarter wider while the lead runs,
   so the longest words glide across the screen as every lead line does.
   Re-measured when the title resizes and when a face arrives. The first
   part’s words are roman, the second part’s italic.

   `travel` (the footer’s lead only, `data-closing`): the two lines do not
   glide off the screen; they touch, are carried, fit and seat in the
   conversion row (`lead-travel.ts`). The statement keeps its two lines and
   the screen between them, which the travel needs. Where it cannot run —
   reduced motion, no `ViewTimeline` — they are placed in the same seat with
   no motion. Either is attached only once the lead comes within a screen of
   the viewport: measured at mount it forced extra full-page style passes
   during load (measured +270 ms of style at 4x CPU), work every reader paid
   and most never reached.

   `plate` (2026-10-29): a lead may carry one photograph — the sectors’ lead
   opens on the first sector’s plate, so the act’s imagery starts with its
   heading. It stands three master columns from the right, as tall as the
   stack beside it (`band-lead.css`).
   ══════════════════════════════════════════════════════════════════════════ */

/** From-act and to-act of the ramp: 1 graphite · 2 paper · 3 bronze · 4 paper. */
export type LeadRamp = "1-2" | "2-3" | "3-4" | "4-1";

/** The heading’s words, one line each (a language without spaces gives one line per part). */
const words = (text: string) => text.split(/\s+/).filter(Boolean);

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
  const { t, i18n } = useTranslation();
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

  /* THE FIT — the widest line’s width per px of its font size gives the size
     at which it fills the column. Scale-free, so it reads the lines at
     whatever size they stand (the static size until the first measurement,
     then the fit itself) and is exact for the face actually drawn. One
     frame after mount; again when the COLUMN changes (the band laid out,
     the viewport turned) and when a face arrives.

     Stable by construction: widths are read fractional (`scrollWidth` is an
     integer, and a fit set from it moved the lines by a px, which moved the
     rounding, which moved the fit — the page’s height flipped 14832↔14833
     every frame, Lenis’s resize debounce never settled and its scroll limit
     stayed 0: the wheel did nothing on the rich profile), the observer
     reacts to the title’s width only (its height is this effect’s own
     doing), and a change under a twentieth of a px is not written — the
     quantised value of one layout is one value; a face arriving later moves
     it by a few tenths, and that must land, or the stack’s height depends on
     whether the face was cached (measured: full-page captures a px apart). */
  useEffect(() => {
    const title = ref.current?.querySelector<HTMLElement>(".tl-lead-title");
    if (travel || !title) return;
    let frame = 0;
    let live = true;
    let column = -1;
    let fitted = 0;
    /* A measurement taken in a fallback face is provisional: `stale` until a
       measurement with the faces loaded has landed. The observer re-fits a
       stale title even at an unchanged width (measured without this: a stack
       fitted at mount in the fallback, then skipped by `content-visibility`
       while the faces arrived, kept the fallback's fit — "Karardan" 4% over
       its column at 1280). */
    let stale = true;
    let confirming = false;
    const facesLoaded = () => !document.fonts || (document.fonts.check(`400 100px "Newsreader Display"`) && document.fonts.check(`italic 400 100px "Newsreader Display"`));
    /* A band that `content-visibility: auto` skips (below the rich profile,
       every band off screen) is not measured: reading its geometry lays the
       whole band out at mount, which is the first-render cost that property
       exists to avoid (measured: +1.3 s of mobile TBT≈ in two interleaved
       pairs). The observer reports a width once it renders, and it is
       measured then. */
    const rendered = () => {
      const check = (title as HTMLElement & { checkVisibility?: (options: { contentVisibilityAuto?: boolean }) => boolean }).checkVisibility;
      return check ? check.call(title, { contentVisibilityAuto: true }) : true;
    };
    const fit = () => {
      frame = 0;
      if (!rendered()) return;
      const style = getComputedStyle(title);
      column = title.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      let widest = 0;
      for (const line of title.querySelectorAll<HTMLElement>(".tl-lead-line")) {
        const size = parseFloat(getComputedStyle(line).fontSize);
        if (size > 0) widest = Math.max(widest, line.getBoundingClientRect().width / size);
      }
      if (!(column > 0) || !(widest > 0)) return;
      stale = !facesLoaded();
      const next = Math.floor((column / widest) * 4) / 4;
      if (Math.abs(next - fitted) >= 0.25) {
        fitted = next;
        title.style.setProperty("--lead-fit", `${next}px`);
        /* The page grew or shrank by a stack: the smooth scroll re-reads its
           limit at once (`SmoothScrollProvider`) instead of after its own
           debounce, which a reader's wheel can beat. */
        window.dispatchEvent(new Event("mas:layout"));
        /* Read once more, once: a band that has just become relevant can
           hand the first read its previous layout's boxes (measured:
           "geçmeden" 4% over its column at 1280, right the next time). Never
           a third read: two quantised readings a quantum apart would chase
           each other, a layout a frame. */
        if (!confirming) {
          confirming = true;
          schedule();
          return;
        }
      }
      confirming = false;
      title.dataset.fit = "";
    };
    /* Read AFTER the next frame’s rendering, not before it and not in the
       observer’s own callback: a read before the frame forces a layout of
       the page (measured on the mobile profile, 4x CPU, six pairs: +8
       layouts, +500 ms of layout, +770 ms of script for three stacks), and
       in the observer’s callback a band that has just become relevant has
       its title’s width but its lines’ boxes from their last layout — a
       fallback face’s, 4% narrower (“geçmeden” over its column at 1280).
       After the frame the layout is clean and the lines are the lines. The
       observer’s first delivery, on observe(), is the mount-time
       measurement; a skipped band reports no width and is measured when it
       renders; a face arriving later asks for one more read. */
    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        setTimeout(() => { frame = 0; if (live) fit(); }, 0);
      });
    };
    const resized = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? -1;
      if (width <= 0 || (!stale && Math.abs(width - column) < 0.5)) return;
      confirming = false;
      schedule();
    });
    resized.observe(title);
    const onFaces = () => { stale = true; confirming = false; schedule(); };
    document.fonts?.addEventListener("loadingdone", onFaces);
    return () => {
      live = false;
      if (frame) cancelAnimationFrame(frame);
      resized.disconnect();
      document.fonts?.removeEventListener("loadingdone", onFaces);
    };
  }, [travel, i18n.language]);

  const lines = travel
    ? [{ text: t(first), em: false }, { text: t(second), em: true }]
    : [...words(t(first)).map((text) => ({ text, em: false })), ...words(t(second)).map((text) => ({ text, em: true }))];

  return (
    <div ref={ref} className="tl-lead" data-ramp={ramp} data-closing={travel ? "" : undefined}>
      <Title id={id} className="tl-lead-title">
        {lines.map((line, index) => (
          <Fragment key={`${index}-${line.text}`}>
            {index > 0 && " "}
            <span className="tl-lead-line">{line.em ? <em>{line.text}</em> : line.text}</span>
          </Fragment>
        ))}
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
