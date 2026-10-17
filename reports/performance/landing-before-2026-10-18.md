# Landing field-lab — before-2026-10-18

2026-10-17T21:54:55.145Z · http://localhost:4173/ · median of 3 cold runs per profile · instrument: `scripts/perf-landing.mjs`

| profile | FCP ms | LCP ms | CLS | TBT≈ ms | transfer KiB | JS before load KiB |
|---|---:|---:|---:|---:|---:|---:|
| mobile | 1180 | 5928 | 0.0047 | 3323 | 881.4 | 117.2 |
| desktop | 284 | 1304 | 0.0131 | 403 | 959.9 | 80.5 |

Flags (first run of each profile): requested / before load / bytes

- mobile: three no · chat yes (after load, 44 KiB) · toasts yes (after load, 6 KiB) · landingRich no · gsap no · LCP element `img`
- desktop: three no · chat yes (after load, 44 KiB) · toasts yes (after load, 6 KiB) · landingRich no · gsap yes (after load, 45 KiB) · LCP element `img`

TBT≈ is an upper bound of Lighthouse TBT (window FCP → load + 6 s instead of FCP → TTI). CLS is the unwindowed sum.
