/* ══════════════════════════════════════════════════════════════════════════
   RFQ CONTEXT — what a page hands the quote form (iç pafta seti, M07 / M08)

   A sector's chosen requirements or a part's size checked against a work
   envelope travel to `/teklif-al` as a note the reader can edit, prefilled
   into the critical-features field. It travels in React Router's navigation
   state only:

     · not in the URL, so nobody can link a stranger into a form that already
       says something they did not write;
     · not in storage, so the published storage disclosure
       (`/cerez-politikasi`, qa-p08-storage-disclosure) stays complete.

   The note is flattened to one line, stripped of control characters and cut
   to the field's own limit (`rfq-schema.ts`: criticalFeatures ≤ 400), so it
   can never fail validation by arriving.
   ══════════════════════════════════════════════════════════════════════════ */

export const RFQ_CONTEXT_LIMIT = 400;

export type RfqContextState = { rfqNote: string };

export function rfqContextState(note: string): RfqContextState {
  return { rfqNote: note };
}

export function readRfqContext(state: unknown): string | null {
  if (!state || typeof state !== "object") return null;
  const note = (state as { rfqNote?: unknown }).rfqNote;
  if (typeof note !== "string") return null;
  // eslint-disable-next-line no-control-regex
  const clean = note.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
  return clean ? clean.slice(0, RFQ_CONTEXT_LIMIT) : null;
}
