import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { caseStudies } from "../src/content/caseStudies";
import { categoryPages } from "../src/data/categoryPages";
import { materialCategories } from "../src/data/materialsData";
import { servicePages } from "../src/data/servicePages";
import { fullScrollToBottom, gotoAndSettle } from "./helpers";

/* ══════════════════════════════════════════════════════════════════════════
   INNER GROUNDS — an inner page is read in acts, as the landing is
   (`docs/lean/17` §3)

     I   the hero (İletişim: its studio)   graphite
     II  every body band                   ONE paper ground
     —   the footer                        graphite

   The ground changes only inside a ramp: the first body band's own top
   (`shell-moments.css` §1) and the footer's lead (`band-lead.css`). So no two
   neighbouring parts of the sheet meet on different grounds — the hard edge
   the old fog alternation made at every band. A page whose body never leaves
   graphite (404) has no act II, and its footer lead stands on graphite.

   Every footered shell route but `/`, whose four acts have their own spec
   (`e2e/landing/landing-acts.spec.ts`), plus an unknown URL. Read at rest
   (reduced motion), where the ramps are drawn rather than run.
   ══════════════════════════════════════════════════════════════════════════ */

/* The static rows of `FULL_SHELL_ROUTES` (`shared-shell-accessibility.spec.ts`)
   without `/`; the template routes are derived from the same data. */
const STATIC_ROUTES = [
  "/sss",
  "/gizlilik-politikasi",
  "/kvkk",
  "/cerez-politikasi",
  "/hakkimizda",
  "/iletisim",
  "/malzemeler",
  "/blog",
  "/kabiliyet-profilleri",
  "/kalite-dosyasi",
];
const blogSource = readFileSync(resolve(process.cwd(), "src/data/blogData.ts"), "utf8");
const BLOG_SLUGS = [...blogSource.matchAll(/\bslug\s*:\s*["']([^"']+)["']/g)].map((match) => match[1]);
const ROUTES = [
  ...STATIC_ROUTES,
  ...categoryPages.map((item) => `/${item.prefix}/kategori/${item.slug}`),
  ...servicePages.map((item) => `/${item.category}/${item.slug}`),
  ...materialCategories.map((item) => `/malzemeler/${item.slug}`),
  ...BLOG_SLUGS.map((slug) => `/blog/${slug}`),
  ...caseStudies.map((study) => `/kabiliyet-profilleri/${study.slug}`),
  "/bu-sayfa-yok",
];

/** One part of the sheet: a direct child of `main`, or the footer. `top` is
 *  the ground at its upper edge (a ramp's first stop), `bottom` the ground it
 *  ends on; both as `r,g,b,a`. */
type Part = { name: string; band: boolean; tone: string | null; top: string; bottom: string; rampEnd: string | null };

const readSheet = (page: Page) => page.evaluate(() => {
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("no 2d context");
  /* Any CSS colour → `r,g,b,a`, through the canvas, so a computed `rgb()`, a
     resolved `color-mix()` and a hex token compare as the same thing. */
  const rgba = (color: string) => {
    ctx.fillStyle = "#010203";
    ctx.fillStyle = color;
    if (ctx.fillStyle === "#010203" && !/^#010203$/i.test(color.trim())) return `unparsed(${color})`;
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillRect(0, 0, 1, 1);
    return [...ctx.getImageData(0, 0, 1, 1).data].join(",");
  };
  const token = (name: string) => rgba(getComputedStyle(document.documentElement).getPropertyValue(name).trim());
  /* The painted ground: the first opaque background colour up the tree. */
  const ground = (el: Element) => {
    for (let node: Element | null = el; node; node = node.parentElement) {
      const color = getComputedStyle(node).backgroundColor;
      if (!rgba(color).endsWith(",0")) return rgba(color);
    }
    return "none";
  };
  /* Top-level comma split: background layers, or a gradient's arguments. */
  const split = (list: string) => {
    const out: string[] = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < list.length; i += 1) {
      if (list[i] === "(") depth += 1;
      else if (list[i] === ")") depth -= 1;
      else if (list[i] === "," && depth === 0) {
        out.push(list.slice(start, i).trim());
        start = i + 1;
      }
    }
    out.push(list.slice(start).trim());
    return out.filter((item) => item && item !== "none");
  };
  /* A ramp is a linear gradient of four or more stops that starts and ends on
     different grounds (a lead's rail rule is two stops of one colour). */
  const ramp = (el: Element) => {
    for (const layer of split(getComputedStyle(el).backgroundImage)) {
      if (!layer.startsWith("linear-gradient(")) continue;
      const args = split(layer.slice(layer.indexOf("(") + 1, layer.lastIndexOf(")")));
      if (/^(to |-?[\d.]+(deg|turn|rad|grad)$)/.test(args[0])) args.shift();
      const stops = args.map((stop) => rgba(stop.replace(/(\s+-?[\d.]+[a-z%]*)+$/i, "")));
      if (stops.length >= 4 && stops[0] !== stops.at(-1)) return { from: stops[0], to: stops.at(-1) as string };
    }
    return null;
  };
  const name = (el: Element) => {
    const cls = [...el.classList].find((c) => /^(shell-|contact-|tl-footer)/.test(c)) ?? el.classList[0] ?? "";
    const no = el.getAttribute("data-sheet-no") ?? el.querySelector(":scope > .tl-band-index")?.textContent?.trim().slice(0, 2);
    return `${el.tagName.toLowerCase()}.${cls}${el.id ? `#${el.id}` : ""}${no ? `[${no}]` : ""}`;
  };

  const main = document.querySelector(".shell-main");
  if (!main) throw new Error("no .shell-main");
  const parts: Part[] = [...main.children]
    .filter((el) => (el as HTMLElement).offsetHeight > 0 && !el.classList.contains("shell-rail"))
    .map((el) => {
      const own = ramp(el);
      const bottom = ground(el);
      return {
        name: name(el),
        band: el.classList.contains("tl-band"),
        tone: el.getAttribute("data-band-tone"),
        top: own ? own.from : bottom,
        bottom,
        rampEnd: own ? own.to : null,
      };
    });
  const footer = document.querySelector("footer.tl-footer");
  if (footer) {
    const lead = footer.querySelector(":scope > .tl-lead");
    const leadRamp = lead ? ramp(lead) : null;
    parts.push({
      name: "footer",
      band: false,
      tone: null,
      top: leadRamp ? leadRamp.from : ground(lead ?? footer),
      bottom: ground(footer),
      rampEnd: leadRamp ? leadRamp.to : null,
    });
  }
  return { parts, paper: token("--tl-ground-paper"), graphite: token("--tl-ground-graphite") };
});

test.describe("inner pages are read in acts, one ground each", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  for (const path of ROUTES) {
    test(path, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "desktop-1440", "one canonical ground lane");
      await gotoAndSettle(page, path);
      await page.locator(".shell-main").waitFor();
      /* Deferred bands mount on approach: read the sheet once it is all there. */
      await fullScrollToBottom(page);
      const { parts, paper, graphite } = await readSheet(page);
      const sequence = parts.map((p) => `${p.name} ${p.top === p.bottom ? p.bottom : `${p.top}→${p.bottom}`}`).join("  |  ");
      const say = (claim: string) => `${path}: ${claim}\n  ${sequence}`;

      expect(parts.at(-1)?.name, say("the page carries the site footer")).toBe("footer");
      const [hero, ...rest] = parts;
      const footer = rest.pop() as Part;
      const body = rest;

      /* No hard edge: each part starts on the ground the one above ends on. */
      for (let i = 1; i < parts.length; i += 1) {
        expect(parts[i].top, say(`${parts[i - 1].name} → ${parts[i].name} meets on one ground`)).toBe(parts[i - 1].bottom);
      }
      /* Each ramp arrives on the ground of the part that carries it. */
      for (const part of parts) {
        if (part.rampEnd) expect(part.rampEnd, say(`${part.name}'s ramp ends on its own ground`)).toBe(part.bottom);
      }

      expect(hero.bottom, say("act I is graphite")).toBe(graphite);
      expect(footer.bottom, say("the footer is graphite")).toBe(graphite);
      if (!body.length) return;

      /* Act II: one ground under every body band, and a ramp only where the
         act opens. */
      expect([...new Set(body.map((p) => p.bottom))], say("the body is one ground")).toHaveLength(1);
      expect(body.slice(1).filter((p) => p.rampEnd).map((p) => p.name), say("only the first body band ramps")).toEqual([]);
      if (body.some((p) => p.tone === "paper")) {
        expect(body[0].bottom, say("act II is paper")).toBe(paper);
        /* The `--sf-*` roles follow `data-band-tone`: a band painted paper
           without the attribute would set its text for graphite. */
        expect(body.filter((p) => p.band && p.tone !== "paper").map((p) => p.name), say("every body band is tone=paper")).toEqual([]);
      } else {
        expect(body[0].bottom, say("a body that never leaves graphite")).toBe(graphite);
      }
    });
  }
});
