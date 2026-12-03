# Landing field-lab — poster3-after-a

2026-11-02T21:41:22.584Z · http://localhost:4199/ · median of 3 cold runs per profile · instrument: `scripts/perf-landing.mjs`

| profile | FCP ms | LCP ms | CLS | TBT≈ ms | transfer KiB | JS before load KiB |
|---|---:|---:|---:|---:|---:|---:|
| mobile | 1480 | 1692 | 0 | 4343 | 616 | 83.1 |
| desktop | 308 | 440 | 0 | 4459 | 771.1 | 122.4 |

Flags (first run of each profile): requested / before load / bytes

- mobile: three no · chat no · toasts yes (after load, 6 KiB) · landingRich no · gsap no · LCP element `img`
- desktop: three no · chat no · toasts yes (after load, 6 KiB) · landingRich no · gsap yes (after load, 45 KiB) · LCP element `img`

TBT≈ is an upper bound of Lighthouse TBT (window FCP → load + 6 s instead of FCP → TTI). CLS is the unwindowed sum.
