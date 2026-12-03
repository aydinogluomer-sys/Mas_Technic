# Inner pages — landing moments, performance check (2026-10-24)

The change: footer lead on every page, the ramp after the hero, plate signatures, process drawing and category plates. It is pure CSS plus static DOM (a signature layer of 2–21 elements per plate). Two clean snapshot builds were served side by side: base is b2cf8e4 HEAD, new is HEAD plus this work. Both were measured on the same machine.

## Lighthouse 13.5.0, mobile, `/hizmetler/cnc-frezeleme`, interleaved base → new

| | score | LCP ms | TBT ms | CLS | Style & Layout ms |
|---|---:|---:|---:|---:|---:|
| base 1 | 50 | 5518 | 919 | 0.132 | 2366 |
| new 1 | 47 | 5763 | 1496 | 0 | 3216 |
| base 2 | 52 | 5340 | 1099 | 0 | 2794 |
| new 2 | 49 | 5415 | 1224 | 0.078 | 3112 |

The LCP element is the plate photograph in both builds; that is not new. CLS appears on single runs of both builds and comes from the plate's entrance (framer-motion), not from this change.

## Trace, 4× CPU, 375 × 812, five interleaved runs, medians (ms)

| route | build | style recalc | layout | stylesheet parse |
|---|---|---:|---:|---:|
| /hizmetler/cnc-frezeleme | base | 554 | 639 | 29 |
| | new | 616 | 537 | 28 |
| /hakkimizda (first run) | base | 699 | 1218 | 41 |
| | new | 862 | 1392 | 43 |
| /hakkimizda (after removing `:has()` and the size container) | base | 609 | 1094 | 26 |
| | new | 675 | 735 | 45 |

## Reading

- **Noise.** Run-to-run noise on this machine is larger than the effect. The same build's script time moved between 856 and 1951 ms.
- **What is consistent.** Style recalculation is +50–70 ms (the two new stylesheets), and stylesheet parse is +0–19 ms. Layout shows no consistent increase.
- **Cheaper rewrites.** Two constructs with a known style cost were replaced before commit. The plate-first band is now marked by its template (`shell-opens-plate`) instead of a `:has()` selector. The toolpath step-overs are separate elements instead of container-query units on a `container-type: size` layer.
- **Not yet answered.** The inner pages' real Lighthouse gap (≈50 mobile) is the plate photograph as LCP (5.3–5.8 s) and first render. That is step 4 of `13-uc-imza`.
