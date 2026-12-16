# CEO-MIRROR → CEO GPT-11 · ЧАТ-ПАКЕТ · 03-SOURCES · часть 4/5
# stateSha=54bf4e4128387bb6885e463b3c43564bf8d348d68aa75373136f38753e5d7300 · as_of=2026-12-16T11:00+03:00
# Первоисточники (как есть), разделители ===== FILE: <path> | sha256=… | chars=… =====.
# Продолжение: 03-SOURCES-05.md


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/OPTIMUS-02-HYPOTHESES-AND-MEASUREMENT-2026-12-15.md  | sha256=0198c53807f2b4808596aea978cf9ab54ff2fbb61b6b96c4e33d7f74710cc180 | chars=22073 =====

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


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/OPTIMUS-03-VIDEO-PROTOCOL-2026-12-15.md  | sha256=9bc1f10940cdf1c308bc848ec9e8868d27176153cd4b938d535eb9cfd5b8f279 | chars=3792 =====

# OPTIMUS-03 · Протокол видео владельца: «Full глючит» (как записать, чтобы Оптимус разобрал)

**Дата:** 2026-12-15 · **Заказ:** OWNER (через 007) · **Кому отдать:** Оптимус (сессия-исследователь) · **Режим:** read-only, видео только читается.
**Контекст от OWNER:** мини-Пич в чате Билли (`compact`, F-01) работает лучше, глюки там не заметны; «Full» (F-02 «весь трек» или F-03 ⛶ Fullscreen PitchLine — **уточнить Q-01**) — глючит. Роли: 006 = диагностика/тесты, 007 = точность детекта, Оптимус = оптимизация PitchLine.

---

## 1. Что мне нужно от видео (технически)
- **60 fps, 1080p или выше** (30 fps скроет дрожь/пропуски кадров — половина симптомов класса V/P исчезнет). Формат mp4/mkv/webm, без пережатия/склейки, звук не важен.
- **Весь экран браузера в кадре**: адресная строка (виден URL и `?perf=...`, если задан), шапка рейла с плашкой статуса, транспорт с тайм-кодом, полотно целиком. Курсор видно (чтобы понимать клики).
- Один файл = один сценарий (не монтаж). Длительность 2–5 минут достаточно.
- Путь: `C:\Users\nikit\Downloads\FULL-<YYYY-MM-DD-HHMM>.mp4` (я читаю из WSL `/mnt/c/Users/nikit/Downloads/`). Или скажи 007 путь/имя файла.
- Если записи две (compact vs Full) — обе, имена `FULL-...` / `COMPACT-...`.

## 2. Сценарий записи (по шагам)
1. **Старт:** трек загружен, предрасчёт F1 завершён (плашка «Готовлю карту вокала» исчезла). Покажи 5 с `compact` в игре.
2. **Вход в Full:** нажми кнопку Full / «весь трек» — покажи сам момент открытия.
3. **Игра в Full, 20–40 с**, в тех местах, где глючит. Если знаешь места — назови примерно («куплет 1:10–1:40»); если нет — просто играй с 0:20 до 1:20 и далее.
4. **Пауза / resume:** 5 с паузы → продолжить. (Проверка H-01: рисуется ли Full вхолостую на паузе.)
5. **Seek:** 2–3 перехода в разные места трека (мышью по транспорту/кликом по полотну).
6. **Кнопки/уровни Full:** если это ⛶-режим — нажми W, L, B по 3 с. Кликни по полотну (фокус) — покажи результат.
7. **Выход/возврат:** закрой Full → снова открой (видно переключение compact↔Full и смену контура/источника — H-07).
8. Если в момент записи идёт предрасчёт F1/offline — не останавливай запись, покажи этот интервал (H-06).

## 3. Текст-аннотация к видео (5 строк)
- Трек (название/id) и его длительность; браузер + ОС; размер окна/DPR (если знаешь).
- Какой именно экран записан: «весь трек» (подпись в футере «полный контур: вся партия в одной ширине») или ⛶ (кнопки W/L/B).
- Тайм-коды (мм:сс от начала записи) — где глюк и что именно видно: дрожь / ступеньки / скачок октавы / рывок / замирание / лаг / мигание.
- Что делал в этот момент (играет/пауза/seek/только открыл Full/идёт предрасчёт).
- Ожидал одно — увидел другое (1 фраза).

## 4. Что я сделаю из видео
- `ffprobe` → fps/разрешение/длительность (паспорт записи); извлеку кадры `ffmpeg` в `/tmp/opencode/optimus-video-<дата>/` (10–15 fps по всему видео + 60 fps в окне вокруг указанных тайм-кодов), прочитаю кадры, сопоставлю с тайм-кодами и кодом (`PitchCanvas.tsx`, `session-viewport.ts`, `useLivePitchFeed.ts`).
- Классификация эпизодов: **P** (пропуск кадров/фриз), **V** (дрожь/ступеньки/октавные скачки/мигание), **D** (переключение источника/пустота), **C** (курсор/окно).
- Каждый эпизод → гипотеза H-xx из `OPTIMUS-02` (или новая), с привязкой к времени и file:line; что померить в следующем прогоне (`?perf=whole`/`practice`).
- Итог — отдельный отчёт `OPTIMUS-04-VIDEO-ANALYSIS-<дата>.md` + короткая выжимка 007. Никаких правок кода.

## 5. Чего НЕ нужно в видео
- Не надо озвучки — достаточно текстовой аннотации; не надо монтажа/замедлений (замедлю сам из исходника); не надо записывать весь экран с чатами/доками — только окно браузера с приложением (или весь экран без посторонних окон).
- Не запускать одновременно тяжёлые загрузки/тесты 006 — чистота замера (CPU/браузер общие).


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/OWNER-GO-MIC-LATENCY-2026-12-15.md  | sha256=edfa1512d9df804057dcc40d9113de1695d1f59e52c3060b38d9256933fb9675 | chars=3550 =====

# OWNER ГО: ПРИОРИТЕТ №1 · ЗАДЕРЖКА МИКРОФОНА (мониторинг) · 2026-12-15

**Источник:** OWNER (Никита), сообщение 007 2026-12-15 ~13:58 MSK (дословно):
> «так! первое! полностью решить проблему задержки микрофона! все остальные разработки не имеют смысла если у нас
> будет задержка на mic пользователя! и поэтому если нужен мой Go на Frozen зоны то он у вас есть ! единственное
> работайте в брифинге! поручи 006 все выяснить ! проработать решение и дать свою дорожную карту по решению
> проблемы! а ты все проверишь и если все будет соглассованно то подключишь оператора и внесешь необходимые правки
> в код чтобы у нас никогда больше НЕ БЫЛО ЗАДЕРЖКИ ! ! !»

## Scope / приоритет
- **Приоритет №1** — полностью устранить задержку микрофона (самомониторинг в наушниках; Hall и репетиция с треком).
- Все остальные разработки — вторичны, пока это не решено (Phase 3a final ACCEPT CEO остаётся на паузе/без отмены;
  golden #1/rev 3.4 не трогаем; существующие findings 702_1 фиксируем как вход).
- **FROZEN OVERRIDE (OWNER):** на защищённые зоны для этой задачи — разрешён (в первую очередь `src/audio/engine-v3/monitor/*`,
  если 006 докажет необходимость; точный список файлов — в MICRO-PACK/004-verdict; иных зон без необходимости не трогать).
- Работа — в брифинге: 007 → 006 (расследование + дорожная карта/варианты) → 007 проверка → оператор (MICRO-PACK) → тесты OWNER/006.
- Код/конфиг не менять до согласования MICRO-PACK 007; golden #1 / Phase 3a артефакты — неприкосновенны.
- Изменения кода изменят DIRTY/TREE-ID (файлы `engine-v3/monitor` сейчас чистые) — это осознанно, фиксируется в отчёте;
  модули Phase 3a 11/11 не затрагиваются (проверить в MICRO-PACK).

## Вход (факты на 2026-12-15)
- `Downloads/702_1-OWNER-MIC-RUN-REPORT-2026-12-15.md` (полный отчёт; копия `team-m/reports/quality-gate/`);
  `702_1-MONITOR-LATENCY-CONFIRMED-2026-12-15.md` (`070b215f…`); bridge `13:42/13:50`.
- OWNER-эксперимент (Hall, проводные наушники, localhost + app.mybelive.com):
  readout `{localTap:0, micDelay:0.052, monitorEl:true, monitorLive:true, base:0.01, out:0.072}`;
  шаг 1 `_micDelay.delayTime=0` — «чуть-чуть лучше»; шаг 2 `dm._monitorEl.pause(); srcObject=null;
  monitorRouter.setLocalTapEnabled(true)` → **«задержка не чувствуется»**.
- Код-цепочка (сверено 007): `ControlDeck.tsx:467-477`; `MonitorRouter.ts:145-153,167-174`;
  `MonitorEngine.ts:64-68`; `DeviceManager.ts:69-83`; `<audio>`-элемент `monitor` + `setLocalRoute(true)` гасит `_localTap`;
  G14 `_micDelay = outputLatency` (+52 мс).
- Смежные находки того же прогона (НЕ смешивать с задачей #1, но зафиксировать): оранжевой user-линии нет
  (`fromNow` строгий `>= now`, PitchCanvas:831-832/1454-1455; кандидат MICRO-PACK #1 после ACCEPT);
  F-06 (pause stamp растёт); seek-якорь (F-05-класс). Они — после решения задержки.

## Требуемый результат
1. **006:** глубокое расследование всех источников задержки mic-мониторинга + варианты решения + **дорожная карта**
   (файл + SHA + bridge-сообщение 007); протокол замера/проверки с OWNER (Hall и репетиция с треком; до/после).
2. **007:** проверка фактов/плана, согласование MICRO-PACK; при согласии — оператор применяет, тесты, отчёт.
3. **Критерий «готово»:** в Hall с 🎤 ON (локальные проводные наушники) задержка не ощущается/измерена в пределах
   минимального WebAudio-тракта (без `<audio>`-буфера и лишнего G14; цель — измеримое снижение до <~20 мс output-path),
   и в репетиции с треком голос/Reference не рассинхронизированы; регрессий/побочных эффектов нет; тест/гард на будущее.

— записано 007 / Пич_о, 2026-12-15


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/PHASE-3A-CONTRACT-v2-rev3.4.md  | sha256=d48760827111a760dc6c111d46b4a11823a7662b10f22bd8f0b1f7f299363f09 | chars=64667 =====

# PHASE-3A-CONTRACT-v2 · согласованный (006 + 007)

**Дата:** 2026-12-14 · **Авторы:** 006 (методология/схема evidence) + 007 (сверка с кодом/реализуемость)
**Статус:** **v3.4** — v3.3 + ERRATA §4 S1 (envelope/manifest: обязательная шапка §2.2 целиком + `layersRef` + `frameCounts` + `layerSha256`; inline-массивы R/C/L запрещены; приведено к факту golden #1, golden не меняется). База: v3.1.1 ACCEPT documentary; F1–F3 ACCEPT; F4 corrected (rev 3.3).
**Статус v3.3 (история):** **v3.3** — rev 3.2 + F4 CORRECTION (CEO: sampleRate table split golden/mutant; first timeSec = expected SAME control; last timeSec = expected FAIL).
**Статус v3.2 (история):** **v3.2** — PREFLIGHT PROTOCOL F1–F4 (CEO ACCEPT v3.1.1 DOCUMENTARY + REQUIRED CORRECTIONS F1–F4): §3.1 preflight (PCM provenance identity из исходного caller frame; full-stem↔excerpt map; канонизация/индексы и длины слоёв; мутант M4-16k-at-48k), §5 M4/M4b, §2.2 pcmProvenance/excerptMap, §19 closure F1–F4.
**Статусы v3.2:** v3.1.1 — ACCEPT documentary (CEO); preflight rev 3.2 — на review; CDP runtime — OPEN; preCallSourceObserved — captured (после CDP); reactCommit/displayDelivery — NOT-VERIFIED; P4 — OPEN/NOT-TESTED; ненулевой ε — только по калибровке+CEO; **OWNER GO — NOT ISSUED**.
**Статусы v3.0:** CDP runtime — OPEN; `preCallSourceObserved` (B3) — captured (после CDP); reactCommit/displayDelivery — NOT-VERIFIED; P4 — OPEN/NOT-TESTED; ненулевой ε — только по калибровке+CEO; **OWNER GO — NOT ISSUED**.
**Режим:** document-only; **GO не выдан**; запусков нет.
**Основание:** CEO R2 (REVISION REQUIRED по 4 пунктам), 007-паспорт 04 (`98f7956a…`), 007-L3 (`b43220a2…`),
007-L4 (8/8), 006 факты (`FACTS-007-VERIFIED.md`).

---

## 0. Как закрыты 4 замечания CEO к контракту

| Замечание CEO | Решение в v2 |
|---|---|
| №1 Golden JSON vs Raw Frame[] | **Единый golden = три слоя R / C / L** (не только Frame[]). R — сырой выход детектора до квантования; C — потребительские Frame после `toOfflineFrames`; L — фактический выход `applyReferenceLine`. Потеря «где возникло расхождение» исключена. §1–§2 |
| №2 PCM excerpt и время | Golden **обязан** хранить PCM-буфер и его SHA; определены `t_local`/`t_abs`, правило excerpt; `PAD ≥ 500 ms` — только sanity (не критерий), `boundary_skipped` и достаточность контекста med7nc — по voiced-правилу §2.4. §2.3–2.6 |
| №3 Допуски | Разделены: **детерминизм** = байт-идентичный SHA двух прогонов (ε=0); **parity producer↔runner** = ε по умолчанию 0; ненулевой ε допускается **только** после измеренной калибровки (`calibration`-раздел golden: ≥2 producer× ≥2 runner) и утверждения CEO. Никаких заранее «назначенных» 1e-6. §5 |
| №4 Съёмка L | **L — CDP-захват фактического L** (не store!): breakpoint на `return {frames: out, stats, gapTimes}` в `reference-line-feed.ts` (served стр. 100 / CDP 99) → снять `out`; или на `setData(...)` после `const line = applyReferenceLine(base, baseSr)` (served 368–369/580–581) → `line.frames`/`line.stats`; фильтр `baseSr === 1000` / `frames.length>0`. Сверить SHA(L_cdp) с `applyReferenceLine(C_actual,1000).frames`; mismatch → BLOCKED. **C — CDP-захват фактического аргумента** (`toOfflineFrames` rows; `applyReferenceLine` frames); literal-port не доказательство; нет CDP → BLOCKED. §3 |
| **CEO R2 (15.12)** | C: literal-port → CDP-capture (иначе C_UNVERIFIED/BLOCKED); 2 захвата producer = повторяемость, не независимость (зафиксировано); canonical-json-v1 определён детально (порядок ключей, null, числа, -0, LF/UTF-8); P4 вынесен в отдельный `OPEN / NOT-TESTED` (не входит в PASS Phase 3a) |

**Разногласия 006↔007:** по существу нет; единственная правка 007-черновика — golden не «raw Frame[]»,
а R/C/L (это и позиция CEO). Остальные 4 вопроса 007-черновика закрыты ниже (§2, §4, §5, §6).

---

## 1. Единый контракт R / C / L

| Слой | Определение | Поля (обязательные) |
|---|---|---|
| **R · raw producer** | `detectFrameMidi` (upcoming-notes.ts:204), как его вызывает `frameStream:650` | `i`, `timeSec` (центр кадра `(off+frameSize/2)/sr`), `midiF` (float\|null при unvoiced), `midi` (int\|null), `rms`, `depth`, `amb`, `octFlag` (0\|1\|2), `octProven` (true\|null; при отсутствии — null, не omit) |
| **C · consumer frames** | `toOfflineFrames` (useLivePitchFeed.ts:55-74) — то, что видит `applyReferenceLine` | `i`, `tContent` (ms, round(timeSec*1000)), `f0Cents` (`midi*100` \| null), `source` ('ref'\|'none'), `unconfirmed`, `conf` (`voiced ? clamp(1−depth,.05,1) : 0`), `depth`, `rms` (0), `octUp` (false), `kStar` (null), `vetoReason` (null\|'no-ref'), `creak` (false), `residue` (false), `voiced` |
| **L · display feed** | `applyReferenceLine(base, 1000)` (reference-line-feed.ts:71) — med7nc, `LIVE_REFERENCE_OPTIONS` (jumpCents 600, gapMs 200) | `frames`: список Frame той же формы, что C, после med7nc (`f0Cents` изменён, `source`, `vetoReason`); `stats`: `mode`, `jumpCents`, `gapMs`, `markerThresholdCents` (180), `source:'med7nc'`, `framesIn`, `framesOut`, `voicedIn`, `voicedOut`, `points`, `jumpsBefore`, `jumpsAfter`, `rejected`, `gaps` |

Не участвуют в parity (недетерминированные/UI): `stats.elapsedMs`, `stats.appliedAt`, `_feedMs`, `_uiMs`,
`gapTimes` как float (сравнивать только по числу/индексам при необходимости).

Golden = один файл `golden-04-offline-v2.json` со всеми тремя слоями + метаданными (§2–§4) + SHA слоёв.

---

## 2. Golden JSON: producer, вход, время, excerpt

### 2.1 Producer (не runner)
- Golden снимает **producer** — отдельная роль, **не** тот runner, который потом проверяется.
  Рекомендация: producer = **007** (отдельная роль; не runner), runner = **006**; утверждает OWNER в GO.
- Путь producer: реальный offline-путь `analyzeVocalsFrames(url,{chunkSec:0.25})`, dev-браузер (:3000), без правок
  кода. Нужен отдельный OWNER GO на браузерный запуск.

### 2.2 Обязательная шапка
```json
{
  "schema":"beLive/parity-04-offline/v2",
  "goldenId":"g-YYYYMMDD-<hash8>",
  "createdAt":"<ISO>",
  "producer":{
    "kind":"browser-offline","entry":"useLivePitchFeed.ts:379",
    "treeId":{"head":"334538dae2347b649ee4e947a2b45f2fd31686d4","dirty":455,"note":"dirty-файлы: SHA рабочие",
      "modules":{
        "useLivePitchFeed.ts":"c8777aec…","upcoming-notes.ts":"ec4e4f90…","yin-core.ts":"1382fa64…",
        "createPitchEngine.ts":"5942f0f2…","PitchEngineV2Adapter.ts":"7957719a…","pitch-core-v2.ts":"21dfd660…",
        "config.ts":"2723a912…","PitchVizBridge.tsx":"5d242130…","pitch-engine.ts":"758eb653…",
        "reference-line-feed.ts":"28dfbf2c…","reference-line.ts":"55947703…"}},
    "env":"DEV|PROD","dev":true,"pitchOwner":"bridge|tab|undefined",
    "browser":"<name/version>","runtime":"OfflineAudioContext.decodeAudioData",
    "opts":{"chunkSec":0.25,"frameSize":2048,"hopSize":1024,"sampleRate":48000,
            "evidence":null,"extra":null}
  },
  "input":{
    "source":"vocals stem (url-id)","vocalsSha256":"<mp3 sha>",
    "pcm":{"sha256":"<sha raw float32le>","numSamples":0,"encoding":"float32le","endianness":"little",
           "excerptSample":{"start":10032128,"end":11328512,"startModHop":0,"alignedToHop":true,
                            "startSec":209.0026667,"endSec":236.0106667},
           "isExcerpt":true,
           "stored":"golden-04-offline-pcm.f32.gz (только raw float32le; FLAC запрещён)"},
    "decode":{"method":"OfflineAudioContext.decodeAudioData","sampleRate":48000,"channels":1},
    "pcmProvenance":{"breakpointHitId":null,"strictEq":null,"decSampleRate":null,"frameStreamSampleRate":null,
                     "equalSampleRates":null,"pcmLength":null,"pcmSha256":null,"byteOffset":null,"byteLength":null,
                     "endianness":"little"},
    "excerptMap":{"S0":10032128,"S1":11328512,"i0":9797,"nLocal":1265,"Nfull":null,"nFull":null,"S1Exclusive":true}
  },
  "timeBase":{"clock":"audio-context","audioSampleRate":48000,"hopSize":1024,"frameSize":2048,
              "goldenMode":"A_full-stem",
              "timeSec_abs":"(off_abs + frameSize/2) / audioSampleRate; off_abs = excerptStartSample + off_local",
              "tContent":"round(timeSec_abs*1000)  // абсолютный ms, как в продукте; НЕ локальный",
              "note":"applyReferenceLine(base, 1000) — 1000 это ms-timebase (refFramesToPoints делит tContent на sr), НЕ audio sr"},
  "layersRef":{"R":"layer-R.ndjson","C":"layer-C.ndjson","L":"layer-L.ndjson"},
  "frameCounts":{"R":null,"C":null,"L":null},
  "serialization":"canonical-json-v1",
  "layerSha256":{"R_raw":"<sha>","C_frames":"<sha>","L_line_frames":"<sha>","L_stats_det":"<sha>"},
  "boundary":{"rule":"L: skip first/last 3 voiced points (index by voiced-point, not time/frame); require >=3 voiced context each side; gapMs 200 by voiced-points",
              "skippedVoicedIndicesSha256":"<sha>","gapTransitionInteriorCount":null,
              "gapTransitionCheck":null,"padMsSanity":500},
  "calibration":{"epsilonPolicy":"zero-default","measured":null},
  "lCapture":{"method":"cdp-caller(B3-preCallSourceObserved)|cdp-return(B2)","status":"preCallSourceObserved","servedUrlByMethod":{"B2":"http://localhost:3000/beLive/src/components/pitchviz/reference-line-feed.ts","B3":"http://localhost:3000/beLive/src/components/pitchviz/useLivePitchFeed.ts"},"servedLineCDPByMethod":{"B2":99,"B3":[368,580]},"L_actual_sha256":null,"matchesRecomputedL":null,"sameCallAsC":null},
  "rProvenance":{"b1HitId":null,"rowsSha256":null,"rowsLength":null,"b3HitId":null,"cSha256":null,"order":"B1→B3 (one offline cycle)"},
  "reactCommit":"NOT-VERIFIED","displayDelivery":"NOT-VERIFIED",
  "cdpLog":{"hits":null,"servedModuleSha":{"useLivePitchFeed.ts":"b367e54f…","reference-line-feed.ts":"5637a970…"},"breakpointIds":[]},"probeSnapshot":{},
  "notes":[]
}
```

### 2.3 PCM provenance и 48 kHz
- Вход — **тот же стем**, что декодирует браузер: `decodeVocals` → `OfflineAudioContext(1,1,48000)` →
  `decodeAudioData` → mono Float32 @ **48000 Гц**. 16 kHz FLAC (pYIN-пакет) для parity НЕ используется.
- `pcm.sha256` = SHA-256 raw little-endian float32 массива **ровно того буфера**, что подаётся в `frameStream`.
- **Runner обязан использовать этот PCM** (из golden-контейнера), НЕ декодировать mp3 самостоятельно:
  одинаковый sr ≠ одинаковый PCM (ресемплеры браузера/fmpeg могут отличаться на LSB).
- Если хранится не полный стем: `isExcerpt=true`, `excerptSample.start/end` обязательны (см. §2.4).
- **PCM provenance identity (F1, CEO corrections):** доказательством тождества PCM служит **один pause на входе
  `frameStream(pcm, sampleRate, opts)`** (served `upcoming-notes.ts:397` / CDP 396) + подъём в **исходный caller frame**
  `analyzeVocalsFrames` → `dec.pcm`; проверка строгой идентичности объектов `pcm === dec.pcm` (`Runtime.callFunctionOn`,
  `function(o){ return this === o }`). **Повторный `decodeVocals(url,{})` для identity НЕ используется** (только пояснение
  статики). Если caller frame / `dec.pcm` недоступны или `=== false` → **PCM provenance = BLOCKED** (не PASS).
  `dec.sampleRate` и `frameStream.sampleRate` хранятся **отдельно**, проверяется равенство 48000.
  SHA-256 — из точного byte-range `new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength)`; канонический порядок —
  **little-endian float32** (явная сериализация через DataView LE, не полагаться на host endianness).
  golden: `input.pcmProvenance {breakpointHitId, strictEq, decSampleRate, frameStreamSampleRate, equalSampleRates,
  pcmLength, pcmSha256, byteOffset, byteLength, endianness:"little"}`.
- **Контейнер PCM — только raw float32le** (`.f32` / `.f32.gz`); FLAC/целочисленные контейнеры запрещены
  (побитовый roundtrip float32 не гарантирован). `pcm.sha256` = SHA-256 little-endian float32 bytes
  ровно того массива, что идёт в `frameStream`; runner сверяет SHA после распаковки.

### 2.4 Excerpt, время и границы (P1+P2)

**Режим A (принят):** golden-слои R/C/L снимаются на **полном стеме** (абсолютное время, как в продукте).
Excerpt PCM — только контейнер для runner; runner обязан сохранить сетку кадров:

- **Границы excerpt (F2, CEO corrections):** `S0`, `S1`, `Nfull` — целые неотрицательные sample offsets; **`S1` —
  exclusive end**; `0 <= S0 < S1 <= Nfull`; `S1 − S0 >= 2048`; `S0 % 1024 === 0`; `i0 = S0/1024`;
  `nLocal = floor((S1−S0−2048)/1024)+1`; `nFull = floor((Nfull−2048)/1024)+1`; `i0+nLocal−1 <= nFull−1`.
  `excerptSlice = pcm.subarray(S0,S1)` — **из того же полного PCM-объекта** (не из повторно декодированной копии);
  SHA — из точного byte-range (`byteOffset/byteLength`); `excerptSlice.length === S1−S0`.
  Для каждого локального кадра фиксируется `i_abs = i0 + i_local` и `off_abs = S0 + i_local*1024`.
  **Каноническая формула времени (общая для обеих сторон):** `timeSec(off) = (off + frameSize/2)/sampleRate`,
  frameSize=2048, sampleRate=48000; `tContent = Math.round(timeSec*1000)`; точное `===` допустимо только при этой же
  формуле/арифметике (double). `timeSec_abs === golden_R[i_abs].timeSec`; `tContent_abs === golden_C[i_abs].tContent`.
- `excerptSample.start % hopSize == 0` (hop=1024) — иначе фаза кадров сдвинется; ближайший выровненный
  старт к 209.0 s = sample **10 032 128** (= 209.0026667 s), к 236.0 s конец = **11 328 512** (= 236.0106667 s);
  116.0/118.0 s в сырье не выровнены (mod 1024 = 512 и 256) — только выровненные границы.
- Для runner: `off_abs = excerptStartSample + off_local`; `timeSec_abs = (off_abs + frameSize/2)/48000`;
  `tContent = Math.round(timeSec_abs*1000)`; `i_abs = excerptStartSample/1024 + i_local`.
  Сравнение: локальный кадр i_local ↔ golden[i_abs]. Если excerpt не выровнен → **режим B** (excerpt как
  самостоятельный объект, `tContent` локальный) — тогда §7 прямо ограничивает Phase 3a excerpt'ом; без него не смешивать.

**Границы L (med7nc) — обоснование и правило (по коду `reference-line.ts:93–107,134–135,171`):**
- `refFramesToPoints` берёт **только voiced-точки** (`f0Cents !== null`); median — окно **7 voiced-точек** (±3),
  avg — **3 voiced-точки** (±1); окна обрезаются краями массива; gap — `t_j − t_{j−1} > 0.2 s` (gapMs 200);
  gap-маркер обнуляет **первую точку после gap** (`f0Cents=null, source='none', vetoReason='line-gap'`).
- **Режим A (`S0 % 1024 == 0`):** R и C для всех кадров excerpt совпадают с полным стемом (окно 2048 внутри excerpt =
  полное окно). **L** совпадает с полным L для voiced-точек, у которых **≥3 voiced-точки до и ≥3 после** внутри excerpt.
  `tContent0` различается, но t-разности (gap-порог) не меняются.
- **gap-статус:** для j≥1 (предыдущая voiced-точка внутри excerpt) статус совпадает с полным; может отличаться только
  j=0 (предыдущей нет) — он входит в skip. **Условие силы:** утверждение «краевой gap-эффект только у j=0» верно только
  если excerpt содержит все необходимые предыдущие voiced-точки и временная сетка полная (одно выравнивание по hop этого
  не гарантирует). **Precondition (D3):** voiced-последовательность excerpt должна бит-в-бит совпасть со срезом полной
  voiced-последовательности golden L (та же индексация, те же времена); prefix/suffix полных voiced-точек известен.
  Эталон предыдущей voiced-точки и gap-переходов для interior — **полный L/C golden**, не только excerpt.
  If unavailable/mismatch → L-check = **BLOCKED**, не PASS.
- **boundary_skipped (L):** первые 3 и последние 3 **voiced-точки** excerpt (по индексу voiced-точки, не по времени/кадрам);
  unvoiced-кадры фильтром не меняются — сравниваются напрямую. Хранить `skippedVoicedIndicesSha256`.
- **gap-dependent проверка (обязательна, D3):** отдельно фиксировать все voiced-точки **внутри interior**, перед которыми
  был gap-переход (`t_j − t_{j−1} > 0.2 s`); **эталон предыдущей voiced-точки `t_{j−1}` — полный L стема, а не только
  локальный excerpt**; сравнить их L-поля с полным L (ожидается: `f0Cents=null`, `source='none'`, `vetoReason='line-gap'`)
  и записать `gapTransitionInteriorCount` + результат/SHA. Если полный L недоступен → **L-check = BLOCKED (не PASS)**.
  Их **не** исключать заранее из interior; несовпадение → BLOCKED для L.
- **R/C vs L (явно):** R/C parity — все кадры excerpt; L parity — только interior по voiced-правилу. Это разные по scope
  утверждения; нельзя писать «parity пути» одной строкой без разделения.
- **golden.boundary:** `rule`, `skippedVoicedIndicesSha256`, `gapTransitionInteriorCount`, `gapTransitionCheck`, `padMsSanity:500`.
- Для unvoiced-кадров C: `conf = 0` (не clamp) — как в коде `useLivePitchFeed.ts:63`.

### 2.5 Набор окон (ответ на вопрос 007 №4)
- Минимум: 1 excerpt основного стема, **выровненный по hop**: samples `10 032 128..11 328 512` = `[209.0026667, 236.0106667]` s (покрывает 3 события TxcqoxyiMB).
- Рекомендуется 2-й короткий `[116.0106667, 117.9946667]` s (выровненные samples `5 568 512..5 663 744`; зона длинного OCTAVE-UP) — отдельно, PASS по каждому.
- Невыровненные 209.0/236.0/116.0/118.0 из текста — только ориентир; см. §2.4 (P1).
- Синтетика/fixtures для краевых состояний (§6 P4) — отдельный набор, не смешивается с основным parity.

---

### 2.6 Golden validity & capture validators (M2 — в теле контракта)

**Golden validity rule (D1):**
- Если в golden `lCapture.matchesRecomputedL === true` / `sameCallAsC === true` / `cdpLog.hits > 0`, но нет
  соответствующего provenance (hitId, callFrameId, `cdpLog`, shaC/shaL) → **golden невалиден → BLOCKED/STOP**.
- Отсутствие CDP evidence ≠ совпадение. До фактического CDP-захвата все эти поля — `null` (`true` запрещены).
- Значения заполняются **только** из фактического `cdpLog`; ручной/предзаполненный `true` не принимается.
- golden с `true` без `cdpLog` → невалиден (то же правило, что в §2.2).

**Capture validators (обязательные проверки при снятии/валидации golden):**
- `rows.length === floor((pcm.length − 2048)/1024) + 1` (полный стем/subarray, frame 2048, hop 1024);
- первый кадр: `timeSec === 1024/48000` (0.021333… s);
- `pcm.sha256` совпадает с golden; **excerpt-slice SHA** — точный срез, не re-decode;
- `S0 % 1024 === 0`; `i_abs = S0/1024 + i_local`;
- `clearDecodedCache` НЕ вызывать между decode и analyze (pcmCache key `${url}|sr:48000`);
- окна (выровненные):
  1) `S0=10 032 128 .. 11 328 512` → `i0 = 9797`, кадров **1265**, `tAbs0 = 209.024 s`, `[209.0026667..236.0106667] s`;
  2) `S0=5 568 512 .. 5 663 744` → `i0 = 5438`, кадров **92**, `tAbs0 = 116.032 s`, `[116.0106667..117.9946667] s`.
- Любой validator FAIL → golden невалиден → STOP/BLOCKED.


---

## 3. Реализуемый захват golden в браузере без изменения кода

**Все шаги — только экспортированные функции / чтение; никаких правок продукта.**

### 3.0 PCM/R preflight (PASS/FAIL) — P1 (BLOCKING)

Обязателен до CDP-захвата; любой FAIL → golden невалиден → STOP/BLOCKED.

1. `pcm.sampleRate === 48000`, Float32 mono; `pcm.sha256` = SHA-256 raw float32le exact buffer, поданного в `frameStream`.
2. `rows.length === floor((pcm.length − 2048)/1024) + 1`.
3. first `timeSec === 1024/48000`. Для последнего кадра (индекс `n−1`, где `n = rows.length`): `timeSec[n−1] = ((n−1)*hopSize + frameSize/2)/sampleRate`; при frameSize=2048, hopSize=1024, sampleRate=48000 это `((n−1)*1024 + 1024)/48000 = n*1024/48000`. Шаг `timeSec` между соседними кадрами `=== 1024/48000` (i=0,1,last или весь ряд).
4. Excerpt: `S0 % 1024 === 0`; `i_abs = S0/1024 + i_local`; excerpt-slice = точный `pcm.subarray(S0,S1)`, его SHA256; `excerptSlice.length === S1−S0`; `n_local = floor((S1−S0−2048)/1024)+1`.
   Окна (выровненные): `10 032 128..11 328 512` → i0 9797, n=**1265**, tAbs0 209.024 s; `5 568 512..5 663 744` → i0 5438, n=**92**, tAbs0 116.032 s.
5. `clearDecodedCache` НЕ вызывать между decode и analyze (`pcmCache` key `${url}|sr:48000`).

**Chunking proof (007, по коду `upcoming-notes.ts:892–908`):** `chunkFrames = Math.max(8, round(0.25*48000/1024)) = 12`; цикл только считает кадры и делает `await new Promise(r => setTimeout(r,0))` каждые 12 кадров — PCM НЕ режется, `frameStream` (`:650–668`) гонит единую сетку `off += 1024`; пропусков/дублей на границах чанков нет, порядок кадров не меняется. Зафиксировано как доказательство сохранения hop-сетки при `chunkSec=0.25`.

### 3.1 Preflight protocol (PASS/FAIL, BLOCKING) — F1–F4 (CEO corrections)

Выполняется producer'ом **до** любого захвата golden; результат — `preflight`-блок golden (PASS/FAIL по каждому пункту).
Любой FAIL/BLOCKED → захват не начинается (STOP) либо слой помечается BLOCKED. Никаких подмен «совпадение параметров».

**F1. PCM provenance identity (B0, исходный caller frame).**
1. CDP breakpoint на входе `frameStream(pcm, sampleRate, opts)` — served `upcoming-notes.ts:397` (CDP 396).
2. На pause: frame0 = `frameStream`; взять `pcm` (objectId), `sampleRate`, `opts`.
3. Подняться в caller frame — `analyzeVocalsFrames` (тот же paused stack): взять `dec.pcm` (objectId) и `dec.sampleRate`.
4. `Runtime.callFunctionOn` на objectId `pcm`: `function(o){ return this === o }` с `dec.pcm` → `strictEq` (должно быть `true`).
5. Если caller frame / `dec.pcm` недоступны, evaluation error или `=== false` → **PCM provenance = BLOCKED** (не PASS).
   Повторный `decodeVocals(url,{})` для identity **не используется**.
6. Хранить отдельно `decSampleRate` и `frameStreamSampleRate`; проверить `decSampleRate === frameStreamSampleRate === 48000`.
7. `pcmSha256` — SHA-256 из точного byte-range `new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength)`;
   записать `byteOffset`, `byteLength`, `endianness:"little"` (float32 LE, при необходимости явная сериализация DataView LE).
   `pcmProvenance {breakpointHitId, strictEq, decSampleRate, frameStreamSampleRate, equalSampleRates, pcmLength,
   pcmSha256, byteOffset, byteLength, endianness:"little"}`.
Статика (справочно, не доказательство): `decodeVocals` TS :847–858 / served :539–560; `frameStream` TS :650 / served :397;
`analyzeVocalsFrames` TS :882–913 (локальная `dec`).

**F2. Full-stem ↔ excerpt map (валидаторы).**
- `S0,S1,Nfull` — целые ≥0 offsets; **`S1` exclusive**; `0 <= S0 < S1 <= Nfull`; `S1−S0 >= 2048`; `S0 % 1024 === 0`;
  `i0 = S0/1024`; `nLocal = floor((S1−S0−2048)/1024)+1`; `nFull = floor((Nfull−2048)/1024)+1`; `i0+nLocal−1 <= nFull−1`.
- `excerptSlice = pcm.subarray(S0,S1)` из **того же** полного PCM; SHA из byte-range; `excerptSlice.length === S1−S0`;
  `excerptMap {S0,S1,i0,nLocal,Nfull,nFull}` пишется в golden (`input.excerptMap`).
- Для всех локальных кадров: `i_abs = i0 + i_local`, `off_abs = S0 + i_local*1024`;
  `timeSec_abs = (off_abs + 2048/2)/48000`; `tContent = Math.round(timeSec_abs*1000)`.
- Проверки: `timeSec_abs === golden_R[i_abs].timeSec`; `tContent_abs === golden_C[i_abs].tContent`;
  excerpt-computed R/C ≡ `golden_R/C[i0 .. i0+nLocal−1]` (R/C — все кадры); L — только interior по §2.4 (D3 precondition).
  Локальное сравнение не финальное — всегда `i_abs`.
- Окна (проверено): `10 032 128..11 328 512` → i0 9797, nLocal 1265; `5 568 512..5 663 744` → i0 5438, nLocal 92.

**F3. Канонизация, индексы, длины слоёв (см. также §3.3).**
- `arrayPosition === i` проверять **ДО канонизации** (запрет сортировки/перестановки).
- После: `canonR[i].i === canonC[i].i === canonL[i].i === i`; `C[i]` из `R[i]` (i→i); `tContent_i = Math.round(R[i].timeSec*1000)`.
- Длины: `frameCounts.R/C/L` по слоям; инварианты `n_C === n_R` (`toOfflineFrames = rows.map`, :55–74) и `n_L === n_C`
  (`applyReferenceLine out = frames.map`, `reference-line-feed.ts:110`) — обоснованы кодом, не допущение.
  FAIL → golden невалиден / STOP.

**F4. Мутант M4-16k-at-48k (pre-registered, см. §5) — CORRECTED (CEO, rev 3.3).**
- PCM декодируется в 16 kHz (`decodeVocals(url,{sampleRate:16000})` / OfflineAudioContext 16000; длительность сохраняется,
  sample count ≈ N/3); harness **явно** передаёт `sampleRate=48000` в `frameStream`.
- **sampleRate-разделение (golden остаётся неизменным; в mutant capture пишется фактический `dec.sampleRate`):**

  | Значение | Golden | M4 |
  |---|---|---|
  | `dec.sampleRate` | 48000 | **16000** |
  | `frameStream.sampleRate` | 48000 | 48000 |
  | `golden.sampleRate` | 48000 | 48000 (не меняется) |
  | PCM | 48 kHz | 16 kHz |

  В mutant capture: `golden` не переписывается; `mutant.decSampleRate = 16000` (фактический), `mutant.frameStreamSampleRate = 48000`.
- **Pre-registered expected results (полный список; мутант «убит» только если совпали ВСЕ ожидания, включая контрольные SAME):**
  1) `dec.sampleRate === frameStream.sampleRate` — **FAIL** (16000 vs 48000);
  2) `pcmLength === golden.pcmLength` — **FAIL** (≈ N/3);
  3) `pcmSha256 === golden.pcmSha256` — **FAIL**;
  4) `rows.length === golden.frameCounts.R` — **FAIL** (≈ N16/1024 vs N48/1024);
  5) `last timeSec === golden_R[last].timeSec` — **FAIL** (PCM ≈ 1/3 samples → last off меньше);
  6) `first timeSec === golden_R[0].timeSec` — **контрольная проверка, ожидается SAME** (`t0 = frameSize/2 / sampleRate = 1024/48000` —
     при frameSize=2048 и принудительном sr=48000 не меняется). НЕ объявлять мутант успешным только по падению одной проверки:
     в отчёте — все 6 ожиданий (5 FAIL + 1 SAME-контроль).
  M4 PASS (выжил, т.е. хотя бы одно ожидание не совпало так, как предсказано) → proof FAIL.
- **M4b-metadata-only** — отдельный опциональный мутант (PCM 48k, заголовок/sampleRate=16000): FAIL на проверке
  `sampleRate===48000`/header; не смешивать с M4.

**preflight-блок golden:** `preflight:{F1:{status:"PASS|FAIL|BLOCKED",...}, F2:{...}, F3:{...}, M4:{preRegisteredExpected:"FAIL",result:null}}`;
до фактического прогона все статусы `null` (заполняются только CDP, не предзаполняются).

1. **PCM и R (raw):** в dev-браузере (:3000) на странице с загруженным треком:
   ```js
   // page.evaluate, read-only
   // dev server :3000, base /beLive/ (проверено 007: /beLive/src/... → 200; /src/... → 404)
   const up = await import('/beLive/src/sandbox702/upcoming-notes.ts');
   const url = up.getVocalsUrl();
   const { pcm, sampleRate } = await up.decodeVocals(url, {});
   // sampleRate=48000; pcm — Float32Array → выгрузить float32le bytes / sha256
   const framesR = await up.analyzeVocalsFrames(url, { chunkSec: 0.25 });  // R_raw (абсолютные timeSec)
   // framesR: [{timeSec, midi, midiF, rms, depth, amb, octFlag...}] — это R_raw
   ```
   `decodeVocals` и `analyzeVocalsFrames` — экспортированы (`upcoming-notes.ts:847,882`).
2. **CDP capture semantics (P2).** Ниже — предлагаемая семантика; **реализуемость подтверждена только
   статически (007, served-строки); runtime-подтверждение — OPEN до первого браузерного запуска (OWNER GO).**
   Никаких утверждений «CDP работает» до runtime-проверки.

   | Точка | served URL : line (CDP line 0-based) | pause | что доступно в callFrame | что снимаем | фильтр / условие |
   |---|---|---|---|---|---|
   | **B0** `frameStream` entry (F1) | `.../upcoming-notes.ts` served 397 (CDP 396) — вход `frameStream(pcm, sampleRate, opts)` | function call | frame0: `pcm`, `sampleRate`, `opts`; caller frame `analyzeVocalsFrames`: `dec.pcm`, `dec.sampleRate` | `pcmProvenance` (strictEq `pcm===dec.pcm`, оба sampleRate, byte-range SHA LE) | caller frame доступен; `pcm` — objectId; `===` через `Runtime.callFunctionOn`; иначе BLOCKED (не PASS) |
   | **B1** `toOfflineFrames` | `.../useLivePitchFeed.ts` line 26 (CDP 25) — вход функции | function call | аргумент `rows` (Array), `arguments`; locals — после входа строки | `rows.slice(i0,i1)` = R_actual (в выбранном окне) | `Array.isArray(rows) && rows.length > 0`; shape-check ключей (`timeSec,midi,midiF,rms,depth,amb,octFlag`) |
   | **B2** `applyReferenceLine` return | `.../reference-line-feed.ts` line 100 (CDP 99) — `return { frames: out, stats, gapTimes }` | line/return | locals `out`, `stats`, `gapTimes`; args `frames`, `sr`, `options` | `out` = L_actual; детерм. `stats` | `sr === 1000`; `out.length === frames.length` |
   | **B3** pre-call source (перед `setData(withPresentation(...))`) | `.../useLivePitchFeed.ts` served 369 / 581 (CDP 368 / 580) — `setData(withPresentation({...` сразу после `const line = applyReferenceLine(base, baseSr)` | line | locals `line`, `base`, `baseSr`, `line.frames`, `line.stats` | `base` = **C_actual**; `line.frames` = **L_actual**; `baseSr` | `baseSr === 1000 && base.length > 0`; `line.frames.length === base.length` |

   - Для каждой точки: **hitId** (`hitCount`), `breakpointId`, `callFrameId`, served URL/line, снятые SHA;
     всё пишется в `cdpLog` golden.
   - Снятие — через `Debugger.evaluateOnCallFrame` (`returnByValue:true` для примитивов; для массивов — срез окна,
     чтобы не превысить лимит сообщения CDP; полный массив не гоняем).
   - После снятия — `Debugger.resume`; breakpoints удаляются.
   - **Что считается `C_UNVERIFIED / BLOCKED`:** B1 не сработал после готовности offline-контура / `rows` не массив /
     shape не совпал / CDP недоступен (нет Debugger / Playwright CDP session) / снятый объект не соответствует вызову.
   - **literal-port `toOfflineFrames` не допускается как доказательство C** — только вспомогательная сверка
     (port vs C_actual, 1:1) после CDP-захвата.

3. **L_actual и корреляция C → L → Store (P3).**
   - **Основная точка — B3** (один pause даёт `base` = C_actual, `line.frames` = L_actual, `baseSr` одного и того же вызова):
     запись корреляции `cdpHit = {hitId, bpId, callFrameId, url, line, baseSr, shaC, shaL, sameCall: null /* заполняется CDP */}`.
   - **Контроль по B2**: `out` (L) того же вызова должен совпадать по SHA с `line.frames` из B3; несовпадение → BLOCKED для L.
   - **Store snapshot НЕ является L:** `window.__pvizStore.getState().ref` пишется 902-бриджем (`PitchVizBridge.tsx:271-301`,
     `pitchVizPublish.publish`) — это НЕ результат вызова `applyReferenceLine` из offline-пути; поэтому store в L не
     используется. Store (zustand) snapshot — `NOT-VERIFIABLE` / не L (не используется).
   - **B3 = preCallSourceObserved (P2 CEO):** breakpoint B3 (served 369/581, CDP 368/580) стоит ДО вызова
     `setData(withPresentation({...}))`; он доказывает локальный `line.frames` и исходное выражение того же вызова
     (`base`=C, `line.frames`=L, `baseSr===1000`), НО **не** фактический аргумент `setData`: между ними вызов
     `withPresentation(d)` (`useLivePitchFeed.ts:299–301`, served 329–330: `return { ...d, presentation: toPresentation(d.ref, d.voice) }`).
     → статус B3 = **`preCallSourceObserved: captured`**; НЕ утверждать, что фактический аргумент setData захвачен.
     `reactCommit: NOT-VERIFIED`; `displayDelivery: NOT-VERIFIED`.
     Опционально (PROPOSED, только после runtime-подтверждения): пауза на входе `withPresentation` (`d.ref`) и/или
     `Debugger.setBreakpointOnFunctionCall` на `setData`; иначе — не заявляем.
   - **R→C provenance (P3 CEO):** канонический **R_actual** = `rows` из **B1** (вход `toOfflineFrames`) — того же
     offline-цикла (`useLivePitchFeed.ts:379–383`: `.then(rows => { _offlineFrames = toOfflineFrames(rows) })`);
     отдельный вызов `analyzeVocalsFrames` — **только контроль** (`R_control`), не замена R_actual.
     В golden: `rProvenance {b1HitId, rowsSha256, rowsLength, b3HitId, cSha256, order:"B1→B3 (один offline-цикл)"}`;
     проверки: `rows.length === base(C).length`; `Math.round(rows[i].timeSec*1000) === base[i].tContent`;
     `base === _offlineFrames` (если доступно в callFrame; иначе статическая ссылка на `:383`); вспомогательно:
     документированная карта `toOfflineFrames(rows)` → C 1:1 (проверка связности, не доказательство C).
   - **R→C field-level validator (D2 — полный):** для всех i = 0..n−1 проверить `base[i]` как результат `toOfflineFrames(rows[i])`:
     * `voiced_C === (rows[i].midi !== null)`;
     * `f0Cents_C === (voiced ? rows[i].midi * 100 : null)`;
     * `conf_C === (voiced ? Math.max(0.05, Math.min(1, 1 − rows[i].depth)) : 0)`;
     * `depth_C === rows[i].depth`;
     * `tContent_C === Math.round(rows[i].timeSec * 1000)`;
     * `source_C === (voiced ? 'ref' : 'none')`;
     * `vetoReason_C === (voiced ? null : 'no-ref')`;
     * `rms_C === 0`, `octUp_C === false`, `kStar_C === null`, `creak_C === false`, `residue_C === false`, `unconfirmed_C === false`;
     * порядок/индексы сохранены (`i → i`).
     Validator не заменяет CDP capture и не подменяет C_actual; целые/строки/null — exact, float — точное равенство того же JS-выражения.
   - **Канонизация, индексы, длины слоёв (F3, CEO corrections):** поле `i` появляется **только после канонизации**
     (позиционный индекс). **`arrayPosition === i` проверяется ДО канонизации** на сырых массивах (сортировка/перестановка
     при канонизации запрещены; канонизация только приписывает `i` в исходном порядке). После канонизации:
     `canonR[i].i === canonC[i].i === canonL[i].i === i`; `C[i]` — преобразование `R[i]` (i→i); `tContent[i] =
     Math.round(R[i].timeSec*1000)`, `tContent` не убывает; для excerpt `i_abs = i0 + i_local`.
     Длины слоёв задаются **по слоям отдельно** `frameCounts.R` (n_R), `frameCounts.C` (n_C), `frameCounts.L` (n_L);
     инварианты с обоснованием по коду: `n_C === n_R` (`toOfflineFrames = rows.map(...)`, `useLivePitchFeed.ts:55–74`);
     `n_L === n_C` (`applyReferenceLine`: `out = frames.map(f => ({...f}))`, `reference-line-feed.ts:110`, «длина и
     tContent НЕ меняются»; voiced-точки меняют значения, но не длину). Равенство длин — следствие этих инвариантов,
     а не допущение. Каждый слой валидируется против собственного `frameCounts.*`. FAIL любого → golden невалиден / STOP.
   - Пересчёт `applyReferenceLine(C_actual, 1000)` — **только проверка (recomputed)**, не замена L_actual; несовпадение SHA → BLOCKED.
   - Если B3/B2 не удалось или `baseSr !== 1000` / `base.length === 0` → **L_actual = NOT-VERIFIABLE → BLOCKED**
     (не подменять повторным вызовом функции).
   - served-строки (Vite transformed JS): toOfflineFrames 26/CDP25; applyReferenceLine entry 18/CDP17; return 100/CDP99;
     `setData` served 369 / 581 (CDP 368 / 580); при изменении served-строки — перезамер (STOP/пересмотр).

4. **Producer пишет** `golden-04-offline-v2.json` + PCM-контейнер и SHA слоёв; **runner (006)** этих шагов не делает.
   Два захвата: 2 свежие загрузки страницы **или** `clearVocalsFramesCache(url)` (экспортирована :915) — иначе
   `analyzeVocalsFrames` вернёт кэш (`vocalsFrameCache`), и SHA совпадёт «по построению».
   `?s702=1` нужен только для диагностического `__pvizFeed/probeSnapshot` (`diagnosticHas(...,'s702')`, useLivePitchFeed.ts:398–420);
   для C/L он не используется (C/L — через CDP). `?s702Test=1` probe не открывает. В шапку: `captureMethod:"cdp-breakpoint"`,
   `diagnosticParam:"s702"`, `url`, `tonStoreRefEmpty:true` (useTonStore.ref === null — иначе TON·LAB перекрывает путь A),
   `writer`, `__pitchOwner`, `probeSnapshot`, `cacheCleared`, `base:'/beLive/'`.
5. Если какой-то шаг в браузере окажется невыполним без вмешательства в исследуемый путь →
   **честная пометка**: соответствующий слой не parity, статус BLOCKED для этого слоя (без имитации).

---

## 4. Раздельные правила: детерминизм vs parity (закрыто замечание №3)

### D. Детерминизм (внутри одного runner/runtime)
- 2 полных прогона runner на одном и том же PCM → **байт-идентичные файлы** (одинаковый SHA всех слоёв).
- То же для producer: ≥2 захвата golden → если SHA различаются — golden нестабилен → BLOCKED (не parity).
- ε здесь не применяется вообще: только exact/identical.

### R. Уровни доказательности (CEO FINAL P1)
- **`independent execution / verification`**: producer (007) ≠ runner (006) — разные роли/сессии; это независимая
  проверка ВОСПРОИЗВЕДЕНИЯ, а не независимая валидация алгоритма.
- **`repeatability`**: 2 захвата producer в одном коде/браузере/runtime — только повторяемость.
- **`algorithm validation`**: Phase 3a **НЕ доказывает** (нужны внешние аудио-референсы 03/05a/05b/OWNER — Phase 3b/metrics).
- **`cross-model / cross-runtime independence`**: отсутствует (все звенья — deepseek; один runtime) — не заявляем.
- **Мутанты** подтверждают чувствительность parity-теста, НЕ независимость исходной реализации.
- CDP C/L capture — снятие фактического объекта вызова; «независимым источником» не называется.

### P. Parity (producer golden ↔ runner)
- **По умолчанию ε = 0** (exact match) по всем полям R/C/L.
- Если exact fails на float-полях с малыми |Δ| (разные движки/сборки V8):
  1. фиксируется отчёт о расхождении (поля, max |Δ|, распределение);
  2. попытка устранить (тот же runtime/сборка Node/Chromium; no cross-runtime uncertainty);
  3. **только после измеренной калибровки**: ≥2 producer × ≥2 runner на калибровочном корпусе
     (excerpt + synthetic fixture), `ε_f = max_abs_difference` по каждому полю f; значения пишутся
     в golden `calibration.measured`; любое ненулевое ε требует утверждения CEO.
- Целочисленные/строковые/булевы поля (`voiced`, `midi`, `source`, `vetoReason`, флаги, индексы) — **всегда exact**, ε нет.
- `timeSec`/`tContent`/`t_abs`: exact (одна и та же формула в одном runtime; для разных runtime — только по калибровке).
- Любое расхождение вне ε → **FAIL** с `i`, полем, golden/runner значением.

### S. Каноническая сериализация (canonical-json-v1) — P5 (раздельные спецификации)

**S1. Envelope `golden-04-offline-v2.json` (ОБЯЗАТЕЛЬНО для acceptance golden) — ERRATA rev 3.4 (CEO):** canonical JSON
(UTF-8 no BOM, без пробелов, ключи в фиксированном порядке §2.2, числа `JSON.stringify`, `null` всегда, no `undefined`).
Envelope = **обязательная шапка §2.2 целиком** — `schema`, `goldenId`, `createdAt`, `producer` (`kind`, `entry`, `treeId`,
`env`, `dev`, `pitchOwner`, `browser`, `runtime`, `opts`), `input` (`source`, `vocalsSha256`, `pcm`, `decode`, `pcmProvenance`,
`excerptMap`), `timeBase`, `layersRef`, `frameCounts`, `serialization`, `layerSha256`, `boundary`, `calibration`, `lCapture`,
`rProvenance`, `reactCommit`, `displayDelivery`, `cdpLog`, `preflight`, `notes` — **плюс** `layersRef` (пути к
`layer-R/C/L.ndjson`), `frameCounts`, `layerSha256`.
**Inline-массивы R/C/L в acceptance golden ЗАПРЕЩЕНЫ** (данные слоёв — только в NDJSON); inline допускается только в
legacy/diagnostic (если понадобится) с проверкой S4. `probeSnapshot` — опционален (в golden #1 отсутствует: C/L сняты CDP, не probe).

**S2. NDJSON слоёв:** `layer-R.ndjson`, `layer-C.ndjson`, `layer-L.ndjson` — 1 кадр = 1 строка, LF после каждой строки,
финальный LF, без пробелов, **порядок ключей** ровно как в §1. Все ключи всегда присутствуют; отсутствие = `null`
(не omit): `octProven: null|true`; `midiF: null` при unvoiced; числа: int — десятичное, float — ECMAScript
`Number.prototype.toString()` (shortest round-trip); **`-0` → `0`**; `NaN`/`±Infinity` запрещены (STOP); доп. округлений нет;
строки — стандартное JSON-экранирование; bool — `true`/`false`; null — `null`.
Optional-поля R: только `octProven` (и `tauPick`, если появится) — при отсутствии `null`; перечень фиксирован.

**S3. Что хешируется (явно):**
- `layerFileSha256` = SHA-256 UTF-8 байтов **файла NDJSON целиком** (включая финальный LF);
- `layerArraySha256` = SHA-256 UTF-8 байтов `'[' + lines.join(',') + ']'` (канонический JSON-массив);
- `envelopeSha256` = SHA-256 байтов canonical envelope;
- `L_stats_det_sha256` = SHA-256 canonical JSON-объекта stats (фикс. ключи; без `elapsedMs`/`appliedAt`);
- `layerSha256` в golden = **`layerFileSha256`** каждого слоя (явно указано).

**S4. Соответствие inline ↔ NDJSON (только legacy/diagnostic):** `jsonArrayBytes(inline)` (re-canonicalize) === `'[' + lines.join(',') + ']'`;
`sha256(jsonArrayBytes)` === `layerArraySha256`; иначе golden невалиден → STOP.

**S5. Обязательная проверка:** browser JS и Node дают **один SHA** на одном массиве; иначе BLOCKED (виноват сериализатор).

---

### T. L stats.det — каноническая структура (D5)

`stats.det` = canonical JSON-объект ровно с этими ключами в этом порядке (14 ключей):
`mode` (string, `"med7"`), `jumpCents` (number, 600), `gapMs` (number, 200), `markerThresholdCents` (number, 180),
`framesIn` (int ≥0), `framesOut` (int ≥0), `voicedIn` (int ≥0), `voicedOut` (int ≥0), `points` (int ≥0),
`jumpsBefore` (int ≥0), `jumpsAfter` (int ≥0), `rejected` (int ≥0), `gaps` (**number** — число gap-переходов, НЕ массив),
`source` (string, `"med7nc"`).

- `gaps` — скаляр (число), не массив. Сортировка/структура `gaps` не применима; список времён — `gapTimes` —
  **отдельный return `applyReferenceLine`**, вне `stats.det` и вне `L_stats_det_sha256`; если включается в golden,
  то только как отдельное **диагностическое** поле вне SHA (numeric ascending, дубликатов нет, exact-сравнение).
- **Исключены из `stats.det` и всех хешей:** `elapsedMs`, `appliedAt` (недетерминированные); `_feedMs`, `_uiMs`;
  `gapTimes` (отдельный return).
- `L_stats_det_sha256` = SHA-256 UTF-8 canonical JSON `stats.det` (ключи в порядке выше).

---

## 5. Поля сравнения (сводно) и мутанты

| Поле | Слой | Правило |
|---|---|---|
| counts, `i`, `voiced`, `midi`, `source`, `vetoReason`, `octFlag`, `kStar`, `creak`, `residue` | R/C/L | exact |
| `timeSec` / `tLocal` / `tAbs` / `tContent` | R/C | exact (иначе по калибровке) |
| `midiF` | R | exact по умолчанию; ε — только по §4 P |
| `rms`,`depth`,`amb` | R | exact по умолчанию; ε — только по калибровке |
| `f0Cents` | C/L | exact (кратен 100) |
| `conf` | C | exact по умолчанию; ε — только по калибровке |
| `L stats.det` (см. §4 T) | L | exact; 14 ключей в каноне; `gaps`=number; `gapTimes` — диагностика вне SHA |
| `boundary_skipped` кадры | **L only** | не входят в L-PASS; R/C сравниваются на всех кадрах excerpt |

**Мутанты (негативный контроль):** ≥5, все обязаны FAIL; PASS = «убито Y из Y».
- объявленные 4: (1) hop 512 вместо 1024; (2) frameSize 1024 вместо 2048; (3) `midiF` заменён квантованным `midi`
  в R-слое; (4) **M4-16k-at-48k** (F4, CORRECTED rev 3.3): PCM декодируется в 16 kHz (`decodeVocals(url,{sampleRate:16000})`,
  длительность сохраняется, sample count ≈ N/3); harness **явно** передаёт `sampleRate=48000` в `frameStream`.
  Golden не меняется: `golden.sampleRate=48000`, `golden.decSampleRate=48000`; mutant capture пишет фактический
  `mutant.decSampleRate=16000`, `mutant.frameStreamSampleRate=48000`.
  **Pre-registered expected (5 FAIL + 1 SAME-контроль):** `dec.sampleRate===frameStream.sampleRate` FAIL (16k vs 48k);
  `pcmLength===golden.pcmLength` FAIL (≈N/3); `pcmSha256===golden.pcmSha256` FAIL; `rows.length===golden.frameCounts.R` FAIL
  (≈N16/1024 vs N48/1024); `last timeSec===golden_R[last].timeSec` FAIL; **`first timeSec===golden_R[0].timeSec` — SAME
  (контроль)**, т.к. `t0 = (0 + 2048/2)/48000 = 1024/48000`. M4 PASS (выжил) → proof FAIL.
  **M4b-metadata-only** (опционально, отдельно): PCM 48k, заголовок/sampleRate=16000 → FAIL на проверке `sampleRate===48000`/header; не смешивать с M4.
- **held-out ≥1**: объявляется аудитором ПОСЛЕ прогона из его закрытого списка; пул заранее не публикуется.
- Выживший мутант → parity FAIL (переделка proof).

**P4 — отдельный статус: `OPEN / NOT-TESTED`; в PASS Phase 3a НЕ входит.**
- Phase 3a PASS = только P0–P3 (паспорт, детерминизм runner, parity R/C/L, мутанты+held-out).
- P4 требует отдельного acceptance-контракта: корпус + заранее зафиксированные ожидания. Черновик корпуса (DRAFT, НЕ acceptance):
  реальная тишина из стема (сегмент+offset+SHA); синтетика тишина/шум; тон 220 (48k); weak-fund 277;
  submix 311+155; octave-bursts 10/30/50/100/200 ms; silence→tone; старт после reset.
- До прогона 006+007 подписывают для каждого состояния ожидаемые инварианты (voiced/f0Cents/midi/rms/…).
  Без этого P4 не запускается как acceptance; exploratory-прогон — только статус `NOT-TESTED`.

---

## 6. TREE-ID и STOP-протокол

- **TREE-ID** до старта: HEAD **`334538dae2347b649ee4e947a2b45f2fd31686d4`**, DIRTY **455**, SHA модулей — полный список 11 файлов (§2.2; `useLivePitchFeed.ts`/`PitchVizBridge.tsx` dirty — рабочие SHA; см. 007-паспорт).
- Сверка TREE-ID golden.producer.treeId ↔ runner.treeId (в момент исполнения) — обязательна; расхождение → STOP.
- **STOP-условия (немедленно, без «дорисуем»):**
  1) golden.producer ≠ runner (по журналу);
  2) SHA PCM не совпал / runner декодировал mp3 сам;
  3) TREE-ID изменился между producer и runner (или во время прогона);
  4) любой расхождение вне ε (после калибровки);
  5) golden без обязательных полей шапки;
  6) попытка получить golden через runner или через live V2/V1 вместо offline A;
  7) изменение кода/конфига во время подготовки (фиксируется SHА; если изменено — новый TREE-ID → новый golden).
- STOP → запись `stop_reason` в отчёт; старые артефакты не удаляются; продолжение только по новому OWNER GO.

---

## 7. Что Phase 3a доказывает и что НЕ доказывает

**Доказывает (если PASS):**
- Детерминированное воспроизведение **offline-path 04 (A)** (R/C/L) на зафиксированном PCM/опциях:
  runner выдает тот же контур (с точностью ε/0), что producer-браузер. (P4 в это не входит — отдельный OPEN/NOT-TESTED.)
- То, что будущие 04-метрики (сравнение с 03/05a/05b) можно считать именно для канона A.
- Что change в коде, ломающий путь, будет пойман parity (мутанты).

**НЕ доказывает:**
- правильность F0 относительно аудио-истины (это Phase 3b/метрики — 03/05/OWNER);
- качество `pitch-core-v2` (отдельно, Phase 3b);
- parity live/V2/V1 путей (не канон);
- synchronous onset/timing истину (sync отдельно не калиброван; Phase 1.4 не авторизовали);
- корректность med7nc как алгоритма (только что применён тот же фильтр);
- работу на других треках/сэмпл-рейтах (контракт — для этого стема 48k).

---

## 8. Открытые пункты и решения (v2.5 — полностью переписан, P4 CEO)

**Закрыто в этом контракте (не требует решения):**
- R/C/L — единая трёхслойная схема;
- C — CDP-capture фактического аргумента (literal-port запрещён как доказательство);
- L — CDP-capture результата `applyReferenceLine` этого же вызова; store.ref — не L;
- PCM — raw float32le, 48 kHz, SHA;
- excerpt — только выровненный по hop: `10 032 128..11 328 512` samples = `209.0026667..236.0106667` s
  (второй: `5 568 512..5 663 744` = `116.0106667..117.9946667` s);
- canonical-json-v1 — спецификация сериализации;
- детерминизм (ε=0, identical SHA) vs parity (ε=0 default, калибровка только по измерению + CEO);
- мутанты (4 + held-out); TREE-ID + STOP; Phase 3a PASS = P0–P3;
- P4 → `OPEN / NOT-TESTED` (отдельный контракт/корпус);
- producer 007 / runner 006 — согласовано (sign-off 2.4); OWNER может переназначить.

**Открыто (реальные открытые вопросы):**
1. **GO на браузерный producer и Phase 3a — НЕ ВЫДАН; только OWNER.**
2. **CDP runtime-подтверждение** (B1/B2/B3: hit, scope, args, served-строки) — OPEN; без runtime-данных
   `C_UNVERIFIED` / `L_UNVERIFIED` → BLOCKED (не имитировать).
3. **Store correlation** — `NOT-VERIFIABLE` без изменения продукта (store.ref пишет 902 bridge); не используется для L.
4. **P4** — `OPEN / NOT-TESTED` (корпус и ожидания — отдельно).
5. **Ненулевой ε** — только после `calibration.measured` + утверждения CEO.
6. **Окончательная геометрическая приёмка Y** (L3) — PRELIMINARY (3/9 PNG; остальные — интерполяция).
7. Выбор второго excerpt (опционально) — producer/OWNER.

**Устаревшее — удалено (P4):** literal-port как открытое решение; `[209.0,236.0]`/`[116.0,118.0]` без выравнивания;
любые ссылки на liveStoreCheck как часть контракта.

---

**Приложение A (L3/L4 от 007, приняты к сведению):** Y-геометрия независимо: 55 линий, шаг 14.796 px,
rms 1.03 px vs формула 006; 59 плашек, median frac 0.355, +0.146 st; 40/59 vs 10/59 → линия = граница строки.
L4: 8/8 OWNER-окон совпали с CSV (`05-OWNER-ACTIONS-v3.md` ↔ `data/02-vs-audio-mismatch-v3.csv`).
**Приложение B:** 009 в этом прогоне — `deepseek-v4.1-flash` (не astra) — см. `PHASE-3A-CONTRACT-REVISION` (v1) App. A.

— 006 + 007, 2026-12-14

---

## 9. Changelog rev 2.1 — применены P1–P8 ревью 007 (2026-12-15)

| Пункт 007 | Что исправлено |
|---|---|
| **P1** (блок) | Режим A: golden-слои на полном стеме (абсолютное время); `timeSec_abs=(off_abs+frameSize/2)/48000`, `tContent=round(timeSec_abs*1000)`; excerpt для runner только при `excerptStartSample % 1024 == 0` (+пример выровненных границ 10032128/11328512), `i_abs = start/1024 + i_local`, `off_abs = start + off_local`; иначе режим B (тогда §7 ограничивает scope excerpt'ом) |
| **P2** (блок) | Границы med7nc — по voiced-точкам: skip first/last 3 voiced, ≥3 voiced-контекста с обеих сторон, gapMs=200 по voiced-точкам; PAD 500 ms — только sanity; golden хранит правило + SHA списка исключённых |
| **P3** (блок) | Импорты dev-страницы `/beLive/src/...` (не `/src/`); `up.getVocalsUrl()`; `?s702=1` для `__pvizStore/__pvizFeed`; добавлен live cross-check `window.__pvizStore.getState().ref` ↔ `applyReferenceLine(C,1000).frames` → `liveStoreCheck`; 2 захвата через 2 загрузки / `clearVocalsFramesCache(url)`; поля captureMethod/diagnosticParam/url/tonStoreRefEmpty/writer/pitchOwner/probeSnapshot/cacheCleared |
| **P4** (блок) | PCM только raw float32le (`.f32`/`.f32.gz`); FLAC/целочисленные контейнеры запрещены; SHA после распаковки; endianness little |
| **P5** | `serialization: canonical-json-v1` (фикс. порядок ключей, без пробелов, UTF-8, NDJSON/CSV-схема). `layerSha256` по байтам этой сериализации |
| **P6** (блок) | HEAD `334538dae2347b649ee4e947a2b45f2fd31686d4`, DIRTY 455; полный список 11 модулей (вкл. `reference-line.ts 55947703…`), dirty SHA — рабочие |
| **P7** | golden → `golden-04-offline-v2.json`; `applyReferenceLine` строка 71; `LIVE_REFERENCE_OPTIONS` markerThresholdCents=180, source med7nc; C `conf=0` для unvoiced; held-out пул не публикуется; `applyReferenceLine(base,1000)` — ms-timebase ≠ audio sr 48000 |
| **P8** | Поля producer: captureMethod, diagnosticParam, url, tonStoreRefEmpty, writer, probeSnapshot, cacheCleared, base, __pitchOwner — в шапке |

— 006 + 007 (rev 2.1, 2026-12-15)


---

## 10. Changelog rev 2.3 — CEO R2 (15.12)

| Требование CEO | Что сделано |
|---|---|
| C: literal-port → проверка соответствия продукту | §3: C_actual снимается **CDP debugger** (breakpoint `useLivePitchFeed.ts:55` → rows; `reference-line-feed.ts:71` → frames при `sr===1000`); literal-port не допускается как доказательство, только вспомогательная сверка; нет CDP → C_UNVERIFIED/BLOCKED |
| Повторяемость ≠ независимость | §4 R: 2 захвата producer — только repeatability; независимость = роли producer 007 / runner 006 + CDP C/L + мутанты; кросс-модельной нет |
| ε=0 не догма; сериализация | §4 S: canonical-json-v1 детально: UTF-8 без BOM, LF, NDJSON, порядок ключей, null всегда, JS shortest-roundtrip float, `-0→0`, запрет NaN/Inf, layerSha256 по байтам файла слоя; browser↔Node cross-test |
| P4 не в PASS | §5/§7: `P4 STATUS: OPEN / NOT-TESTED`; Phase 3a PASS = P0–P3; отдельный корпус/ожидания до прогона |

— 006+007 rev 2.3, 2026-12-15


---

## 11. Changelog rev 2.4 — блокер 007 (L через CDP, served-строки, octProven)

| Пункт 007 | Что исправлено |
|---|---|
| Блокер: L через `__pvizStore.ref` — ошибка | §0/§3: `__pvizStore.ref` пишет 902-бридж, не offline; L снимается **CDP**: breakpoint на `return {frames:out,...}` `reference-line-feed.ts` served 100 (CDP 99) → `out`, или на `setData` после `applyReferenceLine` (served 369/581) → `line.frames` при `baseSr===1000`; сверка SHA с `applyReferenceLine(C_actual,1000)`. `liveStoreCheck` удалён; добавлены `lCapture`, `cdpLog` |
| served-JS vs TS строки | §3: таблица (toOfflineFrames 26/CDP25; applyReferenceLine 18/17; return 100/99; setData 369/581); URL по served-модулям (`b367e54f…`, `5637a970…`) |
| octProven optional vs «все ключи» | §1/§4 S: `midiF: null` при unvoiced; `octProven: null|true`; список optional фиксирован; null, не omit |

— 006+007 rev 2.4, 2026-12-15


---

## 11. Финальный контроль (CEO P5)

- **006** — методология и evidence (§1–§7, §4 S, §5–§7).
- **007** — сверка с кодом и реализуемость (§3 CDP semantics, served-строки, SHA модулей).
- Один общий документ (этот), один changelog (ниже), явные списки закрыто/открыто (§8).

## 12. Changelog rev 2.5 — CEO FINAL DOCUMENT REVISION (P1–P5)

| Пункт CEO | Что исправлено |
|---|---|
| P1 независимость | §4 R переписан: independent execution/verification (producer 007 ≠ runner 006), repeatability (2 захвата), algorithm validation — НЕ доказывается, cross-model/runtime independence — отсутствует; мутанты = чувствительность теста, не независимость |
| P2 CDP semantics | §3.2: таблица B1/B2/B3 (точкая served URL:line + CDP line, pause type, что доступно в callFrame, что снимаем, фильтр); runtime-подтверждение — OPEN; не заявляем реализуемость без данных; список C_UNVERIFIED/BLOCKED |
| P3 correlation | §3.3: B3 (один pause) даёт base=C_actual, line.frames=L_actual, baseSr, hitId; контроль B2 out==line.frames; store.ref НЕ L (пишет 902 bridge) → NOT-VERIFIABLE и не используется; recomputed — только проверка; нет B3/B2 → L NOT-VERIFIABLE/BLOCKED |
| P4 §8 consistency | §8 полностью переписан: закрыто/открыто; удалены literal-port и невыровненные `[209.0,236.0]`; указано GO не выдан; P4 OPEN/NOT-TESTED |
| P5 final control | §11: 006 методология/evidence, 007 код/реализуемость; один документ + один changelog + списки |

— 006 + 007, rev 2.5, 2026-12-15


---

## 13. Changelog rev 2.6 — WORD-FIX 007 (peered review rev 2.5)

- §2.1: убрано слово «независимый» из рекомендации producer=007/runner=006 (противоречило §4 R / CEO P1): теперь
  «отдельная роль; не runner».
- §2.2 `lCapture.method`: `"cdp-caller(B3)|cdp-return(B2)"`; добавлено `sameCallAsC:true`.
- §3.3: явно разделены `store (zustand) snapshot` (NOT-VERIFIABLE, не L) и **consumer boundary** —
  B3 pause → `line.frames` → `setData(withPresentation({ref: line.frames}))`; опциональная post-render проверка
  `PitchCanvas` props `data.ref` — PROPOSED/OPEN.

— 006+007 rev 2.6, 2026-12-15

- rev 2.7: typo-fix §3.3 — `setData` served 369 / 581 (CDP 368 / 580).


---

## 14. Changelog rev 2.8 — аудит 007 v2.7 (D1/D2 + мелочи)

- **D1:** §2.2 — `lCapture.L_actual_sha256/matchesRecomputedL/sameCallAsC` и `cdpLog.hits` по умолчанию **`null`** (не true/число);
  добавлено правило: golden с `true` без `cdpLog` → невалиден/BLOCKED.
- **D2:** §3.3 — B3 = только `callerArgBoundary: captured`; `reactCommit: NOT-VERIFIED`; `displayDelivery: NOT-VERIFIED`;
  «→ PitchCanvas» убран как доказательство; fiber-проверка PROPOSED/OPEN.
- **Мелочь:** `servedLineCDPByMethod` (`B2:99`, `B3:[368,580]`); `servedUrlByMethod`; capture validators
  (`rows.length === floor((pcm.length-2048)/1024)+1`; first `timeSec === 1024/48000`; pcmSha; excerpt-slice SHA;
  не вызывать clearDecodedCache между decode и analyze).

— 006+007 rev 2.8, 2026-12-15


---

## 15. Changelog rev 2.9 — CEO P5/007: границы L и контекст med7nc

- §2.4 переписан по коду `reference-line.ts`:
  - refFramesToPoints только voiced; median 7 voiced (±3), avg ±1; gap `>0.2 s` обнуляет первую точку после gap
    (`f0Cents=null, source='none', vetoReason='line-gap'`);
  - режим A: R/C совпадают с полным стемом для всех кадров excerpt; L — только для voiced-точек с ≥3 voiced до/после;
  - gap-эффект у края возможен только j=0 (в skip);
  - boundary_skipped(L) = первые/последние 3 voiced-точки (по индексу voiced-точки); unvoiced — напрямую;
  - обязательная gap-dependent проверка interior (gapTransitionInteriorCount + gapTransitionCheck + SHA), несовпадение → BLOCKED;
  - явно разделены scope: R/C — все кадры excerpt; L — только interior;
  - golden.boundary: rule / skippedVoicedIndicesSha256 / gapTransitionInteriorCount / gapTransitionCheck / padMsSanity.

— 006+007 rev 2.9, 2026-12-15


---

## 16. Changelog rev 2.10 — M2/007: §2.6 (validity + capture validators в теле)

- Добавлен §2.6 «Golden validity & capture validators» (перенесено из changelog §14): D1 golden validity rule
  (true без cdpLog → невалиден/BLOCKED), capture validators (rows.length, first timeSec, pcmSha, excerpt-slice SHA,
  S0%1024, i_abs, clearDecodedCache, выровненные окна 10032128..11328512 / 5568512..5663744).
- §0 row №2: PAD ≥ 500 ms помечен как sanity (не критерий); boundary_skipped — по voiced-правилу §2.4.

— 006+007 rev 2.10, 2026-12-15


---

## 17. Changelog rev 3.0 — CEO FINAL REVISION P1–P7 (007 task)

| CEO/007 пункт | Что внесено |
|---|---|
| **P1** PCM/R preflight | §3.0 (PASS/FAIL): pcm.sha256; rows.length; first timeSec; **last timeSec === rows.length*1024/48000**; шаг timeSec; excerpt S0%1024, i_abs, slice SHA, n_local; окна 1265/92; clearDecodedCache; **chunking proof** (chunkFrames=12, yield only, единая сетка off+=1024) |
| **P2** B3 | B3 переименован в **preCallSourceObserved** (pause ДО setData(withPresentation(...)); withPresentation(d) :299–301 вставлен между → аргумент setData НЕ доказан); reactCommit/displayDelivery NOT-VERIFIED; опциональные B4 PROPOSED/OPEN |
| **P3** R→C provenance | R_actual = rows из B1 (вход toOfflineFrames) того же offline-цикла 379–383; отдельный analyzeVocalsFrames = R_control; `rProvenance {b1HitId, rowsSha256, rowsLength, b3HitId, cSha256, order:B1→B3}`; проверки rows.length==base.length, round(rows[i].timeSec*1000)==base[i].tContent, base===_offlineFrames |
| **P4** boundary_skipped | §5: `L only` (R/C — все кадры excerpt), согласовано с §2.4 |
| **P5** serialization | §4 S разделён: S1 envelope (recommend layersRef, без inline), S2 NDJSON слоёв, S3 какие байты: layerFileSha256 / layerArraySha256 / envelopeSha256 / L_stats_det_sha256 / layerSha256=layerFileSha256, S4 inline↔NDJSON, S5 browser↔Node |
| **P6** статусы | строка статусов в шапке: CDP OPEN; preCallSourceObserved; react/display NOT-VERIFIED; P4 OPEN/NOT-TESTED; ε по калибровке+CEO; OWNER GO NOT ISSUED |
| **P7** closure | таблица закрытия P1–P7 (этот §17) + один changelog; SHA в мост → 007 sign-off → CEO |

— 006+007 rev 3.0, 2026-12-15


---

## 18. Changelog rev 3.1 — CEO FINAL MICRO-REVISION D1–D5

| Пункт | Статус | Что внесено |
|---|---|---|
| **D1** lastTimeSec | CLOSED | §3.0: `timeSec[n−1] = ((n−1)*hopSize + frameSize/2)/sampleRate = n*1024/48000` при 2048/1024/48000; шаг 1024/48000 |
| **D2** R→C mapping | CLOSED | §3.3: полный field-level validator всех полей toOfflineFrames (`voiced`, `f0Cents=midi*100|null`, `conf=clamp(1−depth)`, `depth`, `tContent=round(timeSec*1000)`, `source`, `vetoReason`, `rms=0`, `octUp=false`, `kStar=null`, `creak=false`, `residue=false`, `unconfirmed=false`, порядок i→i); не заменяет CDP C_actual |
| **D3** gap provenance | CLOSED | §2.4: условие силы j=0 (полные предыдущие voiced-точки + полная сетка); первая voiced-точка excerpt сверяется с полным L; эталон t_{j−1} — полный L стема; нет полного L → L-check BLOCKED |
| **D4** serialization | CLOSED | §4 S1: envelope = только layersRef + frameCounts + layerSha256; inline R/C/L в acceptance golden запрещены; S4 только legacy/diagnostic; §2.2 schema — layersRef |
| **D5** L stats | CLOSED | §4 T: канон stats.det (14 ключей в порядке mode…source, типы), `gaps`=number (не массив); `gapTimes` — отдельный return, диагностика вне stats.det и вне SHA; исключены elapsedMs/appliedAt/_feedMs/_uiMs; `L_stats_det_sha256` = canonical JSON stats.det; §5 L stats → exact канон |

— 006, rev 3.1, 2026-12-15

---

**rev 3.1.1 (2026-12-15, 006):** stale-line fix по 007 — §18 D5-строка выровнена с §4 T (`gaps`=number; `gapTimes` вне stats.det и вне SHA; `L_stats_det_sha256`); нормативное тело §2.4/§3.0/§4 T/D1–D5 без изменений.


---

## 19. Changelog rev 3.2 — PREFLIGHT PROTOCOL F1–F4 (CEO ACCEPT v3.1.1 + REQUIRED CORRECTIONS)

**База:** v3.1.1 (ACCEPT documentary CEO, SHA `fd72acad…`) — нормативное тело сохранено; добавлен §3.1 preflight, §5 M4/M4b,
§2.2 `pcmProvenance`/`excerptMap`, §2.3 F1, §2.4 F2, §3.3 F3, статусы обновлены (v3.1.1 ACCEPT documentary; rev 3.2 — на review).

### Closure F1–F4 (замечание → изменение → проверяемый критерий → статус)

| # | Замечание CEO | Изменение в rev 3.2 | Проверяемый критерий (PASS) | Статус |
|---|---|---|---|---|
| **F1** | PCM provenance identity | §3.1 F1 + §3.0 B0 (bp на `frameStream` served 397/CDP 396) + caller frame `analyzeVocalsFrames` → `dec.pcm`; `pcm===dec.pcm` через `Runtime.callFunctionOn`; без повторного `decodeVocals`; `decSampleRate`/`frameStreamSampleRate` отдельно; SHA byte-range LE float32; §2.2 `pcmProvenance` | `strictEq===true`; `equalSampleRates===true===48000`; `pcmSha256` = SHA(raw LE bytes from byteOffset/byteLength); caller frame доступен; иначе BLOCKED | CLOSED (документ) |
| **F2** | full-stem↔excerpt mapping | §3.1 F2 + §2.4: S0,S1,Nfull целые ≥0; `S1` exclusive; bounds; `S0%1024===0`; `i0`,`nLocal`,`nFull`; `excerptSlice` из того же PCM; `i_abs`; общая формула `timeSec(off)`; `excerptMap` в golden | Все неравенства/формулы выполняются; `timeSec_abs===golden_R[i_abs].timeSec`; excerpt-computed R/C ≡ golden_R/C slice; L interior §2.4; окна 1265/92 | CLOSED (документ) |
| **F3** | D2 index/order | §3.1 F3 + §3.3: `arrayPosition===i` ДО канонизации; после — `canonR/C/L[i].i===i`; `frameCounts.R/C/L` по слоям; инварианты `n_C===n_R` (:55–74), `n_L===n_C` (`reference-line-feed.ts:110`) | `arrayPosition`-проверка на сырых; индексы i→i; каждая длина против своего `frameCounts`; FAIL → STOP | CLOSED (документ) |
| **F4** | M4 16k-at-48k однозначность | §3.1 F4 + §5: точное определение (PCM 16k, harness передаёт sr 48000; sampleRate-таблица golden/mutant разведена); pre-registered expected (5 FAIL + 1 SAME); M4b-metadata-only отдельно | M4 обязан совпасть со всеми 6 ожиданиями (5 FAIL + first timeSec SAME-контроль); M4 PASS (выжил) → proof FAIL; M4b не смешивать с M4 | CLOSED после rev 3.3 (см. §20) |

### Остающиеся OPEN / NOT-VERIFIED (без изменений)

- **CDP runtime** — OPEN (до OWNER GO и первого браузерного прогона; все `null`, `true` не предзаполняются).
- **`preCallSourceObserved` (B3)** — captured только после CDP; reactCommit / displayDelivery — NOT-VERIFIED.
- **P4 acceptance** — OPEN / NOT-TESTED; вне PASS Phase 3a (PASS = P0–P3).
- **Ненулевой ε** — только по измеренной калибровке + утверждение CEO; default ε=0.
- **held-out мутант** — объявляется аудитором после прогона; пул не публикуется.
- **OWNER GO** — NOT ISSUED (ни документ, ни ACCEPT CEO не создают разрешения на запуск).

— 006, rev 3.2, 2026-12-15


---

## 20. Changelog rev 3.3 — F4 CORRECTION (CEO REVIEW rev 3.2: ACCEPT WITH ONE REQUIRED CORRECTION)

**База:** rev 3.2 (F1–F3 ACCEPT CEO; F4 — REQUIRED CORRECTION). Остальной текст v3.2 не изменён.

### Что исправлено в F4

| # | Замечание CEO | Исправление |
|---|---|---|
| **F4.1** | Противоречие в sampleRate: `decSampleRate` mutant должен быть 16000, golden — 48000 | §3.1 F4 + §5: добавлена таблица: golden `dec.sampleRate=48000`, `frameStream.sampleRate=48000`, `golden.sampleRate=48000`, PCM 48k; mutant: `dec.sampleRate=16000`, `frameStream.sampleRate=48000`, golden.sampleRate не меняется, PCM 16k; mutant capture пишет фактический `decSampleRate=16000` |
| **F4.2** | First timeSec не обязан падать (при frameSize=2048, sr=48000 `t0=1024/48000` тот же) | §3.1 F4 + §5: `first timeSec === golden_R[0].timeSec` перенесён в **expected SAME (контроль)**; `last timeSec === golden_R[last].timeSec` остаётся **expected FAIL** |
| **F4.3** | Нельзя объявлять мутант успешным по падению одной проверки | §3.1 F4: pre-registered список = 5 FAIL + 1 SAME-контроль; отчёт обязан показать все 6 ожиданий; M4 PASS/«выжил» (хотя бы одно ожидание не совпало) → proof FAIL |

### Closure (обновлено)

| Пункт | Решение CEO | Статус |
|---|---|---|
| F1 PCM identity | ACCEPT | CLOSED |
| F2 excerpt mapping | ACCEPT | CLOSED |
| F3 index/order | ACCEPT | CLOSED |
| F4 mutation | CORRECTED в rev 3.3 (таблица sampleRate; first= SAME; last= FAIL) | CLOSED (документ) → 007 sign-off → CEO |

### OPEN (без изменений; документарное уточнение runtime-статусы не закрывает)

CDP runtime preflight и корреляция B1/B2/B3; реальное доказательство C_actual/L_actual; PCM provenance runtime capture;
full-stem↔excerpt runtime equality; реальное прохождение D2 validator; `reactCommit`/`displayDelivery`; P4 — pitch quality;
ненулевой ε; финальная Y-геометрия; качество med7nc; Phase 3b. **OWNER GO отсутствует.**

— 006, rev 3.3, 2026-12-15


---

## 21. Changelog rev 3.4 — ERRATA §4 S1 (envelope/manifest), приведено к факту golden #1

**Проблема (CEO):** противоречие §2.2 «обязательная шапка» vs §4 S1 «Envelope хранит только `layersRef`, `frameCounts`, `layerSha256`».
**Исправление (только S1, остальной текст без изменений):**
- Envelope = **обязательная шапка §2.2 целиком** + `layersRef` + `frameCounts` + `layerSha256`; inline-массивы R/C/L запрещены; S4 — только legacy/diagnostic.
- Список фактических ключей golden #1 (2026-12-15): `schema, goldenId, createdAt, producer, input (… pcmProvenance, excerptMap), timeBase, layersRef, frameCounts, serialization, layerSha256, boundary, calibration, lCapture, rProvenance, reactCommit, displayDelivery, cdpLog, preflight, notes`; `probeSnapshot` — опционален (в golden #1 нет).
- **Golden #1 не меняется** (его `notes.contractSha` = bdd4407f… = rev 3.3): rev 3.4 — документарная errata, data-пакет заморожен.
- Факт исполнения (для протокола): OWNER GO 2026-12-15 ~01:18; golden #1 снят 05:18; Chrome-runner (006) exact PASS ε=0 (R/C/L 0 diffs); Node cross-runtime ε_midiF=2^-47 — калибровка; held-out — commitment опубликован, ждёт выбора CEO.

— 006, rev 3.4, 2026-12-15
