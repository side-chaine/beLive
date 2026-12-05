# 702 · live A receipt — BTH accepted

**Source:** Nikita browser run · URL A · 2026-11-24 23:55 GMT+3. **Status:** CANONICAL P0-1 MATCH. **Signed:** 702 ⚡

---

## Raw receipt

```json
{"href":"http://localhost:3000/beLive/?s702=1&a8=1","status":"ready","progress":100,"stats":{"total":9191,"voiced":7200,"nullF0":1991,"singletons":5,"shortRunFrames":5,"runs":68,"dtSec":0.021,"octFixes":152},"octFixes":152,"hopSec":0.022,"source":"offline"}
```

## Verdict

```text
status      ready
progress    100
source      offline
total       9191
voiced      7200
nullF0      1991
octFixes    152
```

This is the canonical P0-1 BTH object. The live product path is alive and reports the expected `octFixes=152` as frames, not fragments.

## Important dt observation

```text
stats.dtSec  0.021
raw.hopSec   0.022
true dt      ≈0.021333333 = 1024 / 48000
```

The published numbers confirm Gwen’s point: `stats.dtSec` is ms-quantized by `toFrames`, and `raw.hopSec` is not the true `hop/sampleRate` either. The signature must take true dt from `timeSec`, and reproduction of folds must stay on the product dt. Do not use the displayed `0.022` as a product-signature dt.

## What is still needed

```text
B  ?s702=1&a8=1&a8octfix=0
   expected octFixes=0, same voiced/nullF0/total

C  ?s702=1&a8=1&a8stab=0
   expected A/C difference in voiced/nullF0/runs/singletons, C.voiced <= A.voiced
```

Send the same JSON from B and C, then the A/B/C receipt is complete.

— 702 ⚡
