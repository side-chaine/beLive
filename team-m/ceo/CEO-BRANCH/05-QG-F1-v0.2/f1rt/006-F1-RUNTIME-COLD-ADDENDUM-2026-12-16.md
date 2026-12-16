# 006 · F1 RUNTIME KNOWN-TRUTH · COLD-CONTEXT ADDENDUM · 2026-12-16

**Статус:** закрывает условие 1 verify 702_1 (`team-m/reports/quality-gate/702_1-F1-RUNTIME-VERIFY-2026-12-16.md`, SHA-256 `d61085c47f9fe1f4012673f58717752e9881915217eee1d8f2d601fc5ff86c47`, §5.1/§5.5, 009 (a)) — **cold-context прогон** `ensureF1Source`: свежий browser context на каждый SYN-кейс, **без raw pre-call**, только `ensureF1Source`. Внутри ensure реально исполнились `decodeVocals` + `analyzeVocalsFrames`. Fallback (B) не понадобился.
**Автор:** 006 · **Основание:** 007 (2026-12-16 ~21:15); design v0.2 (`0727ae15f700e1b52cb3734485fcb4a77dfbceee99fd50b4f9cfbbe546bb6fec`); warm canonical rerun `runId=20261216b` (`006-F1-RUNTIME-REPORT-2026-12-16.md` v3).
**Режим:** READ-ONLY для продукта (код/конфиги/`src/`/golden #1/rev 3.4 не менялись); артефакты — только `team-m/reports/quality-gate/f1rt/out/cold/` (gitignored; не в `src/`, не в git).

---

## 1. Метод

- **Скрипт:** `cold_addendum.mjs` · SHA-256 `c5dae5991927c2415a2cf250a55da7b00cfe057c13ad905d9777258c94cf382f` (= `cold-run.scriptSha`); `runId = 20261216c`; `trackId = f1rt-cold-SYN-xx-20261216c`; `generation: 1`; `opts: {chunkSec:0.25}`.
- **Изоляция:** на каждый кейс — новый browser context (`freshContext: true`) + явный `clearF1Source() / clearVocalsFramesCache() / clearDecodedCache()` на пустых кэшах (`cleared` все true). `pageUrl = http://localhost:3000/beLive/`, `locationSearch = ''`, `devDiagnostics = true`, `variant = 'Y'`, UA: `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/153.0.8010.12 Safari/537.36`.
- **Порядок (cold, БЕЗ raw pre-call):** `fetch WAV → Blob URL` → **`ensureF1Source({url: blobUrl, trackId, generation: 1, opts: {chunkSec: 0.25}})` — единственный F1-вызов до raw** → после возврата ensure: `analyzeVocalsFrames(blobUrl, {chunkSec: 0.25})` — ожидается cache-hit того, что ensure уже посчитал (тот же optsKey; `keysEqual: true`) → возвращённые frames сохраняются как raw для сравнения SHA с warm.
- **CDP-счётчик:** `Debugger.setBreakpointByUrl` на served `upcoming-notes.ts` (`lineNumber 195`, строка `const out = frames.map(...)` внутри `stabilizeFrames`) — считает вызовы `stabilizeFrames` во время cold-вызова; ожидание `stabilizeHits == 1`, pause function == `stabilizeFrames`.
- **Сравнение с warm** (`runId=20261216b`, `out/SYN-xx/…`): `rawShaCold == rawShaWarm`; `frames` / `contour` SHA cold == warm; JSON-equality. Ассерты: wavSha==manifest, counts, identity 48000/1024/2048/gen 1, variant Y, locationSearch '', keysEqual, trackUrlsReady null, events 0, cleared all true, rawAfterEnsure cache-hit.

## 2. Результаты (12/12)

| ID | trackId | fetch мс | **ensure (cold) мс** | rawAfterEnsure мс | stabilizeHits | rawSha cold==warm | framesSha eq | contourSha eq | warm raw / warm ensure мс | cold raw sha16 |
|---|---|---:|---:|---:|---:|---|---|---|---|---|---|
| SYN-01 | `f1rt-cold-SYN-01-20261216c` | 75 | **2099** | 0 | 1 | true | true | true | 1698 / 4 | `146041900bb5e4e8` |
| SYN-02 | `f1rt-cold-SYN-02-20261216c` | 32 | **874** | 0 | 1 | true | true | true | 729 / 3 | `70ff834e5bfe7470` |
| SYN-03 | `f1rt-cold-SYN-03-20261216c` | 11 | **141** | 0 | 1 | true | true | true | 112 / 3 | `9c901fe30ca51ab6` |
| SYN-04 | `f1rt-cold-SYN-04-20261216c` | 14 | **264** | 0 | 1 | true | true | true | 223 / 3 | `c4f59f24a684a78f` |
| SYN-05 | `f1rt-cold-SYN-05-20261216c` | 23 | **549** | 0 | 1 | true | true | true | 464 / 3 | `5c35cffb92f5a001` |
| SYN-06 | `f1rt-cold-SYN-06-20261216c` | 27 | **549** | 0 | 1 | true | true | true | 467 / 3 | `3fe8ac0d47726294` |
| SYN-07 | `f1rt-cold-SYN-07-20261216c` | 24 | **560** | 0 | 1 | true | true | true | 478 / 3 | `13bed6e9743f1d58` |
| SYN-08 | `f1rt-cold-SYN-08-20261216c` | 20 | **438** | 0 | 1 | true | true | true | 334 / 3 | `a18a371a1530dab5` |
| SYN-09 | `f1rt-cold-SYN-09-20261216c` | 31 | **860** | 0 | 1 | true | true | true | 716 / 4 | `811dfc482d472e6e` |
| SYN-10 | `f1rt-cold-SYN-10-20261216c` | 14 | **18** | 0 | 1 | true | true | true | 10 / 2 | `d00b412a2011da76` |
| SYN-11 | `f1rt-cold-SYN-11-20261216c` | 21 | **325** | 0 | 1 | true | true | true | 354 / 3 | `d3577a7f00905073` |
| SYN-12 | `f1rt-cold-SYN-12-20261216c` | 18 | **342** | 0 | 1 | true | true | true | 277 / 3 | `8b51dd0efce85cc5` |

- **Ключевое:** `ms.ensure` (cold) = **18–2099 мс** (Σ 7019), т.е. ≈ warm raw (10–1698 мс, Σ 5862) + небольшой оверхед; в warm rerun `ensure` был 2–4 мс (cache-hit analyze после raw pre-call). После ensure `analyzeVocalsFrames` — **0 мс** во всех 12 (**cache-hit**) и её raw SHA == warm raw SHA **12/12** → ensure сам выполнил decode+analyze.
- **Ассерты cold-run:** `allPassed: true`, failures []; wavSha12 12/12; countsOk 12/12; stabilizeHitsOne 12/12; pauseFunctions 12/12; rawShaColdEqWarm 12/12; framesShaColdEqWarm 12/12; contourShaColdEqWarm 12/12; trackUrlsReadyNull 12/12; readyEventsZero 12/12.
- **Изоляция (cold):** `trackUrlsReady == null` 12/12; события `belive:track-urls-ready` == 0 12/12; `idbTotalRecords == 0` 12/12; `cleared` все true 12/12; `keysEqual` 12/12; `evalAttempts == 1` 12/12 (retry не потребовался). `pageErrors: 0` 12/12; `consoleErrors`: `401 Failed to load resource` (dev auth refresh, ресурс-load, не F1-ошибка) в 9/12 (в warm — 10/12; см. основной отчёт §3).
- **Timestamps:** started `2026-12-16T18:20:38.615Z` → ended `2026-12-16T18:21:16.582Z`; `evalAttempts` — см. выше.

### TREE-ID (cold-run)

- before: branch `pitch-solutions-2026-12-10`, head `37f3240` (`37f324059dd51200e5c0fd7bff9b0ad76692be74`), dirty 466, `src` porcelain **82**
- after: branch `pitch-solutions-2026-12-10`, head `e07b10b` (`e07b10bcaa9a619a9717b0ae71296692b1b7fdcb`), dirty 465, `src` porcelain **82**
- **Примечание:** HEAD изменился во время cold-прогона внешним `_h`-снимком 007 (`37f3240` → `e07b10b`; изменён только `team-m/HANDOFFS/HANDOFF-CURRENT.md`; `git diff 37f3240 e07b10b -- src/` пуст; `src` porcelain 82 → 82). Артефакты cold — gitignored, на коммит не влияют; served/source SHA модулей совпадают с warm.

## 3. Вывод — что доказывает

- **Cold `ensureF1Source` исполнил decode + analyze сам:** время ensure 18–2099 мс (сопоставимо с warm raw + 3–10 мс), тогда как warm ensure был 2–4 мс (cache-hit); после ensure `analyzeVocalsFrames` — 0 мс cache-hit, и её raw SHA == warm raw SHA 12/12; `F1Source.frames/contour` SHA cold == warm 12/12.
- ⇒ Заявление «`ensureF1Source` end-to-end: decodeVocals → analyzeVocalsFrames → stabilizeFrames → buildF1Source → buildContour» **подтверждено** (cold-context addendum). Warm rerun (20261216b) остаётся валидным warm-путём: в нём `decodeVocals` (pcmCache) и `analyzeVocalsFrames` (vocalsFrameCache) внутри ensure были cache-hit из-за raw pre-call (keysEqual 12/12) — теперь квалифицировано явно.
- **Числа не менялись:** те же raw/frames/contour SHA; draft-оценка §4 — **11 PASS / 1 FAIL (SYN-08)**, overall draft FAIL (пороги §4 DRAFT, не gate / не QG PASS).
- **НЕ доказывает:** X, live-mic, perf/латентность, другие sr/hop, A/held-out; не QG PASS; не gate Phase 3b. **Ограничения:** один cold-прогон, 12 кейсов, dev :3000; served — 3/13 D1-база (10/13 без D1-базы, см. основной отчёт).
- Код/`src`/golden не тронуты; `src porcelain` 82.

## 4. SHA и артефакты

| Файл | SHA-256 |
|---|---|
| `cold_addendum.mjs` | `c5dae5991927c2415a2cf250a55da7b00cfe057c13ad905d9777258c94cf382f` |
| `out/cold/cold-run.json` | `4eeda23f23c8d74982f2908e996bff4de48b5a22514441451ae55b83234e4a97` |
- `out/cold/SYN-xx/{raw-frames,f1-frames,f1-contour,call-meta}.json` (×12; SHA cold == warm для raw/frames/contour — см. `call-meta.json.sha256` и таблицу §2).
- Ссылка: основной отчёт v3 `team-m/reports/quality-gate/f1rt/006-F1-RUNTIME-REPORT-2026-12-16.md` (+`.json`); verify 702_1 `702_1-F1-RUNTIME-VERIFY-2026-12-16.md` `d61085c4…`; warm canonical rerun — `out/r1-run.json` `3aa35c01…`.

— 006, 2026-12-16 (cold-context addendum)
