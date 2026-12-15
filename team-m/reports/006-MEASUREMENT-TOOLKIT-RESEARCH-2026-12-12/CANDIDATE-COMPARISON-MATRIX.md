# CANDIDATE-COMPARISON-MATRIX

Источники: 005-A (`0b2d751c…`) для трекеров; 005-B (`0d68c185…`) для инфраструктуры. Все значения ниже — из отчётов скаутов; `NOT-VERIFIED` там, где доказательств нет. Ранжирования по одной метрике нет.

## 1. F0-трекеры (роль: оракулы офлайн-лаборатории)

| candidate | role | measures | benchmark_source | browser_path | wasm | audioworklet | latency | cpu | license | maintenance | octave_detection | multi_candidate | confidence | integration_cost | evidence_status | risk |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| SwiftF0 | primary tracker (offline) | моно F0, CNN 14 386 п. | pitch-benchmark (автор SwiftF0) F1@50c 0.781 | ONNX Runtime Web-демо | ONNX | NOT-VERIFIED | 16 мс кадр + 176 мс lookahead | 179.6× RT | MIT | 207★/10 коммитов | нет метрики → NOT-VERIFIED | нет (1 F0 + confidence) | conf ≥ 0.5 voiced | S–M | A (заявл. авторов) + бенчмарк | бенчмарк-КОИ; vocal stability NOT-VERIFIED |
| RMVPE | secondary tracker (offline, вокальный) | вокальный F0 в полифонии | тот же, 0.768 | ONNX не подтверждён | — | NOT-VERIFIED (BiGRU) | не заявлена | 13.6× RT | Apache-2.0 | 337★/19 | нет метрики | да, 360 sigmoid | порог NOT-VERIFIED | M–L | A + source | веса/ONNX NOT-VERIFIED |
| FCPE | secondary tracker (offline) | F0 из mel | тот же, 0.728; MIR-1K RPA 96.79 % (авторы) | ONNX не подтверждён | — | NOT-VERIFIED | hop 160 @16k | 27.8× RT | MIT | 217★/283 (медленные обновления) | нет метрики | NOT-VERIFIED | V/UV 0.006 | M | A + source | browser/ONNX NOT-VERIFIED |
| TorchCREPE/onnxcrepe | secondary tracker (multi-candidate) | F0 + periodicity + 360 бинов | тот же, 0.691/0.689 | onnxcrepe ONNX | ONNX | NOT-VERIFIED | тяжёлый | 0.4× RT | MIT (оригинал); остальные NOT-VERIFIED | 1.4k★/85 (CREPE) | Viterbi-штраф >12 бинов (механизм) | да, 360 | periodicity | M | A + docs | лицензии; скорость |
| PESTO | secondary tracker | F0 + активации | тот же, 0.680 | ONNX/JIT экспорт документирован | ONNX | NOT-VERIFIED | streaming | 20.0× RT | LGPL-3.0 | 309★/188 | нет метрики | да (активации) | да | M | A | LGPL; JS-путь NOT-VERIFIED |
| Praat | explainable reference | F0 + 15 кандидатов | тот же, 0.651 | нет (desktop) | нет | нет | offline | 525× RT | freeware prop. | зрелый | octave cost/jump cost | да, 15 пиков | voicing threshold | S (offline) | REFERENCE | не встраивается |
| pYIN | explainable reference | F0 + voiced_prob | тот же, 0.506 | нет (Python) | нет | нет | offline | 9.6× RT | MIT-совместима | зрелый | Viterbi + max_transition_rate | распределение | voiced_prob | S (offline) | REFERENCE | не встраивается |

**Пустые/неприменимые колонки 005-B:** 005-B не оценивал F0-трекеры; его TOP-5 — инфраструктура. Это отмечено, а не заполнено догадками.

## 2. Инфраструктура Toolkit (роль: наблюдаемость, без влияния на audio thread)

| candidate | role | license | evidence_source | integration_cost | evidence_status | risk |
|---|---|---|---|---|---|---|
| beLive surfaces (`subscribe`, `PitchRingBuffer`, truth-frame, octave-shift, reference-service, clock-domain, pitchviz) | observability aid | beLive MIT | 005-B + 006 confirm 15/15 файлов | S | CONFIRMED локально | нет |
| ringbuf.js | observability aid (L2 SAB) | MPL-2.0 | 005-B [GH-RINGBUF] | M | A (README) | требует COOP/COEP |
| uPlot | observability aid (UI) | MIT | 005-B Context7 | S | A | нет |
| mir_eval | оценка | MIT | 005-B Context7 | S | A | Python, offline |
| node-web-audio-api | реплей/CI | BSD-3-Clause | 005-B GitHub | M | A | WPT % NOT-VERIFIED |
| Ajv + JSON Schema 2020-12 | схема | MIT | 005-B Context7 | S | A | один major на Ajv-экземпляр |
| zod 4 | схема in-app | MIT | уже в beLive | S | CONFIRMED | нет |
| Essentia.js | оракул анализа | **AGPL-3.0** | 005-B GitHub | L (юр.) | A | только исследование |
| aubio | оракул анализа | **GPL-3.0+** | 005-B GitHub | L (юр.) | A | только исследование |
| pitchfinder | оракул анализа | npm «GNU v3» | 005-B npm | L (юр.) | A | только исследование |
| aubiojs | оракул анализа | MIT-заявка / GPL внутри | 005-B GitHub+npm | L (юр.) | A | лицензионная двусмысленность |

## 3. Сводка

- Трекеры: максимум один `ADOPT` (SwiftF0, MIT) + один `ADOPT` с оговоркой (RMVPE, Apache-2.0); остальные `CONDITIONAL`/`REFERENCE`.
- Инфраструктура: `ADOPT` для внутренних поверхностей beLive, uPlot, mir_eval, Ajv/zod; `CONDITIONAL` для ringbuf.js и node-web-audio-api.
- Ни один кандидат не получает статус «истина» или «победитель».
