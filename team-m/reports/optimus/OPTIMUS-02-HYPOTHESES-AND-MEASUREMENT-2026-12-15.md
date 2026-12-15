# OPTIMUS-02 · Гипотезы и план измерений (PitchLine / Full)

**Агент:** Оптимус · **дата:** 2026-12-15 · **режим:** read-only (ничего не запускалось, браузер не открывался, код/конфиги/git не менялись).
**Опирается на:** `team-m/reports/optimus/OPTIMUS-01-FULL-MAP-2026-12-15.md` (карта и факты file:line).
**Граница:** это НЕ quality-гейт и не разбор детектора — только рендер/данные/поток/UI. R/C/L parity golden, контракт rev 3.3, пороги/R2, `F1_ALGORITHM_VERSION` (`f1-v2-2026-12-11-ab`) — не трогаем и не предлагаем менять.

Статусы: **гипотеза** — не доказано; **эксперимент** — как проверить; **факт** — из кода/артефакта.

---

## 1. Факты-якоря (из O-01, кратко)
- F-01 `compact` (perfTag `compact`), F-02 `wholeSong` («весь трек», perfTag `whole`), F-03 `practiceFullscreen` (⛶, perfTag `practice`) — `RehearsalRail.tsx:51,382-386,446-447,489-490,493-537`; `PitchFullscreen.tsx:31,78,86`.
- В бою при `viewport` каждый RAF: фильтры по всему ref/voice + обход точек F1 + `vp.tick` (`PitchCanvas.tsx:398-438`); `dirtyRef=true` каждый кадр при наличии `getNow` (:340,368); `draw()` :706.
- При готовом F1 рисуется `paintF1Reference` (:1472–1474), fallback — `paint(rf)` + `buildNotes(toSeg(wideRef))` (:1493,:1500).
- `useLivePitchFeed.pull` на каждую публикацию моста (60 мс) пересчитывает `applyReferenceLine` над всем стемом, если `_offlineFrames` не пуст (`useLivePitchFeed.ts:315,334,336`; `PitchVizBridge.tsx:35,449`; `reference-line-feed.ts:71-148`).
- На каноническом стеме 18 583 кадра (Phase 3a `RUNNER-REPORT-2026-12-15.md`).
- Инструментовка: `?perf=<tag>` → `PerfSnapshot`; `__perfReport/Start/Stop/Reset/State`; `?s702=1` → `__pvizFeed`/`__pvizStore` (**но `clean`-режим меняет отрисовку** — для чистых замеров не включать); `?f1diag=1` → `__f1diag`.
- Поправка к инструментовке: `PerfSnapshot.retargets` и `animRestarts` при наличии `viewport` не наполняются (`perfRetarget()` вызывается только в legacy-ветке `!vp`, `PitchCanvas.tsx:489`; `perfAnimRestart` вызовов в коде нет). Не интерпретировать их нули как «ретгетов нет».
- `perfDraw` измеряет только `draw()` (:512–521), без T-1..T-6 до draw; `perfLoopPoints` — только в `clean`-ветке (:1205).

---

## 2. Ранжированные гипотезы

### H-01 · «Кадр считается всегда, даже когда окно/данные не меняются» (в т.ч. на паузе) — ВЫСОКИЙ приоритет
- **Механизм (факт кода):** при наличии `getNow` `dirtyRef.current = true` ставится безусловно каждый RAF (`PitchCanvas.tsx:340-369`, :368); `draw()` выполняется каждый кадр (:510-522). В `whole` окно и вертикаль статичны (`session-viewport.ts:74-76`), но кадр всё равно перерисовывается.
- **Предсказание:** `dirtyRatio ≈ 1`, `drewFrames ≈ rafFrames`; `drawMs.p50/p95` в `whole` практически одинаковы на игре и на паузе; на паузе `fps ≈ 60`, нагрузка сохраняется.
- **Эксперимент:** S2 (whole, play) и S2-pause (whole, транспорт стоит, `now > 0`) — сравнить `dirtyRatio`, `drawMs`, `fps`.
- **Метрика/порог:** `dirtyRatio > 0.95` **и** `drawMs.p95 > 8 ms` (половина бюджета 60 Гц) → подтверждено. Если `drawMs.p50 < 2 ms` — класс P маловероятен, смотреть V/D.
- **Риск:** низкий (изменение только display-цикла; не менять `shouldScheduleRaf` контракт теста `raf-lifecycle.test.tsx`; пауза не должна «замораживать» смену данных/окна).

### H-02 · «Вьюпорт-расчёт на каждом кадре: полный filter + sort по всему стему» — ВЫСОКИЙ
- **Механизм (факт кода):** `vp.tick`-ветка: `refRange = honestRange((presentation.ref ?? ref).filter(...))`, `voiceRange = ...`, обход **всех** `f1.contour.points` (`PitchCanvas.tsx:407-422`); `filter` сканирует ВЕСЬ массив (18 583), в `whole` результат = весь стем, `honestRange` делает ещё filter+map+sort (`core.ts:96-101,88-93`). `wide = [-0.3-5, tMax+0.3+1]` покрывает всё (`:401-403`).
- **Предсказание:** `drawMs` и интервал кадра растут с длиной трека; в `whole` скачок относительно `compact`; профиль DevTools показывает hot-кадры в `filter`/`sort`/`honestRange` вне `draw()` (PerfSnapshot это не видит — его `drawMs` только вокруг `draw`).
- **Эксперимент:** S1 (compact) vs S2 (whole) на одном треке в одном состоянии F1; плюс Performance-запись 15–20 с в `whole` (DevTools → Performance → JS Self).
- **Метрика/порог:** `rafIntervalMs.p95 > 20 ms` при `fps < 50` в `whole` при `drawMs.p95 ≤ 8 ms` → значит, врeмя уходит ДО draw (T-1..T-6), т.е. вклад T-2..T-4; целевой ориентир после оптимизации — `fps ≥ 55`, `rafIntervalMs.p95 ≤ 20 ms`.
- **Риск:** средний (вертикаль/окно — инварианты тестов viewport; менять только стратегию вычисления, не итоговые значения; hold/shrink 900 мс и квант 200 ¢ — сохранить).

### H-03 · «F1-отрисовка: despike с аллокацией и sort на КАЖДУЮ точку каждого кадра» — ВЫСОКИЙ
- **Механизм (факт кода):** `paintF1Reference`: цикл по нотам `:1267-1301`, на ноту собирает `cs[]/ts[]` (:1270-1277), на каждую точку `smoothCents(cs,i,anchor,mode)` (:1283) → `smoothing.ts:26-46`; дефолт `despike` (:9-12) → на точку массив из 7 значений + `median` = `sort` (:39-45). В `whole` все ноты в окне → почти все voiced-точки контура на каждый кадр.
- **Предсказание:** `drawMs` растёт линейно с числом voiced-точек контура; в Performance-записи — горячий `smoothCents`/`median`/GC (много короткоживущих массивов); на длинном/певучем стеме тяжелее, чем на коротком.
- **Эксперимент:** S2; Performance-запись 10 с; (опционально после GO) микрозамер времени участка :1267–1301 инструментацией, предложенной через 007→Operator.
- **Метрика/порог:** `drawMs.p95 > 8 ms` при F1-ready и отсутствии прочих аномалий; в профиле доля `smoothCents` > 30 % времени draw → подтверждено.
- **Риск:** низкий для display-only кэша результата сглаживания (зависит только от `cs`, anchor `n.pitchCents`, `smoothMode`); алгоритм `smoothCents` не менять.

### H-04 · «Fallback-путь (без готового F1) тяжелее F1-пути» — СРЕДНИЙ-ВЫСОКИЙ
- **Механизм (факт кода):** без `f1Reference` каждый `draw` делает `toSeg(wideRef)` (map 18 583 объектов, :1436-1442,:1444), `buildNotes` (:1500; `notes.ts:33-108`, median-sort на ноту), `paint(rf)` (`splitSegments` `core.ts:49-86`, `lineTo`/`edges.push` на кадр :1347-1424), `paintNotes` (`notes-render.ts:10-74` с тремя filter).
- **Предсказание:** в окне времени, когда offline-контур уже есть (`_offlineFrames` заполнен), а F1 ещё не ready (или не активен), `drawMs` существенно выше, чем после F1-ready; после ready — падает.
- **Эксперимент:** S5 (холодный старт трека без F1-кэша, если возможно — зафиксировать `fromCache` по `__f1diag`/`f1Loading`-плашке) — замер до/после готовности; либо S2 при `?pvizSrc` (explicit отключает F1 — `RehearsalRail.tsx:104-107`), но тогда сменится и содержимое.
- **Метрика/порог:** `drawMs.p50` fallback / F1-ready > 2× → подтверждено; ориентир.
- **Риск:** средний (это ещё и визуальная ветка; менять только вычисления/кэш, не семантику нот).

### H-05 · «`pull()` пересчитывает med7nc по всему стему ~16.7 раз/с» — СРЕДНИЙ
- **Механизм (факт кода):** `PitchVizBridge` публикует каждые 60 мс (`PitchVizBridge.tsx:35,449`) → `publishedAt` меняется (`pitchViz.store.ts:145,172,183,187`) → `pull` (`useLivePitchFeed.ts:309-359`) при непустых `_offlineFrames`: `base=_offlineFrames` (:334), `applyReferenceLine(base,1000)` (:336) = клон всех кадров + обход точек (`reference-line-feed.ts:111-126`) + статистика (`:133-145`), затем `setData` (:337-353) → ре-рендер рейла и `setPayload` канваса (:198-210).
- **Предсказание:** даже когда F1 рисует поверх (`:1472-1474`) и даже если оверлей открыт, каждые 60 мс на главном потоке крутится полностемовый med7nc; `__pvizFeed.probe().line.elapsedMs` показывает миллисекунды на проход.
- **Эксперимент:** S0 (после загрузки трека) + во время игры посмотреть `__pvizFeed.probe().line` (нужен `?s702=1` — отдельный прогон, помнить про `clean`); Performance-запись покажет периодические ~60 мс-циклы `applyReferenceLine`.
- **Метрика/порог:** `elapsedMs ≥ 2 ms` → ≈3.3 % ядра при 16.7 Гц; `≥ 5 ms` → 8 %+; плюс стоимость ре-рендера. Ориентир: кэшировать результат по `_offlineKey`/`base` при неизменном `st.ref` (не менять канон med7nc).
- **Риск:** средний для data-flow (не менять результат med7nc; следить, чтобы live-часть не «застывала»).

### H-06 · «Двойной предрасчёт стема + синхронный финиш (long task)» — СРЕДНИЙ
- **Механизм (факт кода):** offline-контур (`useLivePitchFeed.ts:366-393`) и F1 precompute (`f1-precompute.service.ts:196`, install на boot `main.tsx:30`) оба зовут `analyzeVocalsFrames` (`upcoming-notes.ts:882-913`). Кэш `vocalsFrameCache` проверяется на входе (:889-891), **in-flight дедупликации нет** → при одновременном старте два прохода `frameStream` по всему стему. Финал F1 синхронный: `stabilizeFrames` (клон всех кадров + медианы ±2, `:405-470`) + `buildContour` (`buildContour.ts:82-168`) без yield. `evidencePass` (:910 → :676-695) по умолчанию no-op (флаги не заданы).
- **Предсказание:** при cold-старте трека — long task на финише F1 (PerfSnapshot `longTasks`/`longTaskMaxMs`, если окно замера накрывает); при совпадении стартов — удвоенное время до готовности. Нулевой `elapsed` у evidencePass подтверждает, что он не причина.
- **Эксперимент:** S5 — записать Performance-запись с момента загрузки трека до ready F1; PerfSnapshot-окно 30 с с открытия; зафиксировать `longTasks` и длительности.
- **Метрика/порог:** `longTaskMaxMs ≥ 50 ms` в районе ready → подтверждено; ориентир — ≤ 50 ms / разбить финиш на куски (через отдельный GO).
- **Риск:** средний (data-flow; не менять ключи кэша/версию F1; parity golden — только косвенно).

### H-07 · «Переключение источника Reference меняет облик линии в Full» — СРЕДНИЙ (визуальный)
- **Механизм (факт кода):** источники идут чередом: live-мост (120 с, `useLivePitchFeed.ts:25`; буфер моста 600 000 мс `PitchVizBridge.tsx:36`) → offline весь стем, **квантованный по полутону**: `f0Cents = midi*100` (`useLivePitchFeed.ts:60`) → F1 (`midiF*100`, не квантован, `f1-source.ts:61`). Приоритет: explicit → F1 → fallback (`RehearsalRail.tsx:98-110,265-288`; `PitchCanvas.tsx:1472-1500`). В `whole` окно = весь трек: переход «ступеньки → плавная линия» виден сразу по всему полотну.
- **Предсказание:** в момент готовности F1 (или появления `_offlineFrames`) рисунок в `whole` резко меняется; возможен скачок вертикали (hold/квант 200 ¢, `session-viewport.ts:77-86`) и смена `presentationMode`.
- **Эксперимент:** видеозапись/скриншоты `whole` до/после ready; `__pvizFeed.probe()` (`offline.frames`, `progress`, `shownTime`) и плашка «считаю контур стема…» (`PitchFullscreen.tsx:51-54`); зафиксировать таймстемпы.
- **Метрика/порог:** качественно: есть/нет видимая смена облика; это **не** quality-вывод (качество — нить 006/007).
- **Риск:** высокий для UX; правки — только через 007/OWNER; никаких изменений математики детектора.

### H-08 · «Вертикаль/окно „дышит“ в practice; в whole — стабильна, но пересчитывается» — НИЗКИЙ-СРЕДНИЙ
- **Механизм (факт кода):** вертикаль = `hold` (расширение сразу, сужение через 900 мс, квант 200 ¢) `session-viewport.ts:77-86`; в `practice` окно следует за now экспонентой tau 0.08 (:92-98), span word/line/block 1.5/8/40 с (:71); в `whole` — `[-0.3, tMax+0.3]` (:75). `vp.tick` создаёт новый объект `view` каждый тик даже при неизменных значениях (:87-99).
- **Предсказание:** в `practice` — периодические изменения масштаба Y при смене секций (визуально «прыгает»); в `whole` — статично после стабилизации (но T-2..T-4 всё равно считаются каждый кадр).
- **Эксперимент:** S3 (practice) визуально + Performance; S2 — убедиться, что диапазон не меняется после старта.
- **Метрика/порог:** визуальная фиксация; `retargets` в PerfSnapshot не использовать (см. поправку).
- **Риск:** низкий.

### H-09 · «`willReadFrequently:true` + `getContext` каждый кадр на HiDPI» — НИЗКИЙ-СРЕДНИЙ
- **Механизм (факт кода):** контекст создаётся/берётся с `{ willReadFrequently: true }` в `resize` (:224) и **в каждом кадре** (:333); `willReadFrequently` переводит 2D-канвас в software-режим (нужен для пиксельного чтения probe :221-224, но применяется всегда, не только при `?s702`).
- **Предсказание:** `drawMs` растёт с DPR/площадью полотна (полноэкранный оверлей + DPR 2); на DPR 1 — заметно ниже.
- **Эксперимент:** S2 при DPR 1 и DPR 2 (DevTools device toolbar) — сравнить `drawMs` и `dpr` из PerfSnapshot.
- **Метрика/порог:** `drawMs.p95(DPR2) / drawMs.p95(DPR1) ≥ 2.5` → вклад растеризации/режима контекста существенен.
- **Риск:** средний (переключение режима контекста может сломать `?s702`-probes; делать только с проверкой probe-пути; без правок — гипотеза).

### H-10 · «Layout-наблюдатель рейла (120 мс throttle)» — НИЗКИЙ
- **Механизм (факт кода):** `useColumnMetrics` (`RehearsalRail.tsx:295-361`): MutationObserver на `html[style]` (комментарий :345 — внешний писатель 12 CSS-переменных каждый кадр), `setTimeout`-троттл 120 мс (:331-339) → `getComputedStyle` + `offsetHeight` + `getBoundingClientRect` (:308-329), `perfLayout()` :309.
- **Предсказание:** `layoutCalls/layoutPerSec` ≈ 8/с во время игры; long tasks маловероятны.
- **Эксперимент:** S1..S3: смотреть `layoutCalls`, `layoutPerSec`, `longTasks`.
- **Метрика/порог:** `layoutPerSec > 0` подтверждает факт; вклад оценивать по Performance (Layout/Recalculate Style).
- **Риск:** низкий.

---

## 3. Минимальный набор runtime-измерений (протокол для 007/OWNER)

**Условия (зафиксировать в отчёте):** Chrome (версия), окно/DPR (запишется в `dpr`), один и тот же трек (trackId + длительность), dev `http://localhost:3000/beLive/`, вкладка в фокусе, расширения выключены. **Только после завершения работ 006/007 по Phase 3a** (TREE-ID/CPU/браузер общие).
**Параметры URL:** `?perf=<tag>` читается на импорте модуля (`perf-probe.ts:6-9`) → менять тег = перезагрузка страницы.
**Не включать `?s702=1` в чистых замерах** — он включает `clean`-режим и меняет отрисовку (`PitchCanvas.tsx:748-756,1202-1239,1499-1501`). Прогоны с `?s702=1` — отдельные, только для `__pvizFeed.probe()`/`__f1diag`.

### Сценарии
1. **S0 · Подготовка.** Открыть `http://localhost:3000/beLive/?perf=whole`, выбрать трек, дать предрасчёту завершиться (прогресс-плашка «Готовлю карту вокала» исчезла / прошло ≥ 15 с после загрузки трека — F1 кэш/предрасчёт). Убедиться, что транспорт `currentTime > 0` (проиграть 1–2 с и поставить паузу).
2. **S1 · compact (база).** В консоли: `__perfReset(); __perfStart('compact')` → Play 30 с → `__perfStop()` → сохранить JSON (`window.__perf`).
3. **S2 · whole, play.** Нажать «весь трек» (F-02). В консоли: `__perfReset(); __perfStart('whole')` → Play 30 с → `__perfStop()` → сохранить JSON.
   *Вариант автоматического старта:* при открытии оверлея канвас сам вызывает `perfStart('whole')` (30 с таймер, `perf-probe.ts:124`), но ручной `__perfReset(); __perfStart('whole')` надёжнее (перезапуск таймера после открытия).
4. **S2-pause · whole, пауза (проверка H-01).** Оставаясь в «весь трек» на паузе (транспорт стоит, `currentTime > 0`): `__perfReset(); __perfStart('whole')` → 20 с без действий → `__perfStop()` → JSON.
5. **S3 · practiceFullscreen, play.** Esc → кнопка ⛶ (F-03). `__perfReset(); __perfStart('practice')` → Play 30 с → `__perfStop()` → JSON.
6. **S4 · профиль DevTools (breakdown, для H-02/H-03).** В `whole` (F1 ready, идёт игра): DevTools → Performance → запись 15–20 с → сохранить профиль; отдельно запись 10 с на паузе (H-01). Смотреть: Scripting/GC, горячие функции (`smoothCents`, `honestRangeCents`, `filter`, `applyReferenceLine`, `buildContour`, `stabilizeFrames`).
7. **S5 · холодный старт (H-06/H-04/H-07, опционально).** Перезагрузить страницу с `?perf=whole`, открыть трек; зафиксировать: время от клика до исчезновения прогресса F1; при открытом оверлее `__perfReport()` (longTasks придутся на окно 30 с); видеозапись/скрин `whole` в момент ready.
8. **S6 · `?s702=1` диагностика (отдельно, для H-05/H-07).** Открыть `?s702=1`, дождаться offline-контура, выполнить в консоли: `__pvizFeed.probe()` — записать `line.elapsedMs`, `offline.{frames,voiced,progress,key}`, `shownTime`; сравнить с длиной стема.

### Что записать (форма)
- JSON `PerfSnapshot` (поля: `tag,durationSec,rafFrames,fps,rafIntervalMs{p50,p95,max},drewFrames,dirtyRatio,drawMs{p50,p95,max},retargets,retargetsPerSec,animRestarts,ticks,clockUpdates,longTasks,longTaskMaxMs,layoutCalls,layoutPerSec,loopPointsAvg,loopPointsMax,dpr`) — из `window.__perf` или консоли `[perf] ...`.
- Для S0/S5: `__pvizFeed.probe()` (при `?s702=1`), `__f1diag`, наличие/отсутствие плашки, `trackId`, длительность трека, Chrome/ОС/DPR.
- Для S4: файл профиля DevTools (или скриншот top-down) — приложить к отчёту.

### Как читать (первые пороги)
| Признак | Что значит | Куда смотреть |
|---|---|---|
| `fps < 50` или `rafIntervalMs.p95 > 20 ms` в `whole` | пропуск кадров | H-01/H-02 (если `drawMs` мал — время до `draw`) |
| `drawMs.p95 > 8 ms` в `whole` при F1-ready | тяжёлый `draw` | H-03 (если в профиле `smoothCents`) / H-04 (fallback) |
| `dirtyRatio ≈ 1` и `drawMs` одинаковы play/pause | кадры рисуются вхолостую | H-01 |
| `drawMs` fallback ≫ F1-ready | тяжёлый fallback-путь | H-04 |
| `longTaskMaxMs ≥ 50 ms` около ready F1 | синхронный финиш | H-06 |
| `line.elapsedMs` ≥ 2–5 ms при игре | med7nc всем стемом каждые 60 мс | H-05 |
| `layoutPerSec ≈ 8` | layout-наблюдатель | H-10 |

---

## 4. Файлы/функции под подозрением (стоимость — оценка по коду, НЕ измерение)

| Место | Что | Оценка стоимости | file:line |
|---|---|---|---|
| `PitchCanvas.tsx` 398–438 | фильтры + `honestRange` + обход F1-точек каждый RAF | O(N)+O(N log N) на кадр в whole, N=18 583 | :407-422 |
| `core.ts` 88–101 | `honestRangeCents` (копия+sort), `honestRange` (filter+map) | O(N log N) | `core.ts:88-101` |
| `PitchCanvas.tsx` 1169–1344 | `paintF1Reference`: `smoothCents` на точку | O(V) с alloc+sort(7) на точку | :1267-1301; `smoothing.ts:39-45` |
| `PitchCanvas.tsx` 1436–1501 | fallback: `toSeg`/`buildNotes`/`paint`/`paintNotes` | O(N) + allocs 18.6k/кадр | :1436-1442,1493,1500; `notes.ts:33-108`; `notes-render.ts:10-74` |
| `PitchCanvas.tsx` 811–828,1444–1447 | `inWin`/`wideRef` фильтры каждый draw | O(N) ×3 | :811-828,1444-1447 |
| `useLivePitchFeed.ts` 309–359 + `reference-line-feed.ts` 71–148 | `applyReferenceLine` над всем стемом на каждый publish | O(N) @ ~16.7 Гц | :315,334,336; `PitchVizBridge.tsx:35,449` |
| `upcoming-notes.ts` 882–913, 405–470 | кусочный анализ (yield 0.25 с) + синхронный финиш F1 | O(N) в кусках ×2 потребителя; финиш sync | :894-904,910; :405-470 |
| `f1-source.ts` 163–182 + `buildContour.ts` 82–168 | decode+analyze+stabilize+contour (sync финал) | O(N), `median` на ноту | :163-182; `buildContour.ts:82-168` |
| `session-viewport.ts` 72–99 | новый объект `view` каждый тик, follow | O(1)+alloc/кадр | :87-99 |
| `RehearsalRail.tsx` 295–361 | MutationObserver/троттл 120 мс + forced layout | ~8 Гц | :308-349 |
| `PitchCanvas.tsx` 224,333 | `getContext('2d',{willReadFrequently:true})` всегда + каждый кадр | влияние на растеризацию | :224,333 |

---

## 5. Первые кандидаты оптимизаций (без кода; только направления, показывать 007/OWNER)

Разделение по типу (важно для последующего GO):
**display-only** (не меняет данные R/C/L и контракт):
1. **Не рисовать в `whole` каждый RAF, если view/данные/now не изменились** — dirty только по фактическому изменению (сейчас :368 безусловно). Может дать 60→0–несколько redraw/с в статичном whole и на паузе. Проверка: тесты `raf-lifecycle.test.tsx`, `viewport-owner-wiring.test.tsx`.
2. **Кэшировать вертикальные диапазоны вьюпорта** (`refRange/voiceRange/f1Range`) с инвалидацией по данным/окну/конфигу — убрать filter+sort из каждого RAF (H-02).
3. **Кэш рендер-подготовки F1** (результаты `smoothCents` по точкам контура + `cs/ts` по нотам) — только display-кэш, не менять `smoothCents`-алгоритм и контракт (H-03).
4. **Кэш `buildNotes(toSeg(...))`** для fallback по (данные, окно) — не менять семантику `buildNotes`/`QUANT_PORT` (H-04).
5. **`willReadFrequently` только под `?s702`** (после проверки probe-пути) — H-09.

**data-flow** (меняет то, как UI получает/пересчитывает данные отображения; НЕ R/C/L):
6. **`pull()`: не пересчитывать med7nc по всему стему на каждую публикацию** — разделить live-обновления и offline-контур (кэш по `_offlineKey`), убрать лишний ре-рендер (H-05).
7. **Дедупликация предрасчёта**: in-flight promise в `analyzeVocalsFrames` или один потребитель; не запускать offline-контур, когда F1 уже авторитетен/активен (H-06).
8. **Разбить синхронный финиш F1** (`stabilizeFrames`+`buildContour`) на куски — только отдельным GO (влияет на данные F1-контура; сначала согласование 007/OWNER).

**engine** — не предлагается; любые изменения детектора/порогов — только через OWNER/CEO и новый контракт.

---

## 6. Что нельзя ломать (запреты для будущих правок)
- Parity golden Phase 3a: R/C/L байт-exact (`runner-result.json`, contract rev 3.3 `bdd4407f…`); слои R/C/L не менять.
- `F1_ALGORITHM_VERSION = 'f1-v2-2026-12-11-ab'` (`f1-source.ts:14`), ключ persistent-кэша (`f1-persistent-cache.ts`), `DEFAULT_PARAMS`/пороги F1 (`buildContour.ts`, `contract.ts`) — не трогать.
- Пороги/`R2`/`QUANT_PORT`/`confFloor` — не трогать; не трогать `applyReferenceLine`/med7nc-канон по результату.
- Гейты: `tsc` 0, `vitest` 69 файлов / 504 теста (замер до Phase 3a, код с тех пор не менялся — свежий замер перед/после правок); тесты `raf-lifecycle.test.tsx`, `session-viewport.test.ts`, `viewport-owner-wiring.test.tsx`, `rehearsal-rail-*`, `canvas-*`.
- Не менять `?perf=` API (текущие поля `PerfSnapshot` — контракт для повторных замеров); новые счётчики — только добавлением.
- Любые правки кода — через 007 → Operator, не Оптимусом.

---

## 7. Что нужно от 007/OWNER до следующего шага
1. Ответы Q-01..Q-05 из O-01 (что именно «Full» и что «глючит»).
2. Окно для S1–S5 (после завершения текущих работ 006/007 по Phase 3a) — 10–15 минут в Chrome с dev-сервером; либо кто-то из 007/OWNER выполнит протокол и пришлёт JSON.
3. Решение по микро-инструментации (если PerfSnapshot не разделяет T-часть и draw): добавить замеры вокруг `vp.tick` и секций `draw()` — это правка кода → через 007→Operator отдельным GO.
4. Подтверждение, что направление «display-only/data-flow» — приемлемый первый контур оптимизаций (без touching engine).
