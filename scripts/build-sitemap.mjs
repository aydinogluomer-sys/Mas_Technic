#!/usr/bin/env node
/* ══════════════════════════════════════════════════════════════════════════
   SITEMAP — derived from the same sources the routes are

   Writes `public/sitemap.xml` from the data files that define the public
   routes (the e2e shell contract derives its 94 routes the same way), so a
   page added to the data is in the sitemap on the next run, and nothing is
   hand-listed twice. `public/robots.txt` points at it.

     node scripts/build-sitemap.mjs            → writes public/sitemap.xml
     SITE_ORIGIN=https://… node scripts/…      → another host

   Excluded on purpose: the quote studio's success state, the 404, the
   account pages and the panels, which are not public documents.
   ══════════════════════════════════════════════════════════════════════════ */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(resolve(root, file), "utf8");
const origin = (process.env.SITE_ORIGIN || process.env.VITE_SITE_ORIGIN || "https://mas-technic.vercel.app").replace(/\/+$/, "");

const STATIC = [
  "/",
  "/teklif-al",
  "/hakkimizda",
  "/iletisim",
  "/malzemeler",
  "/blog",
  "/sss",
  "/kalite-dosyasi",
  "/kabiliyet-profilleri",
  "/kvkk",
  "/gizlilik-politikasi",
  "/cerez-politikasi",
];

const slugs = (source, key = "slug") => [...source.matchAll(new RegExp(`\\b${key}\\s*:\\s*["']([^"']+)["']`, "g"))].map((m) => m[1]);

/* categoryPages: `{ slug: "talasli-imalat", prefix: "hizmetler", … }` */
const categories = [...read("src/data/categoryPages.ts").matchAll(/slug\s*:\s*["']([^"']+)["'],?\s*prefix\s*:\s*["']([^"']+)["']/g)]
  .map((m) => `/${m[2]}/kategori/${m[1]}`);
/* servicePages: `slug: "…", … category: "hizmetler"` in either order inside one entry */
const services = [...read("src/data/servicePages.ts").matchAll(/\{\s*slug\s*:\s*["']([^"']+)["'][\s\S]*?category\s*:\s*["']([^"']+)["']/g)]
  .map((m) => `/${m[2]}/${m[1]}`);
const materials = slugs(read("src/data/materialsData.ts")).map((slug) => `/malzemeler/${slug}`);
const posts = slugs(read("src/data/blogData.ts")).map((slug) => `/blog/${slug}`);
const profiles = slugs(read("src/content/caseStudies.ts")).map((slug) => `/kabiliyet-profilleri/${slug}`);

const routes = [...new Set([...STATIC, ...categories, ...services, ...materials, ...posts, ...profiles])];
const today = new Date().toISOString().slice(0, 10);
const priority = (route) => (route === "/" ? "1.0" : route === "/teklif-al" ? "0.9" : route.split("/").length > 2 ? "0.6" : "0.8");

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.map((route) => `  <url>
    <loc>${origin}${route === "/" ? "/" : route}</loc>
    <lastmod>${today}</lastmod>
    <priority>${priority(route)}</priority>
  </url>`).join("\n")}
</urlset>
`;
writeFileSync(resolve(root, "public/sitemap.xml"), xml);
console.log(`[sitemap] ${routes.length} routes → public/sitemap.xml (${origin})`);
console.log(`[sitemap] static ${STATIC.length} · categories ${categories.length} · services ${services.length} · materials ${materials.length} · posts ${posts.length} · profiles ${profiles.length}`);
