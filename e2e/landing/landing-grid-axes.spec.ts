import { expect, test } from "@playwright/test";
import { gotoAndSettle, landingReady } from "../helpers";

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
