# Landing field-lab — leads-base2

2026-10-19T19:09:47.213Z · http://localhost:4192/ · median of 3 cold runs per profile · instrument: `scripts/perf-landing.mjs`

| profile | FCP ms | LCP ms | CLS | TBT≈ ms | transfer KiB | JS before load KiB |
|---|---:|---:|---:|---:|---:|---:|
| mobile | 1020 | 1376 | 0 | 1373 | 564.7 | 121 |
| desktop | 252 | 376 | 0 | 701 | 787.2 | 230.6 |

Flags (first run of each profile): requested / before load / bytes

- mobile: three no · chat no · toasts yes (after load, 6 KiB) · landingRich no · gsap no · LCP element `img`
- desktop: three no · chat no · toasts yes (after load, 6 KiB) · landingRich no · gsap yes (before load, 45 KiB) · LCP element `img`

TBT≈ is an upper bound of Lighthouse TBT (window FCP → load + 6 s instead of FCP → TTI). CLS is the unwindowed sum.
