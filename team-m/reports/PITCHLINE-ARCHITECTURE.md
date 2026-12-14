# PITCHLINE ARCHITECTURE · 2026-12-14

**Единственная карта кода:** `PITCHLINE-SOURCE-INVENTORY-REV01-2026-12-14.md` (SHA-256 `21f562d411ae167ca94cdb6db0ce0a11baa85c1dbdaf37e241d72dee936d4c4b`). Полные SHA всех файлов — в её Приложении A.
**TREE-ID:** `/home/nikit/projects/beLive` · HEAD `b2c77fc` · DIRTY 453 · `PitchCanvas.tsx` `02c643f9…` · `RehearsalRail.tsx` `3a16af09…`.
**Формат ссылок:** `путь:строка · sha:<12>`; префикс SHA-256, полное значение в REV01. SHA идентифицирует файл, но сам по себе не доказывает актуальность.
**Режим:** READ-ONLY. Ничего не запускалось и не менялось.

---

## 1. Поток по стадиям

### 1.1 PCM / Input
- Захват PCM-блоков: `src/sandbox702/pitch/pcm-capture.processor.js:18-40` · `sha:7d5a0117c20a`. Процессор копит блок и отдаёт `blockStartFrame`/`pcm`; при отсутствии входа частичный блок сохраняется (REV01 §6).
- YIN-ворклет: `src/audio/pitch/yin-processor.js:164-171` · `sha:1dbafde1d230` публикует `timestamp: currentTime` (ctx-домен) и медианно сглаженную частоту; история медианы окна 5 — `:39-43,155-171,197-209`.
- DEV V2 mic: `src/sandbox702/pitch/PitchEngineV2Adapter.ts:585` (`addModule`), `:593` (`onmessage → _tick(stamp)`) · `sha:7957719ab5f8`.
- DEV V2 vocal (analyser): `PitchEngineV2Adapter.ts:502-518`; PROD/legacy: `src/sandbox702/pitch/createPitchEngine.ts:18` · `sha:` см. REV01.

### 1.2 F0 detector
- V2-ядро: `src/sandbox702/pitch/pitch-core-v2.ts:64` (`PitchEngineV2`) · `sha:21dfd6602fab`. Внутренний лаг/коммит кадра в этом документе не утверждается (HYPOTHESIS).
- YIN-ядро: `src/sandbox702/pitch/yin-core.ts` (в REV01 A).
- Legacy-движок: `src/audio/pitch/pitch-engine.ts:235` (`timestamp: ctx.currentTime`), `:345-353` (`_onMsg`, `tAudible`) · `sha:758eb6535756`.

### 1.3 Stabilization / octave
- `stabilizeFrames` применяется в F1-пути: `src/sandbox702/pitchline/f1-source.ts:169` · `sha:76a67a6bc294`.
- Октавные свидетельства: `src/components/pitchviz/octave-consistency.ts:72` (`OCTAVE_DEFAULTS`) · `sha:2853b8caf1ce`; `oct-fragment-classifier.ts:6,70`.
- Октавные ошибки как метрика в этом дереве не измерялись (RUNTIME-REQUIRED).

### 1.4 F1 authority
- Параметры контура из sample rate и hop: `f1-source.ts:78-94`; построение источника: `:131-186`.
- Кэш: `src/sandbox702/pitchline/f1-persistent-cache.ts:79-101,152-162` · `sha:5eb4228111dd`; параметры кэша: `f1-precompute.service.ts:53` · `sha:b01a2a2c31bb`.
- Контур: `buildContour.ts:82-130` · `sha:6aad1aac756d`; сглаживание: `smoothing.ts:26-55` · `sha:19078f72faad`.
- **Алгоритм F1 по коду:** кадр → точка `{tSec: tContent/sampleRateHz, cents, conf, voiced}` (`buildContour.ts:83-88`); `voiced = f0Cents !== null && conf >= lineConfFloor`; сегменты рвутся при разрыве `> gapBreakMs` и при скачке `>= jumpCents`, подтверждённом окном (`:96-125`); заметки строятся по сегментам. Сглаживание: `median3` = зажатая медиана соседей `[a,b,c]` (`smoothing.ts:32-36`), `despike` = замена на медиану окна при отклонении > допуска (`:38-50`).
- Это описание кода, не эталона точности: F0-качество не измерено.

### 1.5 Publish / store / source selection
- Единственная точка записи: `src/stores/pitchViz.store.ts:120-160` · `sha:c9c779769be2`.
- Конвертер ctx→transport: `src/sandbox702/pitch/pitchviz.ts:102-123` · `sha:60143857cffc`; `latencySec` вычитается безусловно в `:117`.
- Бридж: `src/sandbox702/PitchVizBridge.tsx:257-263` (якорь), `:338` (приоритет `timestamp ?? tAudible ?? ac.currentTime`), `:452-457` (reanchor) · `sha:5d242130668c`.
- Feed: `src/components/pitchviz/useLivePitchFeed.ts:334-348` (offline подменяет ref), `:474-580` (tick) · `sha:c8777aeccab6`.
- Валидатор: `pitchviz.ts:345-372` проверяет наличие meta-полей, `sr>0`, `hopSamples>0`, `maskId`, `clockMap` truthy, units cross-check, монотонность **ref**, reason швов. Не проверяет voice, generation, домен и `clockMap.sr`.

### 1.6 Canvas
- Геометрия: `src/components/pitchviz/PitchCanvas.tsx:742-745` · `sha:02c643f98718`: `X(t) = (t−w0)/(w1−w0)·W`; `Y(c)` в полосе Reference; split-режим `:739-741`.
- Вьюпорт: `PitchCanvas.tsx:404-410` тикает SessionViewport; владелец режима — `src/components/RehearsalRail.tsx:380-385` · `sha:3a16af09c332`.

### 1.7 Fullscreen
- `src/components/pitchviz/PitchFullscreen.tsx:31-64` получает тот же `presentationMode`; режим окна задаёт RehearsalRail (`RehearsalRail.tsx:494-521`), не Fullscreen.

### 1.8 mini Billy
- **NOT-VERIFIABLE.** grep по `src/billy`, `src/features/ai-coach`, `src/components/BillyDock` не нашёл отдельного mini-PitchLine компонента или канваса. Не выдумывать компонент; вопрос открыт.

---

## 2. Временные домены и конвертеры

| Домен | Определение | Где рождается | Где потребляется |
|---|---|---|---|
| `performance.now()` | мс с навигации страницы | `PitchEngineV2Adapter.ts:279` (`sha:7957719ab5f8`) | `PitchVizBridge.tsx:338` как «ctx» |
| AudioContext time | сек с создания контекста | `pitch-engine.ts:235` (`sha:758eb6535756`) | `PitchVizBridge.tsx:338` |
| sample-frame | `currentFrame` ворклета | `pcm-capture.processor.js:18-40` (`sha:7d5a0117c20a`) | `clock-domain.ts:48-57` (`sha:` REV01) |
| transport | сек трека | транспорт / `useAudioStore.currentTime` | `pitchviz.ts:116-118` |
| `tContent` | сэмплы при `meta.sr`; live bridge = мс транспорта (`sr=1000`) | `PitchVizBridge.tsx:281`; F1 `f1-source.ts:50-52` | `PitchCanvas.tsx:742` через `tContent/sr` |
| Screen X | px | `PitchCanvas.tsx:742` | рендер |

**Конвертеры:** `ctxTimeToTransportSec` (`pitchviz.ts:116-118`, аффинный, наклон 1, вычитает `latencySec`); `f1SampleClock` (`f1-source.ts:50-52`, `round(tSec·sr)`); `tContent/sr`; `X(t)`.
**Чего нет:** преобразования `performance.now → AudioContext` и проверки домена входа. Одинаковые единицы (сек) не означают общей эпохи.

---

## 3. Reference / User: разделение и риски выбора источника

- Canvas различает дорожки по `presentationMode`: `showRef`/`showVoice` (`PitchCanvas.tsx:739-747`, `sha:02c643f98718`).
- Резолвер: `RehearsalRail.tsx:40-47` (`shared` только при VERIFIED); `temporalCompatibility` захардкожен `'PROVISIONAL'` (`:417`) ⇒ при обоих готовых источниках побеждает `split`.
- Приоритеты: F1-проп перебивает ref-слой (`PitchCanvas.tsx:1466-1468`); explicit перебивает data (`:198-210`); feed-offline перебивает bridge-ref (`useLivePitchFeed.ts:334-348`).
- Риски: (а) provenance лжёт — offline-подмена наследует `stemSha` бриджа; (б) смерть писателя не публикуется; (в) три источника «now». Это **source-selection**, не detector.

---

## 4. Четыре класса проблем (раздельно)

1. **Detector error:** медиана YIN ↔ timestamp (`yin-processor.js:155-171`); октавные ошибки не измерены.
2. **Contour error:** F1 в split на полную высоту (`PitchCanvas.tsx:1165-1167,1466-1468`); заключительный шов (`pitchviz.ts:260-275`); `tContent/sr` ≠ контрактная offline-формула при ненулевых `tContent0/offsetSec` (`pitchviz.ts:143-163`).
3. **Source-selection error:** feed-offline подмена, мёртвый писатель, конкуренция F1/explicit.
4. **Render jitter:** `voicePanelModel` пересчёт каждый кадр + квант 200 ¢ (`PitchCanvas.tsx:744`); тик стора ≤20 Гц.

---

## 5. `storeIsPlaying`/`now` и `voicePanelModel`/200 ¢ — РАЗНЫЕ гипотезы

- **now stepping:** дрейф на паузе (`PitchVizBridge.tsx:472-476`), rate-асимметрия (`PitchCanvas.tsx:355-356` против `pitchviz.ts:116-118`), три источника now. Это про часы и шаг транспорта.
- **voicePanelModel:** пересчёт каждый кадр, скан всех voice-кадров, квантование `lo/hi` до 200 ¢, `w1` по последнему кадру (`PitchCanvas.tsx:744`; `voicePanelModel :99-119`). Это про геометрию оси. **HYPOTHESIS, не measurement.** Не сливать с now stepping.

---

## 6. Frozen boundaries и исключения

Frozen: `src/audio/engine-v3/`, `src/Rehearsal/bridge/`, `src/bridges/`, `vendor/`, исторические пути канона (`tools/dsh/frozen-paths.mjs`), R2 values, `F1_ALGORITHM_VERSION`, pitch thresholds, исторический корпус.
Исключения из baseline: 27 DIAGNOSTIC/TEST ONLY, 15 UNCERTAIN, agent-промпты, `package.json`, `.gitignore`, `index.html`, docs-удаления, untracked `.tmp-*`/`.codebuddy/`/`.dsh/`/`public/` (REV01 §5). R2/thresholds/F1-версия не получают отдельных правок; константы из копируемых исходников не вырезаются.

---

## 7. Чего этот документ не доказывает

- Нет runtime-подтверждений: всё статично.
- F1 accuracy и performance не измерялись.
- mini Billy не установлен.
- Величина perf↔ctx сдвига, инверсия `no_pitch`, кратность latency в lookup — NOT-DETERMINABLE по доступным источникам.
- Цветовой контракт OWNER (blue=Reference, orange=user) текущему коду не соответствует; это зафиксировано как регрессия, но не исправлялось.

## 8. Отсутствие изменений

Код, конфиг, Git state, agent-файлы, frozen-зоны и engine-v3 не менялись. Агенты, 006, Chain A/B, GO1, Layer 0/T3.3, Astra и runtime не запускались. DIRTY остаётся 453.
