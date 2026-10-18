# Landing field-lab — cv-2

2026-10-18T14:20:06.758Z · http://localhost:4173/ · median of 3 cold runs per profile · instrument: `scripts/perf-landing.mjs`

| profile | FCP ms | LCP ms | CLS | TBT≈ ms | transfer KiB | JS before load KiB |
|---|---:|---:|---:|---:|---:|---:|
| mobile | 1036 | 1428 | 0 | 2018 | 680.9 | 120.5 |
| desktop | 316 | 500 | 0 | 1246 | 785.5 | 230.2 |

Flags (first run of each profile): requested / before load / bytes

- mobile: three no · chat no · toasts yes (after load, 6 KiB) · landingRich no · gsap no · LCP element `img`
- desktop: three no · chat no · toasts yes (after load, 6 KiB) · landingRich no · gsap yes (after load, 45 KiB) · LCP element `img`

TBT≈ is an upper bound of Lighthouse TBT (window FCP → load + 6 s instead of FCP → TTI). CLS is the unwindowed sum.
