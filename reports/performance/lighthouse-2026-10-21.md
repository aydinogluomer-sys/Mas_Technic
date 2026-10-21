# Lighthouse — landing baseline (2026-10-21)

Lighthouse 13.5.0 (`npx -y lighthouse@13.5.0`, performance category only), local Chrome, headless. The page is a clean snapshot build of 16de09d (HEAD with no owner edits) served by `vite preview`. Three runs per profile; the table shows the median. Desktop uses `--preset=desktop`; mobile uses the default (simulated 4× CPU, slow 4G).

| profile | score | FCP ms | LCP ms | TBT ms | CLS | Speed Index ms |
|---|---:|---:|---:|---:|---:|---:|
| desktop | **64** (62 / 64 / 66) | 841 | 1092 | 1152 | 0 | 2180 |
| mobile | **62** (62 / 61 / 64) | 2653 | 3659 | 1101 | 0 | 3585 |

**Target:** ≥ 90 on both (CLAUDE.md). It is not met on either profile.

## Where the time goes (run 2)

| | Style & Layout | Script evaluation | Other | Rendering |
|---|---:|---:|---:|---:|
| desktop | 3171 ms | 1008 ms | 993 ms | 204 ms |
| mobile | 2841 ms | 1919 ms | 1490 ms | 172 ms |

- **Desktop long tasks:**
  - `vendor-react`: first render, 425 ms at 0.9 s;
  - `vendor-gsap` and `landingRich`: 92–282 ms each, between 1.4 and 2.7 s. These are the rich layer's ScrollTrigger set-up.
- **Mobile long tasks:** mostly `vendor-react` (up to 516 ms), plus `Index` and `vendor-framer`.
- **Largest cost:** Style & Layout, on both profiles.

## Caveats

- **Weak CPU:** this machine's Lighthouse CPU benchmark is 557–598. A typical desktop is above 1000. Absolute numbers are therefore pessimistic. PageSpeed Insights on a deployed preview would read higher.
- **The cost structure is still real:** layout dominates, then first render, then the rich layer.
- **Different instrument:** `scripts/perf-landing.mjs` measures a different window and gives different absolute values (mobile LCP 1372 ms on the same day). Do not compare across the two instruments.

## Consequence

The 3D A-A hero (plan `13-uc-imza`, step 5) waits for this baseline to reach the target. A performance step comes before it, starting with the Style & Layout cost.
