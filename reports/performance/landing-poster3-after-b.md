# Landing field-lab — poster3-after-b

2026-11-02T21:43:18.626Z · http://localhost:4199/ · median of 3 cold runs per profile · instrument: `scripts/perf-landing.mjs`

| profile | FCP ms | LCP ms | CLS | TBT≈ ms | transfer KiB | JS before load KiB |
|---|---:|---:|---:|---:|---:|---:|
| mobile | 1336 | 1768 | 0 | 5045 | 616 | 167.6 |
| desktop | 364 | 412 | 0 | 1060 | 771.1 | 163.3 |

Flags (first run of each profile): requested / before load / bytes

- mobile: three no · chat no · toasts yes (after load, 6 KiB) · landingRich no · gsap no · LCP element `img`
- desktop: three no · chat no · toasts yes (after load, 6 KiB) · landingRich no · gsap yes (after load, 45 KiB) · LCP element `img`

TBT≈ is an upper bound of Lighthouse TBT (window FCP → load + 6 s instead of FCP → TTI). CLS is the unwindowed sum.
