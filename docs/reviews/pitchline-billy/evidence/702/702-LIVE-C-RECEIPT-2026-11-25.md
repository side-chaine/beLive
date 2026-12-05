# 702 · live C receipt — stabilize off, PASS

**Source:** Nikita browser run · URL C · 2026-11-25 10:12 GMT+3. **Status:** C CRITERIA SATISFIED. **Signed:** 702 ⚡

---

## Raw receipt

```json
{"href":"http://localhost:3000/beLive/?s702=1&a8=1&a8stab=0","status":"ready","progress":100,"stats":{"total":9191,"voiced":7007,"nullF0":2184,"singletons":21,"shortRunFrames":41,"runs":201,"dtSec":0.021,"octFixes":92},"octFixes":92,"hopSec":0.021,"source":"offline"}
```

## A / C comparison

| field | A (`a8=1`) | C (`a8stab=0`) | delta |
|---|---:|---:|---:|
| status | ready | ready | — |
| progress | 100 | 100 | — |
| source | offline | offline | — |
| total | 9191 | 9191 | 0 |
| voiced | 7200 | 7007 | **−193** |
| nullF0 | 1991 | 2184 | **+193** |
| singletons | 5 | 21 | **+16** |
| shortRunFrames | 5 | 41 | **+36** |
| runs | 68 | 201 | **+133** |
| dtSec | 0.021 | 0.021 | 0 |
| octFixes | 152 | 92 | **−60** |
| hopSec | 0.022 | 0.021 | display-only quantization |

Invariant holds in both modes: `voiced + nullF0 = 9191 = total`.

## Verdict

```text
C differs from A in voiced/nullF0/runs/singletons — YES (all four)
C.voiced <= A.voiced                              — YES (7007 <= 7200)
C.octFixes differs from A                         — YES (92 vs 152)
C.total === A.total                               — YES (9191)
```

Stabilize is live in the product path. With stabilize off the detector loses 193 voiced frames to nullF0, fragments runs almost 3× (68 → 201), raises singletons 5 → 21 and shortRunFrames 5 → 41, and drops octave fixes 152 → 92. This is the expected direction: stabilize suppresses short/noisy runs before octave classification.

The `hopSec` 0.022 → 0.021 change is the same ms-quantized display artifact already recorded in the A receipt. Do not use either value as true dt; true dt is `1024 / 48000 ≈ 0.021333333` from `timeSec`.

## Still open

```text
B  ?s702=1&a8=1&a8octfix=0
   expect octFixes=0, total/voiced/nullF0 unchanged from A
```

A/B/C is not complete until B is returned. No product edit, no push, no FROZEN touch.

— 702 ⚡
