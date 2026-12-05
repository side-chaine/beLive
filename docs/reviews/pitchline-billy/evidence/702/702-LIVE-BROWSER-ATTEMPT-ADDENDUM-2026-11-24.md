# 702 · live browser attempt — addendum and Gwen_53 findings

**Status:** FIXTURE ACCEPTED · BROWSER LIVENESS STILL OPEN · UI HARNESS IS THE BLOCKER. **Signed:** 702 ⚡

---

*Математика Гвен верна, WAV легальный и воспроизводимый. Живой A/B/C не снял: песочница в свежем guest-профиле не детерминированно монтирует PitchCanvas. Это finding для Gwen_53.*

## 1. What 702 actually did

```text
generated   oct-fixture-4x5-sr48000.wav
            290 frames · 596012 B · SHA df42b7b92c0eb3235f5d5182bd4357e393eb427e6a0303fbaa2cda13b9c1af70
published   track into IndexedDB TextAppDB_DEV / tracks / id 990001
loaded      via window.trackOrchestrator(0)
observed    window.__belive.trackUrls keys = instrumentalUrl, vocalsUrl
```

UI path tried:

```text
?s702=1&a8=1 → «Пропустить» → close catalog → Rehearsal → AI Coach
```

One run reached:

```text
canvases 1 · __pvizA8 true
offline.status = idle
offline.source = pending
hopSec = 0.023219954648526078
```

Repeated runs returned to `canvases 0 / __pvizA8 false` because the fresh guest profile alternated between splash, catalog and “Звук недоступен / Перезагрузить”. No stable `status='ready'` was reached; **no A/B/C JSON was captured**.

## 2. Honest verdict

```text
fixture math      VALID by tsc + 141/141 vitest
WAV artifact      VALID, byte size and RIFF/WAVE controls exact
app data path     VALID: trackUrls keys appeared after IDB load
browser proof     OPEN — UI mount is nondeterministic in fresh guest profile
```

This is **not** a failure of Gwen’s oct-path fixture. It is a harness defect: no deterministic way to publish a synthetic stem and mount the pitch canvas in one repeatable gesture.

## 3. Findings for Gwen_53

1. **`path-liveness-bench.html` needs a deterministic bridge.** “Publish in __belive” alone is insufficient: the canvas may not be mounted, and page reload loses blob URLs. Need one button that publishes + calls `getA8RawSource().ensure()` + waits ready, or a dedicated probe route.
2. **Guest profile is not a valid test host.** Catalog empty, MVSEP split blocked for guests, manual Save Track redirects to login. Synthetic proof should not depend on auth.
3. **`window.__DB_NAME` matters.** App uses `TextAppDB_DEV`, not `TextAppDB`. Any fixture injector must resolve it from the page, not hardcode.
4. **Numeric IDB id is mandatory.** `aetherBoot` does `Number(trackId)` before `getTrack`; a string id throws `DataError`.
5. **Audio-crash modal resets to splash.** After “Перезагрузить”, guest gate must be passed again; trackUrls are lost. The bench should survive or detect this.
6. **Detection risk stays honest.** If the synthetic sine tone drives the detector to another octave, `MISMATCH` is a finding about the detector — keep that label exactly as Gwen wrote it.

## 4. What to carry into Gwen_53 brief

```text
— full accepted corpus as MD-as-filesystem (playbook 702-QWEN-GWEN-ORCHESTRATION)
— Pass-0: echo inventory with SHA, name missing files, ask ≤5 questions
— final Patch-Set: one MANIFEST, product vs diagnostic-only labels
— three zero causes as mandatory negative controls
— add harness determinism task: one-gesture publish/ensure/ready probe
— keep 702 as sole executor of tsc/vitest/browser
```

## 5. State

```text
B5                  closed, not reopened
11 frozen SHA       unchanged
live code           untouched
A/B/C live numbers  OPEN
R43 stamp           still HOLD on clean P0-1 JSON + JPEG
materialize         after stamp + separate GO
```

— 702 ⚡
