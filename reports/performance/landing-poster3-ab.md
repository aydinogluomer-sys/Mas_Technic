# Landing A/B — third-round posters, datum, travelling sheet number (2026-11-03)

`scripts/perf-landing.mjs`, cold first visits, 3 runs per profile per pass,
three interleaved passes (a, b: before first; c: after first).

- before = 7f9609d, clean worktree build, `vite preview` on 4195
- after = 50fd4ec, clean worktree build, `vite preview` on 4199

Raw: `landing-poster3-{before,after}-{a,b,c}.{json,md}`.

## TBT≈ (ms, upper bound; per run)

| pass | mobile before | mobile after | desktop before | desktop after |
|---|---|---|---|---|
| a | 6930, 5435, 6105 | 7876, 3959, 4343 | 703, 1076, 703 | 1093, 5198, 4459 |
| b | 4559, 4351, 6060 | 5014, 5184, 5045 | 544, 617, 532 | 1060, 1199, 682 |
| c | 8668, 9214, 7837 | 6377, 5841, 8573 | 1735, 1615, 1597 | 1774, 2008, 2374 |
| **median of 9** | **6105** | **5184** | **703** | **1774** |

LCP median of 9: mobile 1900 → 1844 ms, desktop 448 → 420 ms. CLS 0 in every run.

## Reading

- **Mobile:** on par; the spread inside each side (3.9–9.2 s) is larger than
  any difference between them. The machine drifts over a session (pass c is
  slower on both sides).
- **Desktop: a real cost.** The after build is slower in every pass, by about
  +0.4–0.5 s of TBT≈ pass for pass (a: 703 → 1093 at the fastest run, b:
  ~560 → ~1060, c: ~1620 → ~2010), with two outlier runs in pass a (5.2 s, 4.5 s).
  The rich profile (≥1181 × 720) is where the new work runs: 05's and 08's
  rows and labels each on the `--lead` timeline (5 + 5 rows, 13 labels, 12's
  three index columns), the datums and 12's leader (anchor positioning),
  three extension lines on their own `view()` timelines, the travelling
  index (sticky, a layer per band) and its ink animation through
  `timeline-scope` under a `:has()` selector.
- **Not yet isolated.** Next lever, measured one at a time: drop the
  `:has()` from the index-ink rule (a class on the band from `ShellBand`),
  then the per-label entrances (one animation on each label group instead of
  each label).
