# Landing field-lab — ab-base2

2026-10-19T00:24:22.075Z · http://localhost:4192/ · median of 3 cold runs per profile · instrument: `scripts/perf-landing.mjs`

| profile | FCP ms | LCP ms | CLS | TBT≈ ms | transfer KiB | JS before load KiB |
|---|---:|---:|---:|---:|---:|---:|
| mobile | 1064 | 1396 | 0 | 1959 | 680.9 | 120.5 |
| desktop | 292 | 344 | 0 | 468 | 785.5 | 179.4 |

Flags (first run of each profile): requested / before load / bytes

- mobile: three no · chat no · toasts yes (after load, 6 KiB) · landingRich no · gsap no · LCP element `img`
- desktop: three no · chat no · toasts yes (after load, 6 KiB) · landingRich no · gsap yes (after load, 45 KiB) · LCP element `img`

TBT≈ is an upper bound of Lighthouse TBT (window FCP → load + 6 s instead of FCP → TTI). CLS is the unwindowed sum.
