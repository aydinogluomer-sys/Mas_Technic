import type { CSSProperties } from "react";

/* ══════════════════════════════════════════════════════════════════════════
   DOCUMENT SHEETS (iç pafta seti, M10)

   Published documents filed as sheets, not listed as downloads: an A-series
   sheet with a frame and a title block, the document’s own title, what it
   is about, and its size measured from the served file (`claims.ts`, §H).
   Each sheet is the download link to the real file. On arrival the sheets
   are printed left to right with the bronze head (G2, `shell-moments.css`);
   paper does not fly.

   The ruled lines are drawing, hidden from assistive tech; the link reads
   as the document’s title, subject and size.

   A sheet that has a `thumb` shows the document’s own first page instead of
   the drawn rules (2026-10-29): `public/belgeler/thumbs/<file>.webp`, the
   served PDF’s page 1 at 600×849, rendered from the file itself — so the
   sheet is a picture of what the link downloads, not an illustration of a
   document in general.
   ══════════════════════════════════════════════════════════════════════════ */

export type ShellDocSheet = {
  href: string;
  title: string;
  subject?: string;
  size: string;
  /** Sheet code in the title block, e.g. `D1`. */
  code: string;
  /** The document’s first page, as served (decorative; the link names it). */
  thumb?: { src: string; width: number; height: number };
};

const RULES = Array.from({ length: 9 }, (_, index) => index);

export function ShellDocSheets({ items, ariaLabel }: { items: ShellDocSheet[]; ariaLabel: string }) {
  return (
    <ul className="shell-docs" aria-label={ariaLabel}>
      {items.map((item, index) => (
        <li key={item.href} style={{ "--i": index } as CSSProperties}>
          <a className="shell-doc" href={item.href} download>
            <span className="shell-doc-sheet" aria-hidden="true">
              {item.thumb ? (
                <img src={item.thumb.src} alt="" width={item.thumb.width} height={item.thumb.height} loading="lazy" decoding="async" />
              ) : (
                <>
                  <span className="shell-doc-head">{item.title}</span>
                  <span className="shell-doc-rules">
                    {RULES.map((rule) => <i key={rule} />)}
                  </span>
                </>
              )}
              <span className="shell-doc-block">
                <span>MAS TECHNIC · KALİTE DOSYASI</span>
                <span>{item.code}</span>
              </span>
            </span>
            <span className="shell-doc-title">{item.title}</span>
            {item.subject && <span className="shell-doc-subject">{item.subject}</span>}
            <span className="shell-doc-meta">
              <span>{item.size}</span>
              <span aria-hidden="true">İNDİR ↓</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
