/* ══════════════════════════════════════════════════════════════════════════
   POSTER WORDS — shared by `BandLead` and `scripts/fonts/poster-fit.mjs`

   A lead's clause is set as one line that fills its master columns, and on
   a phone its words stand one a line, each filling the width. Both the
   component and the script that precomputes the fits tokenize a clause
   here, the same way: split on whitespace, and a token with no letter or
   digit (a dash, an ellipsis — the Russian leads end on " —") joins the
   word before it, so no line ever holds punctuation alone.
   ══════════════════════════════════════════════════════════════════════════ */

export function posterWords(text: string): string[] {
  const words: string[] = [];
  for (const token of text.trim().split(/\s+/)) {
    if (!token) continue;
    if (words.length && !/[\p{L}\p{N}]/u.test(token)) words[words.length - 1] += ` ${token}`;
    else words.push(token);
  }
  return words;
}

/** One text's fit: `--fit` × 1cqi is the font-size at which its ink fills
 *  the container; `--above` / `--below` × 1cqi the accent and cedilla
 *  overhang past the .88 line box, as spacers (`band-lead.css`). */
export type PosterFit = { fit: number; above: number; below: number };

/** `poster-fit.ts`, generated: per language, per clause and per word. */
export type PosterFitTable = {
  family: string;
  lineHeight: number;
  wordSpace: number;
  lines: Record<string, Record<string, PosterFit>>;
};
