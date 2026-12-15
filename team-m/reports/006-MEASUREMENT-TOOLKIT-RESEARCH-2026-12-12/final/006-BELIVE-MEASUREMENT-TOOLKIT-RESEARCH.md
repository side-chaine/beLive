# 006 · Measurement Toolkit Research · SYNTHESIS

**TASK:** TASK-006-MEASUREMENT-TOOLKIT-RESEARCH · **MODE:** RESEARCH ONLY (DOCUMENT ONLY)
**DATE:** 2026-12-12 · **SUPERVISOR:** 006
**INPUTS:** `scouts/005-A-PITCH-MEASUREMENT.md` (SHA `0b2d751c…`) · `scouts/005-B-OBSERVABILITY.md` (SHA `0d68c185…`)
**Final companion:** `final/006-MEASUREMENT-TOOLKIT-CANDIDATES.md`

---

## 1. Executive verdict

beLive уже имеет почти всё, чтобы **наблюдать** Pitch Engine без вмешательства в него: типизированные PitchFrame-контракты, ring buffer, truth-frame метрики, октавный оценщик, точную математику клоков (content-center, machine/performer latency, clock rank), версионированный pitchviz-контракт и SHA-провенанс. Не хватает трёх вещей: **(1)** единой версионированной схемы снапшота, **(2)** офлайн-лаборатории независимых F0-оценщиков как оракулов консенсуса, **(3)** реплея «запись → тот же PCM → сравнение кадров».

Рекомендуемая архитектура: **read-only Toolkit из 4 уровней доказательств** (L0 счётчики → L1 кадры → L2 сырой PCM в SAB ring → L3 сессия/реплей), где L1 живёт на main thread и не трогает audio thread, L2 — только диагностический harness песочницы, L3 — офлайн-лаборатория. Ни один трекер не объявляется истиной; истина = консенсус + разметка.

```text
02 CONTOUR MAP: не относится к этой задаче
COMPARISON: не относится к этой задаче
VERDICT: RESEARCH COMPLETE / NO IMPLEMENTATION GATE
```

## 2. Method and independence

- Два независимых 005-скаута запускались параллельно, без доступа к отчётам друг друга: A — pitch measurement, B — diagnostic observability.
- Оба обязаны были идти Context7 → официальные репозитории → arXiv/MDN; websearch в их сессиях был недоступен (зафиксировано обоими).
- 006 (я) не конкатенировал отчёты: сверил локальные утверждения по репозиторию, сопоставил пересечения и противоречия, отделил продукт от исследовательской лаборатории.

## 3. Source verification

| Класс источников | Проверка 006 | Статус |
|---|---|---|
| Локальные файлы, на которые ссылаются оба скаута (15 шт.) | `test -f` по каждому | **CONFIRMED** 15/15 |
| Константы движка (`0.15`, `thetaWin 0.8`, `tolerance 0.10`, `halfLagFloor 0.30`, `octMargin 0.02`, `frameSize 2048`, `hop 512`, `fmin 65.4`, `fmax 1046.5`, `binCents 10`, `lag 3`) | grep по `src/audio/pitch/yin-detect.ts`, `src/sandbox702/pitch/config.ts` | **CONFIRMED** |
| `PITCHVIZ_CONTRACT = 'v1'`; `zod ^4.3.6`; `PitchRingBuffer(capacity=300)` | grep | **CONFIRMED** |
| Внешние кандидаты, лицензии, бенчмарки | не перепроверялись в этом проходе (websearch в сессиях скаутов недоступен) | **NOT-VERIFIED** (доверяем ссылкам скаутов) |

## 4. Convergence / divergence 005-A vs 005-B

| Тема | 005-A (pitch measurement) | 005-B (observability) | Синтез |
|---|---|---|---|
| Что измерять | F0/pitch trackers, confidence, multi-candidate | кадры, клоки, ring, схемы, провенанс | **Сходятся**: измерять надо кадры + confidence + консенсус, а не «одно число F0» |
| CREPE | кандидат TOP-5 (onnxcrepe) | offline-оракул (Python/TF, MIT) | **Сходятся**: CREPE = offline-оракул, не runtime |
| pYIN / Praat | объяснимые референсы | offline-эталоны | **Сходятся** |
| Essentia.js | браузерный/AudioWorklet кандидат | AGPL-3.0 → только offline | **Противоречие снято**: только offline-исследование |
| aubio | реализация YIN/эталон | GPL-3.0+ → вне продукта | **Сходятся**: вне продукта |
| AudioWorklet | нейросетевой инференс не подтверждён | бюджет ~3 мс, hot path запрещён для логов | **Сходятся**: тяжёлая модель — в Worker/offline, не в audio thread |
| Октавные ошибки | ни один трекер не отдаёт метрику; нужен классификатор | `k = round(medianΔ/12)` + residual + `raw_pitch − raw_chroma` | **Комплементарны**: A даёт модели, B даёт метрику и источник данных |
| TOP-5 | SwiftF0, RMVPE, FCPE, CREPE, PESTO | ringbuf.js, uPlot, mir_eval, node-web-audio-api, Ajv+zod | **Разные полки**: A = оракулы лаборатории, B = инфраструктура Toolkit |

Ни одного прямого противоречия по фактам нет; расхождения только в «где применять» (продукт vs офлайн-лаборатория).

## 5. Functional areas (из задания) → что уже есть у beLive

| Область | Существующая поверхность | Пробел |
|---|---|---|
| Pitch Measurement | `PitchEngine.subscribe`, `PitchSample`, YIN-CMND | внешние оракулы для сверки |
| Harmonic Analysis | 360-бинные активации оракулов (offline) | нет в продукте |
| Octave Error Detection | `octave-shift.ts` (`k`, гистерезис), `octaveMismatch` в truth-frame | агрегатор `+12/−12/+19/±24` |
| Confidence Tracking | `confidence`, `voiced`, `gatedFrames`, `CONF_MIN` | единый формат |
| Temporal Alignment | `clock-domain.ts` (content-center, latency split, rank) | экспорт в снапшот |
| Reference Comparison | `reference-service.ts` (`{stemSha, analyzerSha, decoderId}`), `errCentsVsRef` | mir_eval-совместимый экспорт |
| Frame Evidence | `contract.ts` Frame с единицами в именах | versioned schema |
| Diagnostic Timeline | `generation`, `transportAnchor` в pitchviz | склейка с PCM |
| Raw Data Export | `pcm-capture.processor.js` (blockStartFrame) | ring/SAB и WAV-манифест |
| Reproducible Replay | offline-рендер возможен | harness сравнения кадров |

## 6. Recommended minimal architecture

```text
Плоскость A · PRODUCTION OBSERVER (read-only, без правок audio thread)
  PitchEngine.subscribe ──► L1 collector (main thread)
  PitchRingBuffer.getRange/getLatest ──► fixed ring ──► JSONL на idle
  truth-frame / truth-metrics / octave-shift ──► поля снапшота
  clock-domain ──► tContentSamples + tAudibleSec + generation
  Схема: MeasurementSnapshotV1 (canonical JSON + SHA-256), Ajv/zod

Плоскость B · DIAGNOSTIC HARNESS (только sandbox702, не engine-v3)
  pcm-capture.processor.js ──► SAB ring (ringbuf.js, MPL-2.0) ──► worker ──► capture.wav
  COOP/COEP обязательны; альтернатива — L1 на postMessage

Плоскость C · OFFLINE LAB (вне продукта)
  capture.wav + frames.jsonl + manifest.json
    ├─ beLive YIN/V2 (текущий)
    ├─ SwiftF0 (ONNX, MIT) · RMVPE (Apache-2.0) · FCPE (MIT) · CREPE/onnxcrepe (MIT)
    ├─ pYIN/Praat (референсы)
    └─ Essentia.js / aubio / pitchfinder (ТОЛЬКО исследование, GPL/AGPL)
  Метрики: mir_eval melody.evaluate + beLive truth-metrics
  Визуал: uPlot (F0/conf/err/k) + спектрограмма; Sonic Visualiser/Praat для разбора
```

Уровни: **L0** числовые счётчики (всегда) · **L1** кадры движка (по флагу) · **L2** сырой PCM через SAB ring (только песочница) · **L3** сессия `capture.wav + frames.jsonl + manifest.json` (реплей и приёмка).

## 7. Measurement semantics

1. **Два времени, никогда одно:** `tContentSamples` (сэмплы контента, из `currentFrame`) и `tAudibleSec` (слышимое время). Плюс `generation`; старые кадры после play/seek/load отбрасываются.
2. **Кадр = контракт:** единицы в имени поля, `null` вместо `NaN/Infinity`, `schemaVersion` первым полем.
3. **Октава = классификация, не коррекция:** `d = median(micMidi − refMidi)` по `source='ref'`, `k = round(d/12)`, residual = `(d − 12k)·100` центов; метки `+12 / −12 / +19 / ±24 / other`. `octaveMismatch` пишется всегда; `adaptiveApplied` отдельно. В evidence-слое октава не «исправляется» молча.
4. **Confidence:** хранить как есть (0..1) + `voiced` + `gated`; доверие к кадру решает порог, записанный в манифесте, а не по умолчанию библиотеки.
5. **Консенсус:** F0 оракулов сравниваются на одной кадровой сетке; медиана только по кадрам с confidence выше порога; расхождение (MAD в центах) = мера неопределённости.

## 8. Oracle lab: краткий вывод

- Первый оракул: **SwiftF0** (MIT, ONNX, 14 386 параметров, браузерное демо) — самый дешёвый вход.
- Второй: **RMVPE** (Apache-2.0, обучен на вокальной полифонии) — лучшая релевантность вокалу.
- Третий: **FCPE** (MIT) или **CREPE/onnxcrepe** (MIT) для multi-candidate 360-бинной активации.
- **PESTO** (LGPL-3.0) — только если лицензия приемлема.
- Бенчмарк pitch-benchmark написан автором SwiftF0 → цифры считать предварительными, независимого второго бенчмарка нет.
- Любые GPL/AGPL-инструменты (Essentia.js, aubio, pitchfinder) — **только offline-исследование**, не в продукт.

## 9. Schema and provenance

- `measurement.snapshot/v1` (B's proposal) + `measurement.manifest/v1`: `inputAudioSha256`, `referenceContourSha256`, `configSha256`, `buildSha256`, `schemaSha256`, `sampleRateHz`, `frameSamples`, `hopSamples`, `browser/OS`.
- Канонизация JSON перед хэшем (сортировка ключей, фиксированная точность, LF, UTF-8).
- Один Ajv-экземпляр на major-версию схемы; ломающее изменение → `/v2` + миграция.

## 10. Determinism, fixtures, replay

- WAV-фикстуры коммитятся бинарниками и никогда не генерируются заново.
- Ожидаемые выходы: точное равенство для целых/категориальных полей, допуск для float.
- Три прогона одного входа → три одинаковых SHA-256 (этот гейт в beLive уже принят).
- Реплей: `capture.wav` → AudioBuffer → OfflineAudioContext / node-web-audio-api → тот же граф → сравнение кадров.
- Бит-в-бит совпадение offline vs live — **HYPOTHESIS**, не факт.

## 11. Risks

- **Лицензионное заражение** при попадании AGPL/GPL в продукт (B).
- **SAB требует COOP/COEP** и может конфликтовать с текущей раздачей (ADR-0008).
- **Один трекер ≠ истина**: консенсус без разметки может согласованно ошибаться.
- **Бенчмарки предвзяты** (автор SwiftF0); для JS-детекторов независимых чисел нет.
- **16 kHz** у neural-моделей: нужен ресемплер и учёт задержки.
- **Состояние isolated-браузера не durable** (наблюдение 006): каждая сессия готовит данные с нуля.
- **Нет golden-набора вокала** с ручной разметкой → точность оракулов на реальном вокале NOT-VERIFIED.

## 12. NOT-VERIFIED (честно)

- Independent accuracy/octave-error benchmarks for JS pitch detectors.
- Vocal-material stability для всех кандидатов (кроме косвенного обучения RMVPE).
- ONNX-экспорт RMVPE/FCPE.
- WPT-процент node-web-audio-api.
- Bit-exact replay в браузерах.
- Точная причина октавных «болтаний» в текущем движке (нужен golden set + harness).

## 13. Next steps (требуют OWNER GO)

1. OWNER решает: строить ли Toolkit фазу 0 (схема + L1-коллектор) в песочнице.
2. Если да: подготовить 20–30 вокальных записей с ручной оценкой октав (решение OWNER).
3. Прогнать beLive YIN + SwiftF0 + RMVPE на одном WAV и опубликовать только измеренные числа.
4. Юридическая проверка лицензий до любого попадания оракулов в продукт.
