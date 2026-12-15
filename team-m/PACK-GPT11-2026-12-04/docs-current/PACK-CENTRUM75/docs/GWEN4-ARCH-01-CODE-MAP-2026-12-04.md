# GWEN4-ARCH-01 · CODE MAP · реальные якоря

**Живой репо:** WSL `/home/nikit/projects/beLive`. Windows-копия устарела — не работай по ней.
**Branch:** `pitch-a8-sandbox` · **HEAD:** `ea858cd35477e8e9ad6a9105e0789ab2f5d9018d`.
**Состояние:** ~45 изменённых файлов, ~130 удалённых `docs/*.md`, ~150 untracked `.tmp-*`/каталогов. R-1 OPEN, коммита R-1 нет.

Правило якоря: `путь@символ` + литеральный SHA файла. Строка в тексте якорем не является.

## 1. Движок и вердикт

| файл@символ | SHA-256 | роль |
|---|---|---|
| `src/sandbox702/pitch/hit-signal.ts@hitTrack, hitAt, hitParamsFrom, zoneShares, denominators` | `c7617ad77bad4eb1ce6556261753d65cc3aa7b972e4b21a9081af414dada3918` | **единственное место, где реально считается вердикт.** `hitAt` валиден только для последнего элемента среза. Константы `ZONE_ANCHOR_CENTS=50`, `THETA_GAP_CORPUS_V2=14.17`, `ZONE_IN_CENTS=35.8`. `depthMax=0.5`, `octaveCents=600`, окно 7 кадров, гистерезис вход 35.8 / выход 50. `maxGapFrames` выводится из `gapBreakMs`, не фиксирован как 1. |
| `src/sandbox702/pitch/card-params.ts@rulers, timeInZone, amplitude, phraseAccuracy, patternClasses, stability` | `1dad2f11f7722db6d1149fb1f63b7ee15df3c5ef162adfd1fbb03ab221d84f1b` | P1–P5 карт. `judged(v)=v.reason==='ok'` — единственный знаменатель. `timeInZone(inp, minJudged=30)` → `null` при `j<30`. P2 читает `statCents`, не `devCents`. Вердикт не создаёт. |
| `src/sandbox702/pitch/card-source.ts@canonParams, cardInput, cardVerdictAt, CANON_STAMP` | `aa5fa40beb7c92756d12fe5dc5fac5c2068e51489d2115206fedcd716c1b755c` | **единственный вызывающий** `hitParamsFrom(meta, gapBreakMs, ZONE_IN_CENTS, ZONE_ANCHOR_CENTS)` — четыре позиционных аргумента. `CANON_STAMP = 35.8 / 50 / 14.17`. Объектный API требует отдельного MICRO-PACK. |
| `src/sandbox702/pitch/clock-domain.ts@commitLatencySec, contentCenterOfBlock, splitLatency, contentCenterPlaybackOffset, anchorFromSamples, admissibleForGate, clockRank` | `3fecc41c5b3f028c45b2d89b77f7a652551f0edfa7fb1b2788fe5ea17653c347` | machine latency ≠ performer timing. commit = `F/(2·sr) + lag·H/sr` → 149.333 мс при `sr=48000, F=2048, H=2048, lag=3` (`n−3`). `captureHopSamples` в живом контуре = 2048, не 1024. Исполнительский сдвиг не вычитается. |
| `src/sandbox702/pitch/dip-select.ts@selectDips, observationFromDips, blockStampOk` | `fac8a8b5bab04a3093bdecb9a935a1b0e5bcee8a79b49534ed39989b88d7b9b1` | R1c: строго локальные минимумы, допуск 0.10. К вердикту отношения не имеет. `?r1dip=1` — legacy-ветка по умолчанию. |
| `src/services/audio-analysis.service.ts@keyToCamelot, analyzeTrack, analyzeAndPersist` | `d9a6aaf977d7fcf3d922f38fc3a690ad693cf82b46b40f0cc817fc05c2cbff7c` | Camelot/BPM/energy через libsonare, `ANALYSIS_SR=22050`. Питч-вердикта здесь нет. Сюда не лезть. |
| `src/components/pitchviz/contract.ts@Frame, Meta` | `d09b48419cb3d89f92f1d48908fc1efd270638e890800fd22c509a0709b74f73` | Реальный `Frame`: `tContent, f0Cents, source, unconfirmed, conf, depth, rms, octUp, kStar, vetoReason, creak, residue, voiced?, acoustic?, analyzed?, needsVerdict?, octFolded?`. **Полей `reason/zone/statCents/keyMember/hz/cents/timestamps` здесь нет.** |

## 2. Живой UI

| файл@символ | SHA-256 | роль |
|---|---|---|
| `src/App.tsx@AiCoachPanel, BillyDock, Sandbox702Layer` | `6468bb295430d9b326288a5d7a139d52a7ebfa33dee03f341482d48b04bca699` | Coach и маскот монтируются безусловно. Sandbox702Layer — только при `active && ?s702=1`. `AIChatPanel.tsx` — мёртвый код, ноль импортёров. |
| `src/sandbox702/Sandbox702Layer.tsx@Sandbox702Layer` | `72654fb41b1542f1681866ad9de48646f24ffcd52ca3065a58ad816ec1da2e34` | Парсит `?s702=1`, `?r3=1`, `?linev2=1`, `?s702Test=1`. Публикует CSS-переменные в строках 118–134, монтирует `R3LivePanel` только при `r3`. |
| `src/sandbox702/R3LivePanel.tsx@R3LivePanel` | `1be8a49bbfa5085ca1324f582b2aee3d3c6f18b5da9ceffe0e5e36ae76b1bf0b` | Читает `pitchViz.store`, строит `HitSample[]`, вызывает `cardInput` + `rulers/timeInZone/amplitude`. Мета: `sr=48000, hop=1024, frameSamples=2048, lagFrames=0, draw.confirm=2`. `?r3demo=1/2` поднимает mic до ref. |
| `src/components/pitchviz/PitchCanvas.tsx@PitchCanvas, PitchVizStatus` | `481214c63b0cfe8348fa302979be632391e0d43a6bd86e974574d22f59472dc9` | Props `level, src?, data?, getNow?, getDur?, forceWindow?, demoClock?, onStatus?`. Вердикта не считает; `?r3=1` только меняет показанный ref-контур. |
| `src/features/ai-coach/AiCoachPanel.tsx@aside[data-collapsed]` | `260e4e52c68bb02871c8c6f0d41e77ee03aae986ca4622b78d204fd7a4ff0b93` | Состояние `open/collapsed/messages/isStreaming` через `useAiCoachStore`. Ширина `clamp(360px,34vw,420px)` только при `data-s702='on'`. |
| `src/features/ai-coach/AiCoachPanel.module.css@.panel` | `eba5405653c415155a148b2d06426deccdb551008e1a132ceb72ecc5269659c1` | Единственный определённый токен `--accent:#fe5c55`. 44×44, `border-bottom:none` у свёрнутого заголовка. `prefers-reduced-motion` только `animation:none`, статического разделителя нет. |
| `src/features/ai-coach/AiCoachComposer.tsx@.composer textarea.input` | `e8d4d2f7df0430d185ccbfc1842f8bdbd8a186a598e8a6db61f2047d83ff82af` | Поле ввода и отправка. `data-msgs` нет. |
| `src/features/ai-coach/AiCoachMessageList.tsx@[role=log]` | `d25c1ff86285e3333538fb0bcd0209b94b5eab3065e87d73ccd221b794152034` | Список сообщений. Coverage-строки в реальном UI нет. |
| `src/components/BillyDock/BillyDock.tsx@[data-billy-control="true"]` | `a47d4dc2591212c8924e8fa92012004e1074a23abd5899abe299f57b0f78236a` | Rec/loop/mood, `useBillyControl/Keyboard/Locomotion/State`. `[data-billy-input]` — запрос в `AiExpertPanel`, не слот плашки. |
| `src/components/RehearsalLyrics.tsx@[data-slot-container="true"], [data-slot-id], [data-line-index]` | `6c6499383c3de8b3302bd4dc3732b1605ae937705d1d89f32ee9d5606b89ba7e` | **Кандидат в плашку.** Есть `data-slot-group-id/type/color`, `data-line-active-level/next-level/others-source`. Голого `data-slot` или `data-line` нет. |
| `src/components/RehearsalRail.tsx@[data-rail="pitch-billy"], .plot` | `868da54e1a63ad90c68139d577d0b711ca5c277c96b8c34e78e82c67beb96d08` | Sandbox-only, монтируется внутри `Sandbox702Layer`. Zoom word/line/block, `.zoomFloat` 44×44. `html[data-s702='on'] .plot{border:0}` — единственное правило «без бордера». |
| `src/components/ControlDeck.tsx@[data-bl-deck]` | `ce25e2abfa02cbcf5958c0737ceb32edcd373ad8f33ab756b6cd543778e301d3` | Владелец узла `[data-bl-deck]`; от него `MutationObserver` меряет нижний отступ Coach и Rail. |
| `src/sandbox702/pitch/pitchviz.ts@unitsToTransport` | `c3ef2bca494bd0374ac64efc5f000c1657859facf8674be82fdeb6d31b6cd982` | Переводит `Units` в секунды транспорта; потребители — `PitchCanvas` и `phraseAccuracy`. |
| `src/stores/plate.store.ts@transitionPreset` | `8e5ea3e673a4a79a747cfca0b2f24c0682c45a9d66770702c8c7f192c1418f72` | Здесь `transitionPreset` — **визуальный** переход, не пресет эталона движка. |
| `src/components/StylesDeck.tsx@.presetStrip` | `3e03f67a84244ddab3c01ff8aff7d7843c329e840db83653b178425abc7dbe39` | UI визуального пресета. |
| `.tmp-mockup/gwen/pitch-rail-stand-v0_4.html@#frame[data-billy]` | `a902ae56e1a9a9b7e6173a755d54a8171bfe8cb06d7df33d4796e03e2fe7f234` | Repo-local untracked стенд, токены `--pv-ref/--pv-voice/--pv-card`. Не канон. |

## 2a. Синхронизация слов

| файл@символ | SHA-256 | роль |
|---|---|---|
| `src/sync/word-sync/types.ts@WordTiming, LineTiming, AlignmentResult, AlignmentMode` | `c7c1dfacbdcf0bd20dacc308c2654b40c588a2566d0357772002fe43ace10c8e` | `WordTiming.start/end` — числа; `LineTiming.start/end` — `number | null`; `AlignmentMode = full | anchored | repair-window | word-timed`; `word/line/none` — UI-состояния, не режимы артефакта. |
| `src/sync/word-sync/confidence.ts@shouldEnableWordHighlight, getConfidenceBand` | `de476a319d7feeea6a068634e80e5d733921605c08bd47c31e5c28c9cc5640f0` | `LOW=0.55`, `HIGH=0.8`; low → слова выключены; confidence строки, не слова. |
| `src/stores/wordSync.store.ts@hasUsableWordSyncForLine, getWordsForLine, getActiveWordForLine, getFillWordForLine, getLineTimeOffset` | `ceaf219ef3b33eb84c95a3f686aa8ffaf20bdad3ea3c4ccee83be7e222215ada` | `hasUsable...` проверяет только confidence, **не** `words.length`; `getActive/GetFill` проверяют words; `getLineTimeOffset` — VOC-сдвиг. |
| `src/sync/components/SyncLyrics.tsx@hasWordSync, getLineTimeOffset` | `0be3ec6cfeb577d4786750caee8c320e61f77a99ad5d133c06a42d27bfa716d6` | Живой референс: `hasWordSync` + `words.length`; иначе active-line fallback; `wordTime = currentTime - getLineTimeOffset(idx)`. |
| `src/services/lrclib-word-alignment.service.ts@fetchLrclibWordAlignment, parseLyricsfile, buildAlignedLines` | `47fc5eeddc2c301ca7a577f7736e199ba3e1adb4170e61dfe9ecdd0b540e0a67` | LRCLIB `source='lrclib'`, `provider='lrclib-word-timed'`, `mode='word-timed'`, `confidence=1` trust flag; `ms→s`; DP наследует тайминг, не интерполирует. |
| `src/triggers/detectors/word-line.detector.ts@tick` | `b5a370bf240ce73e94ace38123d4fb33414292fabb13e6b3382cad11e5b839a3` | line-события для всех строк; word-события только при `status==='ready'` + `hasUsable...`; query-time через `getLineTimeOffset`. |
| `src/utils/markerUtils.ts@getBlockTypeForLine` | `d00d9e3182aaf45c7becf7621535e38add26e73d6ec55abc2f8afeb3d1b95c9c` | Off-by-one `i=43` не исправлен; зона Гвен/806, не word-sync. |

## 3. Где код расходится с проектом — читать обязательно

| проекция Ф2b | факт кода | что делать |
|---|---|---|
| `verdictOf(reason, zone, keyMember)` → `in/near/off/unjudged` | функции нет; `keyMember` отсутствует во всём репо | **новый адаптер** `src/sandbox702/pitch/verdict-adapter.ts`, создаётся MICRO-PACK под operator-702. Не переписывать `hit-signal.ts`. |
| `zone: in/near/off/unjudged` | `Zone = in/above/below/unclear` | Адаптер отображает, не меняет тип движка. Приоритет зоны над ключом сохраняется. |
| `reason==='ok'` + `zone/keyMember` | `HitReason` содержит `gap/ok/octave/pending/aperiodic` и ещё восемь значений | Не сужать перечисление; `unjudged` = всё, что не `ok`. |
| `THETA_GAP_V2=14.17` как порог | константа объявлена, в математике порога не участвует; авторитетна литеральная 35.8 | Не «включать» 14.17 в условие. |
| `maxGapFrames=1`, `confirmFrames=2`, `windowFrames=7` | `maxGapFrames` из `gapBreakMs` (`GAP_MS=50` в R3LivePanel), `confirm` из `meta.draw.confirm`, 7 — литерал | Не фиксировать 1 как константу кода без отдельного GO. |
| `holdover=164 кадра` | только предупреждающий комментарий, счётчика нет | Ф3 не может полагаться на реализованный holdover. |
| `combo 1500/5/0.5/1200` | в `src` нет ничего | Реализуется в Ф3 по контракту из файла 04. |
| `data-slot`, `data-line`, `data-w`, `data-live`, `data-verdict` и т.д. | отсутствуют; есть `data-slot-container/id`, `data-line-index`, `data-billy-control` | Канонизировать слоты Ф2b как целевые, добавить алиасы — файл 03. |
| `--u/--hit/--in/--near/--off/--product-w`, `matte-black/white`, `BILLY-TOKENS.json` | в репо нет; инъекция только runtime внутри `?s702=1` | Контракт инъекции — файл 03. |
| `coverage`-строка, индикатор 44×44, static divider | в реальном UI нет | Ф3/Ф4, не переделывать Ф0–Ф2b. |

## 4. Правила работы с якорями

- Один владелец на файл. Чужой файл не правим без просьбы Никиты.
- `hit-signal.ts` заморожен: SHA `c7617ad7…`. Изменения — только отдельный MICRO-PACK с оператором.
- Якоря + время, не строки. Литеральный SHA в паспорте, не переменная.
- Если нужного якоря нет — в квитанции предложи новый модуль, а не переписывай существующий.
