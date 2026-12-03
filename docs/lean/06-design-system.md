# 06 · Design System — Mas Technic

> **Scope.** This file documents the **public** design system: the one the
> landing ships and that every public route inherits. It is written from the
> code, not from intent. Source files:
>
> - `src/styles/design-tokens.css` — the token contract
> - `src/styles/master-grid.css` — the sheet / band / subgrid primitive
> - `src/styles/technical-landing.css` — band composition
>
> The legacy **forge** palette (`--forge-teal`, `--forge-molten`, …) still
> exists in `src/index.css` because the shadcn wrappers, the admin dashboard
> and the customer panel consume it. It is **not** the public language and
> must not be used on a public surface. The two systems are deliberately
> separate; do not merge them and do not re-skin the public site with forge
> tokens.
>
> *(Bu dosya bilinçli olarak İngilizce: içeriği doğrudan CSS'teki token
> adlarına ve seçicilere referans veriyor.)*

---

## Principle

**Technical-editorial, not SaaS.** A graphite/charcoal field, warm technical
paper for evidence, hairline rules, engineering-sheet precision, restrained
bronze as the only editorial accent. Proof over claims, measurement over
adjectives.

Explicitly avoided: rounded card grids, glow/neon, glassmorphism, decorative
gradients, pill clusters, random icon-card grids, stock-corporate composition.

---

## Master grid — the one contract

```text
SHEET_MAX  1600px, centred, 1px side rules
BAND       --tl-rail  +  --tl-cols equal master columns
GAP        0 by contract
```

At 1600px the content field is ~1534px and one master column is ~127.8px.

| Token | Desktop | Tablet ≤1180 | Mobile ≤767 |
|---|---|---|---|
| `--tl-rail` | 64px | 56px | **42px** |
| `--tl-cols` | 12 | 6 | 4 |
| `--tl-gap` | 0 | 0 | 0 |

Rail share of viewport: 4.0% at 1600, 7.3% at 768, 11.2% at 375, 13.1% at 320.

**Enforced bound: the mobile rail share stays below 14%.** The number is
derived, not chosen. `mas-grid-system` forbids the rail "consuming ~15–18% of
viewport", so the implied ceiling is 15%; the shipped 42px rail is under it even
at the narrowest supported width (13.1% at 320); the removed defect — mobile
inheriting the 56px tablet rail — is above it (14.9% at 375, 17.5% at 320). A
14% bound therefore passes the shipped geometry and fails precisely the
regression it exists for. Asserted in `e2e/landing/landing-grid-axes.spec.ts`,
which runs at every mobile viewport in `playwright.config.ts`, `mobile-320`
included.

**The grid tokens are responsive in `design-tokens.css` only.** A band must
never redefine `--tl-rail` or `--tl-cols` inside its own media query. That is
how the landing previously acquired `23.8%`, `19.2%`, `4.6%`, `35%/65%`,
`48%/52%`, a fixed `132px` seventh track, `4fr/5fr/5fr` (fourteen units for a
twelve-unit grid) and `43fr/77fr`, none of which resolved to a master boundary
at any width.

### How a band consumes the grid

```css
/* band body — inherits the band's REAL tracks */
.tl-something-body { grid-column: 2 / -1; display: grid; grid-template-columns: subgrid; }
```

Two rules keep this honest:

1. **A subgridded element carries no horizontal padding, border or margin.**
   Per CSS Grid Level 2 those shorten the first and last subgrid track, so the
   outer edges leave the master grid even while the interior lines stay put.
   Breathing room belongs to the children.
2. **The outer edges of every structural block land on master axes. Internal
   subdivision within a block may be content-measured, and must be named where
   it occurs.** A nested block that keeps *publishing* master tracks downward —
   a card spanning 6 columns that divides on master lines 2 and 4 of those 6 —
   is a `.tl-subgrid` and does so on master lines, never on a fresh percentage.
   A block whose interior is a self-contained composition rather than a
   continuation of the page rhythm may divide on content, provided its own left
   and right edges stay on master axes. That is not a loophole: it is the
   boundary between page structure, which the grid owns, and component
   internals, which it does not. Every such block is enumerated below, and the
   enumeration is the permission — an unnamed content-measured division is a
   defect.

Fallback (`@supports not (grid-template-columns: subgrid)`) derives tracks from
the same tokens. For a full-width body with no horizontal padding and a zero
master gap it is geometrically identical.

#### Documented content-measured interiors

These FOUR blocks divide internally on content, deliberately. In every case the
block's own outer edges are on master axes and are measured by
`scripts/grid-axis-probe.mjs` at 375/768/1280/1440/1600.

| Block | Outer edges | Internal division | Why it is not master-divisible |
|---|---|---|---|
| `.tl-nexus-kpis` | master 3 → 12 (desktop); full field on tablet/mobile | `repeat(4,1fr)` | Four KPI cells across nine master columns have no common master line. The KPI strip is one bordered instrument, not four page columns. |
| `.tl-rfq-body > ol` | master 7 → 12 (desktop); full field below | `repeat(4,1fr)` | Four RFQ steps across five master columns have no common master line. The step list is a self-contained sequence inside the RFQ panel. |
| `.tl-title-block` | full content field | `auto minmax(0,1fr) auto` | The social block and the legal block are text-measured end caps; the middle track is whatever remains. Forcing master tracks would either clip the text or strand it. |
| `.tl-part-passport` (tablet only) | full content field, master 0 → 6 at 768 | `1fr 3fr 1fr`, with `dl` at `repeat(5,1fr)` | On tablet the passport becomes a horizontal data plate: title, spec table, drawing. Its three zones are proportioned to their content, not to the six master columns it spans. Desktop (`display:flex`, master 10 → 12) and mobile (`display:block`) have no such internal grid. |

Adding a fifth entry is a design decision, not a formatting one: it must be
justified here, and the block's outer edges must be added to the probe.

### Band composition

| Band | Composition |
|---|---|
| 01 Header | 3 / 6 / 3 — brand, context readout, actions (fixed global bar) |
| 02 Hero | 4 / 6 / 2 |
| 03 Proof | 6 cells × `span 2` |
| 04 Marquee | 12 |
| 05 Process | 4 / 8, then 4 steps × `span 3` |
| 06 Nexus | 3 / 9 (header title 3, KPIs 9; app rail 3, table 9) |
| 07 Projects | featured 6 / 6; secondaries `span 6`, each divided 2 / 4 |
| 08 Sectors | 4 cards × `span 3` |
| 09 Manifesto | 12; copy on a deliberate 7-column measure |
| 10 Quality | 6 evidence cards × `span 2`; stamp on a real 11–12 span |
| 11 References | 6 cells × `span 2` |
| 12 FAQ | 7 / 5 on master lines; gutter is child padding |
| 13 RFQ | 3 / 4 / 5 |
| 14 Footer | 4 / 8; nav columns 4 × `span 2` |

Because spans are expressed in master columns, most bands reflow on their own:
`span 2` cells go 6-per-row → 3-per-row → 2-per-row and `span 3` cells go
4-per-row → 2-per-row as `--tl-cols` steps 12 → 6 → 4.

**Band 01 is no longer an exception — the break was removed, not renamed.**
The header used to divide internally on `210px 1fr auto` because the quote
button plus the TR/EN language switch did not fit two master columns (202px at
1280) and overflowed. Phase 03 rebuilt band 01 as the fixed global navigation
and removed the language switch, which was inert anyway (`USER_INPUTS.md` §B —
`ENGLISH_LIVE_NOW: NO`). With the switch gone the actions cluster fits three
master columns with room to spare, so `.tl-header` is a `subgrid` like every
other band body and its interior lands on master axes.

Measured with `scripts/grid-axis-probe.mjs`, which probes the interior as well
as the outer edges now that there is no exception to protect:

| Width | Cols | Header outer | Brand | Context | Actions |
|---|---|---|---|---|---|
| 375 | 4 | C0 → C4, Δ 0.00 / 0.00 | C0 → C3, Δ 0.00 | *(hidden)* | C3 → C4, Δ 0.00 |
| 768 | 6 | C0 → C6, Δ 0.00 / 0.02 | C0 → C2, Δ 0.00 | C2 → C3, Δ 0.00 | C3 → C6, Δ 0.02 |
| 1280 | 12 | C0 → C12, Δ 0.00 / 0.13 | C0 → C3, Δ 0.03 | C3 → C9, Δ 0.10 | C9 → C12, Δ 0.13 |
| 1440 | 12 | C0 → C12, Δ 0.00 / 0.00 | C0 → C3, Δ 0.00 | C3 → C9, Δ 0.00 | C9 → C12, Δ 0.00 |
| 1600 | 12 | C0 → C12, Δ 0.00 / 0.06 | C0 → C3, Δ 0.02 | C3 → C9, Δ 0.05 | C9 → C12, Δ 0.06 |

The bar is `position: fixed` and renders through the `#shared-header-host`
portal, so it is out of `.tl-sheet`'s flow and the sheet reserves exactly
`--gnav-h` at the top instead. It still declares the same
`--tl-rail + repeat(--tl-cols, 1fr)` tracks at the same `--tl-sheet-max` width,
which is why its axes coincide with the sheet's rather than merely resembling
them.

### Verification

- `node scripts/grid-axis-probe.mjs` — measures every band's real edges at
  375 / 768 / 1280 / 1440 / 1600 against boundaries derived from the tokens in
  use, and prints band → edge → nearest axis → delta.
- `e2e/landing/landing-grid-axes.spec.ts` — the same assertion inside the
  critical gate. Tolerance 1px.
- **Dev grid overlay:** `CTRL+ALT+G` on `/` under `npm run dev`. It draws the
  rail and the live master columns using the same declaration as `.tl-band`,
  so it cannot drift from what it measures. It is reached only through an
  `import.meta.env.DEV` branch and is absent from `dist/`.

---

## Colour

Every public colour is a `--tl-*` token in `src/styles/design-tokens.css`.
A hardcoded hex/rgb in a public stylesheet is a defect.

### Surfaces

| Token | Value | Role |
|---|---|---|
| `--tl-void` | `#171d1f` | page behind the sheet |
| `--tl-black` | `#1d2426` | graphite band field |
| `--tl-panel` | `#202729` | marquee / recessed panel |
| `--tl-panel-soft` | `rgba(29,36,38,.96)` | hero passport panel |
| `--tl-header-surface` | `rgba(29,36,38,.98)` | header bar |
| `--tl-label-surface` | `rgba(23,29,31,.96)` | measurement label / FCF chip |
| `--tl-black-veil` | `rgba(29,36,38,.75)` | hero image edge blend |
| `--tl-void-veil` | `rgba(23,29,31,.97)` | manifesto image legibility veil |
| `--tl-void-wash` | `rgba(23,29,31,.22)` | manifesto fade edge |
| `--tl-paper` | `#eee9de` | warm evidence band |
| `--tl-paper-raised` | `#f6f2e8` | certificate card |
| `--tl-paper-sunken` | `#fbf8f1` | document inset inside a card |

### Ink — two ladders, one per ground

On dark: `--tl-white` `#f3f0e8` → `--tl-muted` `#b6bbb8` →
`--tl-on-dark-body` `#c1c5c2` → `--tl-on-dark-soft` `#aeb4b1` →
`--tl-on-dark-meta` `#a4aba8` → `--tl-on-dark-faint` `#868e8b`.

On paper: `--tl-ink` `#121719` → `--tl-ink-muted` `#3b423f` →
`--tl-ink-faint` `#4e5552` → `--tl-ink-soft` `#5c6360`.

### Rules

`--tl-rule` `rgba(227,231,225,.28)` · `--tl-rule-soft` `rgba(227,231,225,.16)` ·
`--tl-label-rule` `rgba(226,230,225,.42)` · `--tl-paper-rule`
`rgba(18,23,25,.3)` · `--tl-paper-rule-strong` · `--tl-paper-rule-soft`.
One weight (`--tl-rule-size: 1px`), four tones.

### Accents — restrained by rule

- `--tl-bronze` `#8a7359` (with `--tl-bronze-light` `#c9b699`) is the **only**
  editorial accent. It marks the italic serif clause in a band headline.
- `--tl-green` / `--tl-green-ink` is **semantic status only**.
- `--tl-stamp` `#8a4030` belongs to the quality seal and nothing else.

### Tints (state, not palette)

`--tl-tint-faint` · `--tl-tint-hover` · `--tl-tint-raise` · `--tl-ink-tint`.

### The landing's six tones (`src/styles/landing-tones.css`)

The tables above are the inner pages' values. On `/` the page is one rise and one
descent, 0B → 1A → 33 → D9 → FF → 6B → 33 → 0B, in three layers:

- **Raw tones:** `--t-0b --t-1a --t-33 --t-6b --t-d9 --t-ff`, plus the bronze
  family. No other tone exists there (`landing-tones.spec.ts` walks the page for one).
- **Roles:** `--ground --plate --ink --body --meta --rule --rule-soft --accent`.
- **Schemes:** `[data-tone="dark"]`, `[data-tone="light"]`, with `data-ground` for
  a step of the scheme's ground. A band takes these and nothing else; the older
  `--tl-*` and `--sf-*` names are aliases of the roles inside a scheme.

The band table is `technical-landing/band-palette.ts`. Rules:

- `#6B6B6B` never carries text under 18 px. Band 12 keeps its poster on it and
  seats its body on a plate of 33 (`data-plate`).
- Bronze has four roles only: the ramps at the two thresholds (08, 12), the datum
  line, the selected state, serif italic emphasis. Never a button.
- Motion allowed: bands are transparent, the tone and its texture stand behind them
  in `LandingGround`, a fixed stack of opaque layers fading in on the view timeline
  of the band that owns the change. Opacity only, one animation at a time. An
  animation in range costs a style pass every frame even where its keyframes stand
  still, so each runs only for the stretch it changes.
- Reduced motion, or no scroll timelines: each band paints its own ground and
  texture, and the leads draw the ramp.
- Textures: the master grid's scale (120 / 24 px), within 4% of the ground, pitch
  of 8 px or more, no concentric patterns.
- The header and the menu stand outside the root and carry `data-palette="mono"`
  while the route is `/`.

---

## Typography — four faces, four jobs

| Token | Face | Job |
|---|---|---|
| `--tl-font-sans` | Space Grotesk | interface, body copy, display headings |
| `--tl-font-serif` | Newsreader | controlled editorial contrast on band headlines |
| `--tl-font-mono` | IBM Plex Mono | technical data only |
| `--tl-font-poster` | Round 8 Four | the band leads' posters only (2026-10-30) |

"Technical data only" means labels, measurements, codes, tables, units, part
numbers, indexes, metadata and rail annotation. **Never body copy.**

The serif appears in exactly one shape: a grotesk first line followed by an
italic serif clause in `--tl-bronze` (`.tl-process-intro h2`,
`.tl-nexus-body h2`, `.tl-rfq h2`). It is not a general heading face. The
band leads (05, 08, 12, the footer) left it on 2026-10-30: they are posters
in the poster face (below).

**Self-hosted since 2026-10-29.** The four families are served from
`public/fonts/` and declared in `src/styles/fonts.css` — the same WOFF2
subsets Google served, with the same `unicode-range` splits (a page fetches
only the subsets its text needs), the symbol subset (arrows, comparisons,
GD&T marks) declared first, Space Grotesk as one variable file per subset.
No face is preloaded (the two sans preloads competed with the LCP image,
f514ee4); there is no third-party font request on any page. The one
exception is the Chinese face, fetched from Google only when Chinese is
chosen (`src/i18n/index.ts`), and the privacy texts say so. The fallback
metrics in `design-tokens.css` are computed from the files here by
`scripts/fonts/metrics.mjs`.

### The poster face and the band leads (2026-10-30)

**Round 8 Four** (atipo, licensed by the owner; the web face sits in
`public/fonts/round-8-four.woff2`, 10 KB, the desktop kit and the licences
stay out of the repo under `.references/fonts/`). One style, the only one
bought: a designed oblique (post italicAngle −11°), weight class 500,
condensed and tightly fitted, latin and latin-ext only — no Cyrillic, no
CJK, no dotless ı. So the posters set it in **uppercase only** (CSS
`text-transform`, which `lang="tr"` maps to İ/I), the one uppercase on the
sheet outside mono labels, and a lead in Russian or Chinese falls back to a
wrapping maxi line in the fallback stack. It is the one face declared with
`font-display: block`: it paints below the fold and the leads warm it on
idle; with `swap` the metric fallback (`Poster Fallback`, Impact scaled on
the uppercase Turkish table) would paint the width-fitted lines first and be
clipped. Its M reads as three strokes ("IVI") at small sizes; the posters
accept that as the face's character (the Mockingbird poster in atipo's own
specimen sets its small block in it at the same size) but never set it under
24px.

A lead (`BandLead`, `band-lead.css`) is a one-screen poster on the master
columns: the head is the band's `h2` (the footer's `p`), each clause a row
that fills the width it has — `font-size: clamp(--tl-type-poster-min, --fit
× width / 100, --tl-type-poster-max)`, where `--fit` is the row's
precomputed ink fit (`src/components/shell/poster-fit.ts`, written by
`scripts/fonts/poster-fit.mjs`; nothing is measured in the page). The cap
is a share of the screen's height (44svh; 36 on phones; 28 on desktops
under 720px tall), so a poster stays on one screen; on a short screen a long
row is allowed to fall short of its edge. Ç/Ş and Ö/Ü/İ get precomputed
overhang spacers (`--above-em`, `--below-em`, in em) so the oblique's
accents and cedillas never meet across rows.

**Second round (2026-11-01) — the rules measured from the reference
posters** (atipo's Round 8 specimen: The Fight, Mockingbird, Float, Synthix):

- **Gutter.** The poster's type keeps the gutter of the body under it: the
  head and the note carry `--poster-gutter` as padding (05 24px, 08, 12 and
  14 16px, a phone 12px), so the first letter of the poster and of the body
  stand on one line. The rows never start on the column line itself.
- **Tight leading.** Rows stand on each other at .88; the only air between
  them is the face's measured overhang.
- **Asymmetry.** Only 05 is set edge to edge (The Fight). 08 stacks on the
  right two-thirds and leaves the left void (Mockingbird); 12 staggers its
  two rows, the first stepping in two columns (Float); the footer sets its
  second row edge to edge and its first as a small tier on seven columns
  (Synthix). One deliberate void per poster.
- **Three tiers at most.** Each row at its own fit (05, 14), or a GROUP at
  one size — the smaller of the rows' fits (08, 12) — so a size difference
  is designed, not a by-product of text length.
- **The note** (`PosterNote`): the small register is the poster face too,
  one size (`--tl-type-poster-note`, 24–36px: large text, so bronze clears
  it at 3:1 and a link is a 24px target), a tight block glued to the big
  type. It is content of its own, read by assistive technology — never a
  repetition of the body: 05 the record each step leaves (KONTROL PLANI.
  KURULUM ONAYI. İLK PARÇA KAYDI. TESLİM DOSYASI., the names the live pages
  give them; on desktop a third tier set at its fit), 08 the four families the
  thirteen sheets are filed under (links to their category pages, derived
  from the menu), 12 three of the register's other questions and "Tüm
  sorular" (links to `/sss`). The footer has none.
- **One screen at any height.** Each staged poster caps its rows by the
  screen's room (`--poster-room`: a screen less the header's clearance and
  the foot; `--poster-fit-cap`: the room less the note, over the rows at
  ~1.1em each), so a phone or tablet on its side, a short laptop window or a
  zoomed page gets the same composition, its rows falling short of their
  width instead of running off the screen. At the sizes the posters were
  drawn for the cap does not bind. Below 520px of height the header
  clearance tightens to `--tl-s4`. A row held UP at the floor (a long German
  clause on a 360px phone) breaks at a space rather than run past its box;
  the stage is one screen high and grows only if a poster could not fit
  (`min-height: max-content`), so type never lands on the ramp's legs.

**Third round (2026-11-02) — the owner's specimens, the datum** (plan
`docs/landing-redesign/16-poster-mimarisi-datum-plani.md`). The owner gave
three more of atipo's Round 8 specimens and a brief (Gemini's) mapping them
to the bands; the architectures were taken, the brief's CSS was not (below).
The Fight (05's first-round composition) is retired.

| Band | Specimen | Composition |
|---|---|---|
| 05 | Master the urban jungle | STAIR (`.tl-poster-stair`): the heading in rows of one size, each centred at its own offset from the middle of the columns, in the rows' size (`PROCESS_CENTRES`), so the block swings down the screen; a kicker glued before the first row, the byline after the last, on its middle. |
| 08 | The rumble jungle | CREDITS (`.tl-poster-credits`): a centred block of one-size rows on the act's dark ground, small role labels on the shoulders, on the baseline: the heading with its second clause on the right; the four families, each a door, its number left and its sheets right. Hover or focus dims the others to .3. On a phone the labels drop under their row. |
| 12 | (the brief's Swiss grid) | INDEX: the heading as a stair of three rows (`FAQ_CENTRES`; German four); at the foot, on one first baseline, the doors, A where the answers are, B the four topics answered below (each opens its question). |

- **One size, measured.** A one-size composition's `--S` is the smallest
  fit of its rows over the width it gives them, capped by the room (rows at
  ~1.06em with their accent spacers). A stair row's start is
  `clamp(0, W/2 + c·S − S·50/fit, W − S·100/fit)` — `S·100/fit` is its ink width —
  so a row is placed by its centre and never leaves its columns. Nothing is
  measured in the page; `poster-fit.mjs` reads every row a lead sets.
- **What the brief got wrong for this face.** No `skewX`: Round 8 Four is
  already a designed −11° oblique (the specimen's slant is the face). Weight
  500, not 400 (the face's registered weight). No `overflow:hidden` or
  `text-overflow:clip` on display type (it cuts the cedillas and dots). No
  letter-spacing (the fits were measured at 0). No fixed `vw` clamps: sizes
  come from the measured fits, so no language breaks or overflows. The
  stair is a swing, not a one-way staircase: the specimen's centres go
  left and right.
- **The datum** (`docs/lean/07`): RUNNING, a hairline drawn under the
  composition at the stage's foot, in the lead's ink at 34%;
  at rest the body's top edge (`LeadExtLines`), at 30% of the body's ink.
  Every composition keeps `--tl-s4` of air above it.
- **The owner's Figma passes (2026-11-03), then the measured compositions
  (2026-11-04).** The posters were rebuilt in Figma from the running site
  (Round 8 as outlines at the browser's glyph positions) and edited there. The
  owner then said the edits were for placement only: their sizes and spacing
  were not meant. Measured against the face, those edits stretched rows up to
  ×1.76 on one axis, so the placement was kept and the rest solved (Figma page
  "Öneri · ölçülü"). The owner chose it, 12 option A. **Above 1180px every
  poster is one size at the face's own proportion, its rows on one even pitch**
  (no `scale`, no stretch; a test guards this), the accent spacers off:

  | At 1440×900 | Size | Pitch | Rows' ink x |
  |---|---|---|---|
  | 05 | 182px | 160 (.88em) | 689–1201 · 308–1130 · 218–1066 · 482–920 · 303–747 |
  | 08 | 153px | 165 (1.078em) | on the axis x≈746 |
  | 12 | 215px | 194 (.902em) | 88–560 · 328–1249 · 156–1192 |

  The pitches are tighter than the spacers would allow: the Turkish rows are
  placed so that their accents fall clear (05 and 12 leave 5–9px at the closest
  point), which is why the centres are numbers and not a rule. The small
  register has one pitch (`--poster-small-line`, 36px at 1440). 05: the kicker
  ends 8px before the first row's ink, on its cap line; the byline starts 16px
  after the last row, its two lines centred on the row's middle. 08: the rows are
  as wide as their ink, so the shoulders measure from it; each sector name is a
  block on its line (`.tl-credits-sector`), wrapping only if wider than the
  shoulder; the last line stands on the row's baseline; a taller block never
  grows its row. The numbers stand 17px above the cap line (6px higher than the
  proposal, so 04 clears the three-line shoulder under it). On 08 the small
  register scales with the rows (.207 S, floor 24px); in other languages .165 S,
  with the left shoulder clear of the number. 12: doors under the last row's
  start ("all questions" hung out), protocol at column 8, topics at the right.
  Below 1181px the stair stays, with spacers; 08's number and sectors run under
  the row as a caption; on a screen under 600px tall the sectors leave (the
  band's own sheets name every one just below). The datum is tangent to the body: the
  rules grow from its lower edge with no border between, and 12's question list
  rises so the datum is its top.
- **The sheet number travels.** Every band's number holds under the header
  (`top: header + s5`) while its band passes (`shell.css`). Over a lead it
  travels only RUNNING, its ink turning at bronze with the lead's
  (`timeline-scope: --lead`); at rest it stays at the band's top.

In Russian and Chinese (no glyphs in the face) a clause or a stair's rows are
a wrapping maxi block in the fallback stack, 08's numbers and sectors run under
its rows at every width, and the note line is the note block.

A face is selected through its token. A raw `font-family: "IBM Plex Mono",
monospace` in a public stylesheet is font-rule drift and is treated as a
defect.

### Reading sizes and the writing conventions (2026-10-29)

Four reading sizes, no viewport units: `--tl-type-body` 16, `--tl-type-large`
18, `--tl-type-title` 18, `--tl-type-lede` 20. The body used to resolve to five
near-identical sizes across routes (fractional `vw` clamps); a reader never
saw a system in that. Mono labels never go below 10px.

Copy is written one way, and `scratchpad`-free: the conventions are applied by
a normaliser, not by hand, so a new page cannot drift.

| What | Convention | Example |
|---|---|---|
| Apostrophe | typographic `’`, never `'` | Ra 0.4 µm’ye, NEXUS’A |
| Quoted phrase | `“ ”` | “derin delik” |
| Number and unit | one non-breaking space, every unit | ±0.01 mm · 1500×800×600 mm · 12.000 RPM |
| Numeric range | en dash, no spaces | 12.000–40.000 RPM · 1–3 iş günü |
| Decimal mark | the point, as on the drawing (`0.01`), in every language | ±0.01 mm |

The decimal point is a decision, not an oversight: the site's numbers are
drawing values (tolerances, Ra, RPM) and read the way the drawing prints
them; Turkish prose would use the comma, the drawing does not.

---

## Spacing

4px base: `--tl-s1` 4 · `--tl-s2` 8 · `--tl-s3` 12 · `--tl-s4` 16 ·
`--tl-s5` 24 · `--tl-s6` 32 · `--tl-s7` 48 · `--tl-s8` 64.
`--tl-list-row` 34px is the shared FAQ/resource row rhythm.

Horizontal spacing inside a band is **child padding**. It is never a master
gap and never a margin on a grid item — both move a real axis.

---

## Border radius

```
--tl-radius: 0            corner radius, everywhere, no exception
--tl-radius-round: 50%    only where the element IS a circle
```

Corner radius is zero across the public system, matching `--radius: 0rem` in
`src/index.css`. `--tl-radius-round` is a **shape**, not a rounded corner, and
is limited to elements that are a disc by drawing convention: the notary seal,
the EN 10204 grade badge, the avatar disc.

Removed in Phase 02: the arbitrary 3px on the hero measurement labels,
tolerance frames and datum symbol.

---

## Motion

One easing curve for the whole system:

```
--tl-ease-out: cubic-bezier(.16, 1, .3, 1)
--tl-dur-micro .22s   --tl-dur-short .35s   --tl-in .62s   --tl-step 65ms
```

**Motion never changes geometry.** Only `transform`, `opacity`, `clip-path`
and `filter` are animated. No rule in the motion layer touches width, height,
padding, border or grid, so the grid is identical during and after animation.
Any element whose position is *compared* with another element's animates by
opacity alone — a translate would make an alignment contract time-dependent.

`prefers-reduced-motion: reduce` disables animation and transition inside
`.tl-root` entirely, and the page is complete without JavaScript.

---

## Focus and selection

```css
:focus-visible → 2px solid currentColor, 4px offset
::selection    → --tl-paper background, --tl-black text
```

---

## Depth

The public sheet has no z-stack of its own beyond the hero's local layering
(image → blend → ground → dimension lines → labels → copy → passport). Global
layers live in `src/styles/z-index.ts`; do not introduce a z-index outside it.
