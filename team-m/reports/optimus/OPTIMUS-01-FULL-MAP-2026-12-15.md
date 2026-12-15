# OPTIMUS-01 · FULL — КАРТА И ФАКТЫ · 2026-12-15

**Задача:** O-01 (первый заход Оптимуса). **Режим:** READ-ONLY; код/конфиг/git/golden не менялись; браузер/Playwright/тяжёлые прогоны не запускались.
**Канон-снапшот (живое чтение 2026-12-15):** ветка `pitch-solutions-2026-12-10` · HEAD `e0476d6` · DIRTY 455 · dev `http://localhost:3000/beLive/`.
**SHA-256 живых файлов (16 hex):** `PitchCanvas.tsx e3e10f7cd9637ad0` · `useLivePitchFeed.ts c8777aeccab6109b` · `RehearsalRail.tsx 7ffb56690dd4a890` · `PitchFullscreen.tsx e9bf3e15902de250` · `session-viewport.ts a6013bc5ea710429` · `upcoming-notes.ts ec4e4f900e7fbe27` · `f1-precompute.service.ts b01a2a2c31bbe9c3` · `f1-source.ts 76a67a6bc29437d7` · `PitchVizBridge.tsx 5d242130668c8294` · `Sandbox702Layer.tsx 14f0befc8e6530c5` · `perf-probe.ts c5697321e4fd9f2e`.
**Правило доказательств:** код — источник факта; всё, что не подтверждено кодом/артефактом, помечено `ГИПОТЕЗА`. Числа из golden помечены источником.

Масштаб данных (golden Phase 3a, `team-m/reports/phase3a-golden-2026-12-15/`): полный стем `Metallica - The Unforgiven II_vocals.mp3` → **18 583 кадра** (hop 1024 @48 kHz, 396.4 с); `layer-R`: voiced `midi != null` = **11 355**; при `conf>=0.5` (lineConfFloor F1) ≈ **9 898** (расчёт по `layer-R.ndjson`); `layer-L-stats.det.json`: med7nc `voicedIn 11355 → voicedOut 11315`, `gaps 40`, `jumpsBefore 1943 → jumpsAfter 186`, `rejected 0`. Оценка структуры F1-контура по golden-R с параметрами `variantContourParams(Y)` (`f1Params(48000,1024)`): ~1062 сегмента / ~415 нот (оценка автора, не замер runtime; `f1-source.ts:81-97`, `upcoming-notes.ts:803-832`).

---

## 1. Что такое «Full» — три разные поверхности (не путать)

| # | Название | Вход | Что реально делает | file:line |
|---|---|---|---|---|
| F-01 | **«весь трек»** (`wholeSong`) | кнопка в шапке PITCH «весь трек» | `openSurface('wholeSong')` → `surface='wholeSong'`; `viewport.requestMode('whole', level)`; рендер `PitchFullscreen` без `mode` → `mode='whole'`; внутренний `level='block'`; окно вьюпорта `[-0.3, tMax+0.3]` — **вся партия в одну ширину**; compact-полотно под оверлеем `paused` | `RehearsalRail.tsx:446-447,382-386,493-513,467`; `PitchFullscreen.tsx:31,77-79,86`; `session-viewport.ts:74-75` |
| F-02 | **⛶ Fullscreen PitchLine** (`practiceFullscreen`) | кнопка ⛶ в плавающем зуме | `openSurface('practiceFullscreen')` → `viewport.requestMode('practice', level)`; `PitchFullscreen mode='practice'`, `level`=текущий (`word/line/block`); окно **следует за курсором** (span 1.5/8/40 с), НЕ вся партия; заголовок «Пич · вся партия» и футер «полный контур: вся партия в одной ширине» — **подпись не совпадает с поведением** | `RehearsalRail.tsx:489-490,514-537`; `PitchFullscreen.tsx:49,56-62,78,91-95`; `session-viewport.ts:71-76` |
| F-03 | Dev-песочница `LineV2Layer` | `?linev2=1` + `?s702=1` | только developer-диагностика, не продукт | `Sandbox702Layer.tsx:65,213-216`; `dev-diagnostics.ts:37-39` |

**Дополнительно (важно для «Full»):**
- F-04 · `PitchFullscreen` — портал в `document.body` (`createPortal`, `PitchFullscreen.tsx:98`) из-за `backdrop-filter` у рейла (комментарий :44-45).
- F-05 · Обе поверхности — **один и тот же `PitchCanvas`**; различие только в `mode`/`level` вьюпорта и `perfTag` (`'whole'`/`'practice'`), `PitchFullscreen.tsx:77-89`.
- F-06 · `RehearsalRail` — **продукт**, не песочница: `Sandbox702Layer` теперь `enabled = testMode || active` без гейта `?s702=1` (комментарий «MP-04», `Sandbox702Layer.tsx:74-77`); `PitchVizBridge` монтируется в репетиции без гейта `?s702` (`App.tsx:342`, комментарий строкой выше устарел).
- F-07 · Побочный эффект: `Sandbox702Layer` при `enabled` пишет `root.dataset.s702='on'` **безусловно** (`Sandbox702Layer.tsx:151`), а `PitchCanvas.draw()` считает `clean = dataset.s702==='on'` (`PitchCanvas.tsx:748`). Значит **в обычной репетиции (без `?s702=1`) `clean=true`**. Следствия в §4 (H-04).

---

## 2. Поток данных в Full: источник → store → payload → canvas → draw

### 2.1 Источники Reference (конкурирующие)

| Источник | Кто строит | Каденция | Формат f0 | Включается когда | file:line |
|---|---|---|---|---|---|
| **F1 contour** (authoritative для отрисовки) | `installF1Precompute()` на boot слушает `belive:track-urls-ready` → `processReady` | один раз на трек/generation (или из IDB-кэша) | `f0Cents = midiF*100` (сырой float, без квантования; snap ±6 полутонов в stabilize) | всегда, если совпали trackId/generation/url; `f1Reference!=null` | `main.tsx:30`; `f1-precompute.service.ts:112-251,257-263`; `f1-source.ts:58-78,134-185`; `upcoming-notes.ts:405-446` |
| **Offline-контур полного стема** (`useLivePitchFeed`) | фоновый эффект, `analyzeVocalsFrames(url,{chunkSec:0.25})` | один раз на `(trackId|url)`; опрос интервалом 500 мс | `f0Cents = midi*100` (**квантован по полутону!**), затем med7nc | после завершения анализа | `useLivePitchFeed.ts:55-74,366-393`; `upcoming-notes.ts:882-913` |
| **Bridge live** (`PitchVizBridge` → `pitchViz.store`) | движок на vocalReferenceTap, `publish()` | таймер **60 мс** (`PUBLISH_MS`) | `midi*100` (toFixed(1)) по ctx-времени; буфер `BUFFER_MS=600000` | всегда в репетиции, пока буфер не пуст | `PitchVizBridge.tsx:35-36,133-156,265-304,449` |
| **TON·LAB** (`useTonStore`) | `toneFrames` | по изменению fingerprint | `midi*100` | если выбран TON·LAB ref | `useLivePitchFeed.ts:226-274,480-486,520-528` |

**Кто побеждает в `useLivePitchFeed.pull()`** (подписка на стор, `useLivePitchFeed.ts:309-358`):
- `base = _offlineFrames.length > 0 ? _offlineFrames : st.ref` (`:334`), `baseSr = 1000` для offline, иначе `meta.sr` (`:335`);
- `line = applyReferenceLine(base, baseSr)` — **med7nc по всему base** (`:336`, `reference-line-feed.ts:71-148`, `reference-line.ts:110-191`);
- `setData(withPresentation({...}))` (`:337-353`), `meta.sr=baseSr`, `meta.live=true`, `draw.jumpCents=600` для offline (`:346`); `markReferenceLineFeed('bridge', t0)` (`:354`).
- `pull()` возвращается без работы, только если `st.meta?.writer !== 'bridge' && !st.bridge` (`:313`) — т.е. при живом бридже выполняется на **каждом** `setState` стора.
- Сигнатура: `sig = ${st.publishedAt}:${_offlineFrames.length}:${_offlineKey}` (`:315`); **любой** `publishBridgeState`/`publishVoice`/`publish` меняет `publishedAt=Date.now()` (`pitchViz.store.ts:129,134,145,164,172,183,187,192`) → сигнатура меняется → пересчёт.

**Кто реально рисуется в Canvas:**
- F1 приоритетен: `if (showRef && f1Reference) paintF1Reference(f1Reference)` (`PitchCanvas.tsx:1472-1474`);
- иначе — ветка `paint(rf)` + `paintNotes(buildNotes(toSeg(wideRef)))` (`:1478-1503`);
- `showRef` вычисляется из `presentationMode` (`:1470`), а тот — из `presentationFromData` (`RehearsalRail.tsx:76-94`) при `f1Reference != null` → `referenceReady=true` (`:87`).
- Рот-арбитраж explicit/F1: `referenceArbitration` (`RehearsalRail.tsx:98-110`), `sessionPitchModel` (`:265-288`).

**Voice** (для полноты): `st.voice` из бриджа в `pull` (`useLivePitchFeed.ts:349`); плюс `tick()` (интервал 100 мс, `:578`) пишет локальные mic-кадры и в ветке 3 может подменить payload mic-only (`:558-574`) — см. H-06.

### 2.2 Каденции в Full (сводка)

| Событие | Период/триггер | Работа за раз | file:line |
|---|---|---|---|
| Bridge `publish()` | 60 мс (таймер) | `filterByGeneration` по `refBuf`+`voiceBuf` (копии всех живых кадров, до 600 с), `setState` | `PitchVizBridge.tsx:35,158-170,265-304,449` |
| `pull()` | на каждом publish (~16.7 Гц) | при `_offlineFrames>0`: **`applyReferenceLine` по 18 583 кадрам** + `setData` | `useLivePitchFeed.ts:309-355`; `reference-line-feed.ts:71-148` |
| `tick()` | 100 мс | тёплый буфер mic, при voiceVoiced≥3 `setData` mic-only (в т.ч. в режиме бриджа) | `useLivePitchFeed.ts:473-580` |
| `PitchCanvas` RAF | ~60 Гц | расчёт окна/диапазона + `draw()` **каждый RAF** (пока `getNow` задан) | `PitchCanvas.tsx:318-526,340-369` |
| F1 precompute | 1 раз на трек (или IDB кэш) | sha256 → decode → `analyzeVocalsFrames` (chunk 0.25 с) → stabilize → buildContour | `f1-precompute.service.ts:112-251`; `f1-source.ts:163-183`; `upcoming-notes.ts:882-913` |
| Offline precompute | 1 раз на `(trackId|url)`, опрос 500 мс | `analyzeVocalsFrames(url,{chunkSec:0.25})` → `toOfflineFrames` | `useLivePitchFeed.ts:366-393` |

### 2.3 Ключевые пути кода (факты)

- `analyzeVocalsFrames` (`upcoming-notes.ts:882-913`): кэш `vocalsFrameCache` по `url` + `optsKey` (`:888-891`); `decodeVocals` кэш `pcmCache` (`:839,847-859`); поток `frameStream` (`:650-670`) → `detectFrameMidi` (`:204-385`); yield `setTimeout(0)` каждые `chunkFrames = max(8, round(chunkSec*sr/hop))` ≈ 12 кадров (`:895,900-905`); `evidencePass` (`:676-695`) при дефолтных флагах (`octaveEvidence`/`subharmonicLift` выключены) возвращает `frames` без обхода (`:682-694`); кэш пишется **только после** полного прохода (`:910-911`).
- Комментарий-замер: «окно 8 с = ~400 мс CPU; при куске 1 с блокировки 33–47 мс; кусок 0.25 с ≈ 20 мс» (`upcoming-notes.ts:788-789`). Для 396 с это порядка десятков секунд CPU и ~1550 yield-точек (оценка; runtime-замер — в плане).
- `decodeVocals` (`:847-859`) и `analyzeVocalsFrames` (`:888-891`) **не дедуплицируют in-flight вызовы**: проверка кэша и запись кэша разнесены, две одновременные заявки (F1 precompute и offline precompute) могут обе пройти miss → двойной fetch/decode/скан. `optsKey` при дефолте совпадает (`useLivePitchFeed.ts:379` `{chunkSec:0.25}` vs `f1-precompute.service.ts:50,125` `{octaveDipLift:false, octMode:'off'}`; `chunkSec` в `optsKey` не входит — `upcoming-notes.ts:803-832`). `f1-precompute` перед этим: `resolveVocalsSha256` = fetch всего файла + SHA-256 + IDB (`f1-precompute.service.ts:99-110,166`), затем load persistent cache (`:180`), иначе `ensureF1Source`.
- `ensureF1Source` (`f1-source.ts:134-185`): `decodeVocals` (`:163`) → `analyzeVocalsFrames` (`:165`) → `stabilizeFrames` (`:169`, `upcoming-notes.ts:405-485`) → `buildF1Source` (`:182`); модульный кэш на один ключ (`:128,161,183`).
- `applyReferenceLine` (`reference-line-feed.ts:71-148`): `voicedIndex` обход (`:93-96`), `refFramesToPoints` (`reference-line.ts:93-108`), `filterReferenceContour` (`reference-line.ts:110-191`: 3 копии массива точек `:118,122,143`, median по окну 7 с сортировкой **на каждую точку** `:137-143`, avg `:145-152`, line push `:167-176`, два `countJumps` `:186-187`), затем `out = frames.map(f=>({...f}))` — **копия всех 18 583 кадров** (`:111`) и `out.filter` (`:136`).
- `PitchCanvas` RAF (`PitchCanvas.tsx:318-526`): `dirtyRef.current=true` **безусловно каждый RAF**, как только есть `getNow` (`:340-369`, строка `:368`), в том числе на паузе. Ветка без вьюпорта (compact) дополнительно имеет свой `dirty=true` на retarget/follow (`:491,506`); с `viewport` (Full) — `vp.tick` (`:423-430`).
- Ветка расчёта диапазонов с `viewport` (`:398-438`): `f1Range` — **полный обход всех 18 583 точек контура** (`:409-414`) + `honestRangeCents` (сортировка ~9.9k чисел, `core.ts:88-93`); `refRange`/`voiceRange` — `filter` по всем кадрам + `honestRange` (сортировка, `core.ts:96-101`) (`:417-420`); `unionRanges` (`:422`).
- `draw()` (`:706-1656`): `clearRect`+градиент каждый вызов (`:721-726`); `inWin(layerRef)` — `filter` по 18 583 (`:811-812,819`); `inWin(layerVoice)` (`:828`); `wideRef = layerRef.filter(...)` (`:1444`) и `wideVoice` (`:1445-1447`); `frameIndex(d.ref)`/`frameIndex(d.voice)` (`:1597-1598`, кэш WeakMap по идентичности массива, `core.ts:4-13`); блок `__pvizDraw` при `dataset.s702==='on'` — `wideRef.filter(...).map(conf).sort()` (`:1575-1595`, сортировка `:1577`). **В продукт-режиме rehearsal `dataset.s702==='on'` → этот блок выполняется каждый draw** (см. F-07).
- `paintF1Reference` (`:1169-1344`): из-за `clean=true` в продукте:
  - сегментный диагностический проход `for (const segment of (clean ? input.contour.segments : []))` (`:1202-1239`) — `points.slice` + `filter` + `map` в `Frame[]` на **все ~9.9k voiced-точек** + `drawnRef.current.edges.push` на ~9.9k рёбер **каждый draw**;
  - цикл нот (`:1244-1301`): на каждую из ~415 нот собирает `cs`/`ts`, затем на каждую точку `smoothCents` в режиме `despike` (аллокация окна из 7 + сортировка, `smoothing.ts:26-46`) → path + stroke;
  - `corridorReported` — однократный DEV-обход всего контура (`:1304-1338`);
  - `refInvisible = clean && !r3Ref` (`:755`) → эталонная линия скрыта; `drawText` — no-op при clean (`:756`) → **в продукт-режиме репетиции на полотне нет ни подписей осей, ни текстов**; DOM-плашки скрыты при clean (`:644`).
- Если `f1Reference` ещё `null` (F1 грузится/ошибка) → ветка `else` (`:1478-1503`): `paint(rf, ..., refInvisible)` считает всё, но не рисует (`:1391`, `:1493`), `paintNotes(..., clean ? 'rgba(0,0,0,0)' : C.ref, ...)` — прозрачный цвет (`:1500-1501`), но `buildNotes(toSeg(wideRef))` по 18 583 кадрам всё равно выполняется (`:1436-1442,1500`). **Следствие (факт по коду): пока F1 не готов, Reference в продукт-режиме не виден вообще** (виден только голос/сетка/швы); после готовности F1 появляется линия.
- `PitchCanvas.resize` (`:212-237`): `getContext('2d', {willReadFrequently: true})` — **безусловно** (`:224`), плюс `getContext` в цикле каждый RAF (`:333`). Комментарий объясняет флаг зондом `p0-coverage-probe` под `?s702=1` (`:221-223`), но в продукте флаг ставится всегда → кандидат H-05.
- `PitchFullscreen` (`PitchFullscreen.tsx`): при каждом React-рендере считает `voiced = data.ref.filter(f => f.f0Cents !== null).length` по всем кадрам (`:41`); `liveOnly = data?.meta.live === true` (`:42`) — а `useLivePitchFeed` выставляет `live: true` и для offline-контура (`useLivePitchFeed.ts:343`), поэтому футер/метка всегда «живой поток» и подсказка «вперёд данных нет…» (`PitchFullscreen.tsx:51-55,91-95`) даже когда есть полный offline/F1-контур.
- `RehearsalRail` (`RehearsalRail.tsx`): `new URLSearchParams(window.location.search)` на каждый рендер (`:396`); `useColumnMetrics` — ResizeObserver + MutationObserver на `<html style>` с троттлом 120 мс (`:295-361`, `perfLayout()` на `apply` `:309`); `perfLayout` считает вызовы layout, не время.

---

## 3. Бюджет одного redraw в wholeSong (`mode='whole'`, окно = весь трек)

**Условия сценария:** F1 готов (`f1Reference!=null`), продукт-режим (`dataset.s702='on'` → `clean=true`), вьюпорт `whole`, 18 583 кадра / ~9 898 voiced с conf≥0.5, ~1062 сегмента / ~415 нот (оценка).

| Шаг | Работа | Сложность на кадр RAF | file:line |
|---|---|---|---|
| A1 | clock smoothing; `dirtyRef=true` | O(1), но **каждый RAF даже на паузе** | `PitchCanvas.tsx:340-369` |
| A2 | `f1Range`: обход всех точек контура + сортировка voiced | O(N_pts log N_pts), N_pts=18 583 | `:409-414`; `core.ts:88-93` |
| A3 | `refRange`/`voiceRange`: `filter` всех кадров + `honestRange` (сортировка) | O(N log N) ×2 | `:417-420`; `core.ts:96-101` |
| B1 | `clearRect` + `fillRect` + градиент на весь канвас (DPR²) | O(W·H) пикселей, **software canvas** (`willReadFrequently`) | `:721-726,224` |
| B2 | сетка/ось (цикл по полутонам) | O(диапазон/100) | `:766-788` |
| B3 | `inWin(layerRef)` filter 18 583; `inWin(layerVoice)` | O(N) + аллокация массива | `:811-812,819,828` |
| B4 | `paintF1Reference`: сегментный диаг-проход (clean) — ~9.9k `Frame`-объектов + ~9.9k edges **на каждый draw** | O(N_voiced) аллокаций | `:1202-1239` |
| B5 | `paintF1Reference`: ноты — сбор `cs/ts` и `smoothCents(despike)` (median7+sort) на каждую voiced-точку; path/stroke | O(N_voiced), ~9.9k сортировок по 7 | `:1244-1301`; `smoothing.ts:26-46` |
| B6 | `wideRef` filter 18 583; `wideVoice` filter | O(N) + аллокация | `:1444-1447` |
| B7 | voice: `fromNow(vf)`, `fromNow(wideVoice)`, `paint`, `buildNotes(toSeg(wideVoice))`, `paintNotes` (если голос есть) | O(N_voice) | `:831-832,1449-1463` |
| B8 | `__pvizDraw` (dataset.s702 on): `wideRef.filter.map.sort` | O(N log N) | `:1575-1595` |
| B9 | `frameIndex(d.ref/d.voice)`: WeakMap-кэш по идентичности массива; **новый payload каждые 60 мс** → перестройка Map 18 583 | O(N) на новый payload | `:1597-1598`; `core.ts:4-13` |
| C1 | **Параллельно с RAF**, `pull()` на каждый publish (60 мс): `applyReferenceLine(_offlineFrames)` — 3 копии точек, median7-сорт на точку ×~11 355, avg, line push, `frames.map`-копия 18 583, `filter` | O(N log 7) + O(N) аллокаций ×16.7/с | `useLivePitchFeed.ts:334-354`; `reference-line-feed.ts:71-148`; `reference-line.ts:110-191` |
| C2 | Bridge `publish()`: `filterByGeneration` копия буферов (до ~9k кадров) ×16.7/с | O(N_live) ×16.7/с | `PitchVizBridge.tsx:158-170,265-304,449` |
| C3 | React-рендер по `setData` ~16.7/с: `RehearsalRail` + `PitchFullscreen` (`voiced = data.ref.filter` по 18.5k `:41`) + `PitchCanvas` payload effect/status effect; при новом payload — `billyState` + `frameIndex` | O(N) ×16.7/с | `useLivePitchFeed.ts:337,539,562`; `PitchFullscreen.tsx:40-42`; `PitchCanvas.tsx:198-210,249-314` |

**Fallback без F1** (F1 ещё не готов / ошибка — при `clean=true` визуально пусто, но работа идёт): `paint(rf)` → `splitSegments` O(N) + `drawnRef` edges/runs (~N) + `buildNotes(toSeg(wideRef))` O(N) с медианами (`notes.ts:33-108`), плюс те же A2–A3/B1–B3/B6/B8–B9; A2 (`f1Range`) пропускается (f1=null).

**Дополнительно к Full-специфике:** в `practiceFullscreen` окно узкое (span 1.5/8/40 с), но A2/A3/B3/B6/B8/B9 **всё равно идут по всему стему** — код не отсекает по времени до обхода (F1-сегменты/ноты обходятся целиком без предварительного отсечения; в `paintF1Reference` проверка `Xv` стоит внутри цикла нот после сборки массивов `:1279`, а сегментный проход вообще без отсечения). Значит стоимость draw почти не зависит от зума — H-01/H-08.

---

## 4. Что уже инструментировано и как этим мерить (без правок кода)

### 4.1 `?perf=<tag>` (`src/sandbox702/pitchline/perf-probe.ts`)

- Включение: только `import.meta.env.DEV` и параметр `?perf` непустой (`perf-probe.ts:6-10`). `wanted` = значение параметра.
- `perfStart(tag)`: запускается из `PitchCanvas` эффекта на mount/смену `perfTag` (`PitchCanvas.tsx:316`); принимает `wanted==='1'|'any'|tag` (`perf-probe.ts:105-108`); guard — только один активный запуск (`startedAt>0`), **автостоп через 30 с** (`:124`); буферы CAP 5000 (`:10`).
- `perfTag` по поверхностям: compact = `'compact'` (`RehearsalRail.tsx:464`); wholeSong = `'whole'` (PitchFullscreen mode default `'whole'`, `PitchFullscreen.tsx:86`); practiceFullscreen = `'practice'` (`PitchFullscreen.tsx:86`; `RehearsalRail.tsx:531`).
- `PerfSnapshot` (`perf-probe.ts:36-60`): `tag, durationSec, rafFrames, fps, rafIntervalMs{p50,p95,max}, drewFrames, dirtyRatio, drawMs{p50,p95,max}, retargets, retargetsPerSec, animRestarts, ticks, tickIntervalMs, clockUpdates, clockIntervalMs, longTasks, longTaskMaxMs, layoutCalls, layoutPerSec, loopPointsAvg, loopPointsMax, dpr`.
- **Тонкости чтения:** (1) `dirtyRatio = drewFrames/rafFrames` (`:197`); (2) `perfRaf/perfDraw` идут для любого полотна, у которого `perfMatches(perfTag)` (при `?perf=1|any` это может быть несколько полотен — для чистых замеров использовать именованный тег `whole`/`practice`/`compact`); (3) `perfLoopPoints` считает **voiced-точки на сегмент** (вызывается внутри сегментного цикла, `PitchCanvas.tsx:1205`), а не сумму; (4) `longTasks` — `PerformanceObserver({entryTypes:['longtask']})` (`perf-probe.ts:116-123`), работает только там, где браузер поддерживает longtask (Chromium — да).
- Глобальные ручки (`:246-260`): `window.__perfStart(tag?)`, `__perfReport()`, `__perfStop()`, `__perfReset()`, `__perfState()`. После автостопа `startedAt=0`, можно перезапустить `__perfReset(); __perfStart('whole')`.
- `console.log('[perf]', JSON)` и `window.__perf` при стопе (`:226-231`).

### 4.2 Прочие зонды (что доступно без правок)

| Зонд | Условие появления | Что даёт | file:line |
|---|---|---|---|
| `window.__pvizDraw` | `document.documentElement.dataset.s702==='on'` (в репетиции всегда) | `w0/w1/now/lo/hi` (view и target), `refFrames`, `refVoiced`, `refConfMed`, `notesDrawn`, `dotsDrawn` — **снимок последнего draw** | `PitchCanvas.tsx:1575-1595` |
| `window.__pviz` | dataset.s702 on | `selfTest()` (инварианты приёмки), `geometry()`, `jitter()`, `a8()`, `oct()`, `r43()` | `:531-620` |
| `window.__pvizFeed.probe()` | только если в URL **есть параметр `s702`** (`diagnosticHas` проверяет наличие, `useLivePitchFeed.ts:399`; `dev-diagnostics.ts:8-14`) — например `?s702=0&perf=whole` (флаг `s702=1` не нужен, окантовка не включится) | `owner`, `storeRef`, `shownRef` (`_offlineFrames` или `st.ref`), `offline{frames,voiced,progress,key}`, `line` (последний `ReferenceLineFeedStats`), `time/shownTime` | `useLivePitchFeed.ts:420-451` |
| `window.__s702RefLine` | только при наличии параметра `s702` в URL (ставится при импорте `useLivePitchFeed`, `:37`; `reference-line-feed.ts:159-173`) | `stats()` (последний stats: `elapsedMs` = длительность последнего `applyReferenceLine`, `appliedAt`, `framesIn/out`, `voicedIn/Out`, `jumps*`, `gaps`), `feedMs()`, `uiMs()`, `path()` | `reference-line-feed.ts:167-172,128-147` |
| `window.__pvizA8`, `__pvizOct`, `__pvizR43`, `__pvizSolo` | только `?a8=1`, `?pvizoct=1`/`?s702=1&oct`, соло-режим | песочная диагностика A8/oct/r43 | `PitchCanvas.tsx:565-606,1054-1162,1627-1640` |
| `window.__f1diag` | `?f1diag=1` (DEV) | агрегат F1-контура (segments/notes/points/voiced/oct outliers/gaps) | `PitchCanvas.tsx:1184-1201`; `f1-diag.ts` |
| `window.__belive`, `__pitchOwner`, `__s702S2Log` | всегда/бридж | транспорт, владелец питча, S2-лог часов | `PitchVizBridge.tsx:230-241` |
| `PlaybackPerfOverlay` | компонент в App (`App.tsx:345`) | отдельный оверлей перф-плеера (не питча) | `PlaybackPerfOverlay.tsx:21` |

**Практический вывод про `loopPointsAvg`:** в `?perf=whole` он покажет среднее число voiced-точек в сегменте (единицы-десятки при ~1062 сегментах), а не суммарный обход 9.9k. Сумму не измеряет ни один готовый счётчик — это дыра в инструментовке (для H-04 нужен либо трассировщик DevTools, либо новый DEV-счётчик через отдельный контракт).

---

## 5. Симптомы-классы (для согласования с OWNER: что именно «глючит»)

| Класс | Что видит пользователь | Признаки в данных/коде | Где может жить |
|---|---|---|---|
| **P** · Производительность/рендер | фризы/дёрганье при открытии/прокрутке Full, «тяжело» после загрузки трека, низкий FPS, нагрев | `drawMs p95` высок, `fps<55`, `longTasks>0`, `longTaskMaxMs>50`, `dirtyRatio≈1` на паузе, высокий CPU без воспроизведения | H-01..H-05, H-08, H-09 |
| **V** · Визуал линии | «пусто» пока грузится, контур появился позже/другой формы; ступеньки/прыжки по полутонам; дёрганье вертикали; отсутствие подписей/плашек | F1-loading → пусто в clean (факт §2.3); F1 vs offline `midiF*100` vs `midi*100`; вертикаль p5–p95 с гистерезисом | H-04, H-07, H-08 |
| **D** · Поток данных/источники | мигание/подмена контура при пении с микрофоном; Reference пропадает на мгновение; разные линии в разных поверхностях | `tick()` ветка 3 (`useLivePitchFeed.ts:558-574`) без проверки `bridgeOwns()`; `pull()` каждые 60 мс; `meta.live=true` при offline; подписи Fullscreen не соответствуют practice-режиму | H-06, H-07, F-02 |
| **C** · Координация/нагрузка при загрузке | подвисания в первые N секунд после выбора трека; два прогресса/двойная работа | F1 precompute + offline precompute одновременно (`analyzeVocalsFrames` ×2 при гонке), `resolveVocalsSha256`, chunk-анализ на главном потоке | H-03, H-10 |

---

## 6. Вопросы OWNER/007 (до выводов и оптимизаций)

- **Q-01 (OWNER):** что вы называете **«Full»** — кнопка «весь трек» (F-01, вся партия в одну ширину), ⛶ Fullscreen PitchLine (F-02, окно следует за плейхедом), или оба? (F-02 дополнительно носит заголовок «Пич · вся партия» и футер про «всю партию», хотя показывает окно вокруг курсора.)
- **Q-02 (OWNER):** какой именно симптом: (а) тормоза/фризы/низкий fps; (б) дёргание/прыжки линии; (в) линия пропадает/мигает; (г) «пусто» после открытия трека; (д) долгая загрузка; (е) «ступеньки» по полутонам? Когда: на паузе / в воспроизведении / при пении в микрофон / после seek / сразу после загрузки трека?
- **Q-03 (OWNER):** «глючит» происходит на каком треке и с каким микрофоном (нужен ли в замере активный mic-стрим, как в golden)? Длительность трека?
- **Q-04 (007):** разрешаете ли `?perf=whole|practice|compact` замеры (и, при необходимости, `?s702=0&perf=...` для `__pvizFeed`/`__s702RefLine`) в окне после завершения Chrome-runner 006 / 2-го producer-захвата 007? Допустим ли HeadlessChrome/160 (как в golden) + один живой Chrome с DPR 2 для сверки?
- **Q-05 (007):** при замере допустимо ли использовать Playwright DevTools trace (запись 10 с) для разложения главного потока (draw / React commit / applyReferenceLine / publish)? Сохранять ли `__perf` JSON и trace-артефакт в `team-m/reports/optimus/`?

---

## 7. Реестр ключевых фактов (сводно, file:line)

1. Три «Полных» поверхности определены: `RehearsalRail.tsx:446-447,489-490,493-537`; `PitchFullscreen.tsx:31,77-95`; `session-viewport.ts:71-76`.
2. `RehearsalRail` — продукт, не песочница; `enabled = testMode || active` без `?s702`: `Sandbox702Layer.tsx:74-77`; `App.tsx:343`.
3. `dataset.s702='on'` ставится всегда при `enabled`: `Sandbox702Layer.tsx:151` → `clean=true` в продукте: `PitchCanvas.tsx:748`, `:534`.
4. `clean=true` прячет эталон/текст/плашки (`PitchCanvas.tsx:755-756,644,1501`) и включает сегментный диагностический проход на каждом draw (`:1202-1239`).
5. `dirtyRef.current=true` каждый RAF при наличии `getNow`, в т.ч. на паузе: `PitchCanvas.tsx:340-369` (строка `:368`).
6. Каждый RAF в whole-режиме: полный обход F1-точек + сортировки (A2/A3), filter по 18 583 (B3/B6), F1-проход по всем точкам/нотам (B4/B5), `__pvizDraw` sort (B8): `PitchCanvas.tsx:409-420,819,828,1202-1301,1444,1575-1595`.
7. `willReadFrequently:true` безусловно (не только диагностика): `PitchCanvas.tsx:221-225`; `getContext` также в цикле `:333`.
8. F1 precompute — на главном потоке, чанк 0.25 с ≈ 20 мс заявлено комментарием: `upcoming-notes.ts:788-789,895,900-905`; `f1-source.ts:163-183`.
9. Два вызова `analyzeVocalsFrames` (F1 и offline) с совпадающим `optsKey` и без in-flight дедупликации: `useLivePitchFeed.ts:379`; `f1-precompute.service.ts:50,125,196`; `upcoming-notes.ts:803-832,847-859,882-891`; кэш пишется после полного прохода `:910-911`.
10. `pull()` при живом бридже считает `applyReferenceLine` по всему offline-контуру на каждом publish (~16.7 Гц, т.к. `PUBLISH_MS=60`): `useLivePitchFeed.ts:309-354`; `PitchVizBridge.tsx:35,265-304,449`; `pitchViz.store.ts:145,172,183`.
11. `bridgePublication` копирует буферы `filterByGeneration` на каждом publish: `PitchVizBridge.tsx:158-170,265-304`.
12. `tick()` (100 мс) может писать mic-only payload в обход бриджа без проверки `bridgeOwns()`: `useLivePitchFeed.ts:473-580` (ветка 3 — `:558-574`).
13. В продукте при `clean=true` и неготовом F1 Reference невидим (но вычисляется): `PitchCanvas.tsx:1472-1503,755-756`.
14. `PitchFullscreen` считает `voiced` filter по всем кадрам каждый рендер: `PitchFullscreen.tsx:40-42`; `liveOnly` всегда true для feed: `useLivePitchFeed.ts:343`; `PitchFullscreen.tsx:42,91-95`.
15. Инструментовка есть (`?perf=<tag>`, 30 с автостоп, `__perf*`, `__pvizDraw`, `__pviz.selfTest`, `__pvizFeed`, `__s702RefLine`): `perf-probe.ts:105-125,184-215,246-260`; `PitchCanvas.tsx:316,1575-1595`; `useLivePitchFeed.ts:399-452`; `reference-line-feed.ts:159-173`.
16. Дыры инструментовки: нет счётчика суммарных обходов/аллокаций в draw; нет таймингов секций draw; `loopPointsAvg` — на сегмент; `__pvizFeed`/`__s702RefLine` требуют параметр `s702` в URL; `applyReferenceLine.stats.elapsedMs` есть, но только последний вызов.

**Границы:** ничего в `src/**`, конфигах, git, golden, отчётах 006/007 не изменялось. Запусков браузера/Playwright/тяжёлых нагрузок не было. Гипотезы вынесены в OPTIMUS-02.
