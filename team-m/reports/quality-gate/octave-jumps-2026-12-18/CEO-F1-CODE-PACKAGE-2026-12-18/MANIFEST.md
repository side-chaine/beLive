# 702_1 → CEO · P0/P1 CODE PACKAGE · F1 · 2026-12-18

**Snapshot time (MSK):** 2026-12-18T16:16:07.859667+03:00
**Repo:** `/home/nikit/projects/beLive` · **branch:** `pitch-solutions-2026-12-10` · **HEAD:** `b44d2b1d22b6388338a87c1311f9c5a794def7c7`
**Dirty (tracked, excluding untracked):** 260 files total; `src/` dirty: 51
**Consistency:** PASS — HEAD, status hash and all copied file SHA re-checked before/after; no change during snapshot
**status hash:** `1bcf5c242522e5cd57a48b69f72d2b4519c8366c6a84360c88edeeba9e158102` (before) / `1bcf5c242522e5cd57a48b69f72d2b4519c8366c6a84360c88edeeba9e158102` (after)

Scope: read-only snapshot. No checkout/reset/stash/commit, no tests/experiments run, P2 excluded. All files copied byte-exact to `files/<path>`; SHA256 verified after copy. Dirty tracked files have `diffs/*.diff`.

## P0 — F1 code (working-tree versions, NOT HEAD)

| file | state | wt SHA256 | HEAD blob | size | role |
|---|---|---|---|---|---|
| `src/sandbox702/pitchline/f1-source.ts` | modified | `76a67a6bc29437d726f84bc0a7e2fb53578e7c78ee49305209c6d67b9349890a` | `f71f2b04562b7ce8a2029d5d43ec22f3234bedc4` | 5641 | F1 source of truth: ensureF1Source, F1_ALGORITHM_VERSION, f1SourceKey, buildF1Source |
| `src/sandbox702/upcoming-notes.ts` | clean | `ec4e4f900e7fbe27017e9396760c5ee1a1dd732a0d1b8e5c5e8c0f646045ccf4` | `4ce50f5e176b8aec1d4ffd902ea317ca540542a4` | 53089 | detector + stabilizeFrames (export at :405) + suppressOctaveSpikesDelete (:622) + optsKey |
| `src/sandbox702/pitchline/buildContour.ts` | clean | `6aad1aac756d01227d6acb11c9b005061f0327560131b549128bcccff249ee46` | `90db8ec51257e4b374662aa22d70deba5f63c55a` | 5540 | buildContour segments/notes (visualization/contour) |
| `src/sandbox702/pitchline/f1-precompute.service.ts` | modified | `b01a2a2c31bbe9c3f033bed2a9055f2027e2f5a4e8136897973ce6680938a446` | `3a288a0719a2e1b48cf284908d35cde9a030fa54` | 8443 | precompute service, lastKey, cache integration |
| `src/sandbox702/pitchline/f1-persistent-cache.ts` | modified | `5eb4228111ddc384f00eeb6989facc34eb88106a55466ae49c8fe92d01c92b9b` | `5b640a1640baf064e4da4cfdeb739cdf28d32002` | 5921 | persistent cache, buildF1CacheKey, algorithmVersion, identity |

`stabilizeFrames` — `src/sandbox702/upcoming-notes.ts:405`; `suppressOctaveSpikesDelete` — `:622`.

### Dirty P0 diffs

- `src/sandbox702/pitchline/f1-source.ts` — `src/sandbox702/pitchline/f1-source.ts | 3 +++
 1 file changed, 3 insertions(+)`; diff `diffs/src__sandbox702__pitchline__f1-source.ts.diff` SHA `10b0dbf7f6b92ce3a5fe7e9a7e908ee74fa3e6a207b414d7f1f21609b6757e89`
- `src/sandbox702/pitchline/f1-precompute.service.ts` — `src/sandbox702/pitchline/f1-precompute.service.ts | 32 +++++++++++++++++------
 1 file changed, 24 insertions(+), 8 deletions(-)`; diff `diffs/src__sandbox702__pitchline__f1-precompute.service.ts.diff` SHA `43aa12bd4515021751efe0f2c93b8e73e6603cdfdb46102121d079d2526898e7`
- `src/sandbox702/pitchline/f1-persistent-cache.ts` — `src/sandbox702/pitchline/f1-persistent-cache.ts | 24 +++++++++++++++++++++---
 1 file changed, 21 insertions(+), 3 deletions(-)`; diff `diffs/src__sandbox702__pitchline__f1-persistent-cache.ts.diff` SHA `5b2ac9830f502228f9d4455313ede3e40957856cfe2dad45652c8eba01c2d98e`

## P1 — tests, canonical metric/bundle, C2 freeze & manifests

| file | state | wt SHA256 | HEAD blob | size | role |
|---|---|---|---|---|---|
| `src/sandbox702/pitchline/__tests__/f1-source.test.ts` | clean | `29387f36e32dd0128f1ca7fdb4ecf82a228ecdac9329a580f7a06974e9765ea8` | `c031fe83d927b9e7898d084410be27d1047ed751` | 6043 | F1 source tests |
| `src/sandbox702/pitchline/__tests__/f1-persistent-cache.test.ts` | modified | `05c6d1e98be59a7418acf22e3ee0a39b2844e3318974d92c9c0b7430eb55ced6` | `7d897871b15eb6b3a7ebb4a149f2fc8ddd6723b3` | 5450 | persistent cache tests |
| `src/sandbox702/pitchline/__tests__/f1-precompute.service.test.ts` | modified | `ae64587afa4fa48a5cd11dff40afeea2bedd4a0cd99badb601ededd003aeba74` | `635aaa7f5dd9842e07938703f739e691d988ab83` | 9702 | precompute service tests |
| `src/sandbox702/__tests__/r2.test.ts` | clean | `129328d98af00a3a6d6d8399c38787c552e21cb55bae90974800c900bc7234bb` | `b7c3808b049643653a89d1f5a440b84c88871813` | 8547 | R2 / golden-related tests |
| `team-m/reports/quality-gate/octave-jumps-2026-12-18/vj_metric_v2.py` | untracked | `00416fd7775abfe5774882a4c916803a863e85b16ee8104244028398cae3c147` | `None` | 27221 | canonical VJ metric v2 |
| `team-m/reports/upper-fix-2026-12-17/scratch/build/base.mjs` | untracked | `5dcb1fe6ba236ef55093aaacee7d46e263382b6dcb0b79bdefa616d94138710b` | `None` | 34218 | canonical base bundle (detectFrameMidi/stabilizeFrames build) |
| `team-m/reports/quality-gate/octave-jumps-2026-12-18/C2-FREEZE-2026-12-18.json` | untracked | `96ba42b53ef30c38d3e6f159925a7aaebd3b13e1b36199d3267245c270da585d` | `None` | 2014 | C2 freeze (007) |
| `team-m/reports/quality-gate/octave-jumps-2026-12-18/007-C2-REVIEW-FREEZE-2026-12-18.md` | untracked | `db96141d83219afe913691a20a03bff82e39c861c63ee09527f471c5c6091d73` | `None` | 6840 | 007 C2 review/freeze |
| `team-m/reports/quality-gate/octave-jumps-2026-12-18/702_1-C2-D0-READINESS-2026-12-18.md` | untracked | `70d8c50325677fe9e2a826fe975de1a38876f0129b00d2f47802f3c6c9183bcc` | `None` | 23997 | C2 readiness report |
| `team-m/reports/quality-gate/octave-jumps-2026-12-18/702_1-C2-D0-READINESS-2026-12-18.json` | untracked | `2c54b24121f3abb55b03affdf47b50e32e93e35548d3a6b2919525d3ef899fb9` | `None` | 14236 | C2 readiness json |
| `team-m/reports/quality-gate/octave-jumps-2026-12-18/D0-BLIND-MANIFEST-2026-12-18.json` | untracked | `31422eee16bd260e13c9923eb1137441b240064c40563661cf7f153b7dd90671` | `None` | 12781 | D0 blind manifest |
| `team-m/reports/quality-gate/octave-jumps-2026-12-18/D0-ORCHESTRATION-MANIFEST-2026-12-18.json` | untracked | `83cbbc1b24eff0429972247320e43ac0fe60c0fcdf211209ccafe3721abf1408` | `None` | 9192 | D0 orchestration manifest |
| `team-m/reports/quality-gate/octave-jumps-2026-12-18/d0_predict.py` | untracked | `9df6b3f93c55897bcd42615ddff9e637b85c6fb664e05d24ebbdd3df6dde10f0` | `None` | 13859 | D0 prediction script (frozen) |
| `team-m/reports/quality-gate/octave-jumps-2026-12-18/D0-PREDICTION-SELFTEST-2026-12-18.json` | untracked | `231fbb7bb0f746959c1a280b85b1a01419c0665100ae68cbc670df9af65c7841` | `None` | 6457 | D0 prediction selftest |
| `team-m/reports/quality-gate/octave-jumps-2026-12-18/OCTAVE-JUMPS-PREREG-2026-12-18.json` | untracked | `cfea7d90fe0e99c7ad1bf4e9158e614c4c1958671743cfd717c844ce81026f94` | `None` | 7193 | octave jumps pre-reg |
| `team-m/reports/quality-gate/octave-jumps-2026-12-18/OCTAVE-REF-ANOMALIES-2026-12-18.json` | untracked | `826c4307fe3abbc6f5a05a5dbb7830551a97649e7ed3b684bb7659605b45e0cd` | `None` | 7425 | ref anomalies registry |
| `team-m/reports/quality-gate/octave-jumps-2026-12-18/VJ-CANON-BASELINE-2026-12-18.json` | untracked | `a8aec47cff74594f88e26d29b55781e202174bbebec67496ff49f3123113106f` | `None` | 110935 | canonical VJ baseline |
| `team-m/reports/quality-gate/octave-jumps-2026-12-18/OWNER-LABELS-PROPOSAL-2026-12-18.md` | untracked | `77f8f8448823a3534f4d103ba8453b6815946072b14fc42a30f05a4c124f7991` | `None` | 6439 | OWNER labels proposal (C1 pending) |

## Untracked files

- count: **2027** regular files, **888.8 MB**; full list with SHA256: `untracked-files.jsonl`
- `team-m/` is untracked in this repo; snapshot includes the P0/P1 `team-m` artifacts in `files/` and hashes all untracked regular files separately.

## Files in package

- `MANIFEST.json` — machine manifest (all fields, hashes, diffs, untracked summary)
- `files/...` — byte-exact snapshot of P0/P1 files
- `diffs/...` — `git diff` for dirty tracked files
- `untracked-files.jsonl` — path/size/sha256 for all untracked regular files
- `SHA256SUMS.txt` — hashes of package files

*702_1, read-only. Snapshot consistent; repo not modified.*
