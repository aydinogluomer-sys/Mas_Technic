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
work. Font loading (fewer faces, size-adjusted fallbacks so the swap does
not relayout) only trims the late relayouts; the experiment below shows the
first-render cost is script plus forced layout, so the real lever is less
work on first render (fewer nodes, later-mounted bands), not CSS.

### Experiment: CSS levers on the clean HEAD build (4x CPU, mobile)

Each variant injected at document start; three alternating runs for the two
that mattered. Single runs vary by about ±1 s, so only repeated pairs count.

| variant | TBT≈ (3 runs) | largest single layout |
| --- | --- | --- |
| baseline | 4296 · 3716 · 4158 | 1415 · 956 · 989 ms |
| `content-visibility: auto` on bands below the hero | 5582 · 4121 · 4619 | 539 · 307 · 267 ms |

`content-visibility` shrinks the first layout but raises TBT every time:
script time grows by about 1.3 s because the header sheet tracker
(`getBoundingClientRect` on every band) and the shell scroll-region sweep
(`scrollWidth` on every element) force the skipped bands to render again.
Removing all SVG, all grid templates, letter-spacing or aspect-ratio did not
move TBT beyond the noise either. TBT here is script plus forced layout, not
a CSS cost, so the next work is in JS: make the header tracker read cached
band offsets (IntersectionObserver on the bands instead of measuring all of
them), scope the scroll-region sweep to elements that can actually scroll,
and only then revisit `content-visibility`.

## Visual goldens

Re-banked in `53bfa49` from a clean `git archive HEAD` build after opening
every diff; the commit message lists the cause of each. Later fixed in `972b94d`:
`inner-hero-contact` printed the next seven dates from `new Date()`; the
capture now pins the page clock and the four baselines were re-banked. With
the owner's uncommitted edits in the build, `shell-footer-service` differs by
one antialiased row at 375/768/1280; on the clean build it passes.
