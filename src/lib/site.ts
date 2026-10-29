/* ══════════════════════════════════════════════════════════════════════════
   THE SITE'S ONE ORIGIN

   Canonical links, `og:url`, the sitemap and every absolute URL the site
   publishes about itself come from here. The production host is the Vercel
   deployment (the Lovable preview no longer serves the site's files); a
   different host sets `VITE_SITE_ORIGIN` at build time instead of editing
   this file. `scripts/build-sitemap.mjs` reads the same value.
   ══════════════════════════════════════════════════════════════════════════ */

export const SITE_ORIGIN = (import.meta.env.VITE_SITE_ORIGIN as string | undefined)?.replace(/\/+$/, "")
  || "https://mas-technic.vercel.app";

export const SITE_NAME = "Mas Technic";

export const DEFAULT_TITLE = "Mas Technic | Yüksek Hassasiyetli CNC Üretim & Talaşlı İmalat";

export const DEFAULT_DESCRIPTION =
  "CNC Freze, Torna ve Talaşlı İmalatta ±0.01 mm hassasiyet. ISO 9001 sertifikalı, proses kontrollü üretim ve DFM analizi. Ölçüm kayıtlı, izlenebilir imalat.";

/** The absolute URL a route is published at: origin + pathname, no query, no hash. */
export const canonicalUrl = (pathname: string) =>
  `${SITE_ORIGIN}${pathname === "/" ? "/" : pathname.replace(/\/+$/, "")}`;
