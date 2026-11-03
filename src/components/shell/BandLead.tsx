import { Fragment, useEffect, useRef, type CSSProperties, type ElementType } from "react";
import { Link } from "react-router-dom";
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
   same closing statement) a reader and a screen reader meet, its text
   whole and in reading order — so the document outline does not change.
   Every row is sized by its precomputed fit (`poster-fit.ts`, measured once
   from the face's ink by `scripts/fonts/poster-fit.mjs`): nothing is
   measured in the page and no script runs on scroll.

   THE COMPOSITIONS (third round, 2026-11-02 — the owner's Round 8
   specimens, `docs/landing-redesign/16-poster-mimarisi-datum-plani.md`):

     05 STAIR    "Master the urban jungle": the heading in rows of one
                 size, each row centred where the specimen centres its own
                 (`STAIR_CENTRES`), so the block swings left and right down
                 the screen; a kicker glued before the first row, a byline
                 after the last.
     08 CREDITS  "The rumble jungle": a block of one-size rows spread over
                 the screen — the heading, then the four families the sheets
                 are filed under, each a door to its page, its number raised
                 on its left shoulder and its sectors set small on a shoulder
                 (the owner's Figma edit and ask, 2026-11-03).
     12 INDEX    a heading block at the top left and, under it, the 3 / 4 / 5
                 column index: where the answers are, the four topics
                 answered below (each opens its question), the other doors.
     14 FOOTER   unchanged: its lines leave the poster and seat in the
                 conversion row (`lead-travel.ts`).

   THE DATUM. The posters of 05, 08 and 12 stand on a STAGE, one screen
   held while the lead runs (`band-lead.css` RUNNING). Late in the hold a
   hairline is drawn under the composition — 05 from the rail, 08 from the
   centre out, 12 out of the "all questions" arrow on a leader — and when
   the stage leaves with the page the line stays as the body's top edge;
   the body's vertical rules then grow down from it (`LeadExtLines`).
   ══════════════════════════════════════════════════════════════════════════ */

/** From-act and to-act of the ramp: 1 graphite · 2 paper · 3 bronze · 4 paper. */
export type LeadRamp = "1-2" | "2-3" | "3-4" | "4-1";
/** The composition (`band-lead.css`). */
export type LeadPoster = "process" | "sectors" | "faq" | "footer";
export type { LeadLink, LeadNote } from "./PosterNote";
/** A family on 08's credits: its label, its page, and the sectors filed under
 *  it, set small on the shoulder `side` (the owner's ask, 2026-11-03). */
export type LeadFamily = { label: string; to: string; sectors?: readonly string[]; side?: "start" | "end" };
/** 12's index: the protocol line, and the topics answered below with the id
 *  of the question each opens. */
export type LeadIndex = { protocol: string; label: string; topics: readonly { label: string; id: string }[] };

/** Where the specimen centres each of its rows, over the width (measured on
 *  "Master the urban jungle", 2520px: .54 .57 .34 .59 .42 .47; the fourth
 *  moved left by the owner in Figma, 2026-11-03). A row is placed so its
 *  centre falls there, kept inside the columns. */
const STAIR_CENTRES = [0.54, 0.58, 0.35, 0.567, 0.43, 0.5];

/** The face is warmed once it is idle: the posters paint with `font-display:
 *  block`, and the first one is five bands down. */
let warmed = false;

const pad2 = (value: number) => String(value).padStart(2, "0");

/** One clause of the two-clause posters (12, 14): a row, its words inline,
 *  each carrying its own trailing space (so the space is set at the row's
 *  size) and its own fit for a stack (`stack`: the clause may stand a word a
 *  row, `canStack`). With no fit for the language the clause is one maxi
 *  line that wraps. */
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

/** A row of the one-size compositions (05, 08): the text whole, its fit, its
 *  place in the entrance (`--i`, `--dir`: odd rows from the right, even from
 *  the left) and, on the stair, the centre it is set on (`--c`). */
function PosterRow({ text, fit, part, index, centre }: { text: string; fit: PosterFit | undefined; part: "first" | "row"; index: number; centre?: number }) {
  return (
    <span
      className="tl-lead-line tl-poster-line"
      data-part={part}
      data-fit={fit ? undefined : "none"}
      style={{ ...fitVars(fit), "--i": index, "--dir": index % 2 ? -1 : 1, "--c": centre } as CSSProperties}
    >
      {text}
    </span>
  );
}

/** The smallest fit of a set of rows, or `undefined` where a row has none
 *  (Russian, Chinese): the set then wraps as a maxi block. */
const smallestFit = (fits: (PosterFit | undefined)[]) =>
  fits.every(Boolean) ? Math.min(...fits.map((fit) => (fit as PosterFit).fit)) : undefined;

/** 05 — STAIR. */
function PosterStair({ id, Title, rows, kicker, byline, fits }: { id?: string; Title: ElementType; rows: string; kicker: string; byline: string; fits: Record<string, PosterFit> | undefined }) {
  const texts = rows.split("|").map((row) => row.trim()).filter(Boolean);
  const rowFits = texts.map((text) => fits?.[text]);
  const minf = smallestFit(rowFits);
  const centre = (i: number) => STAIR_CENTRES[Math.min(i, STAIR_CENTRES.length - 1)];
  const last = texts.length - 1;
  const vars = minf === undefined
    ? { "--rows": texts.length }
    : {
        "--rows": texts.length,
        "--minf": minf,
        "--c-first": centre(0),
        "--f-first": rowFits[0]!.fit,
        "--a-first": rowFits[0]!.above,
        "--c-last": centre(last),
        "--f-last": rowFits[last]!.fit,
        "--a-last": rowFits[last]!.above,
        "--b-last": rowFits[last]!.below,
      };
  return (
    <div className="tl-poster-stair" data-fit={minf === undefined ? "none" : undefined} style={vars as CSSProperties}>
      <div className="tl-poster-stair-in">
        <p className="tl-poster-kicker">{kicker}</p>
        <Title id={id} className="tl-lead-title tl-poster-rows">
          {texts.map((text, i) => (
            <Fragment key={`${i}-${text}`}>
              {i > 0 && " "}
              <PosterRow text={text} fit={rowFits[i]} part="row" index={i} centre={centre(i)} />
            </Fragment>
          ))}
        </Title>
        <p className="tl-poster-byline">{byline}</p>
      </div>
    </div>
  );
}

/** 08 — CREDITS. */
function PosterCredits({ id, Title, first, second, families, fits }: { id?: string; Title: ElementType; first: string; second: string; families: { label: string; links: readonly LeadFamily[] }; fits: Record<string, PosterFit> | undefined }) {
  const { t } = useTranslation();
  const lines = [first, ...families.links.map((family) => t(family.label))];
  const lineFits = lines.map((line) => fits?.[line]);
  const minf = smallestFit(lineFits);
  return (
    <div
      className="tl-poster-credits"
      data-fit={minf === undefined ? "none" : undefined}
      style={{ "--rows": lines.length, "--minf": minf } as CSSProperties}
    >
      <Title id={id} className="tl-lead-title tl-credits-line">
        <span className="tl-credits-label" data-side="start" aria-hidden="true" />
        <PosterRow text={first} fit={lineFits[0]} part="first" index={0} />{" "}
        <span className="tl-credits-label" data-side="end">{second}</span>
      </Title>
      <ul className="tl-credits-list" aria-label={t(families.label)}>
        {families.links.map((family, i) => (
          <li key={family.to}>
            <Link className="tl-credits-line" to={family.to}>
              <span className="tl-credits-label" data-side="start">{pad2(i + 1)}</span>{" "}
              <PosterRow text={lines[i + 1]} fit={lineFits[i + 1]} part="row" index={i + 1} />
              {family.sectors?.length ? (
                <>
                  {" "}
                  <span className="tl-credits-sectors" data-side={family.side ?? "end"}>
                    {/* The dot stays with the name before it: a line never starts on one. */}
                    {family.sectors.map((sector) => t(sector)).join(" · ")}
                  </span>
                </>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** 12 — INDEX: columns A and B; C is the note's doors (`PosterNote`). */
function PosterIndex({ index, note, fits }: { index: LeadIndex; note: LeadNote; fits: Record<string, PosterFit> | undefined }) {
  const { t } = useTranslation();
  /* A topic opens its question as well as reaching it: the answer is the
     point of following the link. */
  const open = (target: string) => {
    const question = document.getElementById(target);
    if (question instanceof HTMLDetailsElement) question.open = true;
  };
  return (
    <div className="tl-poster-index">
      {/* The doors come first: the owner set them on the left, under the
          second clause (Figma, 2026-11-03); the reading order follows. */}
      <PosterNote note={note} fits={fits} />
      <p className="tl-poster-index-col" data-col="a">{t(index.protocol)}</p>
      <ol className="tl-poster-index-col" data-col="b" aria-label={t(index.label)}>
        {index.topics.map((topic, i) => (
          <li key={topic.id}>
            <a href={`#${topic.id}`} onClick={() => open(topic.id)}>
              <span className="tl-poster-index-no">{pad2(i + 1)}</span> {t(topic.label)}
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function BandLead({
  id,
  poster,
  ramp,
  first = "",
  second = "",
  rows,
  kicker,
  note,
  families,
  index,
  as: Title = "h2",
  travel = false,
}: {
  /** The id the band's `aria-labelledby` points at. */
  id?: string;
  poster: LeadPoster;
  ramp: LeadRamp;
  /** Turkish keys of the two clauses (08, 12, 14). On 08 the second is the
   *  small label on the first row's shoulder. */
  first?: string;
  second?: string;
  /** 05: the heading's rows, one key, `|` between rows. */
  rows?: string;
  /** 05: the kicker before the first row. */
  kicker?: string;
  /** 05: the byline (`{ line }`); 12: the doors (`{ label, links }`). */
  note?: LeadNote;
  /** 08: the families under the heading. */
  families?: { label: string; links: readonly LeadFamily[] };
  /** 12: the index's first two columns. */
  index?: LeadIndex;
  as?: "h2" | "p";
  travel?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const fits = POSTER_FIT.lines[(i18n.language || "tr").split("-")[0]];
  const firstText = t(first);
  const secondText = t(second);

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

  let content;
  if (poster === "process" && rows) {
    const byline = note && "line" in note ? t(note.line) : "";
    content = <PosterStair id={id} Title={Title} rows={t(rows)} kicker={kicker ? t(kicker) : ""} byline={byline} fits={fits} />;
  } else if (poster === "sectors" && families) {
    content = <PosterCredits id={id} Title={Title} first={firstText} second={secondText} families={families} fits={fits} />;
  } else {
    /* The two-clause head (12, 14). The footer's first clause never stacks
       (its rows travel whole); 12's shares the group's one size. */
    const stack = poster !== "footer" && canStack(firstText, fits, false);
    const group = poster === "faq" ? groupFits(firstText, secondText, fits, stack) : undefined;
    content = (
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
        {poster === "faq" && index && note ? <PosterIndex index={index} note={note} fits={fits} /> : note && <PosterNote note={note} fits={fits} />}
      </>
    );
  }

  return (
    <div ref={ref} className="tl-lead tl-poster" data-ramp={ramp} data-poster={poster}>
      {poster === "footer" ? content : (
        <div className="tl-poster-stage">
          {content}
          {/* THE DATUM (RUNNING only; `band-lead.css`): 12's opens both ways
              out of the arrow its leader drops from. */}
          {poster === "faq" && <span className="tl-poster-leader" aria-hidden="true" />}
          <span className="tl-poster-datum" data-half={poster === "faq" ? "start" : undefined} aria-hidden="true" />
          {poster === "faq" && <span className="tl-poster-datum" data-half="end" aria-hidden="true" />}
        </div>
      )}
    </div>
  );
}

/** A lead band's body under its datum: at rest its top edge, the datum's
 *  resting form; RUNNING, the body's vertical rules at the master columns
 *  `at` (1-based, the column a rule stands before), grown down from the
 *  datum in order (`band-lead.css` EXTENSION LINES). Decorative. */
export function LeadExtLines({ at = [] }: { at?: readonly number[] }) {
  return (
    <div className="tl-lead-ext" aria-hidden="true">
      {at.map((column, k) => <i key={column} style={{ "--at": column, "--k": k } as CSSProperties} />)}
    </div>
  );
}
