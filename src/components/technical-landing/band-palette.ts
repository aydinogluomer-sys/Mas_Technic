import type { BandPalette } from "./TechnicalSectionFrame";

/* Each band's reading tone (SANAT-YONU §2.4 «Okuma tonları»): the six greys, one
   rise and one descent — 02 0B · 03–04 1A · 05–07 33 · 08 6B · 09 D9 · 10–11 FF ·
   12–13 D9 · 14 0B (the footer's, in `SiteFooter`). A band's scheme is its tone;
   while scroll timelines run, the tone stands behind it in the fixed ground
   (`LandingGround`, `ground-state.ts`) and the band writes only its ink. 6B
   carries no texture (§2.4). */
export const BAND_PALETTE = {
  hero: { tone: "dark", texture: "grid" },
  proof: { tone: "dark", ground: "1a", texture: "grid" },
  marquee: { tone: "dark", ground: "1a", texture: "grid" },
  process: { tone: "dark", ground: "33", texture: "brushed" },
  nexus: { tone: "dark", ground: "33", texture: "brushed" },
  projects: { tone: "dark", ground: "33", texture: "brushed" },
  sectors: { tone: "dark", ground: "6b" },
  manifesto: { tone: "light", texture: "machined" },
  quality: { tone: "light", ground: "ff", texture: "dots" },
  references: { tone: "light", ground: "ff", texture: "dots" },
  faq: { tone: "light", texture: "machined" },
  rfq: { tone: "light", texture: "machined" },
} satisfies Record<string, BandPalette>;
