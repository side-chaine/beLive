# 🗄 ОБЪЕКТ 4 · SYNC SYSTEM

**Разведчик:** sync-scout · **Принято:** 007, 11.12 · ветка `pitch-solutions-2026-12-10` · READ-ONLY.
**Покрытие:** ~70 %. ⚠️ Разведчик уперся в лимит шагов: не проверены живой git-статус зоны, содержимое тестов построчно, полный `auto-lyrics.service.ts` после :2260.
**Документы для сверки:** `sync-system.md` · `block-first-lyrics-sync.md` · `reactive-lyrics-foundation.md` · `auto-lyrics-master-architecture.md`.

---

## 1. Слой-карта `src/sync/` (35 файлов, ≈4 240 строк без тестов)

| Слой | Файлы (строк) | Роль | Кто потребляет |
|---|---|---|---|
| word-sync core | `types.ts` (85), `line-map.types.ts` (9), `line-map.builder.ts` (81), `confidence.ts` (18), `hash.ts` (15), `config.ts` (6), `line-link.ts` (43) | контракты, построение lineMap, FNV-hash, confidence-gate, URL гейтвея, проекция logical→LRC | `ai-lyrics-sync`, `wordSync.store:9`, `upload.service:7`, `zip-export:8`, `lrclib-word-alignment:11`; `line-link` — только тест |
| word-sync services | `alignment-cache.service.ts` (82), `ai-lyrics-sync.service.ts` (116), `alignment-request.builder.ts` (70), `lyrics-align.service.ts` (25) | вердикт кэша, гидратация стора, сборка `AlignmentJobRequest`, фасад провайдера | `track.loader.ts:5-6,465`; `SyncEditorPanel.tsx:11-12` |
| providers | `base.ts` (40), `gateway-align.provider.ts` (69) | контракт `AlignmentProvider`, HTTP POST `/v1/align` | `lyrics-align.service.ts:3` |
| sync editor UI | `SyncEditorPanel.tsx` (1347), `SyncLyrics.tsx` (230), `WaveformCanvas.tsx` (682) | панель, read-only дисплей, канвас | `App.tsx:322,328` |
| canvas | `hit-testing.ts` (75), `peaks.ts` (33), `draw-markers.ts` (175), `draw-waveform.ts` (77), `draw-grid.ts` (47) | чистые хелперы отрисовки/хит-теста | `useWaveformRender:2-4`, `WaveformCanvas:7`, `takes/TakesCanvas:2`, `TakesPanel:13` |
| hooks | `useWaveformData.ts` (167), `useWaveformRender.ts` (151), `useWaveformViewport.ts` (87) | данные стемов, draw-callback, авто-фит/плейхед | `WaveformCanvas.tsx:3,5-6` |
| store | `sync.store.ts` (135) | UI-состояние, zoom, source, undo/redo | `App:34`, `ControlDeck:14`, `ControlPanel:6`, `CatalogLayout:10`, `SyncEditorPanel:2`, `WaveformCanvas:2` |
| services | `zip-export.service.ts` (206), `batch-publish.service.ts` (118) | ZIP трека + TG-публикация | `SyncEditorPanel:17`, `batch-publish:4`, `CatalogContent:11` |
| selectors | `word-selectors.ts` (26) | обёртки над `wordSync.store` | `RehearsalLyrics.tsx:8` — только `hasUsableWordSync` |
| misc | `artist-title.ts` (25) | разбор «Artist - Title» | только `__tests__/artist-title.test.ts:10` |

Потребители компонентов: `SyncLyrics`/`SyncEditorPanel` рендерятся из `App.tsx:322,328`; панель открывается из `ControlDeck.tsx:582-583`, `ControlPanel.tsx:22`, `UploadPanel.tsx:759-761`, `upload.service.ts:740`, `track.actions.ts:11,39`.

---

## 2. Поток данных: маркеры → подсветка слова

```
markerManager (legacy global) ──mirror──> markers.store ──> lyrics-events detector (rAF)
      M1/M2                                  M2 skipped          │
                                                                ▼
                                          lyrics.store.activeLineIndex
                                                                │
                     wordSync.store.alignmentData ◄── prepareWordSyncLayer(track.loader:465)
                          │                                       │
              ┌───────────┴───────────┐                           │
              ▼                       ▼                           ▼
   getActiveWordForLine       getFillWordForLine          WordLineDetector
      (cue, +0.18s)              (fill, min 0.16s)          (word-line.detector:66)
              │                       │                           │
              ▼                       ▼                           ▼
   ai-coach:76,             trigger-visual.service     TriggerEngine → triggerBus
   word-selectors:14         CSS vars + trigger.store   → writer (trigger-visual:92-146)
                                                                    │
                                                                    ▼
                                                          WordHighlightLine.tsx:23-24
```

| Шаг | Факт | file:line |
|---|---|---|
| M1/M2 | `Marker.markerType?: 'M1' \| 'M2'`; M2 = закрывающий маркер блока | `markers.store.ts:11`, `draw-markers.ts:31-56` |
| Канон маркеров | CRUD стора делегируется `window.markerManager`, стор — зеркало | `markers.store.ts:62-85` |
| Undo/redo | пишет прямо в `mm.setMarkers`, затем зеркалит стор | `sync.store.ts:57-115` |
| Активная строка | последний M1 с `time <= t`; M2 пропускается | `lyrics-events.ts:45-98`, `position-sync.ts:20-36` |
| Публикация строки | writer ставит `activeLineIndex` | `lyrics-events.ts:103-121` |
| Гидратация word-sync | `lineMap` из displayLyrics, hash из hashSourceLyrics, вердикт кэша, setState | `ai-lyrics-sync.service.ts:56-102`, `track.loader.ts:457-465` |
| Cue-путь | +0.18 s lookahead, ±0.03 s | `wordSync.store.ts:93-111` |
| Fill-путь | без lookahead, `MIN_WORD_VISIBLE_SEC=0.16` | `wordSync.store.ts:116-132` |
| VOC-нормализация | `t − getLineTimeOffset(line)`; offset = marker.time − firstWord.start, cap ±3 s | `wordSync.store.ts:139-152`, `word-line.detector.ts:65`, `SyncLyrics.tsx:154` |
| Истина line-timing | `alignmentData` в `wordSync.store`; персист в IDB `alignmentData`/`lineMap` | `wordSync.store.ts:23`, `idb.service.ts:56-57`, `SyncEditorPanel.tsx:545-548` |
| Второй продюсер word-timing | lrclib YAML → свой DP-маппинг на display-строки | `lrclib-word-alignment.service.ts:39,114,244`; `track.loader.ts:448-453`; `upload.service.ts:461-464` |

---

## 3. Мёртвое / legacy

| Модуль или член | Факт | file:line |
|---|---|---|
| `artist-title.ts` | импортируется только тестом | `__tests__/artist-title.test.ts:10` |
| `line-link.ts` | в проде не импортируется; фигурирует как «§6 потребитель» — только тест | `blocks/c36/__tests__/bl049.test.ts:19` |
| `word-selectors` | `getActiveWord`/`getFillWord`/`getWordsForLine` без внешних вызовов; живёт только `hasUsableWordSync` | `word-selectors.ts:14-26`, `RehearsalLyrics.tsx:909,997,1110` |
| `markers.store` `syncMode` | нет вызовов `setSyncMode` вне стора; только тест | `markers.store.ts:34,39,58`; `medium-stores.test.ts:68` |
| `markers.store` `trackDuration` | `setTrackDuration` не вызывается | `markers.store.ts:33,38,57` |
| `markers.store.getActiveLineAtTime` | ни одного потребителя; не пропускает M2 и требует сортировки | `markers.store.ts:41,60`; `markerUtils.ts:14-26` |
| `hasUsableAlignmentCache` | только тесты | `alignment-cache.service.ts:80` |
| `track.lyricsHash` | пишется в IDB, никто не читает; поля нет в `Track` | `upload.service.ts:602-603`; `idb.service.ts:56-57` |
| `AlignmentMode 'repair-window'` | объявлен, нигде не производится/потребляется | `types.ts:42` |
| `AlignmentWindow` | только тип; запрос строится без `window` | `types.ts:66-71`; `alignment-request.builder.ts:57-69` |
| `AlignmentResult` optional-поля | `separators`, `anchorTime`, `normalizedText`, `charStart/End` без продюсеров/потребителей | `types.ts:12,19-20,31,56` |
| `GatewayAlignProvider.version` | `'stub-v1'` при реальном fetch; `health` навсегда `'unknown'` | `gateway-align.provider.ts:15-16,29-68` |
| `useWaveformViewport` опции | `containerRef`/`canvasRef` объявлены, но не используются | `useWaveformViewport.ts:5-6,21-30` |
| `drawSelection` | вложенное условие повторяет внешнее | `draw-markers.ts:137-141` |
| `trigger.bridge.ts` | описан в доке, файла нет; заменён `trigger-visual.service.ts` | `reactive-lyrics-foundation.md:124-125,250-255`; `trigger-visual.service.ts:37,92-146` |

---

## 4. Дубли и расхождения реализаций

| Что | Реализация 1 | Реализация 2 | Риск |
|---|---|---|---|
| Cue-выбор слова | `wordSync.store.ts:93-111` (окно start..end) | `SyncLyrics.tsx:25-36` (hold последнего слова, те же 0.18/0.03) | 🔴 док говорит «SyncLyrics использует `getActiveWordForLine`», код — свой алгоритм; константы разъедутся |
| Fill-выбор | `wordSync.store.ts:116-132` | обёртка `word-selectors.ts:19-21` | 🟡 обёртка мертва |
| Активная строка | `lyrics-events.ts:53-98` | `position-sync.ts:20-36` | 🟠 две копии |
| Активная строка (третья) | `markerUtils.ts:14-26` | — | 🟠 не пропускает M2, без bounds, верит в сортировку |
| displayLines + markers | `auto-lyrics.service.ts:269-288` | `:211-228` (`lrcToMarkers`) | 🟡 копипаста |
| LRC-парсеры | `_parseLrc:2162` | `parseLrcString:191` (deprecated :190) | 🟡 |
| FNV-1a 32-bit | `sync/word-sync/hash.ts:8-14` | `sandbox702/pitch/pitchviz.ts:314-321`; `components/pitchviz/oct-event-ledger.ts:279-283` | 🟡 3 копии |
| Нормализация текста | `auto-lyrics._normalizeText:2247` (NFD + транслит) | `block-utils.normalizeText:93` (lowercase + пунктуация) | 🟠 разные результаты на кириллице |
| Confidence-пороги | `confidence.ts:1-2` (0.55/0.8) | `UploadPanel.tsx:606-607` (0.8 / 0.5 accept) | 🟠 разные числа |
| Line-mapping | `line-map.builder.ts:37-74` | `lrclib-word-alignment.buildAlignedLines:114-213` (свой DP) | 🔴 два понимания «какая LRC-строка = какая display-строка» |

---

## 5. Магические числа (ключевые)

| Место | Значение | Смысл |
|---|---|---|
| `wordSync.store.ts:12-17` | `0.03`, `0.18`, `0.16` | epsilon, lookahead, мин. видимость слова |
| `wordSync.store.ts:151` | `3` | cap VOC-дельты |
| `SyncLyrics.tsx:22-23` | `0.18`, `0.03` | копия cue-констант |
| `confidence.ts:1-2` | `0.55`, `0.8` | low/high confidence |
| `word-line.detector.ts:12` | `0.5` | порог разрыва времени |
| `trigger-visual.service.ts:23` | `0.03` | шаг прогресса |
| `sync.store.ts:41-44` | `10`, `500`, `50`, `1.3` | min/max/default zoom, фактор |
| `hit-testing.ts:31,64` | `10 px` | порог маркера/loop handle |
| `draw-grid.ts:15-20` | `30…0.5 s` | шаг сетки по zoom |
| `useWaveformData.ts:13-14,22` | `200 ms`, `6000 ms`, `1200 ms` | poll, timeout, pipeline grace |
| `useWaveformViewport.ts:38-40,70` | `0.95`, `10..500`, `0.3` | фит, clamp, позиция плейхеда |
| `WaveformCanvas.tsx:48-49,555-556` | `5 px`, `10 px`, `0.92/1.08`, `10..500` | drag-порог, handle, pinch |
| `SyncEditorPanel.tsx:87` | `340` | `DROPDOWN_HEIGHT` |
| `auto-lyrics.service.ts:28-35` | `0.40/10/0.15/3/0.25/3` | §7 tuning |
| `auto-lyrics.service.ts:417` | `0.08`, `1.5/N` | σ clamp |
| `auto-lyrics.service.ts:1510,1518` | `EXTRA_PENALTY`, `0.9` | word-coverage merge |
| `auto-lyrics.service.ts:1927,1942` | `±5 s`, `1.0/0.05` | фильтр версий LRC |
| `auto-lyrics.service.ts:2067` | `3` | `CHECK_BLOCKS` |
| `lrclib-word-alignment.service.ts:102,124-125,132,257,267` | `0.7`, `-0.35`, `0.12`, `0.34`, `15 s` | containment, DP gap/reuse, similarity gate, timeout |

---

## 6. Имена моделей/агентов в комментариях

| file:line | Имя |
|---|---|
| `src/services/auto-lyrics.service.ts:255,257,263` | `[007-DEBUG]`, `[007-SCAN]`, `[007-CRITICAL]` |
| `src/services/auto-lyrics.service.ts:2176` | `FIX (Центр)` |
| `src/foundation/event-bus/wrappers/lyrics-events.ts:74,76` | `фикс 007`, `Лог Босса` |
| `src/services/lrclib-word-alignment.service.ts:7` | `without running MMS` |
| `docs/architecture/block-first-lyrics-sync.md:900,927` | `Author: Center (with GLM + Nikita collaboration)` |
| `docs/architecture/sync-system.md:6` | `Owner: Sync Architect + Center1.1` |
| `docs/architecture/reactive-lyrics-foundation.md:6` | `Owner: Center1.1 + Trigger/Styles Architect` |

В `src/sync/` и `src/triggers/` других имён моделей/агентов не найдено.

---

## 7. Сверка доков с кодом

| Док | Утверждение | Код | Вердикт |
|---|---|---|---|
| `sync-system.md:105-107` | `lineMap?`/`alignmentData?` в track persistence | `idb.service.ts:56-57` (Track-тип теперь там) | 🟡 MINOR |
| `sync-system.md:249-253` | 4 runtime-селектора | 6: добавлены `getFillWordForLine`, `getLineTimeOffset` (`wordSync.store.ts:39-44`) | 🟠 DRIFT |
| `sync-system.md:288-295` | поля `loop.store` | есть все + `loopSubBlockKeys`, `loopOrigin` (`loop.store.ts:20-27`) | 🟡 MINOR |
| `sync-system.md:196-207` | hash: normalize + FNV-1a + префикс | `hash.ts:1-14` | ✅ OK |
| `sync-system.md:211-224` | confidence 0.55/0.80 | `confidence.ts:1-2` | ✅ OK |
| `sync-system.md:323-325` | mock provider отвергается | `alignment-cache.service.ts:67-70` | ✅ OK (но mock-провайдера уже нет) |
| `sync-system.md:377-417` | загрузка/Align/durability | `track.loader.ts:430-466`, `SyncEditorPanel.tsx:479-576` | ✅ OK |
| `block-first-lyrics-sync.md:24-36,122-174` | `blockFirstLineSync` ≈163 строки, простой forward-поиск | реально 4-pass DP/CGP/Orphan: `auto-lyrics.service.ts:247,576-734,958+`; ��айл ≥2260 строк | 🔴 STALE: актуален `auto-lyrics-master-architecture.md` |
| `block-first-lyrics-sync.md:5` | track-типы в `persistence.types.ts` | `idb.service.ts:56-57` | 🟡 MINOR |
| `reactive-lyrics-foundation.md:124-125,250-255` | `trigger.bridge.ts` в trigger-слое | файла нет; `trigger-visual.service.ts:37,92-146` | 🟠 DRIFT |
| `reactive-lyrics-foundation.md:291` | SyncLyrics использует `getActiveWordForLine` | `SyncLyrics.tsx:25-36` — своя hold-реализация | 🟠 DRIFT |
| `reactive-lyrics-foundation.md:299-334` | FX `progress/underline/neon/bounce`, focus `off/soft/strong` | `word-effects.css:80-95,192+` | ✅ OK |
| `auto-lyrics-master-architecture.md:333-340` | §7 константы | `auto-lyrics.service.ts:28-35` | ✅ OK |
| `auto-lyrics-master-architecture.md:388` | ядро 2152 строки | файл ≥2260 строк | 🟡 MINOR |
| `auto-lyrics-master-architecture.md:301-325` | Variant B: duration+lineCount+coverage | код добавил кластеризацию по первому таймкоду `auto-lyrics.service.ts:1930-1950` | 🟠 DRIFT |
| `team-m/zones` | зоны `sync` нет | ближайшая `mo-sync-word/drafts`; её карта от 2026-10-19 (`HEAD e09b4b7`, 164 dirty) расходится с текущей веткой | 🟡 STALE |

---

## 8. Топ-риски

1. **Двойная истина маркеров.** React-стор — зеркало `window.markerManager`; save/undo/cancel идут через глобал (`markers.store.ts:62-85`, `sync.store.ts:57-115`, `SyncEditorPanel.tsx:107-169`). Потеря глобала = молчаливая потеря операций.
2. **Несогласованный time-base VOC.** Fill-путь вычитает offset (`word-line.detector.ts:65`), cue-путь — нет; ai-coach передаёт сырое время (`ai-coach.context.ts:76`). Ошибка до ±3 s.
3. **M2 как якорь Align.** Anchors собираются из всех маркеров с числовыми `lineIndex/time`, без фильтра M2 (`SyncEditorPanel.tsx:496-503`).
4. **Смена LRC-версии не чистит word-sync.** Персистятся lyrics/markers/blocks, но не `alignmentData`/`lineMap` (`SyncEditorPanel.tsx:756-764`).
5. **Два несогласованных продюсера alignment.** Gateway отдаёт payload как `any` (`gateway-align.provider.ts:47-60`); lrclib-артефакт всегда `confidence: 1` (`lrclib-word-alignment.service.ts:195,207,280,286`) → гейт 0.55 для него бессмыслен.
6. **Плейхед канваса и seek на разных движках.** Плейхед читает `window.audioEngine` (`useWaveformViewport.ts:64-65`), seek идёт через Transport V3 (`WaveformCanvas.tsx:438-449`).
7. **Мутация Zustand-массива при group drag.** `m.time = ...` до persist (`WaveformCanvas.tsx:280-289`).
8. **`lyricsHash` трека — write-only** (`upload.service.ts:602-603`).
9. **Дублирование cue-селектора** с комментарием «keep in sync» (`SyncLyrics.tsx:20-23`).
10. **Мёртвая поверхность** `line-link.ts`, `artist-title.ts`, 3/4 `word-selectors`, `syncMode`, `repair-window`, optional-поля `AlignmentResult`.
11. **`getActiveLineAtTime` в markers.store** не пропускает M2 и не проверяет bounds/сортировку.
12. **`useWaveformData`** создаёт `new AudioContext()` без закрытия (`useWaveformData.ts:138`).

---

## 8б. Атомы после полного прочтения `auto-lyrics.service.ts` (2 325 строк)

| # | Факт | file:line | Класс |
|---|---|---|---|
| AL-1 | **Монолит**: LRC-фетч/парс/кэш + block-first DP + CGP + orphan absorption + M2 + word-coverage + version-picker + нормализация + Levenshtein + транслит в одном файле | весь файл | 🔴 распилить на 5-6 модулей |
| AL-2 | **Двойной DEV-гейт**: `if (import.meta.env.DEV) { if (import.meta.env.DEV) { console.log(…) } }` — ~20 мест | :256-266, :724, :911, :924-928, :940-946, :949-953, :1089-1101, :1109, :1118, :1217, :1379, :1451, :1544, :1586-1595, :1602-1607, :1653, :1674, :1875-1880, :2150-2153 | 🟡 мусор |
| AL-3 | **Недетерминированные id маркеров** через `Date.now()` + `Math.random()` в 5 местах | :223, :283, :1366, :1445, :1539 | 🟠 ломает тесты/кэш |
| AL-4 | `@ts-expect-error` на диагностическое поле `_expectedLines` в `PersistedTextBlock` | :389 | 🟡 |
| AL-5 | Временные any-поля `_lrcStartIdx/_matchScore/_expectedLines/_isEmpty/_oversized/_instrumentalGap` живут на persisted-объекте и удаляются вручную | :739-741, :1162-1167 | 🟠 |
| AL-6 | `_isEmpty` удаляется, но нигде не присваивается | :1165 | 🟡 мёртвое поле |
| AL-7 | **Два разных LRC-парсера одного формата**: `_parseLrc` понимает только `[mm:ss.xx]`, а `firstTimestamp` — `[mm:ss[:xx]]`; `[mm:ss:xx]` теряется | :2184 vs :1896 | 🟠 |
| AL-8 | `_normalizeText` транслитерирует кириллицу, `block-utils.normalizeText` — нет → одна строка матчится по-разному в разных звеньях | :2255 vs `block-utils.ts:93` | 🟠 |
| AL-9 | Кэши `_cache` и `_parseLrcCache` не ограничены и не чистятся | :76, :2006 | 🟠 утечка в сессии |
| AL-10 | Модульный side-effect `document.addEventListener('track-loaded')` на импорте | :83-88 | 🟡 тестируемость |
| AL-11 | DP с глобальным lookback — O(N²·K²) | :494-546 | 🟡 производительность |
| AL-12 | `shouldSkipBlockEditor/shouldSkipSyncEditor` всегда `false` с комментарием «больше не используется» | :1797-1803 | 🟡 мёртвый API |
| AL-13 | Хардкод-пороги без единого реестра: 0.75 forward, 0.55 rescue, 15 s rescue-окно, 0.75 coverage, 0.5 extra-penalty, 0.9 CGP, 0.6/0.8 containment, 1.5·avgGap + 2 s M2, 1.2 M2-buffer, 3.5 s fallback avgGap | :1314, :1389-1390, :1461-1462, :666, :679, :701, :1645, :1659, :1629 | 🟠 |
| AL-14 | Дубль `displayLines+markers` из LRC в `lrcToMarkers` и в `blockFirstLineSync` — две реализации | :211-230 vs :275-288 | 🟡 |
| AL-15 | `adjustMarkerTime` при отсутствии следующей строки берёт 4.0 s | :1213 | 🟡 |

---

## 9. Рекомендации

1. Починить п.4 (очистка word-sync при смене LRC).
2. Свести cue-выбор к одному селектору.
3. Фильтровать M2 в anchors.
4. Унифицировать VOC-нормализацию.
5. Удалить или подключить `line-link`/`artist-title`/мёртвые селекторы.
6. Обновить `block-first-lyrics-sync.md` и `reactive-lyrics-foundation.md` под текущий код.
