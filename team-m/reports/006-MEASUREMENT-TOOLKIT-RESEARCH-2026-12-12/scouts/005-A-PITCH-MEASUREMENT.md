# ОТЧЁТ 005-A · Pitch Measurement Scout

**Задача:** TASK-006-MEASUREMENT-TOOLKIT-RESEARCH · **Супервизор:** 006 · **Режим:** RESEARCH ONLY
**Дата:** 2026-12-12 · **Репозиторий:** `/home/nikit/projects/beLive`
**Ограничение:** ничего не менял, не устанавливал, не коммитил; bash не использовал.

---

## 1. Executive summary

1. **Вопрос не «чем заменить YIN», а «чем измерить, где YIN ошибается».** Текущий beLive-движок — YIN-CMND (порог 0.15) + окно v2 с октавной эвристикой RAND/R702 + Viterbi lag 3 в песке [S24]. Ни один внешний трекер не является «истиной»; истина строится как консенсус нескольких независимых оценок.
2. **Есть воспроизводимый публичный бенчмарк на 19 монофонических трекеров** (pitch-benchmark, MIT): SwiftF0 0.781 F1@50c, RMVPE 0.768, FCPE 0.728, TorchCREPE 0.691, CREPE 0.689, PESTO 0.680, Praat 0.651, pYIN 0.506 [S3]. Разница SwiftF0 и RMVPE статистически не разрешена.
3. **Нейросетевые трекеры выигрывают у классических в шумных условиях**, что согласуется с собственными замерами beLive (YIN обрыв на 7 дБ SNR) [S24]. Для диагностики это означает: YIN можно проверять более устойчивым трекером, но нельзя объявлять его «неправильным» без разметки.
4. **Браузерная реальность:** ONNX Runtime Web с WASM-бэкендом (по умолчанию), WebGPU/WebNN опционально, proxy-worker для тяжёлых моделей [S19]. SwiftF0 уже имеет клиентское демо на ONNX Runtime Web [S1]. Essentia.js документированно работает в AudioWorklet [S17]; нейросетевой инференс в AudioWorklet не подтверждён ни одним источником.
5. **Октавные ошибки ни один трекер не отдаёт отдельной метрикой** — NOT-VERIFIED у всех. Документированы только механизмы борьбы: проверка полулага, Viterbi-непрерывность, octave cost, 360-биновая салиентность. Диагностический инструмент должен классифицировать октавы сам (см. §9).
6. **TOP-5 (только реально заслуживающие доверия):** SwiftF0, RMVPE, FCPE, TorchCREPE/onnxcrepe, PESTO. Praat и pYIN оставлены как объяснимые референсы, а не как лидеры.

---

## 2. Найденные технологии (карта 12 обязательных тем)

| # | Тема | Что найдено (кратко) | Sources |
|---|---|---|---|
| 1 | Современные алгоритмы F0 | YIN/CMND, pYIN (Viterbi), MPM, автокорреляция Praat, Melodia, CREPE, RMVPE, FCPE, SwiftF0, PESTO, SPICE, Basic Pitch | [S3][S9][S12][S13][S14][S15][S16] |
| 2 | YIN / YIN-CMND и реализации | aubio (`yin`, `yinfft`, `yinfast`), librosa `yin`/`pyin`, Essentia `PitchYin`/`PitchYinProbabilistic`, beLive `yin-detect.ts`/`yin-processor.js` | [S14][S15][S16][S22][S24] |
| 3 | RMVPE | Dream-High/RMVPE, Apache-2.0, 16 kHz, 360 классов, 256 mel, окно 2048, DeepUnet + BiGRU | [S4][S5][S6] |
| 4 | FCPE | CNChTu/FCPE (torchfcpe), MIT, 16 kHz, hop 160, Lynx-Net (depthwise separable), arXiv 2509.15140 | [S7][S8] |
| 5 | CREPE и реализации | marl/crepe (TF/Keras, MIT), torchcrepe, onnxcrepe (ONNX, 360 бинов × 20 центов) | [S9][S10][S11] |
| 6 | SwiftF0 | lars76/swift-f0, MIT, 14 386 параметров (v0.2), ONNX, 16 мс кадр, 176 мс lookahead | [S1][S2] |
| 7 | Другие OSS | PESTO (LGPL-3.0, ONNX, streaming), Praat, aubio, Essentia, pitchy (MPM, 0BSD), aubiojs (WASM), Basic Pitch (полифония) | [S12][S13][S15][S16][S18][S20][S21] |
| 8 | Multi-pitch / multi-candidate | pYIN-кандидаты, 15 пиков Praat, 360-биновая активация CREPE/RMVPE, полифонический Basic Pitch | [S11][S13][S14][S18] |
| 9 | Harmonic confusion / октавы | Определение октавной ошибки, octave cost, Viterbi-штраф на двойной/половинный переход, полулаг-проверка | [S10][S13][S22][S24] |
| 10 | Confidence / voiced-unvoiced | `1 − CMND`, periodicity CREPE, confidence SwiftF0, sigmoid RMVPE, порог FCPE 0.006, voicing threshold Praat | [S12][S13][S14][S15][S16] |
| 11 | Temporal stability / tracking | Viterbi pYIN/torchcrepe, path finder Praat, fixed-lag Viterbi beLive, streaming PESTO/SwiftF0 | [S10][S12][S13][S14][S24] |
| 12 | Browser / WebAudio / WASM | ONNX Runtime Web (WASM/WebGPU/WebNN), Essentia.js в AudioWorklet, aubiojs WASM, pitchy JS, SwiftF0-демо | [S17][S19][S20][S21][S1][S23] |

### 2.1 TOP-5

| # | Кандидат | Версия | Почему в топ-5 | Доверие |
|---|---|---|---|---|
| 1 | **SwiftF0** | v0.2 (README) | Лучший F1@50c 0.781; 14 386 параметров; ONNX; браузерное демо | MIT, arXiv 2025, независимый(?) бенчмарк [S1][S2][S3] |
| 2 | **RMVPE** | main, Interspeech 2023 | F1 0.768, статистически неотличим от лидера; обучен именно на вокале в полифонии | Apache-2.0, arXiv 2306.15412 [S3][S4] |
| 3 | **FCPE** | torchfcpe | F1 0.728, 96.79 % RPA на MIR-1K, быстрый | MIT, arXiv 2025 [S7][S8] |
| 4 | **TorchCREPE / onnxcrepe** | Context7 docs | 360-биновая салиентность и periodicity; ONNX-путь в браузер | MIT у оригинала CREPE; лицензия torchcrepe/onnxcrepe NOT-VERIFIED [S9][S10][S11] |
| 5 | **PESTO** | pesto-pitch (v2) | F1 0.680; streaming с cache; документированный ONNX-экспорт | LGPL-3.0 [S12][S3] |

> pYIN (0.506) и Praat (0.651) в TOP-5 не входят по точности, но Praat ценен как объяснимый кандидатный трекер, а pYIN — как прямой предок beLive-ядра.

---

## 3. GitHub-репозитории

| Репозиторий | Лицензия (где проверено) | Звёзды / коммиты | Что внутри |
|---|---|---|---|
| `lars76/swift-f0` | MIT [S1] | 207 / 10 | Python-обёртка ONNX-модели, streaming, `segment_notes`, демо на ONNX Runtime Web |
| `Dream-High/RMVPE` | Apache-2.0 [страница репо] | 337 / 19 | PyTorch E2E-модель (Mel + DeepUnet + BiGRU), train/evaluate; веса в релизах не подтверждены |
| `CNChTu/FCPE` | MIT [страница репо] | 217 / 283 | `torchfcpe`, инференс, MIDI-экстрактор; README прямо предупреждает о медленных обновлениях |
| `marl/crepe` | MIT [S9] | 1.4k / 85 | TensorFlow/Keras CREPE, 360 бинов, viterbi-опция, activation matrix |
| `maxrmorrison/torchcrepe` | NOT-VERIFIED | — | PyTorch CREPE, `predict(...)`, `return_periodicity`, viterbi/weighted_argmax |
| `yqzhishen/onnxcrepe` | NOT-VERIFIED | — | ONNX-экспорт CREPE, 16 kHz, окно 1024, 360 бинов, periodicity |
| `SonyCSLParis/pesto` | LGPL-3.0 [S12] | 309 / 188 | CQT + self-supervised модель, streaming, ONNX/JIT-экспорт |
| `aubio/aubio` | NOT-VERIFIED | — | `yin`, `yinfft`, `yinfast`, `mcomb`, `fcomb`, `schmitt`, `specacf` |
| `mtg/essentia.js` | NOT-VERIFIED | — | WASM-порт Essentia: `PitchYin`, `PitchMelodia`, `PitchYinProbabilistic`, пример AudioWorklet |
| `ianprime0509/pitchy` | 0BSD [S20] | 141 / 189 | MPM на чистом JS, clarity 0..1 |
| `qiuxiang/aubiojs` | MIT [S21] | 173 / 75 | aubio через emscripten → WASM, pitch/tempo |
| `spotify/basic-pitch` | NOT-VERIFIED | — | Полифоническая AMT, 22.05 kHz, ONNX/TFLite/CoreML/TF рантаймы |

---

## 4. Документация Context7

| Library ID | Что запрошено | Что получено |
|---|---|---|
| `/aubio/aubio` | методы pitch и параметры | CLI `-m yinfft\|yin\|mcomb\|fcomb\|schmitt`, Python `aubio.pitch(buf_size=1024, hop=512)`, confidence = `1 − yin[peak]`, silence −50 dB по умолчанию [S15] |
| `/websites/librosa_doc` | `pyin` | Полная сигнатура pYIN: `beta_parameters=(2,18)`, Viterbi, `voiced_flag`, `voiced_prob`, 100 порогов [S14] |
| `/mtg/essentia` | pitch-алгоритмы | `PredominantPitchMelodia(frameSize=2048, hopSize=128)`, `PitchYinFFT`, confidence; 0 = unvoiced [S16] |
| `/maxrmorrison/torchcrepe` | predict/decode | `predict(...)` с `return_periodicity`, viterbi-матрица штрафует переходы >12 бинов («removes double/half-frequency errors»), threshold 0.21 для речи [S10] |
| `/websites/fon_hum_uva_nl_praat` | pitch AC | Окно `3/f0floor`, 15 кандидатов, voicing threshold 0.45, octave cost 0.01/октава, octave-jump cost 0.35, path finder [S13] |
| `/mtg/essentia.js` | WASM / AudioWorklet | `PitchYin(tolerance=0.15, frameSize=2048)`, `PitchMelodia`, `PitchYinProbabilistic`; пример `essentia-worklet-processor.js` в AudioWorklet [S17] |
| `/spotify/basic-pitch` | полифония | `output_to_notes_polyphonic`, melodia-trick, 22 050 Hz, ONNX-рантайм [S18] |
| `/yqzhishen/onnxcrepe` | ONNX-константы | 16 kHz, окно 1024, 360 бинов, 20 центов/бин, max 2006 Hz, periodicity [S11] |
| `/websites/onnxruntime_ai` | browser / WASM | `executionProviders: ['webgpu','wasm']`, `ort.env.wasm.proxy = true` для Web Worker, ограничения CSP [S19] |

Не найдено в Context7: **SwiftF0, RMVPE, FCPE** (resolve возвращал только Basic Pitch). Для них использованы официальные GitHub/arXiv.

---

## 5. Технические возможности

### 5.1 Алгоритмы
- **YIN/CMND.** Функция разности `d(τ)=Σ(x_j−x_{j+τ})²`, нормировка на кумулятивное среднее, выбор наименьшего лага среди минимумов ниже порога, параболическая интерполяция [S22]. beLive использует ту же схему с порогом 0.15 [S24].
- **pYIN.** Несколько порогов YIN → распределение кандидатов → Viterbi по полутоновым бинам с voiced/unvoiced состояниями; приор Beta(2,18) [S14].
- **MPM.** Нормализованная автокорреляция + clarity; реализация pitchy [S20].
- **Praat AC.** Автокорреляция с окном `3/f0floor`, до 15 кандидатов, затем path finder с octave cost и octave-jump cost [S13].
- **CREPE.** CNN по waveform → 360 бинов (20 центов) + voicing confidence; окно 1024 при 16 kHz [S9][S11].
- **RMVPE.** Mel 256 → DeepUnet → BiGRU → 360 sigmoid-классов; обучен вытаскивать вокальный F0 из полифонии [S4][S5][S6].
- **FCPE.** Lynx-Net с depthwise separable свёртками по mel-спектрограмме; V/UV-порог 0.006; hop 160 [S7][S8].
- **SwiftF0.** 14 386 параметров, CNN по спектрограмме, 16 мс кадр, confidence ≥ 0.5 = voiced [S1].
- **PESTO.** CQT + self-supervised transposition-equivariant модель; confidence и активации; streaming [S12].

### 5.2 Multi-pitch / multi-candidate
- pYIN явно строит распределение кандидатов по 100 порогам [S14].
- Praat отдаёт до 15 пиков автокорреляции на кадр [S13].
- CREPE/RMVPE отдают 360-биновый вектор — это готовый multi-candidate спектр [S11][S5].
- Basic Pitch — настоящая полифония: `note`, `onset`, `contour` posteriorgrams и melodia-декодирование остаточной энергии [S18].

### 5.3 Harmonic confusion и октавы
- Октавная ошибка определена как детекция обертона вместо фундаментала [S22].
- Механизмы подавления: octave cost и octave-jump cost (Praat) [S13]; Viterbi-переходы с нулевым штрафом для скачков >12 бинов (torchcrepe) [S10]; ограничение скорости перехода `max_transition_rate` (pYIN) [S14]; проверка полулага (beLive RAND: `halfDepth < depth − octMargin && halfDepth ≤ halfLagFloor`) [S24]; `subharmonicRatio` в `yin-detect.ts` [S24]; обучение на полифонии (RMVPE) [S4].

### 5.4 Confidence / voiced-unvoiced
| Система | Метрика | Порог по умолчанию |
|---|---|---|
| aubio | `1 − yin[peak]` | tolerance 0.15 (Essentia), silence −50 dB [S15] |
| pYIN | `voiced_prob` | — [S14] |
| CREPE/torchcrepe | periodicity | 0.21 для речи (документированный пример) [S10] |
| SwiftF0 | confidence | ≥ 0.5 voiced [S1] |
| FCPE | V/UV score | 0.006 [S7] |
| Praat | voicing threshold | 0.45 (raw AC) / 0.50 (filtered) [S13] |
| RMVPE | sigmoid по 360 классам | NOT-VERIFIED (порог в репо не зафикси��ован) [S5] |

### 5.5 Temporal stability
Viterbi у pYIN [S14], path finder у Praat [S13], Viterbi-декодер у torchcrepe [S10], fixed-lag Viterbi lag 3 у beLive [S24], streaming с cache у PESTO [S12], 176 мс lookahead у SwiftF0 [S1].

### 5.6 Browser / WebAudio / AudioWorklet / WASM
- **ONNX Runtime Web** поддерживает `wasm` (по умолчанию), `webgpu`, `webnn`, `webgl`; proxy-worker рекомендуется для тяжёлого инференса [S19].
- **Essentia.js** документированно запускается внутри AudioWorklet [S17].
- **AudioWorkletGlobalScope** обрабатывает блоки по 128 сэмплов [S23] — это бюджет реального времени, а не место для тяжёлой сети.
- **SwiftF0-демо** работает целиком в браузере на ONNX Runtime Web [S1].
- **aubiojs** (WASM) и **pitchy** (чистый JS) подтверждены README [S21][S20].

---

## 6. Бенчмарки и доказательства

**pitch-benchmark v2.1** (MIT-код, датасет CC BY-NC-SA, 10 корпусов × 8 условий, исключая чистый звук; F1@50 центов на сетке 16 мс) [S3]:

| Трекер | F1@50c [95% CI] | Скорость ×реальное время (1 ядро) |
|---|---|---|
| SwiftF0 | **0.781** [0.768, 0.795] | 179.6 ± 6.7 |
| RMVPE | 0.768 [0.752, 0.783] | 13.6 ± 0.8 |
| FCPE | 0.728 [0.712, 0.742] | 27.8 ± 3.2 |
| TorchCREPE | 0.691 [0.673, 0.706] | 0.4 ± 0.0 |
| CREPE | 0.689 [0.672, 0.704] | 0.4 ± 0.0 |
| PESTO | 0.680 [0.663, 0.697] | 20.0 ± 0.1 |
| SHS | 0.657 [0.640, 0.672] | 1080.3 ± 9.1 |
| Praat | 0.651 [0.634, 0.667] | 525.3 ± 17.9 |
| RAPT | 0.640 [0.621, 0.655] | **1276.6** ± 14.8 |
| HarmoF0 | 0.639 [0.622, 0.653] | 4.1 ± 0.1 |
| SWIPE | 0.610 [0.589, 0.624] | 50.3 ± 0.2 |
| SPICE | 0.602 [0.582, 0.619] | 86.2 ± 2.7 |
| Harvest | 0.600 [0.584, 0.614] | 18.4 ± 0.4 |
| YAAPT | 0.560 [0.539, 0.580] | 50.5 ± 0.4 |
| PENN | 0.560 [0.539, 0.579] | 4.7 ± 0.1 |
| DIO | 0.560 [0.541, 0.577] | 211.9 ± 11.5 |
| BasicPitch | 0.557 [0.539, 0.573] | 59.7 ± 0.7 |
| pYIN | 0.506 [0.482, 0.525] | 9.6 ± 0.6 |

Дополнительн��е заявленные числа:
- FCPE: **96.79 % RPA** на MIR-1K, RTF **0.0062** на RTX 4090 [S8].
- SwiftF0: **91.80 % HM при 10 дБ SNR**, +12 п.п. над CREPE, деградация 2.3 п.п. от чистого звука; 95 842 параметра в v0.1 [S2] (в v0.2 README — 14 386 [S1]).
- RMVPE: превосходство по RPA/RCA и устойчивость к шуму на всех SNR — заявлено в абстракте без чисел [S4].
- beLive (внутренние замеры): при SNR 10 дБ YIN 100 % кадров, сеть 93.1 %; при 5 дБ YIN 29.8 %, сеть 92.1 % [S24].

---

## 7. Ограничения

1. **Бенчмарк написан автором SwiftF0.** Код и датасет открыты, но конфликт интересов возможен; RMVPE-строка взята из того же прогона. Независимого второго бенчмарка с таким же охватом я не нашёл.
2. **Датасет CC BY-NC-SA** — только исследовательское использование [S3].
3. **F1@50c — не октавная метрика.** Она штрафует октаву как промах, но не классифицирует её. Отдельных octave-error rates нет ни у одного трекера → NOT-VERIFIED.
4. **Состав корпусов я не проверял**; насколько они вокальные — NOT-VERIFIED. «Stability на вокале» поэтому у всех кандидатов NOT-VERIFIED, кроме косвенных данных (RMVPE обучен на вокальной полифонии [S4]).
5. **Скорость замерена на одном CPU-ядре настольной машины**, не в браузере [S3].
6. **CREPE не обучался на тишине** и может давать высокую уверенность в паузах; документация рекомендует `threshold.Silence(-60)` [S10].
7. **Модели работают на 16 kHz** (SwiftF0, RMVPE, FCPE, CREPE) → beLive на 44.1/48 kHz нужен ресемплинг.
8. **Лицензии части репозиториев не проверены** (torchcrepe, onnxcrepe, aubio, Essentia, Basic Pitch) → NOT-VERIFIED, указано в таблицах.
9. **Вес RMVPE:** официальный репозиторий не показывает релизов с весами; их распространение в экосистеме RVC я не проверял.

---

## 8. Совместимость с beLive

**Текущий тракт (факты из репозитория):**
- `src/audio/pitch/yin-detect.ts`: `_threshold = 0.15`, `_gate = 0.01`, `_tauMin = 11`, диапазон 75–1200 Гц, медианный фильтр 5, `subharmonicRatio` [S24].
- `src/audio/pitch/yin-processor.js` + `pcm-capture.processor.js`: кадр 2048, hop 512 [S24].
- `src/sandbox702/pitch/config.ts`: `thetaWin 0.8`, `tolerance 0.10`, `halfLagFloor 0.30`, `octMargin 0.02`, `frameSize 2048`, `hop 512`, `fmin 65.4`, `fmax 1046.5`, `binCents 10`, `lag 3` [S24].
- `window-v2.ts`: источник `ref / blind / none`, проверка полулага RAND [S24].
- Октавная политика песочницы: R0 даёт 99 % ложных октав на чётных гармониках, R702 ловит истинную октаву вверх только в 6–35 %, RAND — 94–98 % [S24].

**Совместимость измерителя:**
| Аспект | Совместимо | Требует работы |
|---|---|---|
| Частота | Концептуально все трекеры монофонические | Ресемплинг 48k → 16k; задержка и фильтр ресемплинга должны быть учтены в метках времени |
| Кадровая сетка | CREPE/SwiftF0 10–16 мс близки к beLive hop 512 @48k ≈ 10.7 мс | Все треки нужно привести к одной сетке, как в pitch-benchmark [S3] |
| Метрики | PitchLine уже считает `centsError`, `startDeltaMs`, `endDeltaMs` [S24] | Классификатор октав/гармоник поверх |
| Контракты | Диагностика живёт вне engine-v3 и не трогает R2/FROZEN | Любая попытка встроить модель в продукт требует GO + Gate R [S24] |
| Браузер | ONNX Runtime Web + Worker покрывает ONNX-модели [S19] | RMVPE/FCPE не имеют подтверждённого ONNX-экспорта |
| AudioWorklet | Essentia.js доказан в Worklet [S17] | Нейросеть в аудиопотоке не подтверждена; бюджет 128 сэмплов [S23] |

---

## 9. Предлагаемая схема применения

**Только диагностика, без замены движка.** Схема живёт как отдельный исследовательский инструмент (Node/Web Worker), результат сравнивается с текущим YIN/V2, решение о движке принимается отдельно по данным.

```
dry PCM + эталон (ref) ──┬─► beLive YIN / PitchEngineV2 (текущий тракт)  ─┐
                        ├─► SwiftF0 (ONNX, 16k)                          ├─► выравнивание по кадрам
                        ├─► RMVPE (PyTorch/ONNX, 16k)                     │   (16 мс сетка, cents)
                        ├─► FCPE (torchfcpe, 16k)                         │
                        └─► Praat / pYIN (объяснимый референс)            ┘
                                                                          ▼
                                консенсус (median F0 по трекерам с confidence выше порога)
                                                                          ▼
   классификатор расхождений: octave-up / octave-down / harmonic k× / voiced-unvoiced / jitter
```

1. **Октавный детектор.** Для каждого кадра: `r = f_t / median_consensus`; флаг при `|log2(r)| ≈ 1` (или 2) и падении confidence. Дополнительные признаки уже доступны в beLive: глубины CMND полного и половинного лага, `subharmonicRatio` [S24].
2. **Мультикандидатное отображение.** Top-k локальных минимумов CMND (beLive `selectDips`) + top-k бинов активации CREPE/RMVPE → видно, путал ли трекер F0 с k-й гармоникой [S11][S5].
3. **Неопределённость.** Confidence каждого трекера + дисперсия F0 между трекерами в центах (median absolute deviation). Низкая дисперсия при низком confidence = шум; высокая дисперсия = гармоническая путаница.
4. **Временная стабильность.** Джиттер кадр-к-кадру (центы/мс), доля кадров с скачком >100 центов, длительность «залипания» на ноте; сравнение с Viterbi lag 3 [S24].
5. **Золотой набор.** 20–30 живых вокальных записей (уже числятся блокером калибровки [S24]) + синтетика: чистый тон, вибрато, гармонический стек с наклоном, шум на разных SNR, глиссандо через октаву.

---

## 10. Риски и цена интеграции

| Риск | Почему | Смягчение |
|---|---|---|
| Принять один трекер за истину | Все трекеры ошибаются, бенчмарк от автора SwiftF0 | Консенсус ≥3 трекеров + ручная разметка |
| Октавная ошибка в самом измерителе | Октавы есть у всех | Классифицировать, а не «исправлять»; смотреть пары (f, f/2) |
| Лицензии | PESTO LGPL-3.0 [S12]; у части репо NOT-VERIFIED | Использовать только в исследовательском инструменте; перед продуктом — юридическая проверка |
| 16 kHz | Все neural-модели обучены на 16 kHz [S1][S5][S11] | Явный ресемплер и учёт его задержки |
| Задержка | SwiftF0 streaming 176 мс [S1]; RMVPE/GiBRU двунаправленный [S6] | Для диагностики задержка не важна; для продукта — отдельное решение |
| Браузер | WASM-инференс в Worker, не в AudioWorklet [S19][S23] | Держать измеритель в Worker/offline |
| CPU | Тяжёлые модели: RMVPE 13.6×, FCPE 27.8×, SwiftF0 179.6× на ядро [S3] | Начинать со SwiftF0/CREPE-tiny |
| Весы моделей | У RMVPE не подтверждены [S4] | Проверить официальные источники до интеграции |
| Соблазн заменить движок | Граница задачи | Никаких замен без сравнительных доказательств |

**Оценка стоимости (качественная, не замер):**
- **S:** SwiftF0/CREPE-tiny через ONNX Runtime Web/Node + парсер CSV → быстрый диагностический прогон.
- **M:** согласование кадровых сеток, ресемплинг, консенсус, классификатор октав, отчёт по записям.
- **L:** RMVPE/FCPE с экспортом в ONNX, золотой набор из 20–30 записей с ручной разметкой, калибровка порогов confidence.

---

## 11. Ссылки на источники

- **[S1]** SwiftF0 README — https://github.com/lars76/swift-f0
- **[S2]** Nieradzik, *SwiftF0: Fast and Accurate Monophonic Pitch Detection*, arXiv:2508.18440 — https://arxiv.org/abs/2508.18440
- **[S3]** Pitch Detection Benchmark — https://github.com/lars76/pitch-benchmark
- **[S4]** Wei et al., *RMVPE: A Robust Model for Vocal Pitch Estimation in Polyphonic Music*, arXiv:2306.15412 (Interspeech 2023) — https://arxiv.org/abs/2306.15412
- **[S5]** RMVPE `src/constants.py` — https://raw.githubusercontent.com/Dream-High/RMVPE/main/src/constants.py
- **[S6]** RMVPE `src/model.py` — https://raw.githubusercontent.com/Dream-High/RMVPE/main/src/model.py
- **[S7]** FCPE README — https://github.com/CNChTu/FCPE
- **[S8]** Luo et al., *FCPE: A Fast Context-based Pitch Estimation Model*, arXiv:2509.15140 — https://arxiv.org/abs/2509.15140
- **[S9]** CREPE — https://github.com/marl/crepe
- **[S10]** Context7 `/maxrmorrison/torchcrepe`
- **[S11]** Context7 `/yqzhishen/onnxcrepe`
- **[S12]** PESTO — https://github.com/SonyCSLParis/pesto
- **[S13]** Context7 `/websites/fon_hum_uva_nl_praat` (pitch AC manual)
- **[S14]** Context7 `/websites/librosa_doc` (`librosa.pyin`)
- **[S15]** Context7 `/aubio/aubio`
- **[S16]** Context7 `/mtg/essentia`
- **[S17]** Context7 `/mtg/essentia.js`
- **[S18]** Context7 `/spotify/basic-pitch`
- **[S19]** Context7 `/websites/onnxruntime_ai` (ONNX Runtime Web)
- **[S20]** pitchy — https://github.com/ianprime0509/pitchy
- **[S21]** aubiojs — https://github.com/qiuxiang/aubiojs
- **[S22]** Wikipedia, *Pitch detection algorithm* (YIN-формула, octave error) — https://en.wikipedia.org/wiki/Pitch_detection_algorithm
- **[S23]** MDN, *AudioWorkletGlobalScope* (render quantum 128) — https://developer.mozilla.org/en-US/docs/Web/API/AudioWorkletGlobalScope
- **[S24]** beLive-репозиторий: `.dsh/skills/belive-pitch/SKILL.md`, `src/audio/pitch/yin-detect.ts`, `src/audio/pitch/octave-shift.ts`, `src/sandbox702/pitch/config.ts`, `src/sandbox702/pitch/window-v2.ts`, `src/sandbox702/pitch/pitch-core-v2.ts`
- **[S25]** de Cheveigné & Kawahara, *YIN, a fundamental frequency estimator for speech and music*, JASA 111(4), 2002, DOI:10.1121/1.1458024 (PDF не удалось получить из этой среды: 404/transport; цитируется по [S22])
- **[S26]** Mauch & Dixon, *pYIN*, ICASSP 2014 (описание алгоритма доступно в [S14]; PDF не получен)

**Не найдено / не проверено:** веб-поиск в этой сессии не работал (инструмент websearch возвращал ошибку), поэтому поиск шёл через Context7, официальные GitHub-страницы, arXiv и MDN. Не удалось получить PDF YIN и pYIN; страница `swift-f0.github.io/how/` отдаёт только заголовок (JS-рендер). Гоп RMVPE в официальном репозитории не зафиксирован в constants.

---

## 12. SHA-256 отчёта

Посчитать не могу: в режиме RESEARCH ONLY нет bash и доступа к записи файлов. Возвращаю отчёт текстом; SHA-256 должен быть посчитан 006 при упаковке.

---

## Источники

Ключевые ID/URL: `/maxrmorrison/torchcrepe`, `/yqzhishen/onnxcrepe`, `/aubio/aubio`, `/websites/librosa_doc`, `/mtg/essentia`, `/mtg/essentia.js`, `/spotify/basic-pitch`, `/websites/fon_hum_uva_nl_praat`, `/websites/onnxruntime_ai`; https://github.com/lars76/swift-f0; https://github.com/lars76/pitch-benchmark; https://github.com/Dream-High/RMVPE; https://github.com/CNChTu/FCPE; https://github.com/marl/crepe; https://github.com/SonyCSLParis/pesto; https://github.com/ianprime0509/pitchy; https://github.com/qiuxiang/aubiojs; https://arxiv.org/abs/2306.15412; https://arxiv.org/abs/2509.15140; https://arxiv.org/abs/2508.18440; https://en.wikipedia.org/wiki/Pitch_detection_algorithm; https://developer.mozilla.org/en-US/docs/Web/API/AudioWorkletGlobalScope; beLive-репозиторий `/home/nikit/projects/beLive`.
