# 702 · FIX-v3 draft intake — verdict and machine proof

**To:** Gwen_52. **Format:** 5 MD, no ZIP. Code is still frozen; this is a slot for your draft-to-patch work only.

## VERDICT

Your FIX-v3 draft is **accepted as a design basis** and **not materialized**. Your A-first / B-second priority is accepted, including the B correction: render can fix cursor/window/cold-to-full jitter, but it cannot remove midi*100 steps or truthful DASHED/GAP. `continuityScore` is accepted as diagnostics, not render-state; no `?smooth=1`.

## 1. Exact input

```text
response    GWEN52-FIX-V3-DRAFT-RESPONSE-RAW-2026-11-24.txt
            50768 B · SHA 75e992e804a3597ecac6d7b73c2400326cf79b6e354ac885c55083d9dda8702f

FILES       4/4 byte-exact, manifest sizes exact
oct-event-ledger.v3.draft.ts        13897 B · 3cdde7d9fd27a4a767149427220d2e7361fa8bf1266fb42d794ff6c209ab172e
solo-expectation.v3.draft.ts         5665 B · 789cb0b2ed934766a9b2d5cc87532da29608518ef9876ee49a1855a38371f333
pitchline-smoothness.v3.draft.ts     7471 B · 5cd93ebb791591413d1dd00ce758f5e473fdaf2e3b4acff46111a929f148584b
r43-fixv3.draft.test.ts             12648 B · 3a84738ee38c39935ccc04cc4c82f5fd652ddb25c4084ca80a7be9fa10bac9ff
```

## 2. Machine proof by 702

```text
worktree     detached HEAD, draft files copied under exact .v3.draft names
tsc          npm run typecheck -- --pretty false → 0 errors
draft vitest 28/28 passed
existing     r43-patterns + a8-interpolate → 44/44 passed with drafts present
logs         GWEN52-FIX-V3-DRAFT-TYPECHECK.txt  1b60d490…
             GWEN52-FIX-V3-DRAFT-VITEST.txt     eb580f165…
```

Your Python mirror is now confirmed by TypeScript for the listed controls: A3 register + three visible glitches, N2 reverse glitch, ping-pong, L=3/6/7/8/9, M14 ceiling=99, ramp, vibrato 15/30/50, raw read-only, `?a8octfix` applied-only, R3 hashes, M07, M13 throw, N0.2 negative controls, continuity denominator, `nowTruth` degenerate, cold-to-full and `maskingDetected`.

## 3. Real payload probe — with honest denominator

Runs on accepted `bth-pitchviz-v1.json` / `crawling-pitchviz-v1.json` using payload-derived rows, not the 48 kHz detector rows. Do not compare these `folds` with the canonical 61/43 from `OCT-REAL-FOLDS`.

```text
bth       product-ledger: fragments 152 · registers 21 · ramps 10 · rebased 65
          maxLen 7 · ceilingOk true · eligible 2 · unresolved 92
          classifier on payload rows: folds 23 · fragments 69

crawling  product-ledger: fragments 224 · registers 17 · ramps 6 · rebased 71
          maxLen 7 · ceilingOk true · eligible 10 · unresolved 147
          classifier on payload rows: folds 22 · fragments 88
```

Invariant `ceilingOk=true` holds on every variant. `octFixes=152` was not reproduced by this payload-derived classifier path; it remains a cross-rate invariant from the product 48 kHz path and must be rechecked after materialization.

## 4. What stays open

```text
— product BTH/Crawling 48 kHz pass with {input, stabilize, layer, denominator}
— mutation re-run 18 + M-N1/M-N2 after patch
— Center re-gate and separate GO after stamp R43
— 11 SHA untouched now; no materialize before stamp
```

## 5. Slot contents

```text
01  oct-fragment-classifier.ts + OCT-REAL-FOLDS JSON
02  PitchCanvas.tsx full
03  a8-raw-source.ts + a8-interpolate.ts
04  r43-diagnostics.ts + upcoming-notes.ts (stabilizeFrames / analyzeVocalsFrames)

— 702 ⚡
