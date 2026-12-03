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

## Follow-up (2026-10-26): e35495c, scoped skipping and the route loader

**Builds and method.** base = HEAD 46adadd, against the same plus e35495c. Lighthouse 13.5.0 with the mobile profile, three interleaved runs per build and route, medians.

The machine was much less loaded than the day before (benchmark index ≈1500–1600), so absolute scores sit higher than in the table above. Only the A/B within one sitting is comparable.

| run | route | base | e35495c | TBT ms base → new | CLS (worst run) base → new |
|---|---|---:|---:|---|---|
| A (skipping only) | detail | 69 | 77 | 565 → 275 | 0.132 → 0 |
| | category | 80 | 80 | 204 → 235 | 0 → 0.078 |
| B (skipping + loader) | detail | 72 | 77 | 422 → 302 | 0.078 → 0 |
| | category | 83 | 82 | 161 → 180 | 0.078 → 0 |
| | about | 83 | 84 | 288 → 252 | 0 → 0 |

**Reading.**

- **Skipping.** It pays on the detail page, where most bands are skipped (+5…+8, TBT roughly halved). The category page is level: its bands are short and its index is the second band.
- **Load shift.** The 0.078 / 0.132 runs were the route loader. It painted unstyled and moved once `shell.css` arrived, then the page moved down by the header's height. After e35495c no run shows a shift. A throttled cold load (4× CPU, 150 ms RTT, 1.6 Mbps) measures 0 on detail, category, about, `/giris` and `/`. `inner-pages-moments.spec.ts` now pins it.
- **Still open.** Of the three levers above, the first and third remain: the route wave, then fonts. The mobile LCP of ~4 s is still the client-rendered lede waiting for the route's JavaScript.

## Steps 5–6 (2026-10-26): thirteen modules, morph scene removed

**Builds and method.** base = HEAD 86782fe (clean snapshot), against the same plus the steps 5–6 files (d87a229). The snapshot still carries the files 484f4a1 deletes; nothing imports them. Lighthouse 13.5.0, mobile profile, interleaved runs, medians. The materials page had 3 runs per build; the detail page had 7, because its first three disagreed.

| route | base | steps 5–6 | LCP ms base → new | TBT ms base → new | spread base / new |
|---|---:|---:|---|---|---|
| `/malzemeler` | 65 | 72 | 5173 → 3959 | 486 → 493 | 60–66 / 63–76 |
| `/hizmetler/cnc-frezeleme` | 70 | 65 | 4239 → 4872 | 442 → 519 | 59–79 / 60–78 |

CLS was 0 in every run of both builds.

**Reading.**

- **Materials page.** Better on score, LCP and Speed Index; TBT is level. The pinned 300vh morph scene and its 80-frame preloader are gone; the material map that replaced it is one inline SVG.
- **Detail page.** The median is 5 points lower, but the spreads overlap almost completely, so this is a direction, not a measured loss. The LCP element is the same text lede in both builds, and its observed render delay is in the same band (567–812 ms base, 623–852 ms new). What did change is the bytes on the route's critical path: the route chunk grows 3.2 → 8.1 KB gz, the sheet set adds 4.0 KB gz (it now carries the plate-image table the route used to import), and the shell stylesheet grows 20.8 → 25.1 KB gz. All of it is preloaded in parallel; the chain is no deeper.
- **Still open.** The levers above dwarf these ~10 KB: `servicePages.ts` (53 KB gz) in every detail and category route, framer in the header menu (45 KB), and the fonts in the owner's `index.html`. If the detail page's direction holds, the module stylesheet can move out of the shell stylesheet into the route chunk, so pages without modules stop paying for it.
