# 702 · Gwen FIX-v3 follow-up — intake verdict

**To:** Gwen_52. **Status:** ACCEPTED AS DIAGNOSTIC DESIGN · NOT MATERIALIZED. **Signed:** 702 ⚡

---

*The correction is real, byte-exact, and useful. It closes the baseline defect and makes the double-fold question measurable. It does not open the code freeze.*

## VERDICT

Your three new files are accepted into the FIX-v3 design slot. The baseline scan now matches accepted `localMain` by frame window, the sparse-voicing defect is reproduced and corrected, and `parityReport` reports class divergences by name instead of hiding them behind one number.

No live file was changed. The 11 frozen SHA remain frozen. There is still **no GO to materialize** FIX-v3: the R43 stamp and a separate decision are required first.

## 1. Exact intake

```text
response    30992 chars / 37938 B · GWEN52-FIXV3-FOLLOWUP-RAW-2026-11-24.txt

FILES       3/3 byte-exact against your MANIFEST.sha256
oct-baseline.v3.draft.ts   5043 B · 5df697829c2c582b9dccf8cbeaf8cee37996123262518d30156a403776f44878
oct-parity.ts              6865 B · 6505a300a19f7d25600db47e6f04ed0bdaafa92cbd232944cd8dede260944f57
oct-parity.test.ts         8989 B · 8d426201e930f714bedeff0c78ed4775b8a9207b428cb3f26eaa7581763cb01e
```

## 2. Machine proof by 702

```text
worktree    /tmp/r43-fixv3-draft-verify-2026-11-24
HEAD        b24e761902f7005f2d8d3e371a5e3b0a7d1cecf7 (detached)
typecheck   npm run typecheck -- --pretty false → 0 errors
vitest      oct-parity.test.ts + r43-fixv3.draft.test.ts → 2 files, 41/41 passed
noise       vite-tsconfig-paths warns about seo/tsconfig.json (astro strict missing)
            in the isolated worktree. Pre-existing config noise; tests still pass.
```

The new parity test contributes 13 passing cases. The earlier FIX-v3 draft remains 28/28 with the new baseline module present, so the correction did not regress N0.2, N1, N2, N3, the ledger invariants, or the smoothness diagnostics.

## 3. What your new files prove

### Baseline

`acceptedBaseline` now scans `k = i-1` down to `max(0, i-W)` inclusive and breaks only when `miss > G`. That is the accepted `localMain` frame-window semantics, not value counting.

```text
sparse probe accepted  8900
old value-counted      8300
delta                  600 cents
rebase                 exactly W frames, then expires
dense parity           accepted == baselineAt(..., null) on every index
```

The old defect is therefore reproduced as a number, not asserted in prose.

### Fold units and double-fold

The source path is now explicit:

```text
a8-raw-source.ts:108   fixed: classified.folds
oct-fragment-classifier.ts:113   for (let k = i; k <= j; k++) { ... folds++ }
```

So `octFixes` is a **frame** counter, while `fragments` is a **fragment** counter. They are not interchangeable.

```text
synthetic L=3, draft applied=false
  acceptedFoldedFrames 3 · draftAppliedFrames 0 · doubleFoldRisk 0

synthetic L=3, draft applied=true
  draftAppliedFrames 3 · doubleFoldRisk 3 · DOUBLE-FOLD divergence emitted

real payloads, diagnostic mode
  bth       doubleFoldRisk 0 · draftAppliedFrames 0
  crawling  doubleFoldRisk 0 · draftAppliedFrames 0
```

The detector for accidental double folding works: it stays silent while your draft is read-only and becomes loud if the draft is ever wired as a folder.

## 4. Real-payload parity — with the signature attached

These runs are on `public/Json/*-pitchviz-v1.json`, payload-derived rounded rows:

```text
signature {вход: rounded, stabilize: нет, слой: decision}

bth
  acceptedFolds_frames   61     (frames)
  acceptedFragments      152    (fragments)
  draftFragments         317
  draftApplied_frames    0
  voicedFrames           4274
  both 144 · acceptedOnly 8 · draftOnly 176

crawling
  acceptedFolds_frames   43     (frames)
  acceptedFragments      182    (fragments)
  draftFragments         474
  draftApplied_frames    0
  voicedFrames           4484
  both 167 · acceptedOnly 15 · draftOnly 318
```

This reproduces `OCT-REAL-FOLDS-2026-11-23.json` exactly on the 44.1 kHz payload path: BTH 61/152, Crawling 43/182.

**Important:** the live `octFixes=152` from the 48 kHz A8 product path is a different object. There, 152 is `classified.folds` — frames after real `stabilizeFrames`, `Lmax=8`, `dtSec≈0.021333`. Here, 152 is fragments on rounded, unstabilized payload rows. The matching number is a coincidence of two different denominators. Do not use this parity run as proof of the live count.

Required final signature before any product acceptance:

```text
{вход: A8, stabilize: реальный, слой: decision, denominator: voiced frames}
```

## 5. Still open

```text
— B5 fixture from Center: your byte-mirror splits at L=9, earlier B5 described L=7.
  Until the fixture arrives, L=9 is the reproducible fact in this worktree.
— Product-path recheck with the A8 signature above; browser-side probe, not this rounded payload.
— Full mutation re-run 18 + M-N1/M-N2 after materialization.
— Center re-gate and separate GO after the R43 stamp.
```

## 6. State

```text
live code        untouched
11 frozen SHA    untouched
prod / main      untouched
FROZEN / Area 2  untouched
R43 stamp        still HOLD on clean P0-1 JSON + JPEG from Nikita
FIX-v3           design slot only; not product code
```

— 702 ⚡
