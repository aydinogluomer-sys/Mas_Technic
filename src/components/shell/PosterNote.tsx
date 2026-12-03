import type { CSSProperties } from "react";
import { Link } from "@/i18n/LocaleLink";
import { useTranslation } from "react-i18next";
import { fitVars, type PosterFit } from "./poster-words";

/* ══════════════════════════════════════════════════════════════════════════
   POSTER NOTE — a band lead's small register (`BandLead`, `band-lead.css`)

   Content of its own: the band's body does not say it, so it is read, not
   hidden. In the poster face, one size, a tight block glued to the big
   type. Either one line set at its precomputed fit (05: the record each
   step leaves — "Kontrol planı. Kurulum onayı. İlk parça kaydı. Teslim
   dosyası.", the names the live pages give them), or a short list of doors
   under an accessible name (08: the families the thirteen sheets are filed
   under; 12: the register's other questions). Mechanism names only: no
   figure, no duration, no claim the claims gate would stop.
   ══════════════════════════════════════════════════════════════════════════ */

/** A door in the note; `more` marks the one that opens the whole register. */
export type LeadLink = { label: string; to: string; more?: boolean };
/** Turkish keys: one line, or a list of links under an accessible name. */
export type LeadNote = { line: string } | { label: string; links: readonly LeadLink[] };

export function PosterNote({ note, fits }: { note: LeadNote; fits: Record<string, PosterFit> | undefined }) {
  const { t } = useTranslation();
  if ("line" in note) {
    const text = t(note.line);
    const fit = fits?.[text];
    return (
      <p className="tl-poster-note" data-note="line">
        <span className="tl-poster-fitline" data-fit={fit ? undefined : "none"} style={fitVars(fit) as CSSProperties}>{text}</span>
      </p>
    );
  }
  return (
    <ul className="tl-poster-note" data-note="links" aria-label={t(note.label)}>
      {note.links.map((link) => (
        <li key={link.label}>
          <Link to={link.to}>
            {t(link.label)}
            {/* The arrow is 12's anchor: its datum's leader drops from it. */}
            {link.more && <>{" "}<span className="tl-poster-arrow" aria-hidden="true">→</span></>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
