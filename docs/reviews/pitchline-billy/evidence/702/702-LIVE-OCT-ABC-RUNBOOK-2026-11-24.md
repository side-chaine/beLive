# 702 · live octFixes A/B/C runbook

**For:** Nikita. **Mode:** you test in the browser, 702 does not touch the browser. **Primary track:** BTH already in the catalog, expected `octFixes=152`; synthetic WAV is only an empty-profile fallback with expected `20`.

---

## 0. Prepare

Use your **normal logged-in profile**, not guest. Guest mode blocks track save and makes the canvas mount unreliable.

WAV file:

```text
C:\Users\nikit\Downloads\oct-fixture-4x5-sr48000.wav
290 frames · 596012 B · SHA df42b7b92c0eb3235f5d5182bd4357e393eb427e6a0303fbaa2cda13b9c1af70
```

If the file is missing, tell me — I will regenerate it byte-identical.

## 1. Use BTH already in the catalog — primary path

The user profile already shows **Linkin Park — Breaking the Habit** with a `FULL` badge. No manual upload is needed.

1. In Catalog, click the **Linkin Park — Breaking the Habit** row (or its `+`/play control) to load it.
2. Close Catalog.
3. Click **Rehearsal**.
4. Open **AI Coach** (🤖) so PitchCanvas is mounted.
5. Wait for `offline.status === 'ready'`, then run the console snippet below.

Expected A count on this track is the canonical **`octFixes=152`**, not `20`.

## 1b. Synthetic WAV — only if the catalog is empty

Use this only when there is no BTH/FULL track available. It gives a clean, license-free track with a machine-known expected count.

1. Open: `http://localhost:3000/beLive/?s702=1&a8=1`
2. Catalog → **ЗАГРУЗКА** → **Ручная загрузка** → **Upload Track**.
3. **Instrumental required**: choose the WAV above.
4. **Vocals**: choose the **same WAV**.
5. **Save Track**.
6. Close catalog, click **Rehearsal**, then open **AI Coach** (🤖).

If you see `Звук недоступен → Перезагрузить`, click it and repeat this section.

## 2. URL A — product count

Open:

```text
http://localhost:3000/beLive/?s702=1&a8=1
```

Wait until ready. Paste into DevTools Console:

```js
(() => {
  const a = window.__pvizA8;
  if (!a || !a.raw || !a.raw.offline) return 'no __pvizA8.raw.offline — открой ?s702=1&a8=1 и AI Coach';
  const o = a.raw.offline;
  return {
    href: location.href,
    status: o.status,
    progress: o.progress,
    frames: o.frames,
    stats: o.stats,
    octFixes: o.stats && o.stats.octFixes,
    hopSec: a.raw.hopSec,
    source: a.raw.source,
    blended: o.blended
  };
})()
```

Expect:

```text
BTH track in catalog:
  status  ready
  source  offline
  octFixes 152
  hopSec ≈ 0.021333

Synthetic fallback:
  status  ready
  source  offline
  octFixes 20
  stats.total 290
  stats.voiced 290
  stats.nullF0 0
  stats.dtSec 0.021
  hopSec ≈ 0.021333
```

Copy the whole JSON and label it **A**.

## 3. URL B — fold off

Open:

```text
http://localhost:3000/beLive/?s702=1&a8=1&a8octfix=0
```

Wait ready, run the **same console snippet**.

Expect:

```text
octFixes 0
stats.total  = A.total
stats.voiced = A.voiced
stats.nullF0 = A.nullF0
```

If `octFixes` is not zero, or the denominator moved, that is a finding. Copy JSON as **B**.

## 4. URL C — stabilize off

Open:

```text
http://localhost:3000/beLive/?s702=1&a8=1&a8stab=0
```

This changes the cache key and forces recomputation — wait a bit longer. Run the same snippet.

Expect at least one of these to differ from A:

```text
voiced · nullF0 · runs · singletons
```

Additional rule:

```text
C.voiced <= A.voiced
```

If A and C are identical, stabilize was not proven. Copy JSON as **C**.

## 5. What to send me

Send three JSON blocks:

```text
A = {...}
B = {...}
C = {...}
```

plus any console warnings around `offline.status`, `decodeVocals`, `getTrack`, or `AETHER`.

## 6. Reading the result

```text
A.octFixes === 152 on BTH, or === 20 on the synthetic fallback
B.octFixes === 0
A.voiced === B.voiced
C differs from A in at least one frame-stat field
C.voiced <= A.voiced
```

If all true: **READ-FOR-STAMP** for path liveness on this synthetic fixture. This still does **not** prove BTH `octFixes=152`.

If `A.octFixes !== 20`: do not call it a bridge failure. The synthetic sine tone may have driven the detector to another octave; label it as a detector finding and send the JSON.

## 7. Optional console fallback — only if manual upload fails

If manual upload cannot save the track, paste the contents of:

```text
C:\Users\nikit\Downloads\_oct_fixture_inject.js
```

into the console **while on URL A after login**. It creates the synthetic WAV, writes the record into `TextAppDB_DEV / tracks / id 990001`, loads it through `window.trackOrchestrator(0)`, and publishes `trackUrls`. Then continue from step 1.7.

Important details already encoded there:

```text
DB name comes from window.__DB_NAME (TextAppDB_DEV in dev)
track id MUST be numeric (aetherBoot does Number(trackId))
do not use a string id — it throws IDB DataError
```

## 8. Boundaries

```text
no product code edit
no push / main / FROZEN / Area 2
this proves PATH LIVENESS, not BTH 152
full A8 signature with stabilizeVersion still needs stamp + separate GO
```

— 702 ⚡
