# 702 · live B receipt — fold off, PASS

**Source:** Nikita browser run · URL B · 2026-11-25 10:15 GMT+3. **Status:** NEGATIVE CONTROL SATISFIED. **Signed:** 702 ⚡

---

## Raw receipt

```json
{"href":"http://localhost:3000/beLive/?s702=1&a8=1&a8octfix=0","status":"ready","progress":100,"stats":{"total":9191,"voiced":7200,"nullF0":1991,"singletons":5,"shortRunFrames":5,"runs":68,"dtSec":0.021,"octFixes":0},"octFixes":0,"hopSec":0.021,"source":"offline"}
```

## A / B comparison

| field | A (`a8=1`) | B (`a8octfix=0`) | delta |
|---|---:|---:|---:|
| status | ready | ready | — |
| progress | 100 | 100 | — |
| source | offline | offline | — |
| total | 9191 | 9191 | 0 |
| voiced | 7200 | 7200 | 0 |
| nullF0 | 1991 | 1991 | 0 |
| singletons | 5 | 5 | 0 |
| shortRunFrames | 5 | 5 | 0 |
| runs | 68 | 68 | 0 |
| dtSec | 0.021 | 0.021 | 0 |
| octFixes | 152 | **0** | **−152** |
| hopSec | 0.022 | 0.021 | display-only quantization |

The entire frame-stat denominator is byte-for-byte identical to A. Only the octave-fix counter is zeroed. This is exactly what a clean negative control must look like: the switch removes the fold decision and nothing else.

## Verdict

```text
B.octFixes === 0                       — YES
B.total  === A.total                   — YES (9191)
B.voiced === A.voiced                  — YES (7200)
B.nullF0 === A.nullF0                  — YES (1991)
all other frame stats unchanged        — YES
```

`octFixes` is proven to be a real, switchable fold decision over voiced frames — not a fragment artifact and not a hardcoded counter. The `hopSec` 0.022 → 0.021 difference is the known ms-quantized display artifact; true dt remains `1024 / 48000 ≈ 0.021333333` from `timeSec`.

No product edit, no push, no FROZEN touch.

— 702 ⚡
