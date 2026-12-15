# 006 · Measurement Toolkit · CANDIDATES

**TASK:** TASK-006-MEASUREMENT-TOOLKIT-RESEARCH · **DATE:** 2026-12-12
**Companion:** `final/006-BELIVE-MEASUREMENT-TOOLKIT-RESEARCH.md`

Легенда статусов:
`ADOPT` — можно брать в Toolkit · `CONDITIONAL` — только при выполнении условия · `OFFLINE-ONLY` — только исследовательская лаборатория, не продукт · `REFERENCE` — эталон для сверки · `INTERNAL` — уже в beLive.

## 1. Инфраструктура Toolkit (плоскости A/B)

| Кандидат | Слой | Лицензия | Роль | Доказательство | Статус |
|---|---|---|---|---|---|
| beLive `PitchEngine.subscribe` / `PitchRingBuffer` / `PitchTruthFrame` / `truth-metrics` / `octave-shift` / `reference-service` / `clock-domain` / `pitchviz` / `pitchTelemetry` | A | beLive MIT | read-only источник кадров, метрик, клоков | 15/15 файлов подтверждены 006 | **INTERNAL / ADOPT** |
| `pcm-capture.processor.js` | B | beLive MIT | захват PCM с `blockStartFrame` | подтверждён | **INTERNAL / ADOPT (sandbox)** |
| **ringbuf.js** | B | MPL-2.0 | wait-free SPSC SAB ring Worklet↔Worker | scout B, GitHub README | **CONDITIONAL** (нужны COOP/COEP) |
| **node-web-audio-api** | C | BSD-3-Clause | Web Audio в Node для реплея/CI | scout B, GitHub | **CONDITIONAL** (CI-реплей) |
| **wavefile** | C | MIT | WAV reader/writer | scout B, Context7 | **ADOPT (lab)** |
| **uPlot** | UI | MIT | графики F0/conf/err/k с децимацией | scout B, Context7 | **ADOPT** |
| **Ajv + JSON Schema 2020-12** | schema | MIT | валидация версионированных снапшотов | scout B, Context7 | **ADOPT** |
| **zod 4** | schema | MIT | discriminated unions in-app | уже в `package.json` (`^4.3.6`) | **INTERNAL / ADOPT** |
| hash-wasm | provenance | MIT | SHA-256 в браузере, если нет Web Crypto | scout B | **OPTIONAL** |
| Web Crypto `crypto.subtle.digest` | provenance | платформа | SHA-256 | уже используется в beLive | **ADOPT** |

## 2. Оракулы F0 для офлайн-лаборатории

| Кандидат | Модель | Лицензия | F1@50c (бенчмарк A) | Скорость | Статус |
|---|---|---|---:|---:|---|
| **SwiftF0** | CNN, ONNX, 14 386 пар. | MIT | **0.781** | 179.6× | **ADOPT (offline, первый оракул)** |
| **RMVPE** | DeepUnet+BiGRU, 360 классов | Apache-2.0 | 0.768 | 13.6× | **ADOPT (offline, вокальный оракул)** |
| **FCPE** | Lynx-Net | MIT | 0.728 | 27.8× | **ADOPT (offline, третий) или PROVISIONAL** |
| **CREPE / onnxcrepe** | CNN 360 бинов | MIT (оригинал) | 0.689-0.691 | 0.4× | **ADOPT (offline, multi-candidate)** |
| **PESTO** | CQT + SSL | LGPL-3.0 | 0.680 | 20.0× | **CONDITIONAL (LGPL)** |
| pYIN (librosa) | HMM/Viterbi | MIT-совместима | 0.506 | 9.6× | **REFERENCE** |
| Praat | AC + path finder | проприетарная freeware | 0.651 | 525× | **REFERENCE (offline only)** |
| Essentia.js | WASM Essentia | **AGPL-3.0** | NOT-VERIFIED | — | **OFFLINE-ONLY** |
| aubio | C | **GPL-3.0+** | NOT-VERIFIED | — | **OFFLINE-ONLY** |
| pitchfinder | JS | npm «GNU v3» | NOT-VERIFIED | — | **OFFLINE-ONLY** |
| aubiojs | WASM aubio | MIT-заявка / GPL внутри | NOT-VERIFIED | — | **OFFLINE-ONLY (лицензионный риск)** |

> Бенчмарк-числа: `pitch-benchmark` (MIT-код, CC BY-NC-SA датасет), автор — автор SwiftF0 → конфликт интересов возможен; независимого второго бенчмарка нет. Все «stability на вокале» = NOT-VERIFIED.

## 3. Метрики

| Кандидат | Лицензия | Что даёт | Статус |
|---|---|---|---|
| **mir_eval** `melody.evaluate` | MIT | Voicing Recall/False Alarm, Raw Pitch Accuracy, Raw Chroma Accuracy, Overall Accuracy | **ADOPT** |
| beLive `truth-metrics.ts` | beLive MIT | hit25, chance, Wilson CI, octave mismatch share | **INTERNAL / ADOPT** |
| `raw_pitch_accuracy − raw_chroma_accuracy` | — | доля октавных ошибок (октаво-чувствительная минус независимая) | **ADOPT (метрика синтеза)** |

## 4. TOP-5 решений, поддержанных ОБОИМИ направлениями

1. **Read-only кадровый коллектор на существующих поверхностях beLive** (A: нужны кадры/confidence; B: `subscribe`/ring/truth-frame) — ядро Toolkit, без внешних лицензий.
2. **mir_eval** (A: метрики контура; B: октаво-чувствительные и независимые метрики рядом).
3. **Версионированная схема снапшота: JSON Schema 2020-12 + Ajv + zod 4** (B: схемы; A: единицы/None-дисциплина) + **SHA-256 провенанс** (оба).
4. **uPlot** для визуализации контура/confidence/октавного `k` (B: TOP-5; A: нужен мультикандидатный вид).
5. **SwiftF0 как первый офлайн-оракул + RMVPE вторым** (A: TOP-5; B: не возражает, т.к. это offline-лаборатория, не продукт).

## 5. Что НЕ брать в продукт

- Essentia.js (AGPL-3.0), aubio (GPL-3.0+), pitchfinder (GPL), aubiojs (двойственность лицензии) — только исследование.
- web-audio-engine (архивирован 2019).
- Любую нейросеть в AudioWorklet без доказательств (budget 128 сэмплов / ~3 мс).
- Любую замену Pitch Engine по результатам этого исследования (нужен отдельный OWNER GO).

## 6. Открытые вопросы (OWNER DECISION)

- Строим ли фазу 0 (схема + L1-коллектор) в песочнице?
- Готовить ли golden-набор 20–30 вокальных записей с ручной разметкой?
- Приемлемы ли MPL-2.0 (ringbuf.js) и LGPL-3.0 (PESTO) для исследовательских инструментов?
- Делать ли COOP/COEP-изменения ради L2?
