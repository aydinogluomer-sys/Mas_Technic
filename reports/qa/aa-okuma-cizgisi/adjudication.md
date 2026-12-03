# Implementer adjudication — A-A "Okuma Çizgisi"

Written by the implementing agent after the independent QA key's report
(`qa-report.md`, verdict DO NOT CLOSE on criterion 15 only). The QA key did
not make the call below, and this note does not change its verdict; it
records the implementer's reading so the owner can decide.

## D1 — the 13 RFQ guide rule outside the rich profile

**Finding (QA):** `.tl-rfq-probe::after` renders as a finished, static rule at
desktop widths when the window is shorter than 720 px or reduced motion is
on. Criterion 15 said "its probe line only on the rich profile".

**Reading:** the criterion wording was stricter than the approved design. The
approval defines reduced motion as the complete, measured state ("lines
drawn"), and its band table gives 13 a static tick off the rich profile. The
rule is a desktop layout element: it joins the caption to the drop zone where
the head column ends exactly at the drop. The rich profile only adds the
scroll-driven draw (`--rp`). Below 1181 px the columns no longer meet, so the
rule is hidden there. This intent is now written in `src/styles/landing-aa.css`
above the caption rules.

**Behaviour kept as is.** If the owner prefers the rule to exist only where it
is drawn, the change is one rule in `landing-aa.css` (hide `::after` by
default, show it inside the `AA_RICH_QUERY` block) plus a re-bank of
`landing-fullpage` at visual-1280 and visual-1440, whose reduced-motion
captures include the static rule.

## Performance after-run (`reports/performance/landing-after-aa.md`)

| profile | metric | before (aa-0) | after |
| --- | --- | ---: | ---: |
| mobile | LCP | 5928 ms | 1376 ms |
| mobile | CLS | 0.0047 | 0 |
| mobile | TBT≈ (upper bound) | 3323 ms | 3852 ms |
| desktop | LCP | 1304 ms | 424 ms |
| desktop | CLS | 0.0131 | 0 |
| desktop | TBT≈ (upper bound) | 403 ms | 511 ms |

Run-to-run spread of mobile TBT≈ is about ±400 ms (before: 3629 / 2970 /
3323; after: 3852 / 4168 / 3669).

**Where mobile TBT comes from** (4× CPU trace, same build):
- The first full layout of the landing is forced inside the header's sheet
  tracker effect (`Header.tsx`, `querySelectorAll("main [data-sheet-no]")` +
  `getBoundingClientRect`). It costs 1576 ms here against 1569 ms on the
  pre-redesign baseline build (`3c906c0`). It is pre-existing, and the layout
  would run anyway.
- Three late full relayouts are caused by web fonts arriving ("Fonts
  changed"): 139 + 484 + 182 ms. The font strategy is pre-existing.
- The redesign's own share: the first layout is about 240 ms longer (more
  SVG drawing in the DOM), and the shell's scrollable-region sweep now happens
  to run while a font relayout is pending (394 ms against 5 ms).

Lighthouse Performance ≥ 90 is therefore **not verified** on mobile. LCP and
CLS now pass comfortably. TBT is the blocker, and most of it predates this
work.

### What the first render actually costs (deterministic measurements)

- A settled full relayout of the landing costs **~0.1 s** at 4x CPU; the same
  relayout with a cold font cache costs **~1.9 s**. The first layout is
  expensive because every band's text is shaped for the first time, not
  because of grid or band geometry. Turning OpenType features or
  letter-spacing off changed nothing.
- `content-visibility: auto` on the bands below the hero cuts the first
  layout to ~0.3 s, but only if nothing measures inside the skipped bands.
  The shell's scroll-region sweep read `scrollWidth` on every element and
  forced them all back into layout. That is why the first experiment (pure
  CSS) made TBT worse.

### The change (`perf(landing)` commit after `2d28575`)

- `landing-aa.css`: `content-visibility: auto` with `contain-intrinsic-size:
  auto 900px` on every landing band except the header and the hero, outside
  the rich profile only (its ScrollTriggers measure band positions).
- `useScrollableRegionAccess.ts`: the sweep skips content the browser is
  skipping (`checkVisibility({ contentVisibilityAuto: true })`) and sweeps
  again on `contentvisibilityautostatechange`, when a band starts rendering.
- `e2e/helpers.ts` `freezeVisualState`: full-page captures paint skipped bands
  blank (08 and 09 came out empty at visual-768), so goldens render the whole
  sheet with `content-visibility: visible`.

| mobile profile (4x CPU, 150 ms RTT) | TBT≈ per run | median |
| --- | --- | ---: |
| before (`landing-after-aa`) | 3852 · 4168 · 3669 | 3852 ms |
| after, first measurement (`landing-cv-1`) | 1498 · 1842 · 1928 | 1842 ms |
| after, second measurement (`landing-cv-2`) | 1750 · 2018 · 2054 | 2018 ms |

LCP stays at ~1.4 s and CLS at 0. Desktop (rich profile) is unaffected: an
A/B of the sweep change on one build gave the same median (564 ms both
ways, five runs each).

Verified with the change: critical-1280 + critical-375 163/163, all visual
goldens unchanged (only `/teklif-al` in the .env-less archive build aside), deep
links `/#surec` … `/#iletisim` land on the header line at 390 and 1024
exactly as without the change.

**Still not verified:** mobile Lighthouse ≥ 90. Mobile TBT is now about half
of what it was; the remaining ~1.8 s is mostly script (React's first render
of the landing, framer, i18n) and the late web-font relayouts.

### A pre-existing flake, recorded so it is not blamed on this work

`shared-shell-accessibility` "keeps all 94 canonical full-shell routes…"
fails intermittently ("header must stay inside its host" / "footer must stay
in normal flow" on a random route). Measured under the same load: the
pre-branch build `d0a4714` failed 3 of 3 runs, HEAD without the change 2 of
3, HEAD with the change 2 of 3. It passes when the machine is quiet.

## Visual goldens

Re-banked in `53bfa49` from a clean `git archive HEAD` build after opening
every diff; the commit message lists the cause of each. Later fixed in `972b94d`:
`inner-hero-contact` printed the next seven dates from `new Date()`; the
capture now pins the page clock and the four baselines were re-banked. With
the owner's uncommitted edits in the build, `shell-footer-service` differs by
one antialiased row at 375/768/1280; on the clean build it passes.
