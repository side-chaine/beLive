# 005A-INGEST-CHECKLIST

Источник: `scouts/005-A-PITCH-MEASUREMENT.md` (SHA `0b2d751c…`, 288 строк). Все поля ниже — из отчёта 005-A, с его же маркировкой; 006 не превращает заявления авторов в проверенные факты.

## TOP-5 кандидатов

### 1. SwiftF0 (lars76/swift-f0, v0.2)
| Поле | Значение | Статус |
|---|---|---|
| what it measures | монофонический F0 по спектрограмме, CNN 14 386 параметров | CONFIRMED (README/arXiv) |
| evidence source | GitHub README, arXiv:2508.18440, pitch-benchmark | CONFIRMED как заявления |
| benchmark provider / COI | pitch-benchmark написан автором SwiftF0 → конфликт интересов возможен | RECOMMENDED (осторожность) |
| license | MIT | CONFIRMED (README) |
| browser / WASM / Worker | клиентское демо на ONNX Runtime Web | CONFIRMED (README) |
| AudioWorklet | не подтверждено ни одним источником | NOT-VERIFIED |
| latency | 16 мс кадр, 176 мс lookahead (streaming) | CONFIRMED (README) |
| CPU | 179.6× реального времени на 1 ядре | CONFIRMED (бенчмарк) |
| octave-error capability | отдельной метрики нет | NOT-VERIFIED |
| multi-candidate | нет; одиночный F0 + confidence (+ `segment_notes`) | CONFIRMED |
| confidence / voiced | да, confidence ≥ 0.5 = voiced | CONFIRMED |
| NOT-VERIFIED | octave error rate, stability на вокале, браузерная производительность |

### 2. RMVPE (Dream-High/RMVPE)
| Поле | Значение | Статус |
|---|---|---|
| what it measures | вокальный F0 в полифонии: Mel 256 → DeepUnet → BiGRU → 360 sigmoid | CONFIRMED (arXiv 2306.15412, source) |
| benchmark / COI | тот же pitch-benchmark | RECOMMENDED |
| license | Apache-2.0 (страница репо) | CONFIRMED (страница) |
| browser/WASM | ONNX-экспорт не подтверждён | NOT-VERIFIED |
| AudioWorklet | нет подтверждения; BiGRU двунаправленный | NOT-VERIFIED |
| latency | не заявлена; двунаправленная модель | NOT-VERIFIED |
| CPU | 13.6× реального времени | CONFIRMED (бенчмарк) |
| octave | обучен на полифонии, но отдельной метрики нет | NOT-VERIFIED |
| multi-candidate | 360-бинная активация (sigmoid) | CONFIRMED (source) |
| confidence | sigmoid по классам; порог в репо не зафиксирован | NOT-VERIFIED |
| NOT-VERIFIED | веса/checkpoint в официальном репо, ONNX, vocal stability numbers |

### 3. FCPE (CNChTu/FCPE, torchfcpe)
| Поле | Значение | Статус |
|---|---|---|
| what it measures | F0 по mel-спектрограмме, Lynx-Net (depthwise separable) | CONFIRMED (README, arXiv 2509.15140) |
| benchmark / COI | тот же pitch-benchmark; MIR-1K RPA 96.79 % — заявление авторов | RECOMMENDED |
| license | MIT | CONFIRMED (страница репо) |
| browser/WASM | ONNX не подтверждён | NOT-VERIFIED |
| AudioWorklet | нет подтверждения | NOT-VERIFIED |
| latency | hop 160 @16 kHz | CONFIRMED (config) |
| CPU | 27.8× реального времени | CONFIRMED (бенчмарк) |
| octave | нет отдельной метрики | NOT-VERIFIED |
| multi-candidate | не документировано | NOT-VERIFIED |
| confidence | V/UV score, порог 0.006 | CONFIRMED (source) |
| NOT-VERIFIED | ONNX, браузер, vocal stability |

### 4. TorchCREPE / onnxcrepe
| Поле | Значение | Статус |
|---|---|---|
| what it measures | F0 + periodicity + 360-бинная активация (20 ¢) | CONFIRMED (Context7 docs) |
| benchmark / COI | pitch-benchmark: TorchCREPE 0.691, CREPE 0.689 | CONFIRMED (бенчмарк) |
| license | оригинал CREPE MIT; torchcrepe/onnxcrepe — не подтверждено | NOT-VERIFIED |
| browser/WASM | onnxcrepe = ONNX-экспорт; путь в браузер возможен | RECOMMENDED |
| AudioWorklet | не подтверждено | NOT-VERIFIED |
| latency | 0.4× реального времени (тяжёлый) | CONFIRMED (бенчмарк) |
| CPU | 0.4× | CONFIRMED |
| octave | Viterbi штрафует переходы >12 бинов (механизм, не метрика) | CONFIRMED (доки) |
| multi-candidate | да, 360 бинов | CONFIRMED |
| confidence | periodicity | CONFIRMED |
| NOT-VERIFIED | лицензии torchcrepe/onnxcrepe, браузерная скорость |

### 5. PESTO (SonyCSLParis/pesto)
| Поле | Значение | Статус |
|---|---|---|
| what it measures | F0 из CQT + self-supervised модель | CONFIRMED (README, бенчмарк) |
| benchmark / COI | pitch-benchmark: 0.680 | CONFIRMED |
| license | **LGPL-3.0** | CONFIRMED (README) |
| browser/WASM | ONNX/JIT экспорт документирован; браузер не подтверждён | NOT-VERIFIED |
| AudioWorklet | нет подтверждения | NOT-VERIFIED |
| latency | streaming с cache | CONFIRMED (README) |
| CPU | 20.0× | CONFIRMED (бенчмарк) |
| octave | нет отдельной метрики | NOT-VERIFIED |
| multi-candidate | активации по бинам (документированы) | CONFIRMED |
| confidence | да | CONFIRMED |
| NOT-VERIFIED | JS-путь, vocal stability |

## Объяснимые референсы (не победители)

| Кандидат | Почему держим | Статус |
|---|---|---|
| Praat | 15 кандидатов на кадр, octave cost/jump cost, path finder | REFERENCE |
| pYIN (librosa) | прямой предок beLive-ядра; `voiced_prob`; Beta(2,18) | REFERENCE |

## Дисциплина ингеста

- F1@50c **не** является октавной метрикой → октавная способность всех кандидатов `NOT-VERIFIED`.
- Бенчмарк авторский → числа считать предварительными.
- Ни один кандидат не становится «истиной»; максимум — независимый оракул.
