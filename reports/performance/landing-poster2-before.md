# Landing performance — poster2-before

Median of 6 cold runs per profile, two interleaved passes (base a → after a → base b → after b), `scripts/perf-landing.mjs` against clean snapshot builds.

| Profile | Metric | d49879a (round 1) | round 2 | Δ |
|---|---|---|---|---|
| mobile | fcp | 1096 | 1046 | -50 |
| mobile | lcp | 1532 | 1456 | -76 |
| mobile | cls | 0 | 0 | +0 |
| mobile | tbt | 2540.5 | 2675.5 | +135 |
| mobile | transferKiB | 612 | 612.9 | +0.9 |
| mobile | scriptKiBBeforeLoad | 142.8 | 143.7 | +0.9 |
| desktop | fcp | 288 | 302 | +14 |
| desktop | lcp | 442 | 434 | -8 |
| desktop | cls | 0 | 0 | +0 |
| desktop | tbt | 798 | 659.5 | -138.5 |
| desktop | transferKiB | 767 | 768 | +1 |
| desktop | scriptKiBBeforeLoad | 118.8 | 119.1 | +0.3 |
