/* ══════════════════════════════════════════════════════════════════════════
   POSTER WORDS — shared by `BandLead` and `scripts/fonts/poster-fit.mjs`

   A lead's clause is set as one line that fills its width, and in a stack
   (08's first clause; on a phone every first clause but the footer's) its
   words stand one a line. Both the component and the script that
   precomputes the fits tokenize a clause here, the same way: split on
   whitespace, and a token with no letter or digit (a dash, an ellipsis —
   the Russian leads end on " —") joins the word before it, so no line ever
   holds punctuation alone.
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

/** One text's fit: `--fit` × (width / 100) is the font-size at which its ink
 *  fills that width; `--above-em` / `--below-em` the accent's rise and the
 *  cedilla's drop past the .88 line box, in em, drawn as spacers
 *  (`band-lead.css`). */
export type PosterFit = { fit: number; above: number; below: number };

/** A text's fit as the custom properties `band-lead.css` reads (`-w`: a word's). */
export const fitVars = (fit: PosterFit | undefined, suffix = ""): Record<string, number> | undefined =>
  fit ? { [`--fit${suffix}`]: fit.fit, [`--above-em${suffix}`]: fit.above, [`--below-em${suffix}`]: fit.below } : undefined;

/** `poster-fit.ts`, generated: per language, per line, per note line and per word. */
export type PosterFitTable = {
  family: string;
  lineHeight: number;
  wordSpace: number;
  lines: Record<string, Record<string, PosterFit>>;
};

/** A STACK stands at most this many words, one a row: more would not keep a
 *  poster on one screen (English and German first clauses run to four and
 *  five words; they stay one row). */
const STACK_MAX_WORDS = 3;
/** Where each word of a stack takes its own fit (05), the largest fit may be
 *  at most this many times the smallest: words of near one length, or a short
 *  word ("TO") would tower over the rest. */
const STACK_OWN_SPREAD = 1.5;

/** Whether a first clause may stand a word a row (`band-lead.css` A STACK). */
export function canStack(text: string, fits: Record<string, PosterFit> | undefined, ownFits: boolean) {
  const words = posterWords(text);
  if (words.length < 2 || words.length > STACK_MAX_WORDS) return false;
  const sizes = words.map((word) => fits?.[word]?.fit);
  if (sizes.some((fit) => fit === undefined)) return false;
  return !ownFits || Math.max(...(sizes as number[])) <= STACK_OWN_SPREAD * Math.min(...(sizes as number[]));
}

/** A GROUP's sizes (`band-lead.css`): the two clauses set at one size, the
 *  smallest of the rows' fits over the width each row has. The rows' fits as
 *  they are, and the first clause as it stands where it stacks: its words
 *  one a row, where the longest word is the one that fills, so its fit is the
 *  smallest of the words' (a clause that cannot stack keeps its row's fit).
 *  Arithmetic on the table: nothing is measured in the page. */
export function groupFits(first: string, second: string, fits: Record<string, PosterFit> | undefined, stacked: boolean) {
  const one = fits?.[first];
  const two = fits?.[second];
  const words = posterWords(first).map((word) => fits?.[word]?.fit);
  if (!one || !two || words.some((fit) => fit === undefined)) return undefined;
  return { line1: one.fit, line2: two.fit, stack1: stacked ? Math.min(...(words as number[])) : one.fit };
}
