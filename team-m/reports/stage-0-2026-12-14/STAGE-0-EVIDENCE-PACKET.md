# STAGE-0 · EVIDENCE PACKET · 2026-12-14

**Автор:** 007 / Пич_о · **Для:** PASS 1 (001), PASS 2 (002), PASS 3 (001).
**Репо:** `/home/nikit/projects/beLive` · ветка `pitch-solutions-2026-12-10` · HEAD `b2c77fcd0c4a9ee40034f5f38cf47921d8860401` · DIRTY 453 (на 2026-12-14T08:18Z).
**Правило:** каждая строка — с первичной ссылкой. Нет ссылки → максимум HYPOTHESIS. Line numbers сняты с рабочего дерева 2026-12-14 и могут дрейфовать от HEAD.
**Границы:** пакет read-only. 001/002/009 не редактируют, не запускают shell.

---

## A. Карта владения состоянием

| # | состояние | source of truth | владелец (writer) | читатели | синхронизация | если удалить промежуточный компонент | первичные ссылки |
|---|---|---|---|---|---|---|---|
| A1 | Транспортное время трека (сек) | `useAudioStore.currentTime` | V3StatePublisher / transport (внешний движок), стор только хранит | RehearsalRail (`getNow`), PitchVizBridge (`reanchor`), Canvas | тик ~60 Гц (комментарий RehearsalRail) | Canvas теряет now → окно вьюпорта замирает; bridge переякоривается на 0 | `src/stores/audio.store.ts:5,34,46`; `src/components/RehearsalRail.tsx:409,462` |
| A2 | Play/pause/rate | `useAudioStore.isPlaying/playbackRate` | transport | bridge reanchor, UI | событие + подписка стора | pin не снимается по Play; reanchor не срабатывает на паузу | `src/stores/audio.store.ts`; `src/sandbox702/PitchVizBridge.tsx:452-470` |
| A3 | Текущий трек | `useTrackStore.currentTrack` + IDB `TextAppDB_DEV.tracks` | track loader / каталог | bridge (identity), RehearsalRail, F1 | через стор + события | identity бриджа становится фиктивной (`'track'` fallback вернулся бы) | `src/stores/track.store.ts:19-20,42-43,50`; `src/services/idb.service.ts`; `PitchVizBridge.tsx:255` |
| A4 | Lyrics lines | `useLyricsStore.lines` | lyrics bridge / store | App readiness, Sync, Karaoke | события lyrics | сцена репетиции не готова (`rehearsalSceneReady`) | `src/stores/lyrics.store.ts`; `src/App.tsx:82-88,110` |
| A5 | Markers | `useMarkersStore.markers` | marker manager + sync wrapper | App readiness, Sync | подписка на marker-manager события | сцена не готова; pin/sync теряют опору | `src/stores/markers.store.ts:55`; `src/foundation/event-bus/wrappers/markers-events.ts:32-62`; `src/App.tsx:109-110` |
| A6 | Живые pitch-данные (ref/voice/meta/bridge) | `usePitchVizStore` | **единственный writer** `pitchVizPublish` | feed adapter, Canvas, rail status | один `setState` на публикацию | UI не получит кадры; store останется на последнем payload | `src/stores/pitchViz.store.ts:120-160,191-198` |
| A7 | Производитель живых кадров | буферы в `PitchVizBridge` | bridge (mic engine, vocal tap) | pitchVizPublish | 60 мс интервал публикации | пропадает весь live-поток; F1/explicit остаются | `src/sandbox702/PitchVizBridge.tsx:247-300,438` |
| A8 | Presentation mode | `presentationFromData` | RehearsalRail (session owner) | Canvas, Fullscreen | пересчёт на рендере | Canvas теряет правило shared/split; может нарисовать overlay при PROVISIONAL | `src/components/RehearsalRail.tsx:40-47,75-90,271-276` |
| A9 | Temporal compatibility | сейчас литерал `'PROVISIONAL'` | RehearsalRail | presentation resolver | константа | shared становится достижим без протокола — нарушение MTA §5 | `src/components/RehearsalRail.tsx:417`; `src/components/pitchviz/contract.ts:8-9` |
| A10 | Окно и вертикаль вьюпорта | `SessionViewport` (вне React) | RehearsalRail создаёт; Canvas тикает; RehearsalRail задаёт mode | Canvas draw | tick каждый RAF, easing 0.08 с | Canvas вернётся к собственной эвристике окна; расхождения compact/fullscreen | `src/components/pitchviz/session-viewport.ts:33-112`; `RehearsalRail.tsx:370-372,380-385`; `PitchCanvas.tsx:404-410` |
| A11 | Pin горизонтали | `SessionViewport.pin` | RehearsalRail (focusAt) / Play / кнопка / reset | Canvas | состояние вьюпорта | pin залипает навсегда; окно не следует за now | `session-viewport.ts:45,60-61,77,101-103`; `RehearsalRail.tsx` (pin-эффекты C-05) |
| A12 | Surface (compact/wholeSong/practiceFullscreen) | `RehearsalRail.surface` | RehearsalRail | Fullscreen, Canvas paused | React state | два независимых булева состояния снова разойдутся (T3.1) | `src/components/RehearsalRail.tsx:373-385` |
| A13 | F1 precompute state | singleton `state` в сервисе | `f1-precompute.service.ts` | RehearsalRail, Canvas | `useF1Precompute` + listeners | F1-контур не появится; Canvas останется на live/explicit | `src/sandbox702/pitchline/f1-precompute.service.ts:56-65,113+` |
| A14 | F1 persistent cache | IDB `app_state` под `f1_vocal_map_v1:<key>` | `f1-persistent-cache.ts` | precompute service | read/write по одному ключу | каждый старт = повторный анализ; ключ read≠write → промах кэша | `src/sandbox702/pitchline/f1-persistent-cache.ts:12,79-101,152-162`; `f1-precompute.service.ts` (C-06) |
| A15 | F1 in-memory source | `f1Cache` singleton | `ensureF1Source` | precompute service | одна запись на generation | повторный анализ того же трека | `src/sandbox702/pitchline/f1-source.ts:127-131,131-186` |
| A16 | Explicit payload | `useExplicitPayload` state | RehearsalRail | sessionPitchModel | requestId/epoch guard | explicit теряется; F1/live подменяют его | `src/components/RehearsalRail.tsx:182-218` |
| A17 | Аудио-граф / контекст | внешний движок (`window.audioEngine`, `__belive.pipeline`) | вне репо | bridge, Fullscreen | глобалы | bridge не стартует; движки не перецепляются | `PitchVizBridge.tsx:109-117,380-435` |
| A18 | Треки в каталоге | IDB + серверный каталог | upload/track services | Catalog, App | события | без сервера список пуст без логина | `src/catalog/components/CatalogLayout.tsx`; `idb.service.ts` |

---

## B. Реестр инвариантов

| ID | инвариант | реализация file:line | механизм гарантии | статус |
|---|---|---|---|---|
| INV-01 | Стор питча пишется только через `pitchVizPublish` | `src/stores/pitchViz.store.ts:120-160` (нет сеттеров наружу) | API-форма (закрытый объект) | ENFORCED (статика) |
| INV-02 | ref и voice публикуются атомарно | `pitchViz.store.ts:146-160` один `setState` | код | ENFORCED |
| INV-03 | tContent монотонен по дорожке | ref: `validatePublish`; voice: `isMonotonic` (`pitchViz.store.ts:132-136`) | тест/код | ENFORCED (unit) |
| INV-04 | Кадры другого generation не публикуются | `filterByGeneration` (`pitchViz.store.ts:58-60`); bridge | тест + wiring | ENFORCED (unit+wiring) |
| INV-05 | `shared` только при VERIFIED | `RehearsalRail.tsx:40-47`; `temporalCompatibility='PROVISIONAL'` (`:417`) | код + недостижимость | ENFORCED (структурно) |
| INV-06 | Один владелец режима окна | `requestMode` только в `RehearsalRail.tsx:380,385` (+ focus) | grep | ENFORCED (grep) |
| INV-07 | Pin снимается Play/кнопкой/треком | C-05, `session-viewport.ts:101-103`; wiring-тест | тест | ENFORCED (unit+wiring) |
| INV-08 | Frozen-зоны не меняются | `tools/dsh/frozen-paths.mjs`; `tools/dsh/frozen-guard.mjs` | guard-скрипт | DECLARED · PARTIAL (запуск в CI не подтверждён) |
| INV-09 | F1 cache read key = write key | `f1CacheParams` (`f1-precompute.service.ts`); `toF1PersistentRecord(params)` | тест 44.1k | ENFORCED (unit) |
| INV-10 | F1 provenance на runtime-границе | `F1Identity.contentHash/algorithmVersion` (`f1-source.ts:25-37`); заполнение в сервисе | тест | PARTIAL (поля опциональны) |
| INV-11 | R2 anchor 35.8/50 | `src/sandbox702/pitch/hit-signal.ts:64` (`ZONE_ANCHOR_CENTS=50`) + тесты | литерал + тест | ENFORCED |
| INV-12 | Нет фиктивной identity бриджа | `sessionIdentity` → null (`pitchViz.store.ts:45-56`); bridge ранний выход | unit | ENFORCED (unit) |
| INV-13 | Split без сравнительных подписей | C-04; `PitchCanvas.tsx` split-геометрия | тест | ENFORCED (unit) |
| INV-14 | Исчезнувшие данные очищают payload | C-05 payload effect в `PitchCanvas.tsx` | тест | ENFORCED (unit) |
| INV-15 | Runtime-гейт не закрывается статикой | процессное правило (MTA/CHECKLOG) | только дисциплина | ABSENT (машины нет) |
| INV-16 | `F1_ALGORITHM_VERSION` без GO не меняется | `f1-source.ts:14` | декларация | DECLARED |
| INV-17 | Публичные числа канона не выдумываются | CHECKLOG'и 007 | дисциплина | DECLARED |

---

## C. Временная архитектура

Цепь: **Audio Clock → Content Time → Track Time → Screen X**.

| переход | формула | единицы | источник | погрешность | неизвестные параметры | seek / pause / resume / track change |
|---|---|---|---|---|---|---|
| Audio clock | `AudioContext.currentTime` | сек ctx | `PitchVizBridge.tsx:109-112`; `pitchviz.ts:88-115` | н/д | разные ctx у mic и main | seek меняет transport, не ctx |
| Content time (live) | `transportSec = ctxTimeToTransportSec(ctxTime, m)`; `m = buildLiveClockMap({ctxAnchor, transportAnchor, latencySec, measured, generation})` | сек транспорта | `src/sandbox702/pitch/pitchviz.ts:88-120`; `PitchVizBridge.tsx:123-135,257` | ошибка = latency + дрейф между ctx | `latencySec` из `machineAlignmentSec` (`:423-426`), `measured` флаг | seek: `ctxAnchor=ctx.currentTime`, `transportAnchor=t`, `generation++` (`:452-456`); pause/resume: reanchor (`:455-470`); track change: tap → generation++ + clear (`:374-377`) |
| Content time (F1) | `tContent = f1SampleClock(timeSec, sampleRateHz) = round(timeSec*sr)` | сэмплы при `sr` трека | `f1-source.ts:50-52` | ±0.5 сэмпла | `sr` = фактический decode rate (`:169-176`) | F1 статичен для generation; seek не пересчитывает контур |
| Track time | `tSec = tContent / meta.sr` | сек | `PitchCanvas.tsx` (`tSec` helper) | ±0.5/ sr | `meta.sr` = 1000 у live bridge (мс транспорта!), 44100/48000 у F1 | live и F1 используют разные sr → смешение без VERIFIED запрещено |
| Screen X | `X(t) = (t - view.w0) / (view.w1 - view.w0) * W` | px | `PitchCanvas.tsx:742` | 1 px = (w1-w0)/W сек | `view` из SessionViewport (easing 0.08 с) | whole mode: `[-0.3, tMax+0.3]`; practice: `anchorWindow(now,tMax,span,0.4)` (`notes.ts:117-122`) |
| Screen Y (ref) | `Y(c) = refBandBottom - 6 - (c-lo)/(hi-lo)*(refBandBottom-12)` | px | `PitchCanvas.tsx:743` | квант 200¢ + гистерезис 900 мс | диапазон из union ref/F1 | C-04: split band = H/2 |

**Численный пример:** при `w1-w0=8` с и `W=700` px: 1 px = 11.4 мс; квантование кадра live 1 мс транспорта ≈ 0.09 px.

**Неизвестно и не додумывается:** реальный дрейф между `AudioContext` mic/main; точное `machineAlignmentSec` на текущем устройстве; влияние `playbackRate` на tContent (reanchor есть, формулы компенсации rate в пакете не установлены).

---

## D. Browser QA (2026-12-14)

**Итог: PASS 3 · FAIL 0 · NOT-REACHABLE 9.** Отчёт: `team-m/reports/PITCH-BROWSER-QA-2026-12-14.md`.
- PASS: pin (focus/Play/кнопка), WholeSong close (span 11.46 → 8.00), explicit error терминален (payload null, mode empty).
- NOT-REACHABLE: explicit ready визуально (эталон скрыт clean-режимом песочницы; `?r3=1` дал пустую страницу с 145 console errors — причина не установлена), loading (нет медленного эндпоинта), voice-only/split/seek/track change (getUserMedia `NotAllowedError`, нет живой сцены), F1 ready (нет vocals-стема), Fullscreen smoothness и mini-PitchLine (headless, не измеримо).
- **Это ограничение доказательной базы:** 9 сценариев не подтверждены; runtime RAF proof и viewport parity без T3.3 = NOT-RUN.

---

## E. Frozen boundaries

Машинный канон: `tools/dsh/frozen-paths.mjs` (SHA-256 `99c4d9ed13767c38d54e4ed7db2c2fd9c33f6ca79426c722425eec44bf41e45e`, 2026-12-14). Пути (7 правил): `src/audio/engine-v3/`, `src/audio/core/AudioEngineV2.ts`, `src/audio/compat/patchV1.ts`, `src/Rehearsal/bridge/`, `src/bridges/`, `src/services/track.orchestrator.ts`, `vendor/`.
Сопутствующие: `tools/dsh/frozen-guard.mjs`, `tools/dsh/frozen-guard.test.mjs`, `team-m/WAVE-FROZEN-INVARIANTS.md`, `team-m/bLb/frozen-guard.mjs`.
Отдельные защищённые решения: R2 values (`hit-signal.ts`), `F1_ALGORITHM_VERSION`, pitch thresholds, исторический корпус, MTA-контракт.
**Устаревший источник НЕ использовать:** `.opencode/agent/007.md:47` («защищённых файлов нет, 17.09») противоречит канону (engine-v3 существует в дереве).

---

## F. Снимок доказательной базы

- Пакет: этот файл, `team-m/reports/stage-0-2026-12-14/STAGE-0-EVIDENCE-PACKET.md`.
- SHA-256 фиксируется в `STAGE-0-MANIFEST.md` сразу после записи; до завершения трёх проходов пакет не меняется.
- Перед передачей 002 SHA пересчитывается; несовпадение = STOP.
- Версия OpenCode: `2.5.1`. Модели Stage 0: 001/002 = `opencode-go/qwen4-max`; 009/Astra = STRICT NO-CALL.
- Session continuity: подтверждена 2026-12-14 nonce-пробой (`PROBE-ZQ7K3`) на бесплатной модели.
- Token accounting: `opencode stats` даёт агрегат; per-pass usage через доступные инструменты не отдаётся → **NOT-VERIFIABLE** до появления usage-артефакта.

— 007 / Пич_о, 2026-12-14
