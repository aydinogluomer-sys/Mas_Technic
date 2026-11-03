import aerospace from "@/assets/industry-aerospace.webp";
import aerospace640 from "@/assets/industry-aerospace-640.webp";
import aerospace960 from "@/assets/industry-aerospace-960.webp";
import defense from "@/assets/industry-defense.webp";
import defense640 from "@/assets/industry-defense-640.webp";
import defense960 from "@/assets/industry-defense-960.webp";
import medical from "@/assets/industry-medical.webp";
import medical640 from "@/assets/industry-medical-640.webp";
import medical960 from "@/assets/industry-medical-960.webp";
import hydraulic from "@/assets/industry-hydraulic.webp";
import hydraulic640 from "@/assets/industry-hydraulic-640.webp";
import automotive from "@/assets/industry-automotive.webp";
import automotive640 from "@/assets/industry-automotive-640.webp";
import automotive960 from "@/assets/industry-automotive-960.webp";
import robotics from "@/assets/industry-robotics.webp";
import robotics640 from "@/assets/industry-robotics-640.webp";
import robotics960 from "@/assets/industry-robotics-960.webp";
import marine from "@/assets/industry-marine.webp";
import marine640 from "@/assets/industry-marine-640.webp";
import marine960 from "@/assets/industry-marine-960.webp";
import piping from "@/assets/industry-piping.webp";
import piping640 from "@/assets/industry-piping-640.webp";
import piping960 from "@/assets/industry-piping-960.webp";
import hvac from "@/assets/industry-hvac.webp";
import hvac640 from "@/assets/industry-hvac-640.webp";
import hvac960 from "@/assets/industry-hvac-960.webp";
import renewable from "@/assets/industry-renewable.webp";
import renewable640 from "@/assets/industry-renewable-640.webp";
import renewable960 from "@/assets/industry-renewable-960.webp";
import oilgas from "@/assets/industry-oilgas.webp";
import oilgas640 from "@/assets/industry-oilgas-640.webp";
import oilgas960 from "@/assets/industry-oilgas-960.webp";
import power from "@/assets/industry-power.webp";
import power640 from "@/assets/industry-power-640.webp";
import power960 from "@/assets/industry-power-960.webp";
import mining from "@/assets/industry-mining.webp";
import mining640 from "@/assets/industry-mining-640.webp";
import mining960 from "@/assets/industry-mining-960.webp";
import { responsive, type ResponsiveImage } from "@/components/BlurImage";
import { navigationItems } from "@/components/navigation/ia";

/* ROUND 2 — every sector, not four. The list is the Endüstriyel family’s own
   sector routes (`src/components/navigation/ia.ts`), minus the "Üretim
   Çözümleri" group, which lists production modes rather than industries.
   Every sector has its own photograph (1200×1200, one aspect for the whole
   set). hvac, renewable and mining are cropped from their sources so no
   staff, facility hall or branded machine survives (§I); a sector added
   without an image still falls back to the typographic card.

   A-A REDESIGN — one list, two readers: the mobile/tablet track
   (`FinalSections.tsx`) and the desktop index under the probe
   (`SectorIndex.tsx`). Each photograph now carries a 640/960 ladder
   (`scripts/assets/make-derivatives.mjs`); neither reader shows one larger
   than ~400 CSS px, so the 1200 source is only ever a 3× candidate.
   `industry-hydraulic` is the 10–2b `crop=750:750:180:450` and has no 960. */
export type Sector = { title: string; href: string; image?: ResponsiveImage };

export const sectors: Sector[] = [
  { title: "HAVACILIK & UZAY", href: "/endustriyel/havacilik-uzay", image: responsive(1200, 1200, aerospace, [aerospace640, 640], [aerospace960, 960]) },
  { title: "SAVUNMA SANAYİ", href: "/endustriyel/savunma-sanayi", image: responsive(1200, 1200, defense, [defense640, 640], [defense960, 960]) },
  { title: "MEDİKAL", href: "/endustriyel/medikal", image: responsive(1200, 1200, medical, [medical640, 640], [medical960, 960]) },
  { title: "HİDROLİK & PNÖMATİK", href: "/endustriyel/hidrolik-pnomatik", image: responsive(750, 750, hydraulic, [hydraulic640, 640]) },
  { title: "OTOMOTİV", href: "/endustriyel/otomotiv", image: responsive(1200, 1200, automotive, [automotive640, 640], [automotive960, 960]) },
  { title: "ROBOTİK", href: "/endustriyel/robotik", image: responsive(1200, 1200, robotics, [robotics640, 640], [robotics960, 960]) },
  { title: "YELKEN & YAT SİSTEMLERİ", href: "/endustriyel/yelken-yat-sistemleri", image: responsive(1200, 1200, marine, [marine640, 640], [marine960, 960]) },
  { title: "BORU & BAĞLANTI PARÇALARI", href: "/endustriyel/boru-baglanti-parcalari", image: responsive(1200, 1200, piping, [piping640, 640], [piping960, 960]) },
  { title: "İKLİM TEKNOLOJİLERİ", href: "/endustriyel/iklim-teknolojileri", image: responsive(1200, 1200, hvac, [hvac640, 640], [hvac960, 960]) },
  { title: "YENİLENEBİLİR ENERJİ", href: "/endustriyel/yenilenebilir-enerji", image: responsive(1200, 1200, renewable, [renewable640, 640], [renewable960, 960]) },
  { title: "PETROL & GAZ", href: "/endustriyel/petrol-gaz", image: responsive(1200, 1200, oilgas, [oilgas640, 640], [oilgas960, 960]) },
  { title: "GÜÇ DAĞITIM SİSTEMLERİ", href: "/endustriyel/guc-dagitim-sistemleri", image: responsive(1200, 1200, power, [power640, 640], [power960, 960]) },
  { title: "MADENCİLİK EKİPMANLARI", href: "/endustriyel/madencilik-ekipmanlari", image: responsive(1200, 1200, mining, [mining640, 640], [mining960, 960]) },
];

/** The families the thirteen sheets are filed under, as the menu files them
 *  (`ia.ts`): every Endüstriyel category that lists one of the sectors above,
 *  so "Üretim Çözümleri" (production modes) drops out by itself. The rows of
 *  the sectors lead's credits (`BandLead`, 08) — four doors to the category
 *  pages, which the band's body does not link (in `sectorCredits`' order). */
export const sectorFamilies = navigationItems
  .flatMap((item) => item.children ?? [])
  .filter((family) => family.links.some((link) => sectors.some((sector) => sector.href === link.path)))
  .map((family) => ({ label: family.label, to: family.path }));

/** The credits' own order (the owner's Figma edit, 2026-11-03): long and short
 *  rows alternate down the block. The menu keeps its order. */
const CREDITS_ORDER = [
  "/endustriyel/kategori/yuksek-teknoloji",
  "/endustriyel/kategori/endustriyel-sistemler",
  "/endustriyel/kategori/seri-uretim-endustriyel",
  "/endustriyel/kategori/enerji-altyapi",
];
/** On the credits each family carries its sectors, set small on a shoulder:
 *  the first two rows on the right, the last two on the left (the owner's
 *  ask, 2026-11-03). The sectors are this band's own, in the menu's order. */
const CREDITS_SIDE: Record<string, "start" | "end"> = {
  "/endustriyel/kategori/yuksek-teknoloji": "end",
  "/endustriyel/kategori/endustriyel-sistemler": "end",
  "/endustriyel/kategori/seri-uretim-endustriyel": "start",
  "/endustriyel/kategori/enerji-altyapi": "start",
};
export const sectorCredits = [...sectorFamilies]
  .sort((a, b) => CREDITS_ORDER.indexOf(a.to) - CREDITS_ORDER.indexOf(b.to))
  .map((family) => {
    const links = navigationItems.flatMap((item) => item.children ?? []).find((child) => child.path === family.to)?.links ?? [];
    return {
      ...family,
      side: CREDITS_SIDE[family.to],
      sectors: links.flatMap((link) => sectors.filter((sector) => sector.href === link.path).map((sector) => sector.title)),
    };
  });

export const pad2 = (value: number) => String(value).padStart(2, "0");

/** Fired on the sector band body by the rich layer when the row under the
 *  A-A line changes: `{ index }`. */
export const SECTOR_SELECT_EVENT = "mas:sector-select";
