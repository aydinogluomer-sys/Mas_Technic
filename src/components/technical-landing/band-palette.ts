import type { BandPalette } from "./TechnicalSectionFrame";

/* Each band's reading tone (SANAT-YONU §2.4 «Okuma tonları»): the six greys, one
   rise and one descent — 02 0B · 03–04 1A · 05–07 33 · 08 6B · 09 D9 · 10–11 FF ·
   12–13 D9 · 14 0B (the footer's, in `SiteFooter`). A band's scheme is its tone;
   while scroll timelines run, the tone stands behind it in the fixed ground
   (`LandingGround`, `ground-state.ts`) and the band writes only its ink. A
   band has no texture of its own: the page's one texture is the ground's column
   lines (`landing-tones.css`, §2.6). */
export const BAND_PALETTE = {
  hero: { tone: "dark" },
  proof: { tone: "dark", ground: "1a" },
  marquee: { tone: "dark", ground: "1a" },
  process: { tone: "dark", ground: "33" },
  nexus: { tone: "dark", ground: "33" },
  projects: { tone: "dark", ground: "33" },
  sectors: { tone: "dark", ground: "6b" },
  manifesto: { tone: "light" },
  quality: { tone: "light", ground: "ff" },
  references: { tone: "light", ground: "ff" },
  faq: { tone: "light" },
  rfq: { tone: "light" },
} satisfies Record<string, BandPalette>;
