# 702 · live A/B/C final verdict — READ-FOR-STAMP

**Source:** Nikita browser runs · BTH in catalog · 2026-11-24 23:55 → 2026-11-25 10:15 GMT+3. **Status:** ALL CRITERIA SATISFIED. **Signed:** 702 ⚡

---

## Decision

```text
A  canonical product count        — ACCEPT (octFixes=152 on BTH)
B  negative control (fold off)    — ACCEPT (octFixes=0, denominator identical)
C  stabilize-off perturbation     — ACCEPT (all four frame stats move, C.voiced <= A.voiced)

A/B/C path liveness                — CLOSED
READ-FOR-STAMP                     — YES
```

No code change was needed. No FROZEN file, product source, push or deploy was touched. This is a read-only observation of the already-live product path.

## Raw receipts

```json
A {"href":"http://localhost:3000/beLive/?s702=1&a8=1","status":"ready","progress":100,"stats":{"total":9191,"voiced":7200,"nullF0":1991,"singletons":5,"shortRunFrames":5,"runs":68,"dtSec":0.021,"octFixes":152},"octFixes":152,"hopSec":0.022,"source":"offline"}
B {"href":"http://localhost:3000/beLive/?s702=1&a8=1&a8octfix=0","status":"ready","progress":100,"stats":{"total":9191,"voiced":7200,"nullF0":1991,"singletons":5,"shortRunFrames":5,"runs":68,"dtSec":0.021,"octFixes":0},"octFixes":0,"hopSec":0.021,"source":"offline"}
C {"href":"http://localhost:3000/beLive/?s702=1&a8=1&a8stab=0","status":"ready","progress":100,"stats":{"total":9191,"voiced":7007,"nullF0":2184,"singletons":21,"shortRunFrames":41,"runs":201,"dtSec":0.021,"octFixes":92},"octFixes":92,"hopSec":0.021,"source":"offline"}
```

## Criteria matrix

| criterion | expected | observed | result |
|---|---|---|---|
| A.octFixes on BTH | 152 | 152 | PASS |
| A.status / progress / source | ready / 100 / offline | ready / 100 / offline | PASS |
| B.octFixes | 0 | 0 | PASS |
| B.total === A.total | 9191 | 9191 | PASS |
| B.voiced === A.voiced | 7200 | 7200 | PASS |
| B.nullF0 === A.nullF0 | 1991 | 1991 | PASS |
| B other frame stats unchanged | yes | singletons 5, shortRun 5, runs 68 | PASS |
| C differs in voiced/nullF0/runs/singletons | at least one | all four | PASS |
| C.voiced <= A.voiced | yes | 7007 <= 7200 | PASS |
| C.total === A.total | 9191 | 9191 | PASS |
| voiced + nullF0 === total (all modes) | 9191 | 9191 | PASS |

## What the three modes prove

- **A** — the live product reports `octFixes=152` as frames on the canonical BTH track, not as fragments. Matches the accepted P0-1 object through the erratum `be8c923f…`.
- **B** — turning the fold off zeroes only the counter. The frame denominator is untouched to the field. `octFixes` is a real switchable decision over voiced frames, not a derived or hardcoded number.
- **C** — turning stabilize off moves 193 voiced frames into nullF0, fragments runs 68 → 201, raises singletons 5 → 21 and shortRunFrames 5 → 41, and lowers octave fixes 152 → 92. Stabilize is live and acts before octave classification.

`dtSec=0.021` and `hopSec=0.021/0.022` are display quantization, not the product dt. True dt stays `1024/48000 ≈ 0.021333333` from `timeSec`; fold reproduction stays on the product dt. Do not promote the displayed value into a signature.

## Package inventory

```text
702-LIVE-A-RECEIPT-2026-11-24.md     21011a94fc110e05ee06e0b7e8c60434f794ec078a61a229f93bddc7252cc804
702-LIVE-B-RECEIPT-2026-11-25.md     016fedfd39b02cebf012ae038e7be51db817dbbbff5acd7ba101d58cfc65bb0a
702-LIVE-B-RECEIPT-2026-11-25.json   35e917ac4d2f41e5ac2eeb6e6d7accbd60bc4622e180a6660bba2a0ea293ade2
702-LIVE-C-RECEIPT-2026-11-25.md     2977d466e4e04e63bba124ede2f67a32d3f2fe612a14ef9c355a437fe4aaf2e3
702-LIVE-C-RECEIPT-2026-11-25.json   28ce7d981eb595a2d838011d5940d4582ce9c17b1c8f56c36c921f00b5307d2f
```

## Boundaries — still standing

```text
READ-FOR-STAMP is not the stamp itself.
HOLD stamp = full P0-1 JSON + JPEG from Nikita. No new code circle before it.
A/B/C proves PATH LIVENESS on the live BTH track; it does not authorize:
  - product edit
  - push / main / FROZEN / Area 2
  - A/B dock experiment (?dock=0/1)
  - FIX-v3 / SOLO / onsets as new scopes
Separate console findings are NOT part of this verdict:
  - lyrics-events.ts:85 [GUARD] marker race logged every rAF
  - vocal-onset.service.ts:439 only 1/8 anchors found, linear fallback
  - auth refresh ERR_CONNECTION_CLOSED / AbortError in offline dev
```

— 702 ⚡
