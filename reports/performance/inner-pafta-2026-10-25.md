# Inner pafta set, steps 1–4: performance check (2026-10-25)

**Builds compared.** Two clean snapshot builds, served side by side on the same machine:

- **step 1**: a20d3f8, the content fixes only.
- **final**: HEAD 9ffffef. It adds the plate without framer, the sector plates, the arrival grammar and the zone readout. It does not have the `content-visibility` rule from 810dc40; d91a150 reverted that rule.

**Method.** Lighthouse 13.5.0 with the mobile profile, three interleaved runs per build and route. The table shows medians.

| route | build | score | LCP ms | TBT ms | CLS | Speed Index ms | Style & Layout ms |
|---|---|---:|---:|---:|---:|---:|---:|
| `/hizmetler/cnc-frezeleme` | step 1 | 50 | 5864 | 1199 | 0 | 3992 | 2997 |
| | final | 53 | 5353 | 1042 | 0 | 3585 | 2755 |
| `/hizmetler/kategori/talasli-imalat` | step 1 | 60 | 5193 | 673 | 0 | 3379 | 2080 |
| | final | 61 | 5264 | 626 | 0 | 3461 | 2074 |

Individual runs: detail step 1 = 44 / 51 / 50, final = 53 / 57 / 52; category step 1 = 60 / 60 / 57, final = 63 / 58 / 61. One step 1 detail run showed CLS 0.078 (the framer plate entrance); no final run shows any CLS.

## Reading

**What the detail page gained.** It went up about +3 points, from the plate losing framer-motion. TBT is −150 ms, Style & Layout −240 ms and LCP −0.5 s.

**What was given back.** The +10 points measured on 2026-10-25 with `content-visibility: auto` came mostly from skipping off-screen bands. That rule broke three contracts and was reverted:

- tables in a skipped band had no focus stop (qa-p08);
- `#clause` links landed about 3000 px off (09b2);
- the material page's CTA moved under focus (material-category-footer).

**Arrival grammar.** It costs nothing measurable. The category page, whose index rows print on arrival, is level: 60 → 61.

**LCP is text, not the plate photograph.** The 2026-10-24 report said the plate was the LCP element; that was wrong. LCP is the hero lede (`p.shell-lede`). Its subparts are a 9 ms TTFB and about 930 ms of element render delay. The page is client-rendered, so the text paints only after the route's JavaScript has loaded and run. The 5.3 s under mobile throttling is that wait.

## Still open (inner pages are far from Performance ≥ 90)

Three levers, ordered by expected effect:

1. **Shrink the route wave.** `servicePages.ts` (187 KB raw / 53 KB gz) ships in the wave of every detail and category route, and SSS imports it too. Splitting it per family, or loading only the current page's record, cuts parse and execution time before the lede paints.
2. **Bring back off-screen skipping with all three contracts kept:**
   - `useScrollableRegionAccess` re-checks a region on `contentvisibilityautostatechange`;
   - a hash navigation turns skipping off for the page;
   - the material CTA band stays out of the rule.
3. **Discover fonts early.** This lever lives in `index.html`, which is the owner's file.
