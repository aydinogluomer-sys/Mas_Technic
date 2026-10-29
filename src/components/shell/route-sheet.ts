import { legalLinks, navigationItems, rfqLink, accountLink, type NavigationLink } from "@/components/navigation/ia";

/* ══════════════════════════════════════════════════════════════════════════
   ROUTE SHEET — what the route curtain prints while it is closed.

   A-A redesign, "pafta değişimi": the curtain is a sheet of drawing paper
   laid over the old one, and what it reads out is the destination’s place
   in the drawing set — `PAFTA 03/24 · HİZMETLER` over the page title — not
   a free-floating page name. The numbering is DERIVED from `ia.ts`, the
   single source of the public IA, so a page added to a family renumbers the
   set by itself and no number here can drift from the menu.

     · deep families (Hizmetler / Kabiliyetler / Endüstriyel): each category
       sheet followed by its detail sheets, in menu order;
     · the flat family (Kurumsal): its pages in menu order; a page beneath one
       of them (`/blog/:slug`, `/malzemeler/:slug`) reads as that page’s sheet;
     · `/`: sheet 01 of the landing’s 14 bands, the same count the header and
       the footer title block print;
     · legal, RFQ, sign-in: outside the numbered set, so no number is shown
       rather than an invented one.
   ══════════════════════════════════════════════════════════════════════════ */

export interface RouteSheet {
  /** Family the sheet belongs to — a Turkish IA label, translated at render. */
  family: string;
  /** The page’s own title — a Turkish IA label, translated at render. */
  title: string;
  /** 1-based position and set size, or null outside the numbered set. */
  sheet: { no: number; of: number } | null;
}

const LANDING_SHEETS = 14;
const BRAND = "MAS TECHNIC";

const within = (pathname: string, path: string) =>
  pathname === path || pathname.startsWith(`${path}/`);

export function routeSheet(rawPathname: string): RouteSheet {
  /* The router hands over a percent-encoded path; `ia.ts` writes it as typed
     (`/hizmetler/basinçli-dokum`). Compare the decoded form. */
  let pathname = rawPathname;
  try { pathname = decodeURI(rawPathname); } catch { /* malformed: compare as given */ }
  if (pathname === "/") return { family: BRAND, title: "Ana sayfa", sheet: { no: 1, of: LANDING_SHEETS } };

  for (const family of navigationItems) {
    const entries: NavigationLink[] = family.children
      ? family.children.flatMap((category) => [category, ...category.links])
      : family.links ?? [];
    let at = entries.findIndex((entry) => entry.path === pathname);
    if (at < 0) at = entries.findIndex((entry) => within(pathname, entry.path));
    if (at >= 0) {
      return { family: family.label, title: entries[at].label, sheet: { no: at + 1, of: entries.length } };
    }
  }

  const loose = [...legalLinks, rfqLink, accountLink].find((link) => within(pathname, link.path));
  return { family: BRAND, title: loose?.label ?? "Pafta dışı", sheet: null };
}
