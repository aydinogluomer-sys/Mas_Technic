import { navigationItems } from "@/components/navigation/ia";
import { getPageBySlug } from "@/data/servicePages";
import { publishableSpecValues } from "@/content/claims";
import type { ResponsiveImage } from "@/components/BlurImage";
import { PLATE_POSITION, plateImageFor } from "./plate-images";

/* ══════════════════════════════════════════════════════════════════════════
   SHEET SET — a page’s place among its family’s sheets (iç pafta seti, M01)

   The order and the numbers are the ones the route curtain prints
   (`route-sheet.ts`): each category sheet, then its detail sheets, in menu
   order (`ia.ts`). So "PAFTA 03/25" on the curtain, in the header and here
   is one number. Each entry carries what its own page publishes: the plate
   picture (a category shows its first entry’s, as `CategoryPage` does) and
   up to two values that pass the claims ledger’s allowlist. Nothing here
   is written for this module.
   ══════════════════════════════════════════════════════════════════════════ */

type Family = "hizmetler" | "kabiliyetler" | "endustriyel";

export type SheetEntry = {
  no: number;
  path: string;
  title: string;
  kind: "category" | "page";
  image: ResponsiveImage;
  position?: string;
  values: string[];
};

export type SheetSet = {
  family: string;
  of: number;
  /** Index of the current page in `entries`. */
  at: number;
  entries: SheetEntry[];
};

const slugOf = (path: string) => path.split("/").filter(Boolean).pop() ?? "";

export function sheetSetFor(rawPathname: string): SheetSet | null {
  let pathname = rawPathname;
  try { pathname = decodeURI(rawPathname); } catch { /* malformed: compare as given */ }

  for (const family of navigationItems) {
    if (!family.children) continue;
    const flat = family.children.flatMap((category) => [
      { path: category.path, title: category.label, kind: "category" as const, first: category.links[0]?.path, count: category.links.length },
      ...category.links.map((link) => ({ path: link.path, title: link.label, kind: "page" as const, first: link.path, count: 0 })),
    ]);
    const at = flat.findIndex((entry) => entry.path === pathname);
    if (at < 0) continue;

    const prefix = pathname.split("/")[1] as Family;
    const entries = flat.map((entry, index): SheetEntry => {
      const page = entry.kind === "page" ? getPageBySlug(slugOf(entry.path)) : undefined;
      const heroKey = getPageBySlug(slugOf(entry.first ?? ""))?.heroImage;
      return {
        no: index + 1,
        path: entry.path,
        title: entry.title,
        kind: entry.kind,
        image: plateImageFor(heroKey, prefix),
        position: heroKey ? PLATE_POSITION[heroKey] : undefined,
        values: entry.kind === "page" ? publishableSpecValues(page?.technicalSpecs, 2) : [`${entry.count} başlık`],
      };
    });
    return { family: family.label, of: flat.length, at, entries };
  }
  return null;
}
