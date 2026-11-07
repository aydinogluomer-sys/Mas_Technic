import type { BandPalette } from "./TechnicalSectionFrame";

/* One rise and one descent: 0B → 1A → 33 → D9 → FF → 6B → 33 → 0B, and each band's
   material on the way (`landing-tones.css`). The footer's is in `SiteFooter`. */
export const BAND_PALETTE = {
  hero: { tone: "dark", texture: "grid" },
  proof: { tone: "dark", texture: "grid" },
  marquee: { tone: "dark", texture: "grid" },
  process: { tone: "dark", ground: "1a", texture: "brushed" },
  nexus: { tone: "dark", ground: "1a", texture: "brushed" },
  projects: { tone: "dark", ground: "33", texture: "brushed" },
  sectors: { tone: "light", texture: "machined" },
  manifesto: { tone: "light", texture: "machined" },
  quality: { tone: "light", ground: "ff", texture: "dots" },
  references: { tone: "light", ground: "ff", texture: "dots" },
  faq: { tone: "dark", ground: "6b", texture: "knurl" },
  rfq: { tone: "dark", ground: "33", texture: "knurl" },
} satisfies Record<string, BandPalette>;
