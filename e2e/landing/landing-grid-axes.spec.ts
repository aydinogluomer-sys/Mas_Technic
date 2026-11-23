import { expect, test, type Page } from "@playwright/test";
import { gotoAndSettle, landingReady } from "../helpers";
import { HEX, gated, simulateNoGate, stripTimelineRules } from "./ground-helpers";

/**
 * MASTER GRID AXIS CONTRACT.
 *
 * Phase 02 turned the landing's drawn 12-column grid into a structural one.
 * Before that change, `.tl-band` declared `var(--tl-rail) repeat(var(--tl-cols),
 * minmax(0,1fr))` and then almost every band body opted back out of it:
 * `23.8%`, `19.2%` + `4.6%`, `35%/65%`, `48%/52%`, `repeat(6,1fr) 132px`,
 * `7fr/5fr` plus a column gap, `4fr/5fr/5fr` (fourteen units for a twelve-unit
 * grid) and `43fr/77fr`. Each of those agreed with the master grid at no width
 * at all, and the error grew with the viewport.
 *
 * This spec is the regression lock. It does not compare against hardcoded
 * pixel numbers — those would rot the first time a token changed. It reads the
 * master grid's USED track sizes back out of the browser and requires every
 * probed block edge to coincide with one of the resulting boundaries.
 *
 * The full five-width evidence table is produced by
 * `node scripts/grid-axis-probe.mjs`, which uses the same method at
 * 375/768/1280/1440/1600. This spec covers the two critical-gate viewports.
 */

/** 1px. Master columns are fractional ((1598-64)/12 = 127.8333px), so exact
 *  integer coincidence is impossible; 1px absorbs sub-pixel layout rounding.
 *  A band that has left the master grid misses by tens of pixels. */
const TOLERANCE_PX = 1;

const PROBE_TARGETS = [
  { band: "Hero", root: ".tl-hero", blocks: [".tl-hero-copy", ".tl-part-stage", ".tl-part-passport", ".tl-hero-titleblock > p"] },
  { band: "Proof", root: ".tl-proof", blocks: [".tl-proof-grid", ".tl-proof-grid > article"] },
  /* The leads' posters: the stage is a subgrid of the content columns, the
     compositions grid items on it — 05's stair, 08's credits, 12's head and
     its index columns; their type keeps a gutter inside those edges (the
     gutter test below), and 05's and 08's rows are placed inside them by
     their text (a swing, a centre), so the rows are not probed here
     (`band-lead.css`). */
  { band: "Process", root: ".tl-process", blocks: [".tl-process > .tl-lead .tl-poster-stage", ".tl-process > .tl-lead .tl-poster-stair", ".tl-process-body", ".tl-process-body > figure", ".tl-process-body > ol", ".tl-process-body > ol > li"] },
  { band: "Nexus", root: ".tl-nexus", blocks: [".tl-nexus-body", ".tl-nexus-body > header > h2", ".tl-nexus-kpis", ".tl-nexus-app", ".tl-nexus-main"] },
  { band: "Projects", root: ".tl-projects", blocks: [".tl-projects-body", ".tl-project-grid", ".tl-project-grid > article"] },
  /* 08: the card track below the rich profile; the index and its plate in
     it (A-A redesign). Absent nodes are skipped, so each width measures the
     surface it actually renders. */
  { band: "Sectors", root: ".tl-sectors", blocks: [".tl-sectors > .tl-lead .tl-poster-stage", ".tl-sectors > .tl-lead .tl-poster-credits", ".tl-sectors-body", ".tl-sector-card", ".tl-sx-index", ".tl-sx-plate", ".tl-sx-photo"] },
  { band: "Manifesto", root: ".tl-manifesto", blocks: [".tl-manifesto-body", ".tl-manifesto-copy"] },
  { band: "Quality", root: ".tl-quality", blocks: [".tl-quality-body", ".tl-quality-strip", ".tl-quality-strip > .tl-cert"] },
  { band: "References", root: ".tl-references", blocks: [".tl-reference-grid", ".tl-reference-grid > li"] },
  { band: "FAQ", root: ".tl-faq-band", blocks: [".tl-faq-band > .tl-lead .tl-poster-stage", ".tl-faq-band > .tl-lead .tl-poster-stair", ".tl-faq-band > .tl-lead .tl-poster-index-col", ".tl-faq-band > .tl-lead .tl-poster-index > .tl-poster-note", ".tl-faq-body", ".tl-faq", ".tl-resource"] },
  { band: "RFQ", root: ".tl-rfq", blocks: [".tl-rfq-body", ".tl-rfq-head", ".tl-cad-drop", ".tl-rfq-body > ol"] },
  { band: "Footer", root: ".tl-footer", blocks: [".tl-footer > .tl-lead .tl-lead-title", ".tl-footer-body", ".tl-footer-brand", ".tl-footer-body > nav", ".tl-footer-body > nav > div", ".tl-title-block"] },
] as const;

type AxisRow = {
  band: string;
  block: string;
  leftDelta: number;
  rightDelta: number;
  leftAxis: number;
  rightAxis: number;
};

test.describe("master grid axis contract", () => {
  test("every landing band edge sits on a master grid boundary", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);

    const rows = await page.evaluate((targets) => {
      const round = (value: number) => Math.round(value * 1000) / 1000;

      /** Master boundaries of a band, read back from its USED track sizes. */
      function masterAxes(band: Element) {
        const style = getComputedStyle(band);
        const tracks = style.gridTemplateColumns.split(/\s+/).filter(Boolean).map(Number.parseFloat);
        if (tracks.length < 2 || tracks.some(Number.isNaN)) return null;
        const rect = band.getBoundingClientRect();
        const gap = Number.parseFloat(style.columnGap) || 0;
        let x = rect.left
          + (Number.parseFloat(style.borderLeftWidth) || 0)
          + (Number.parseFloat(style.paddingLeft) || 0);
        const trackLeft: number[] = [];
        for (const track of tracks) { trackLeft.push(x); x += track + gap; }
        const columns = tracks.length - 1;
        const axes = [{ index: -1, x: round(trackLeft[0]) }];
        for (let k = 0; k < columns; k += 1) axes.push({ index: k, x: round(trackLeft[k + 1]) });
        axes.push({ index: columns, x: round(x - gap) });
        return axes;
      }

      /** A pure translation on the block itself (a scroll-driven entrance —
       *  the posters' notes and rows glide in along their row): the grid is
       *  where the block is laid out, so its box is read without it. */
      const shiftX = (node: Element) => {
        const transform = getComputedStyle(node).transform;
        if (transform === "none") return 0;
        const matrix = new DOMMatrixReadOnly(transform);
        return matrix.a === 1 && matrix.b === 0 && matrix.c === 0 && matrix.d === 1 ? matrix.e : 0;
      };

      const nearest = (axes: { index: number; x: number }[], value: number) =>
        axes.reduce((best, axis) =>
          Math.abs(axis.x - value) < Math.abs(best.x - value) ? axis : best, axes[0]);

      const out: AxisRow[] = [];
      for (const target of targets) {
        const band = document.querySelector(target.root);
        if (!band) { out.push({ band: target.band, block: "(band missing)", leftDelta: 9999, rightDelta: 9999, leftAxis: -99, rightAxis: -99 }); continue; }
        const axes = masterAxes(band);
        if (!axes) { out.push({ band: target.band, block: "(tracks unresolved)", leftDelta: 9999, rightDelta: 9999, leftAxis: -99, rightAxis: -99 }); continue; }
        for (const selector of target.blocks) {
          const nodes = [...band.querySelectorAll(selector)];
          nodes.forEach((node, index) => {
            if (getComputedStyle(node).display === "none") return;
            const box = node.getBoundingClientRect();
            if (box.width === 0 && box.height === 0) return;
            const dx = shiftX(node);
            const rect = { left: box.left - dx, right: box.right - dx };
            /* ROUND 2 — the sector band is a horizontal track of 13 cards.
               A card that is not wholly inside its scroll port is cropped by
               the port (whose own edges are measured as the band body), so
               only the cards fully inside the port are held to the lines. */
            const port = node.parentElement?.closest(".tl-sector-track");
            if (port) {
              const box = port.getBoundingClientRect();
              if (rect.right > box.right + 1 || rect.left < box.left - 1) return;
            }
            const left = nearest(axes, rect.left);
            const right = nearest(axes, rect.right);
            out.push({
              band: target.band,
              block: nodes.length > 1 ? `${selector} #${index + 1}` : selector,
              leftDelta: round(rect.left - left.x),
              leftAxis: left.index,
              rightDelta: round(rect.right - right.x),
              rightAxis: right.index,
            });
          });
        }
      }
      return out;
    }, PROBE_TARGETS as unknown as { band: string; root: string; blocks: string[] }[]);

    // Every probed band must actually have been found and measured.
    expect(rows.length, "the probe must measure at least one block per band").toBeGreaterThan(PROBE_TARGETS.length);
    for (const target of PROBE_TARGETS) {
      expect(rows.some((row) => row.band === target.band && row.leftAxis !== -99),
        `${target.band} must be present and measurable`).toBe(true);
    }

    const offGrid = rows.filter((row) =>
      Math.abs(row.leftDelta) > TOLERANCE_PX || Math.abs(row.rightDelta) > TOLERANCE_PX);
    expect(
      offGrid.map((row) => `${row.band} · ${row.block}: left Δ${row.leftDelta}px (C${row.leftAxis}), right Δ${row.rightDelta}px (C${row.rightAxis})`),
      "every measured block edge must coincide with a master grid boundary",
    ).toEqual([]);
  });

  /* THE POSTERS' GUTTER (2026-11-01). The posters' type used to start on
     the column line itself (1px; 0 on a phone) while every body under them
     started 16–24px in. Now the head and the note carry the gutter as their
     padding: every row's and every note line's first letter stands at least
     a phone's gutter (12px) inside the column line its box starts on — the
     third round's rows and small register (05's kicker, rows and byline,
     08's rows and labels, 12's index) included. */
  test("the posters' type keeps its gutter: every row and note starts inside its column line", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);
    for (const lead of await page.locator(".tl-lead").all()) await lead.scrollIntoViewIfNeeded();
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));

    const insets = await page.locator(".tl-lead").evaluateAll((leads) => leads.flatMap((lead) => {
      const textLeft = (el: Element) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const rects = [...range.getClientRects()].filter((rect) => rect.width > 1);
        return rects.length ? Math.min(...rects.map((rect) => rect.left)) : Number.NaN;
      };
      /* Where the row is seated: a row on its way in (RUNNING) is translated
         along its row; its seat is its layout position. */
      const shiftX = (el: Element) => {
        const transform = getComputedStyle(el).transform;
        if (transform === "none") return 0;
        const matrix = new DOMMatrixReadOnly(transform);
        return matrix.a === 1 && matrix.b === 0 && matrix.c === 0 && matrix.d === 1 ? matrix.e : 0;
      };
      const rows = [...lead.querySelectorAll<HTMLElement>(":is(.tl-poster-head, .tl-poster-stair, .tl-poster-credits) .tl-poster-line, .tl-poster-note li, .tl-poster-index-col li, p.tl-poster-index-col, .tl-poster-kicker, .tl-poster-byline, .tl-credits-label:not(:empty)")];
      return rows.map((row) => {
        const holder = row.closest(".tl-poster-head, .tl-poster-note, .tl-poster-stair, .tl-poster-credits, .tl-poster-index-col")!;
        const box = holder.getBoundingClientRect();
        const own = row.classList.contains("tl-poster-line") ? shiftX(row) : 0;
        return { lead: (lead as HTMLElement).dataset.poster, text: (row.textContent ?? "").trim().slice(0, 24), inset: textLeft(row) - own - box.left };
      });
    }));
    expect(insets.length).toBeGreaterThan(8);
    expect(insets.filter((row) => !(row.inset >= 11.5)).map((row) => `${row.lead} "${row.text}": ${row.inset.toFixed(1)}px from its column line`), "every poster row starts at least 12px inside its column line").toEqual([]);
  });

  test("the mobile rail does not consume an excessive share of the viewport", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);

    const width = page.viewportSize()?.width ?? 0;
    test.skip(width >= 768, "mobil ray sözleşmesi");

    const rail = await page.locator(".tl-band-index").first()
      .evaluate((element) => element.getBoundingClientRect().width);

    // mas-grid-system: mobile rail ~40–44px, and it must not eat 15–18% of the
    // viewport as it did while the mobile media query silently inherited 56px.
    expect(rail).toBeGreaterThanOrEqual(38);
    expect(rail).toBeLessThanOrEqual(46);

    // The share bound is 0.14, and that number is derived rather than picked:
    //
    //   shipped rail   42px  →  11.2% at 375  ·  13.1% at 320
    //   the defect     56px  →  14.9% at 375  ·  17.5% at 320  (the tablet
    //                            value silently inherited by mobile)
    //   mas-grid-system forbids the rail "consuming ~15–18% of viewport", so
    //   the ceiling that rule implies is 15%.
    //
    // 0.14 sits above the documented 13.1% at the narrowest supported width and
    // below both the 15% skill ceiling and the 14.9% defect, so it still fails
    // on exactly the regression it was written for, at every mobile viewport in
    // `playwright.config.ts` — 320, 375 and 390 included.
    //
    // It was previously 0.13, which 42/320 = 0.13125 cannot satisfy. That bound
    // contradicted `docs/lean/06-design-system.md` and
    // `docs/lean/09-responsive-rules.md`, which both document 13.1% at 320, and
    // it went unnoticed because 320 is not a critical-gate viewport. The rail
    // geometry is correct; the bound was mis-set.
    expect(rail / width, `rail share of a ${width}px viewport`).toBeLessThan(0.14);
  });
});

/* ══ THE TEXTURE (SANAT-YONU §2.6 and §2.1; uygulama-paketi U05; K-025, K-070) ══
   One texture: the master grid's inner column lines 1 … N − 1, drawn by every
   layer of the fixed ground in its own texture tone, 1 px on whole pixels, on
   the pixel where a cell's edge falls — the first pixel of column k + 1. Line 0
   is the rail's rule, line N the sheet's edge. No band pattern, no grain on '/'.
   Positions come from CSS alone (the ground's own width), so there is no script
   to wait for after a resize. */

/** Each layer and the tone of its lines (§2.6: 0B, 1A → 33 · 33 → 0B · D9 → FF ·
    FF → D9 · 6B none). */
const TEXTURE = [
  { layer: "base", ground: "#0b0b0b", line: "#333333" },
  { layer: "r1", ground: "#1a1a1a", line: "#333333" },
  { layer: "r2", ground: "#333333", line: "#0b0b0b" },
  { layer: "r3", ground: "#6b6b6b", line: null },
  { layer: "z4", ground: "#d9d9d9", line: "#ffffff" },
  { layer: "z5", ground: "#ffffff", line: "#d9d9d9" },
  { layer: "z7", ground: "#0b0b0b", line: "#333333" },
] as const;

/** The ground alone: the sheet's content and rules, the header, the datum and the
    rail instrument hidden. */
const GROUND_ONLY = ".tl-root main > *, .tl-root footer, .tl-root .tl-sheet > *:not(main), .tl-root > .shell-layers > :not(.tl-ground), [data-fullscreen-header], .tl-aa { visibility: hidden !important; } .tl-root .tl-sheet { border-color: transparent !important; }";

/** One layer of the ground over the base, the others clear ("base": none). */
const showLayer = (page: Page, layer: string) => page.evaluate((name) => {
  let tag = document.getElementById("texture-layer") as HTMLStyleElement | null;
  if (!tag) { tag = document.createElement("style"); tag.id = "texture-layer"; document.head.append(tag); }
  tag.textContent = ".tl-ground > i { opacity: 0 !important; animation: none !important; }"
    + (name === "base" ? "" : ' .tl-ground > [data-l="' + name + '"] { opacity: 1 !important; }');
}, layer);

/** Line k's pixel by §2.1 (C066): round(x0 + k·M) for k = 1 … N − 1, and where
    x0 + k·M itself stands. */
const formulaLines = (page: Page) => page.evaluate(() => {
  const sheet = document.querySelector<HTMLElement>(".tl-root .tl-sheet")!;
  const box = sheet.getBoundingClientRect();
  const side = Number.parseFloat(getComputedStyle(sheet).borderLeftWidth);
  const root = getComputedStyle(document.documentElement);
  const rail = Number.parseFloat(root.getPropertyValue("--tl-rail"));
  const columns = Number.parseFloat(root.getPropertyValue("--tl-cols"));
  const x0 = box.left + side + rail;
  const m = (box.width - 2 * side - rail) / columns;
  const ideal = Array.from({ length: columns - 1 }, (_, i) => x0 + (i + 1) * m);
  return { x0, ideal, pixels: ideal.map((x) => Math.round(x + 1e-6)) };
});

/** The texture's lines as the ground places them (its base layer's backgrounds). */
const groundLines = (page: Page) => page.evaluate(() => getComputedStyle(document.querySelector(".tl-ground")!, "::before")
  .backgroundPositionX.split(",").map(Number.parseFloat));

/** Three rows of the screen: the ground's tone and every run of another colour. */
const rowsOnScreen = async (page: Page) => {
  const shot = await page.screenshot({ type: "png" });
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = "data:image/png;base64," + data;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d", { willReadFrequently: true })!;
    context.drawImage(image, 0, 0);
    const scale = image.width / window.innerWidth;
    return [0.3, 0.5, 0.7].map((fraction) => {
      const row = context.getImageData(0, Math.floor(image.height * fraction), image.width, 1).data;
      const key = (x: number) => row[x * 4] + "," + row[x * 4 + 1] + "," + row[x * 4 + 2];
      const count = new Map<string, number>();
      for (let x = 0; x < image.width; x += 1) count.set(key(x), (count.get(key(x)) ?? 0) + 1);
      const ground = [...count.entries()].sort((a, b) => b[1] - a[1])[0][0];
      const runs: { x: number; width: number; colour: string }[] = [];
      for (let x = 0; x < image.width;) {
        if (key(x) === ground) { x += 1; continue; }
        let end = x;
        while (end < image.width && key(end) === key(x)) end += 1;
        runs.push({ x: x / scale, width: (end - x) / scale, colour: key(x) });
        x = end;
      }
      return { ground, runs };
    });
  }, shot.toString("base64"));
};

/* Off the master grid today: laid out by tracks of their own, a flex share, a
   table or a fixed size, they stand a pixel or two beside a line. Each band's
   commit seats its own on the master grid and deletes its line here (K-070). */
const OFF_GRID: { selector: string; owner: string }[] = [
  { selector: ".tl-hero .tl-hero-copy > a, .tl-hero .tl-part-frame, .tl-hero .tl-part-frame *", owner: "U36" },
  { selector: ".tl-nexus-login", owner: "U24" },
  { selector: ".tl-project-grid th, .tl-project-grid td", owner: "U25" },
  { selector: ".tl-sector-controls button", owner: "U26" },
  { selector: ".tl-social a", owner: "U35" },
];

test.describe("the texture: the master grid's column lines on the ground", () => {
  test("lines 1 … N − 1 on round(x0 + k·M), each layer in its own texture tone, none on 6B", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);
    test.skip(!(await gated(page)), "no scroll-driven animations in this engine: the fallback has no texture");
    const formula = await formulaLines(page);
    const edges = formula.pixels;
    expect(await groundLines(page), "round(x0 + k·M), § 2.1 (C066)").toEqual(edges);
    const width = page.viewportSize()!.width;
    if (width >= 768 && width <= 1600) expect(formula.x0, "x0 = the sheet's edge + its side rule + the rail").toBe(65 - (width < 1181 ? 8 : 0));
    if (width < 768) expect(formula.x0, "a phone's sheet has no side rule").toBe(42);

    await page.addStyleTag({ content: GROUND_ONLY });
    for (const { layer, ground, line } of TEXTURE) {
      await showLayer(page, layer);
      for (const row of await rowsOnScreen(page)) {
        expect(row.ground, layer + ": the layer's tone").toBe(HEX(ground).join(","));
        if (!line) {
          expect(row.runs, layer + ": 6B carries no texture").toEqual([]);
          continue;
        }
        expect(row.runs.map((run) => run.x), layer + ": one line on each inner column line").toEqual(edges);
        expect(row.runs.filter((run) => run.width !== 1 || run.colour !== HEX(line).join(",")), layer + ": 1 px, in " + line).toEqual([]);
      }
    }
  });

  test("a resize moves the lines in the frame it lays out: the ground carries no measured position", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);
    test.skip(!(await gated(page)), "no scroll-driven animations in this engine: the fallback has no texture");
    expect(await page.locator(".tl-ground, .tl-ground > i").evaluateAll((nodes) => nodes.filter((node) => node.hasAttribute("style") && /background|--tx/.test(node.getAttribute("style") ?? "")).length), "nothing written by a script").toBe(0);
    await page.addStyleTag({ content: GROUND_ONLY });
    await showLayer(page, "base");
    const start = page.viewportSize()!;
    for (const width of start.width >= 768 ? [1003, 767, start.width] : [801, 503, start.width]) {
      await page.setViewportSize({ width, height: start.height });
      const [row] = await rowsOnScreen(page);
      expect(row.runs.map((run) => run.x), width + " px: the first frame after the resize").toEqual((await formulaLines(page)).pixels);
    }
  });

  test("no line beside a line: each drawn rule and plate edge in the bands stands on a texture line, or 3 px or more from it", async ({ page }) => {
    /* The complete last frame: every cell drawn, none waiting for its entry. */
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoAndSettle(page, "/");
    await landingReady(page);
    test.skip(!(await gated(page)), "no scroll-driven animations in this engine: the fallback has no texture");
    await page.addStyleTag({ content: ".tl-root .tl-band { content-visibility: visible !important; }" });
    const rows = await page.evaluate((offGrid) => {
      const lines = getComputedStyle(document.querySelector(".tl-ground")!, "::before").backgroundPositionX.split(",").map(Number.parseFloat);
      /* The lines whose x0 + k·M ends on exactly half a pixel: there the browser
         lays a band's cells on x.5 or a 64th under it, by the band's own content
         (its 1/64 px track distribution), and a cell a pixel left of the line is
         the same line rounded the other way (K-070). */
      const sheetBox = document.querySelector<HTMLElement>(".tl-root .tl-sheet")!;
      const sheetSide = Number.parseFloat(getComputedStyle(sheetBox).borderLeftWidth);
      const rootStyle = getComputedStyle(document.documentElement);
      const railSize = Number.parseFloat(rootStyle.getPropertyValue("--tl-rail"));
      const columns = Number.parseFloat(rootStyle.getPropertyValue("--tl-cols"));
      const x0 = sheetBox.getBoundingClientRect().left + sheetSide + railSize;
      const m = (sheetBox.getBoundingClientRect().width - 2 * sheetSide - railSize) / columns;
      const halves = new Set(lines.filter((_, k) => Math.abs(((x0 + (k + 1) * m) % 1) - 0.5) < 1 / 128));
      const sheet = document.querySelector(".tl-root .tl-sheet")!.getBoundingClientRect();
      const seen = (colour: string) => colour !== "transparent" && !/rgba\([^)]*, 0\)$/.test(colour);
      const gap = (px: number) => Math.min(...lines.map((x) => Math.abs(x - px)));
      type Edge = { el: Element; px: number; kind: "rule" | "plate" | "image"; side: "L" | "R" };
      const edges: Edge[] = [];
      for (const el of document.querySelectorAll(".tl-root main *, .tl-root footer *")) {
        const style = getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden" || Number.parseFloat(style.opacity) === 0) continue;
        const box = el.getBoundingClientRect();
        if (box.right < sheet.left + 2 || box.left > sheet.right - 2) continue;
        const image = ["IMG", "PICTURE", "VIDEO", "CANVAS"].includes(el.tagName);
        const plate = seen(style.backgroundColor);
        const thin = (plate || style.backgroundImage !== "none") && box.width > 0 && box.width <= 2.5 && box.height >= 16;
        if (thin) { edges.push({ el, px: Math.round(box.left), kind: "rule", side: "L" }); continue; }
        if (box.width < 16 || box.height < 16) continue;
        /* A drawn rule is its pixel; a plate's or a picture's edge is its boundary. */
        if (Number.parseFloat(style.borderLeftWidth) > 0 && style.borderLeftStyle !== "none" && seen(style.borderLeftColor)) edges.push({ el, px: Math.round(box.left), kind: "rule", side: "L" });
        if (Number.parseFloat(style.borderRightWidth) > 0 && style.borderRightStyle !== "none" && seen(style.borderRightColor)) edges.push({ el, px: Math.round(box.right) - 1, kind: "rule", side: "R" });
        const shadow = style.boxShadow.match(/^(rgba?\([^)]*\)) 1px 0px 0px 0px$/);
        if (shadow && seen(shadow[1])) edges.push({ el, px: Math.round(box.right), kind: "rule", side: "R" });
        if (plate || image) {
          edges.push({ el, px: Math.round(box.left), kind: image ? "image" : "plate", side: "L" });
          edges.push({ el, px: Math.round(box.right), kind: image ? "image" : "plate", side: "R" });
        }
      }
      /* A rule standing on a line, and a plate or picture inside its box that
         abuts it, are one edge: the rule is the box's, the fill is inside. */
      const onLine = new Set(edges.filter((edge) => edge.kind === "rule" && gap(edge.px) === 0).map((edge) => edge.px));
      const name = (el: Element) => el.tagName.toLowerCase() + (el.classList.length ? "." + [...el.classList].join(".") : "");
      return edges.flatMap((edge) => {
        const d = gap(edge.px);
        if (d === 0 || d >= 3) return [];
        if (edge.kind === "image" && d <= 1) return []; /* a picture's edge: ± 1 px (§5) */
        if (edge.kind !== "rule" && onLine.has(edge.side === "L" ? edge.px - 1 : edge.px)) return [];
        if (d === 1 && halves.has(edge.px + 1)) return [];
        const owner = offGrid.find((entry) => edge.el.matches(entry.selector))?.owner ?? null;
        const band = edge.el.closest(".tl-band")?.classList[1] ?? "?";
        return [{ text: band + " " + name(edge.el) + " " + edge.kind + " " + edge.side + "@" + edge.px + " Δ" + d, owner }];
      });
    }, OFF_GRID);
    expect(rows.filter((row) => !row.owner).map((row) => row.text), "a drawn line beside a texture line (§5 «Doku ve kutu», K-042)").toEqual([]);
  });

  test("the bands carry no pattern of their own, and '/' no grain; the other pages keep theirs", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);
    const look = () => page.evaluate(() => ({
      grain: getComputedStyle(document.body, "::after").display,
      sheet: getComputedStyle(document.querySelector(".shell-sheet")!).backgroundImage,
      patterns: [...document.querySelectorAll(".tl-root .tl-band")].filter((band) => band.hasAttribute("data-tex") || getComputedStyle(band).backgroundImage !== "none").map((band) => band.className),
    }));
    expect(await look()).toEqual({ grain: "none", sheet: "none", patterns: [] });
    /* The mark stands on <body>; <html> takes no new attribute (K-050, b6aa157). */
    expect(await page.evaluate(() => ({ body: document.body.hasAttribute("data-landing"), html: document.documentElement.hasAttribute("data-landing") }))).toEqual({ body: true, html: false });
    /* Leaving by the menu, client-side: the mark goes with the page. */
    await page.evaluate(() => {
      window.history.pushState({}, "", "/iletisim");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    await expect.poll(() => page.evaluate(() => document.body.hasAttribute("data-landing"))).toBe(false);
    await gotoAndSettle(page, "/iletisim");
    expect(await page.evaluate(() => getComputedStyle(document.body, "::after").display), "the grain stays off '/' only (§6.3 #7 unanswered)").not.toBe("none");
  });

  test("in the gate's fallback each band is its plain tone: no texture", async ({ page }) => {
    await simulateNoGate(page);
    await gotoAndSettle(page, "/");
    await landingReady(page);
    expect(await stripTimelineRules(page)).toBeGreaterThan(0);
    await expect(page.locator(".tl-ground")).toBeHidden();
    expect(await page.evaluate(() => [...document.querySelectorAll(".tl-root .tl-band")].filter((band) => getComputedStyle(band).backgroundImage !== "none").map((band) => band.className))).toEqual([]);
    expect(await page.evaluate(() => getComputedStyle(document.body, "::after").display)).toBe("none");
  });

  test("line 0 is the rail's rule, and 01's divider stands on the same pixel", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);
    const pixels = await page.evaluate(() => {
      const sheet = document.querySelector<HTMLElement>(".tl-root .tl-sheet")!;
      const x0 = sheet.getBoundingClientRect().left + Number.parseFloat(getComputedStyle(sheet).borderLeftWidth) + Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--tl-rail"));
      const rail = document.querySelector(".tl-root .tl-band > .tl-band-index")!;
      const header = [...document.querySelectorAll("[data-fullscreen-header] *")].filter((node) => {
        const style = getComputedStyle(node);
        const right = node.getBoundingClientRect().right;
        return Number.parseFloat(style.borderRightWidth) >= 1 && Math.abs(right - x0) < 4;
      }).map((node) => Math.round(node.getBoundingClientRect().right) - 1);
      return { line0: Math.round(x0) - 1, rail: Math.round(rail.getBoundingClientRect().right) - 1, header: [...new Set(header)] };
    });
    expect(pixels.rail, "the rail's rule is line 0, x0 − 1").toBe(pixels.line0);
    expect(pixels.header, "01's divider").toEqual([pixels.line0]);
  });
});
