# 702_1 → CEO · F1 CODE SNAPSHOT R2 · 2026-12-18

**Snapshot time (MSK):** 2026-12-18T20:41:32.376063+03:00
**HEAD:** `b3d125d86dcc770d276d03f6d5ba57a1dedd4ad7` · branch `pitch-solutions-2026-12-10`
**Dirty tracked:** 261 (src 52); untracked files: 2032 (888.8 MB)
**Consistency:** PASS — HEAD/status hash and copied file SHA re-checked before/after
**status hash:** `23bbe31f6feaba9a654a3ec617508ec30d99c72a6b2fe530a29beeedd99cf180` before / `23bbe31f6feaba9a654a3ec617508ec30d99c72a6b2fe530a29beeedd99cf180` after

Scope: read-only snapshot; no checkout/reset/stash/commit; no experiments run. Includes P0/P1 code, sandbox timeline/analyzer files, canonical scripts, data index for 6 tracks.

## P0 — F1 code (working-tree versions)

| file | state | wt SHA256 | HEAD blob | size | role |
|---|---|---|---|---|---|
| `src/sandbox702/pitchline/f1-source.ts` | modified | `76a67a6bc29437d726f84bc0a7e2fb53578e7c78ee49305209c6d67b9349890a` | `f71f2b04562b7ce8a2029d5d43ec22f3234bedc4` | 5641 | F1 source: ensureF1Source, F1_ALGORITHM_VERSION, f1SourceKey, buildF1Source |
| `src/sandbox702/upcoming-notes.ts` | clean | `ec4e4f900e7fbe27017e9396760c5ee1a1dd732a0d1b8e5c5e8c0f646045ccf4` | `4ce50f5e176b8aec1d4ffd902ea317ca540542a4` | 53089 | detector + stabilizeFrames (:405) + suppressOctaveSpikesDelete (:622) + optsKey |
| `src/sandbox702/pitchline/buildContour.ts` | clean | `6aad1aac756d01227d6acb11c9b005061f0327560131b549128bcccff249ee46` | `90db8ec51257e4b374662aa22d70deba5f63c55a` | 5540 | buildContour segments/notes |
| `src/sandbox702/pitchline/f1-precompute.service.ts` | modified | `b01a2a2c31bbe9c3f033bed2a9055f2027e2f5a4e8136897973ce6680938a446` | `3a288a0719a2e1b48cf284908d35cde9a030fa54` | 8443 | precompute service, lastKey, cache integration |
| `src/sandbox702/pitchline/f1-persistent-cache.ts` | modified | `5eb4228111ddc384f00eeb6989facc34eb88106a55466ae49c8fe92d01c92b9b` | `5b640a1640baf064e4da4cfdeb739cdf28d32002` | 5921 | persistent cache, buildF1CacheKey, algorithmVersion, identity |

## P1 — tests, sandbox timeline, canonical scripts

| file | state | wt SHA256 | HEAD blob | size | role |
|---|---|---|---|---|---|
| `src/sandbox702/pitchline/__tests__/f1-source.test.ts` | clean | `29387f36e32dd0128f1ca7fdb4ecf82a228ecdac9329a580f7a06974e9765ea8` | `c031fe83d927b9e7898d084410be27d1047ed751` | 6043 | F1 source tests |
| `src/sandbox702/pitchline/__tests__/f1-persistent-cache.test.ts` | modified | `05c6d1e98be59a7418acf22e3ee0a39b2844e3318974d92c9c0b7430eb55ced6` | `7d897871b15eb6b3a7ebb4a149f2fc8ddd6723b3` | 5450 | persistent cache tests |
| `src/sandbox702/pitchline/__tests__/f1-precompute.service.test.ts` | modified | `ae64587afa4fa48a5cd11dff40afeea2bedd4a0cd99badb601ededd003aeba74` | `635aaa7f5dd9842e07938703f739e691d988ab83` | 9702 | precompute service tests |
| `src/sandbox702/__tests__/r2.test.ts` | clean | `129328d98af00a3a6d6d8399c38787c552e21cb55bae90974800c900bc7234bb` | `b7c3808b049643653a89d1f5a440b84c88871813` | 8547 | R2 tests |
| `src/sandbox702/pitchline/octave-bounce-analyzer.ts` | untracked | `47f68ff1d73628787afccc124d5ff0bd727bddd8b5c15d510fc8e8db993325ed` | `None` | 10576 | sandbox analyzer (702_1, OWNER GO 18:32) |
| `src/sandbox702/pitchline/__tests__/octave-bounce-analyzer.test.ts` | untracked | `625292c9e66dd9c4b0eeb61040e59c13414d0a43fb8383be3a2c48761a5d2668` | `None` | 3369 | analyzer tests |
| `src/components/pitchviz/PitchTimeline.tsx` | untracked | `2cafa8ec9526880b984d3c55a35162121033105d17d967fb2c933e0052d81e4b` | `None` | 7666 | sandbox ms timeline component |
| `src/components/pitchviz/PitchTimeline.module.css` | untracked | `1d34719f28ae300ebfaa6fbf20fb69ac0b79e5e68f7eede0095a43029c9f5eac` | `None` | 2683 | timeline css |
| `src/components/pitchviz/PitchFullscreen.tsx` | modified | `8eac81e4445c7f115b7b9a6f2faf7ad28c42f05bff6b3e7ce09ae2d4e4c71021` | `f3a483df3b3be427c34ae4172a903326776b3373` | 8546 | fullscreen: timeline + meta + export + hook |
| `src/components/pitchviz/PitchFullscreen.module.css` | modified | `39a8e0760c397ef0843c7af56d1c312b27beb27410b424f0eae110eb2ed1b477` | `c15fa50fb3bfe2e4ea35f9516e28db6f32229e0e` | 1789 | fullscreen css |
| `src/components/pitchviz/__tests__/pitch-fullscreen-timeline.test.tsx` | untracked | `750ad324df9a1359bd6c50f9db50284f26db18ebff5f7d54c3590f3a608b3db4` | `None` | 2047 | timeline wiring test |
| `team-m/reports/quality-gate/octave-jumps-2026-12-18/vj_metric_v2.py` | untracked | `00416fd7775abfe5774882a4c916803a863e85b16ee8104244028398cae3c147` | `None` | 27221 | canonical VJ metric v2 |
| `team-m/reports/quality-gate/octave-jumps-2026-12-18/vj_newtrack_check.py` | untracked | `28a8dd7b1b8ffbfbb355157ec02554ad1c45284b1b075d3a057d0f7114016251` | `None` | 4871 | canonical new-track check (702_1) |
| `team-m/reports/upper-fix-2026-12-17/scratch/build/base.mjs` | untracked | `5dcb1fe6ba236ef55093aaacee7d46e263382b6dcb0b79bdefa616d94138710b` | `None` | 34218 | canonical base bundle (detectFrameMidi/stabilizeFrames) |
| `team-m/reports/quality-gate/octave-jumps-2026-12-18/C2-FREEZE-2026-12-18.json` | untracked | `96ba42b53ef30c38d3e6f159925a7aaebd3b13e1b36199d3267245c270da585d` | `None` | 2014 | C2 freeze |
| `team-m/reports/quality-gate/octave-jumps-2026-12-18/OCTAVE-JUMPS-PREREG-2026-12-18.json` | untracked | `cfea7d90fe0e99c7ad1bf4e9158e614c4c1958671743cfd717c844ce81026f94` | `None` | 7193 | octave jumps pre-reg |
| `team-m/reports/quality-gate/octave-jumps-2026-12-18/OCTAVE-REF-ANOMALIES-2026-12-18.json` | untracked | `826c4307fe3abbc6f5a05a5dbb7830551a97649e7ed3b684bb7659605b45e0cd` | `None` | 7425 | ref anomalies |

## Data index (6 tracks)

`data-index.json` — F1 contour dump, timeline export, canonical vj-check, MorningDaw aux compare (where present); SHA256 for each.

## Files in package

- `MANIFEST.json`, `files/...`, `diffs/...`, `untracked-files.jsonl`, `data-index.json`, `SHA256SUMS.txt`

*702_1, read-only.*
