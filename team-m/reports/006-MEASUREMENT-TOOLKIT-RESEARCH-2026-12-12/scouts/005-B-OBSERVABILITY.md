# 005-B · Diagnostic Observability Scout

**Задача:** TASK-006-MEASUREMENT-TOOLKIT-RESEARCH
**Режим:** RESEARCH ONLY — ничего не менялось, не устанавливалось, не коммитилось; bash не использовался, репозиторий только читался.
**Супервизор:** 006
**Репозиторий:** `/home/nikit/projects/beLive`
**Дата:** 2026-12-12

---

## 1. Executive summary

**Суть:** в beLive уже есть почти все примитивы измерения питча, но они разрознены. Самый безопасный Measurement Toolkit — это **read-only слой над существующими публичными поверхностями** (`PitchEngine.subscribe`, `PitchRingBuffer.getRange/getLatest`, `PitchTruthFrame`, `clock-domain.ts`, `pitchline/contract.ts`), а не новый зонд в audio thread. Нулевое влияние на тайминг достигается тем, что в hot path не добавляется ни аллокаций, ни строк, ни `console.*` (это уже зафиксировано в ADR-0007), а все временные метки берутся из `currentFrame`/`currentTime` ворклета, а не из момента приёма сообщения.

**Главные факты:**

- AudioWorklet даёт `currentFrame`, `currentTime`, `sampleRate`, `renderQuantumSize`, `port`; квант по умолчанию — 128 сэмплов, бюджет стабильного аудиопотока — ~3 мс на 44.1 кГц [W3C-WA; CHROME-AW].
- `MessagePort` годится для событий, но не для высокочастотной передачи: аллокации памяти и задержка сообщений; для сырого PCM нужен SharedArrayBuffer + Atomics + Worker ring buffer [CHROME-AW; GH-RINGBUF].
- beLive уже считает content-center как `blockStartFrame + F/2 − lag·H`, разделяет machine/performer latency и присваивает clock rank [REPO clock-domain.ts].
- Версионированные контракты с SHA-256 уже существуют: в `buildContour-v1.md` три прогона на одном входе дали один и тот же SHA-256 [REPO].
- Лучшие внешние кандидаты по совокупности «лицензия + поддержка + проверяемость»: **ringbuf.js** (MPL-2.0), **uPlot** (MIT), **mir_eval** (MIT), **node-web-audio-api** (BSD-3-Clause), **Ajv + JSON Schema 2020-12** (MIT) плюс уже встроенный в beLive **zod 4**.
- Лицензионные мины: **Essentia.js** — AGPL-3.0; **aubio** — GPL-3.0+; **pitchfinder** в npm помечен «GNU v3»; **aubiojs** объявляет MIT, но несёт внутри aubio. Без юридического решения их в продукт не тянуть.
- Ни одного независимого бенчмарка Accuracy/Octave errors для JS-детекторов в этом проходе не нашлось → везде `NOT-VERIFIED`. Бенчмарки выдумывать нельзя.

**Рекомендация:** строить Toolkit как 4 уровня доказательств (L0 счётчики → L1 кадры → L2 сырой PCM через SAB ring → L3 запись/реплей), где L1 не трогает audio thread вообще, а L2 живёт только в диагностическом harness песочницы и не входит в `engine-v3`.

---

## 2. Найденные технологии

### 2.1. Телеметрия и транспорт

| Технология | Что даёт | Лицензия | Вердикт |
|---|---|---|---|
| `AudioWorkletGlobalScope.currentFrame/currentTime` | Точный сэмпловый и секундный клок в момент `process()` | часть Web Audio API | Обязательная база для штампов |
| `AudioWorkletProcessor.port` (MessagePort) | События worklet ↔ main | часть Web Audio API | Годится для L0/L1, не для PCM-потока |
| SharedArrayBuffer + Atomics + Worker | Lock-free обмен без `postMessage` | платформа | Нужен для L2; требует COOP/COEP |
| **ringbuf.js** | Wait-free SPSC ring buffer + `audioqueue` без `postMessage` | MPL-2.0 [GH-RINGBUF] | **TOP-5** |
| Chrome ring-buffer design pattern | Аккумуляция 128 → N сэмплов, overflow = перезапись старого, underflow = тишина | статья Chrome for Developers [CHROME-AW] | Архитектурный эталон |

### 2.2. Захват, запись, реплей

| Технология | Что даёт | Лицензия | Вердикт |
|---|---|---|---|
| beLive `pcm-capture.processor.js` | 2048-сэмпловые блоки со `blockStartFrame`, `blockIndex`, `sr` | beLive MIT | Уже готовый read-only захват |
| **recorder-audio-worklet** | Загрузчик `RecorderAudioWorkletProcessor` и соответствующего node | MIT [GH-REC] | Годится для работы ворклетом; точные кодеки из README не подтверждены |
| **wavefile** | Чтение/запись WAV, `fromScratch`, де-интерливинг сэмплов | MIT [NPM-WAV] | Простой WAV-писатель |
| OfflineAudioContext / standardized-audio-context | Детерминированный offline-рендер | MIT [GH-SAC] | База для реплея |
| **node-web-audio-api** | Web Audio API в Node на Rust/napi-rs, WPT-харнесс | BSD-3-Clause [GH-NWAA] | **TOP-5** |
| web-audio-engine | Pure-JS Web Audio, `RenderingAudioContext.processTo` | MIT, **архивирован 09.06.2019** [GH-WAE] | Только как исторический образец |

### 2.3. Анализ высоты и оракулы

| Технология | Что даёт | Лицензия | Вердикт |
|---|---|---|---|
| beLive YIN worklet + PitchEngineV2 | YIN-CMND + HMM + fixed-lag Viterbi | beLive MIT | Текущий измеряемый объект |
| **aubio** | Методы `yinfft/yin/yinfast/fcomb/mcomb/schmitt/specacf`, `aubionotes` | **GPL-3.0+** [GH-AUBIO] | Оракул только вне продукта |
| aubiojs | aubio в WASM (emscripten) | В репозитории MIT, в npm поле лицензии отсутствует [GH-AUBIOJS; NPM-AUBIOJS] | Лицензионный риск |
| Essentia.js | `PitchYin`, `PitchYinFFT`, `PitchMelodia` в WASM | **AGPL-3.0** [GH-ESS] | Только offline-исследование |
| pitchfinder | YIN, AMDF, Dynamic Wavelet, Macleod | npm: **«GNU v3»** [NPM-PF] | Только вне продукта |
| **CREPE** | Нейросетевой F0 + 360-бинная activation matrix (20 ¢) | MIT [GH-CREPE] | Offline-оракул (Python/TF) |
| librosa `pyin` | pYIN: `f0`, `voiced_flag`, `voiced_prob` | — [C7-LIBROSA] | Offline-эталон |
| Meyda | Web Audio feature extraction, `createMeydaAnalyzer` | MIT [NPM-MEYDA] | Спектральные фичи, не F0 |

### 2.4. Оценка

| Технология | Что даёт | Лицензия | Вердикт |
|---|---|---|---|
| **mir_eval** | `melody.evaluate`: Voicing Recall/False Alarm, Raw Pitch Accuracy, Raw Chroma Accuracy, Overall Accuracy | MIT [GH-MIR] | **TOP-5**: октаво-чувствительные и октаво-независимые метрики рядом |
| beLive `truth-metrics.ts` | hit25, chance, Wilson CI, octave mismatch share по source | beLive MIT | Уже канон |

### 2.5. Схемы и провенанс

| Технология | Что даёт | Лицензия | Вердикт |
|---|---|---|---|
| **Ajv + JSON Schema 2020-12** | Валидация версионированных снапшотов; один экземпляр Ajv не смешивает версии схем | MIT [C7-AJV; NPM-AJV] | **TOP-5** |
| zod 4 | Discriminated unions по литералу версии | MIT [NPM-ZOD]; уже зависимость beLive [REPO package.json] | Удобен in-app |
| Web Crypto `crypto.subtle.digest('SHA-256')` | SHA-256 байтов | платформа | Уже используется в beLive |
| hash-wasm | `sha256(data)` → hex для string/TypedArray | MIT [C7-HASH; NPM-HASH] | Альтернатива, если нужен WASM-хэш |

### 2.6. Визуализация

| Технология | Что даёт | Лицензия | Вердикт |
|---|---|---|---|
| **uPlot** | Canvas 2D time series; min/max-децимация по пиксельным колонкам | MIT [C7-UPLOT; NPM-UPLOT] | **TOP-5** |
| wavesurfer.js Spectrogram | Спектрограмма с `fftSamples`, mel/log шкалой | NOT-VERIFIED | Для гармонической структуры |
| Sonic Visualiser / Tony / Sonic Annotator | Визуализация, аннотация, пакетный анализ | NOT-VERIFIED | Offline-инструмент эксперта |
| Praat | Pitch analysis, спектрограммы, аннотация, скрипты | NOT-VERIFIED | Offline-эталон |
| beLive PitchLine canvas + `pitchviz.store` | Живая линия и контракт публикации v1 | beLive MIT | Встроенный слой |

### 2.7. TOP-5 (только реально заслуживающие доверия)

1. **ringbuf.js** — единственный найденный специализированный wait-free SPSC SAB ring для AudioWorklet ↔ worker; MPL-2.0; требует COOP/COEP.
2. **uPlot** — MIT, canvas, децимация до ширины экрана; тянет миллионы точек для F0/conf/error.
3. **mir_eval** — MIT, стандартные мелодические метрики, включая октаво-независимую `raw_chroma_accuracy`.
4. **node-web-audio-api** — BSD-3-Clause, Web Audio в Node с WPT-харнессом; детерминированные фикстуры и реплей.
5. **Ajv + JSON Schema 2020-12** — MIT, машинно-читаемые версионированные снапшоты; плюс zod 4 уже в проекте.

> Ни один pitch-детектор в TOP-5 не попал: у JS-кандидатов либо GPL/AGPL, либо нет подтверждённых бенчмарков точности. Это не «плохие библиотеки» — это «нельзя рекомендовать без проверки и юридического решения».

---

## 3. GitHub-репозитории

| Репозиторий | Роль | Звёзды | Лицензия | Состояние / доказательство |
|---|---|---|---|---|
| [padenot/ringbuf.js](https://github.com/padenot/ringbuf.js) | SAB ring buffer для audio | 243 | MPL-2.0 | 112 коммитов, TS-порт 0.4.0, bench-папка [GH-RINGBUF] |
| [MTG/essentia.js](https://github.com/MTG/essentia.js) | WASM-анализ | 878 | AGPL-3.0 | 544 коммита; README: rapid development, обратная совместимость не гарантируется [GH-ESS] |
| [aubio/aubio](https://github.com/aubio/aubio) | C-анализ питча/онсетов | 3.8k | GPL-3.0+ | Зрелый; методы pitch и `aubionotes` [GH-AUBIO] |
| [qiuxiang/aubiojs](https://github.com/qiuxiang/aubiojs) | aubio в WASM | 173 | Репозиторий: MIT; npm: поля нет | npm 0.2.1, emscripten [GH-AUBIOJS; NPM-AUBIOJS] |
| [marl/crepe](https://github.com/marl/crepe) | Нейросетевой F0 | 1.4k | MIT | Python/TensorFlow/Keras, модель 2018 [GH-CREPE] |
| [mir-evaluation/mir_eval](https://github.com/mir-evaluation/mir_eval) | MIR-метрики | 719 | MIT | 933 коммита [GH-MIR] |
| [ircam-ismm/node-web-audio-api](https://github.com/ircam-ismm/node-web-audio-api) | Web Audio в Node | 271 | BSD-3-Clause | Rust + napi-rs, WPT-инструкции, `sinkId:{type:'none'}` для CI [GH-NWAA] |
| [mohayonao/web-audio-engine](https://github.com/mohayonao/web-audio-engine) | Pure-JS Web Audio | 248 | MIT | **Архивирован 09.06.2019** [GH-WAE] |
| [chrisguttandin/standardized-audio-context](https://github.com/chrisguttandin/standardized-audio-context) | Кроссбраузерный ponyfill | 782 | MIT | `OfflineAudioContext`, не работает в Node [GH-SAC] |
| [chrisguttandin/recorder-audio-worklet](https://github.com/chrisguttandin/recorder-audio-worklet) | Загрузчик recorder-worklet | 29 | MIT | 4366 коммитов [GH-REC] |
| [meyda/meyda](https://github.com/meyda/meyda) | Feature extraction | не проверялось | MIT (npm) | npm 5.6.3 [NPM-MEYDA] |
| [peterkhayes/pitchfinder](https://github.com/peterkhayes/pitchfinder) | Pitch detection | не проверялось | npm: «GNU v3» | npm 2.3.4 [NPM-PF] |
| [leeoniya/uPlot](https://github.com/leeoniya/uPlot) | Графики | не проверялось | MIT (npm) | npm 1.6.32 [NPM-UPLOT] |
| [rochars/wavefile](https://github.com/rochars/wavefile) | WAV I/O | не проверялось | MIT (npm) | npm 11.0.0, публикация 2020 [NPM-WAV] |
| [Daninet/hash-wasm](https://github.com/Daninet/hash-wasm) | Хэши в WASM | не проверялось | MIT (npm) | npm 4.13.0 [NPM-HASH] |

---

## 4. Документация Context7

Все ответы ниже получены через `resolve-library-id → query-docs`; ID указаны точно.

| Context7 ID | Что вытянуто |
|---|---|
| `/websites/webaudio_github_io_web-audio-api` | `AudioWorkletGlobalScope` (`currentFrame`, `currentTime`, `sampleRate`, `renderQuantumSize`, `port`), render quantum 128 и `renderSizeHint`, `getOutputTimestamp`, `outputLatency`, `baseLatency`, порядок обработки control message queue |
| `/mtg/essentia.js` | `PitchYin` (возвращает pitch + pitchConfidence), `PitchYinFFT` (нужен спектр), `PitchMelodia` (октавная фильтрация `filterIterations`, `minDuration`, `pitchContinuity`, `timeContinuity`) |
| `/meyda/meyda` | `createMeydaAnalyzer` (`audioContext`, `source`, `bufferSize` степень двойки, `hopSize`, `featureExtractors`, callback) |
| `/peterkhayes/pitchfinder` | Macleod: `{freq, probability}`, `freq=-1` при отсутствии питча; конфиги YIN/AMDF/Dynamic Wavelet |
| `/aubio/aubio` | `aubio.pitch(method, buf_size=1024, hop_size=512, samplerate=44100)`, список методов, CLI `aubiopitch`, исходник `pitchmcomb.c` |
| `/librosa/librosa` | Сигнатура `pyin` и возврат `(f0, voiced_flag, voiced_prob)`; `display.wavef0` |
| `/mir-evaluation/mir_eval` | `melody.evaluate` → 5 метрик; `raw_pitch_accuracy` vs `raw_chroma_accuracy` (игнорирует октавные ошибки); `voicing_recall` / `voicing_false_alarm` |
| `/leeoniya/uplot` | Пиксельная min/max-децимация при `points >= 4×width`; несколько шкал и осей |
| `/ajv-validator/ajv` | JSON Schema draft-2020-12; нельзя смешивать версии схем в одном экземпляре; `addSchema` по `$id` |
| `/rochars/wavefile` | Чтение/запись WAV, `getSamples()` де-интерливинг по умолчанию, `fromScratch` |
| `/daninet/hash-wasm` | `sha256(data)` для string/Buffer/TypedArray → hex |
| `/colinhacks/zod` | `z.discriminatedUnion('status', [...])`, вложенные discriminated unions |
| `/chrisguttandin/standardized-audio-context` | `OfflineAudioContext({length, sampleRate})`, `startRendering()` |
| `/katspaugh/wavesurfer.js` | Spectrogram plugin (`fftSamples`, `scale`, `rendering: 'windowed'`, `setOptions`), Timeline plugin |

**Context7 не нашёл:** `ringbuf.js` (вернул Rust `ringbuf`), `recorder-audio-worklet`, `web-audio-engine`, `node-web-audio-api`, `CREPE`. Для них использов��ны официальные GitHub-репозитории.

---

## 5. Технические возможности (12 обязательных тем)

### 5.1. Machine-readable audio measurement snapshots

- В beLive уже есть типизированные кадры с единицами в именах полей: PitchLine `Frame { tContent (сэмплы), f0Cents | null, source: 'ref'|'blind'|'none', unconfirmed, conf 0..1, depth, rms, octUp, kStar, vetoReason, creak, residue, voiced?, acoustic? }` [REPO contract.ts:1-29].
- `WorkletMessage`/`PitchSample` несут `frequency`, `confidence`, `rms`, `midi`, `timestamp`, `tAudible`, `gatedFrames` [REPO types.ts:1-41].
- Контракт публикации версионирован: `PITCHVIZ_CONTRACT = 'v1'`, маски M1/M2 с текстовыми определениями [REPO pitchviz.ts:18-73].
- Внешние кирпичи: JSON Schema 2020-12 + Ajv [C7-AJV], zod discriminated unions [C7-ZOD], причём zod 4 уже в `package.json` [REPO package.json:11].
- **Вывод:** снапшот = канонический JSON (или JSONL на кадр) с `schemaVersion` первым полем, единицами в именах и `null` вместо NaN/Infinity. Валидируется версионной схемой.

### 5.2. Real-time telemetry для AudioWorklet

- W3C: `AudioWorkletGlobalScope` даёт `currentFrame`, `currentTime`, `sampleRate`, `renderQuantumSize`, `port`; render quantum по умолчанию 128 и может задаваться `renderSizeHint` [W3C-WA].
- Control message queue обрабатывается **между** render quantum'ами; `postMessage` из ворклета не синхронизирован с сэмплами [W3C-WA: rendering algorithm].
- Chrome for Developers: бюджет стабильного потока ~3 мс на 44.1 кГц; `MessagePort` «suboptimal for real-time audio processing because of repetitive memory allocation and messaging latency»; быстрый путь — SAB + Atomics + Worker [CHROME-AW].
- beLive: в hot path (`AudioWorklet`) логирование запрещено по умолчанию, диагностика — счётчики и флаги [ADR-0007 §5].
- **Вывод:** L0 — числовые счётчики в ворклете без строк и аллокаций; L1 — уже существующие сообщения; L2 — SAB ring, где продюсер делает `Atomics.store` + `Atomics.notify`, а `Atomics.wait` крутится только в worker, никогда в audio thread.

### 5.3. Ring buffers и frame-level evidence

- ringbuf.js: wait-free SPSC ring на SharedArrayBuffer; `audioqueue` — обёртка для аудиоданных **без `postMessage`**; требует заголовков `Cross-Origin-Opener-Policy: same-origin` и `Cross-Origin-Embedder-Policy: require-corp`; MPL-2.0 [GH-RINGBUF].
- Chrome pattern: input ring аккумулирует 128 → 512; overflow перезаписывает самый старый блок, underflow даёт тишину и глитч [CHROME-AW].
- beLive `PitchRingBuffer`: фиксированная ёмкость 300, O(1) `push`, `getRange(fromTime,toTime)`, `getLatest(n)`, `clear`; живёт на main thread, не в audio thread [REPO ring-buffer.ts:7-53].
- `pcm-capture.processor.js` аккумулирует 2048 сэмплов и отправляет `{pcm, blockStartFrame, currentFrameAtPost, blockIndex, sr}`; `blockStartFrame = currentFrame + i` [REPO pcm-capture.processor.js:18-43].
- **Вывод:** evidence-запись = фиксированный размер + сэмпловый штамп + индекс. В `process()` — только запись в предвыделенный буфер; сериализация, JSON и хэширование — потом, вне audio thread.

### 5.4. Pitch event tracking

- beLive `NoteTracker`: состояние `SILENCE→ONSET→SUSTAIN→RELEASE→SILENCE`; `ONSET_CONFIDENCE=0.6`, `OFFSET=0.4`, `MIN_NOTE_DURATION_MS=80`, `CONFIRM_FRAMES=3`, `SILENCE_GAP_FRAMES=3`, `RELEASE_DURATION_MS=400`, `MAX_ACTIVE_NOTES=5` [REPO note-tracker.ts:21-31].
- aubio `aubionotes` выдаёт MIDI-подобные ноты с onset, pitch и duration [C7-AUBIO].
- Essentia `PitchMelodia` строит контуры с `minDuration=100 мс`, `pitchContinuity=27.5625 ¢/мс`, `timeContinuity=100 мс` [C7-ESS].
- CREPE отдаёт активационную матрицу `n_frames × 360` (20 ¢ на бин) и опциональное Viterbi-сглаживание [GH-CREPE].
- **Вывод:** события (ноты) можно выводить **постфактум** из потока кадров, не трогая движок: `frames → segments → notes` по тем же правилам, что уже есть в `buildContour` и `NoteTracker`.

### 5.5. Сравнение reference vs detected contour

- beLive `PitchTruthFrame`: `refBaseMidi`, `refMidi`, `refHz`, `errCentsVsRef`, `errCentsVsBase`, `source: 'ref'|'blind'|'unconfirmed'|'none'`, `octaveMismatch`, `adaptiveApplied`, `scoreMode`, `hit25/hit50`, `rms`, `voiced`, `gated` [REPO truth-frame.ts:30-60].
- `ReferenceService` кэширует контур по ключу ровно `{stemSha, analyzerSha, decoderId}`; время — AudibleClock, не `ctx.currentTime`; интерполяция в log-frequency (MIDI), не в Гц; `REF_MAX_GAP_SEC=0.12`, окно `REF_WIN_CENTS=300`, семейство октав `{-1,0,1}` [REPO reference-service.ts:27-51, 99-120].
- mir_eval `melody.evaluate(ref_time, ref_freq, est_time, est_freq)` возвращает Voicing Recall, Voicing False Alarm, Raw Pitch Accuracy, Raw Chroma Accuracy, Overall Accuracy [C7-MIR].
- **Вывод:** экспортировать два представления одного и того же материала: beLive-кадры и mir_eval-совместимые массивы `(time, freq, voicing)`. Тогда внутренние и внешние метрики считаются на одних данных и не спорят о терминах.

### 5.6. Octave mismatch diagnostics

- beLive `OctaveShiftEstimator`: окно 3 с, согласие ≥70 %, допуск 2 полутона, гистерезис смены 2 с, `k ∈ {-1,0,1}`, профиль может быть pinned; решение Босса: strict octave по умолчанию, `k` всегда в логе, `octaveMismatch` пишется **даже когда adaptive принял октаву** [REPO octave-shift.ts:1-26; truth-frame.ts:5-8].
- YIN worklet уже делает эвристический octave lock по отношениям 2.0 / 0.5 / 1.5 и range clamp 75–1200 Гц [REPO yin-processor.js:174-193].
- mir_eval даёт пару метрик для изоляции октавных ошибок: `raw_pitch_accuracy` (октаво-чувствительная) vs `raw_chroma_accuracy` (октаво-независимая) [C7-MIR].
- Essentia `PitchMelodia` имеет параметр `filterIterations` — число итераций фильтрации октавных ошибок/выбросов [C7-ESS].
- **Вывод:** в окне считать `d = median(micMidi − refMidi)`, `k = round(d/12)`, остаток `d − 12k`; классифицировать `+12 / −12 / +19 / ±24 / other`; всегда писать `k`, `source`, `confidence`, `refCoverage`; **никогда не «исправлять» октаву молча** в evidence-слое.

### 5.7. Выравнивание audio/visual timeline

- W3C: `getOutputTimestamp()` возвращает `contextTime` (позиция аудиопотока) и `performanceTime` (оценка момента отдачи); `outputLatency` — надёжная оценка выходной задержки, `baseLatency` — задержка обработки; разница `currentTime − contextTime` не является надёжной оценкой latency [W3C-WA].
- beLive AudibleClock: `contextTime − L_s`, где `L_s = _outLatencySec`; фолбэк на `currentTime` [REPO pitch-engine.ts:53-69].
- `clock-domain.ts`: `commitLatencySec = F/(2·sr) + lag·H/sr`; `contentCenter = blockStartFrame + F/2 − lag·H`; `splitLatency` отделяет machine (commit+output+input) от performer; cross-anchor как NTP по минимальному RTT с полом неопределённости `128/sr` (2.6667 мс @48k, 2.9025 мс @44.1k); `clockRank` 0–3 [REPO clock-domain.ts:17-201].
- `pitchviz.ts`: `transportSec = transportAnchor + (ctxTime − ctxAnchor) − latencySec`; `generation` растёт на play/seek/load, старые кадры отбрасываются [REPO pitchviz.ts:77-118].
- **Вывод:** каждая evidence-запись несёт **два** времени: `tContentSamples` (сэмпловый клок контента) и `tAudibleSec` (слышимое время), плюс `generation`. Визуал переводит их одной функцией `clockMap`, а не догадками.

### 5.8. Diagnostic recording и replay

- beLive уже умеет захватывать PCM ворклетом с точными сэмпловыми штампами [REPO pcm-capture.processor.js].
- MediaRecorder не sample-accurate; takes-system прямо отмечает, что AudioWorklet-based capture мог бы дать sample-accurate timing [REPO docs/architecture/takes-system.md:389-413].
- recorder-audio-worklet даёт loader процессора и node (MIT) [GH-REC]; wavefile пишет/читает WAV (MIT) [C7-WAV; NPM-WAV].
- Реплей: OfflineAudioContext `startRendering()` детерминированнее живого клока [C7-SAC]; node-web-audio-api даёт Web Audio в Node [GH-NWAA]; web-audio-engine имел `RenderingAudioContext.processTo()` [GH-WAE].
- **Вывод:** сессия = `capture.wav` (сырой PCM) + `frames.jsonl` (сообщения движка) + `manifest.json` (хэши, конфиг, версии). Реплей = WAV → AudioBuffer → тот же граф в OfflineAudioContext → сравнение кадров. Биточная точность offline-рендера с AudioWorklet через браузеры — **гипотеза, требующая проверки**, не факт.

### 5.9. Детерминированные test fixtures

- beLive: `pitch-theta6-sweep.test.ts` читает WAV-стемы, считает SHA-256 файлов и артефакта [REPO pitch-theta6-sweep.test.ts:38-58, 1054-1091]; `buildContour.test.ts` три прогона канонического `JSON.stringify` → Web Crypto SHA-256, в отчёте `buildContour-v1.md` один и тот же хэш `eb46c0…` ×3 [REPO buildContour-v1.md:39].
- Offline-рендер: `OfflineAudioContext` [C7-SAC], node-web-audio-api [GH-NWAA], исторический web-audio-engine [GH-WAE].
- **Вывод:** фикстура = **закоммиченный WAV** (не генерируемый каждый раз `Math.sin`, чтобы не зависеть от движка) + ожидаемый JSON контура/метрик + SHA-256. Сравнение: точное для целых/категориальных полей, допусковое для float (центы, Гц). Синтетика: синус A4, глиссандо, вибрато, октавный скачок, гармонический комплекс, тишина, шум.

### 5.10. Measurement provenance и SHA-256

- Уже используется в beLive: канонический `JSON.stringify` + `crypto.subtle.digest('SHA-256')` в тестах и `f1-precompute.service.ts`; ключ персистентного кэша включает `vocalsSha256` [REPO buildContour.test.ts:32-34; f1-precompute.service.ts:87-88; f1-persistent-cache.ts:58].
- Эталонный контур уже ключуется тройкой `{stemSha, analyzerSha, decoderId}` [REPO reference-service.ts:7-10].
- hash-wasm: `sha256(data)` для строки или TypedArray → hex; MIT [C7-HASH; NPM-HASH].
- **Вывод:** манифест = `schemaVersion`, `gitCommit`, `buildSha256`, `engineConfigSha256`, `inputAudioSha256`, `referenceContourSha256`, `outputFramesSha256`, `schemaSha256`, `browser/OS`, `sampleRateHz`, `frameSamples`, `hopSamples`. Хэшировать отдельно: байты WAV, канонический JSON кадров, конфиг.

### 5.11. Версионируемые diagnostic schemas

- JSON Schema draft 2020-12 поддерживается Ajv; **нельзя смешивать версии схем в одном экземпляре Ajv** [C7-AJV]. Это прямо диктует: один валидатор на major-версию.
- zod: discriminated union по литералу (`z.literal('measurement.snapshot/v1')`) [C7-ZOD].
- beLive уже использует имена `*-v1.md`, `PITCHVIZ_CONTRACT = 'v1'`, `contract v1` и единицы в именах полей [REPO pitchline/contract.ts:1-4; pitchviz.ts:18].
- **Вывод:** `schemaVersion: 'measurement.snapshot/v1'` — литерал-дискриминатор. Ломающее изменение → новый литерал `/v2` + новый файл схемы + миграция `v1 → v2`. Аддитивное поле → minor, но никогда не менять смысл существующего имени.

### 5.12. Инструменты визуализации pitch contour / F0 / confidence / harmonic structure

- uPlot: canvas 2D, min/max-децимация по пиксельным колонкам при `points >= 4×width`, несколько шкал/осей [C7-UPLOT]; npm 1.6.32, MIT [NPM-UPLOT].
- wavesurfer.js Spectrogram plugin: `fftSamples`, `scale: 'mel'|'logarithmic'`, windowed rendering для длинных файлов, `setOptions` на лету [C7-WS].
- Sonic Visualiser: визуализация/анализ/аннотация, Tony для pitch/note transcription, Sonic Annotator для пакетной обработки [SV].
- Praat: pitch analysis, спектрограммы, разметка, скрипты [PRAAT].
- librosa `display.wavef0` накладывает F0 на волну [C7-LIBROSA].
- beLive: PitchLine canvas, `pitchviz.store`, `pitchTelemetry` (троттлинг 50 мс, буфер 12 с) [REPO pitchTelemetry.ts:34-49].
- **Вывод:** в приложении — uPlot для F0/conf/errCents/k и спектрограмма для гармоник; для глубокого разбора — Sonic Visualiser/Praat; в отчётах — статические графики из тех же данных.

---

## 6. Бенчмарки и доказательства

| Утверждение | Значение | Источник | Природа доказательства |
|---|---|---|---|
| Render quantum по умолчанию | 128 сэмплов; задаётся `renderSizeHint` | [W3C-WA] | Спецификация |
| Бюджет аудиопотока | ~3 мс на 44.1 кГц | [CHROME-AW] | Инженерная статья Chrome |
| ringbuf.js: ускорение копирования | ~325 % (buffer copying) | [GH-RINGBUF] | Бенчмарк автора, «early and limited» — не независимый |
| uPlot: стоимость рендера | Масштабируется по ширине в пикселях, а не по числу точек; миллионы точек выполнимы | [C7-UPLOT] | Архитектурный факт из исходника, не измеренный бенчмарк |
| beLive YIN: CPU | ~2 % audio thread; анализ ~21.5 Гц (44100/2048) | [REPO yin-processor.js:9-10] | Комментарий в коде, не измерено независимо |
| CREPE: точность | «State-of-the-art as of 2018», лучше pYIN и SWIPE | [GH-CREPE] | Заявление авторов модели |
| Context7 benchmark score (например, 70.56 у Essentia.js) | — | [C7-ESS] | Это показатель качества документации Context7, **не** точность аудиоалгоритма |
| Accuracy / octave error rate для pitchfinder, Meyda, aubiojs, Essentia.js, beLive YIN | — | — | **NOT-VERIFIED** — независимых чисел в этом проходе не найдено |
| node-web-audio-api: доля прохождения WPT | — | [GH-NWAA] | **NOT-VERIFIED** — харнесс описан, процент не заявлен |
| AudioWorklet-совместимость Essentia.js / Meyda / pitchfinder / aubiojs | — | — | **NOT-VERIFIED** |

---

## 7. Ограничения

### 7.1. Ограничения этого прохода

- **Web search в окружении недоступен:** все три запроса вернули `Unable to search the web`. Пришлось опираться на Context7 и прямые официальные репозитории/сайты.
- **Нет bash:** я не мог запускать бенчмарки, собирать пакеты или считать локальные SHA; только чтение файлов репозитория.
- **Нет независимых бенчмарков точности** для JS-детекторов: цифры Accuracy/Octave errors отсутствуют, поэтому в ��тчёте везде `NOT-VERIFIED`, а не красивые числа.
- **Лицензионная неопределённость** aubiojs: npm без поля лицензии, репозиторий заявляет MIT, встроенный aubio — GPL-3.0+; это юридический вопрос, не технический.
- **SAB требует COOP/COEP** — это изменение заголовков раздачи, а не кода; в beLive есть CSP-baseline ADR-0008, который придётся согласовать.
- **Кросбраузерность** `currentFrame`, `outputLatency`, `renderQuantumSize` может отличаться; в манифесте надо фиксировать браузер/ОС/сэмплрейт.
- **Essentia.js нестабилен по API** (README прямо предупреждает), плюс AGPL.
- **CREPE и librosa/pyin/mir_eval** — Python-инструменты, вне браузера; это оракулы, не runtime.
- **web-audio-engine архивирован** в 2019; годится только как исторический образец.

### 7.2. НЕ НАЙДЕНО (честно, с запросами)

- `ringbuf.js` в Context7: запрос `resolve-library-id("ringbuf.js", "wait-free SharedArrayBuffer ring buffer between AudioWorklet and main thread")` вернул только Rust-библиотеки `ringbuf`; официальная документация взята из GitHub README.
- `recorder-audio-worklet`, `web-audio-engine`, `node-web-audio-api`, `CREPE` в Context7: запросы `resolve-library-id` не дали релевантных карточек; использованы официальные репозитории.
- Независимые бенчмарки точности/октавных ошибок для JS pitch-библиотек: поиск не выполнялся из-за недоступности websearch; в полученных доках чисел нет.
- JS/WASM-сборка CREPE: не найдена; CREPE остаётся Python/TensorFlow-оракулом.
- Доказательства поддержки AudioWorklet для Essentia.js, Meyda, pitchfinder, aubiojs: не найдены.
- Точный процент WPT у node-web-audio-api: не заявлен в README.

---

## 8. Совместимость с beLive

**Границы соблюдены:** `engine-v3`, текущий pitch pipeline, существующие AudioWorklet-процессоры, PitchLine, `Source = 'ref' | 'blind' | 'none'`, R2-константы/baseline и FROZEN-зоны не меняются. Toolkit может только **читать** их.

| Поверхность beLive | Что уже даёт | Как Toolkit читает | Нужна правка? |
|---|---|---|---|
| `src/audio/pitch/pitch-engine.ts` | `subscribe(fn)`, `PitchRingBuffer(300)`, `tAudible` | Подписка + `getRange/getLatest` | **Нет** |
| `src/audio/pitch/ring-buffer.ts` | Fixed-capacity ring, O(1) push, `getRange` | Чтение диапазона окон | **Нет** |
| `src/audio/pitch/types.ts` | `WorkletMessage`, `PitchSample`, VAD/`CONF_MIN` | Поля снапшота | **Нет** |
| `src/audio/pitch/truth-frame.ts` | `source ref/blind/unconfirmed/none`, `octaveMismatch`, `errCentsVsRef` | Готовая семантика сравнения | **Нет** |
| `src/audio/pitch/truth-metrics.ts` | `hit25`, chance, Wilson CI, octave share | Имена и знаменатели метрик | **Нет** |
| `src/audio/pitch/octave-shift.ts` | Оценщик `k` с окном и гистерезисом | Октавная классификация | **Нет** |
| `src/audio/pitch/reference-service.ts` | Контур по `{stemSha, analyzerSha, decoderId}` | Провенанс эталона | **Нет** |
| `src/sandbox702/pitch/clock-domain.ts` | Content-center, machine/performer split, anchor, clockRank | Таймлайн-математика | **Нет** |
| `src/sandbox702/pitch/pcm-capture.processor.js` | PCM-блоки с `blockStartFrame` | L2-захват (как есть) | **Нет** |
| `src/sandbox702/pitchline/contract.ts` | `Frame` с единицами в именах | Формат снапшота | **Нет** |
| `src/sandbox702/pitchTelemetry.ts` | Pub/sub, 50 мс троттлинг, 12 с буфер | UI-визуализация | **Нет** |
| `src/sandbox702/pitch/pitchviz.ts` | `PITCHVIZ_CONTRACT='v1'`, `clockMap`, `generation` | Связка времени и визуала | **Нет** |
| `src/audio/engine-v3/**` | Движок/ворклеты/стемы | Не трогается | **Нет** |
| `src/sandbox702/pitchline/r2-*.json` | R2 baseline | Только чтение | **Нет** |
| ADR-0002 / ADR-0007 / ADR-0008 | Worklet-реалм, запрет логов в hot path, CSP | Правила дизайна | **Нет** |

**Чего Toolkit делать не может:**

- Менять `yin-processor.js`, `PitchEngineV2Adapter.ts`, `pitch-core-v2.ts` или `engine-v3`.
- Менять `Frame`/`Params`/`Source` PitchLine или `PITCHVIZ_CONTRACT`.
- Пересчитывать R2-константы или трогать FROZEN-файлы.
- Писать в audio thread строки, JSON или `console.*` [ADR-0007].

---

## 9. Предлагаемая схема применения

### 9.1. Принцип

**Toolkit наблюдает, но не участвует.** Три плоскости:

- **Плоскость A (production observer, нулевая правка audio thread):** main-thread коллектор подписывается на существующие со��бщения `PitchEngine`, штампует `tAudible`, складывает в fixed-capacity ring, батчем сбрасывает в JSONL на idle.
- **Плоскость B (diagnostic harness, только `sandbox702`):** параллельный capture-worklet по образцу существующего `pcm-capture.processor.js` пишет фиксированные PCM-блоки в SAB ring; worker вычитывает. В `engine-v3` не входит.
- **Плоскость C (offline lab):** WAV + JSON replay через harness/оракулы (PitchEngineV2, Essentia.js вне продукта, aubio вне продукта, CREPE/librosa/mir_eval в Python), сравнение и хэширование.

### 9.2. Уровни доказательств

| Уровень | Что пишется | Стоимость audio thread | Когда включать |
|---|---|---|---|
| **L0** | Числовые счётчики: кадры, voiced/unvoiced, дропы, максимальный разрыв, последний `currentFrame` | Несколько чисел, без аллокаций и строк | Всегда |
| **L1** | Кадры движка как есть: `PitchSample` + `tAudible` + `gatedFrames` + source | Ноль сверх уже существующего `postMessage` | По флагу диагностики |
| **L2** | Сырой PCM: SAB ring, `blockStartFrame`, `blockIndex`, `sr`, drop-count | Фиксированная запись в предвыделенный буфер | Только в песочнице |
| **L3** | Сессия: `capture.wav` + `frames.jsonl` + `manifest.json` с SHA-256 | Вне audio thread | Для реплея и приёмки |

### 9.3. Поток данных

```
mic/stem ──► [existing beLive pitch pipeline] ──► WorkletMessage ──► PitchEngine.subscribe
                                                   │                       │
                                                   │                       ▼
                                                   │             L1 collector (main thread)
                                                   │             fixed ring + JSONL batch
                                                   ▼
                                      currentFrame/currentTime stamps
                                                   │
(optional, sandbox only) parallel capture worklet ─┴──► SAB ring ──► worker ──► WAV writer
                                                                                    │
                                                                                    ▼
                                                                          manifest + SHA-256
                                                                                    │
                                                                                    ▼
                                                                          replay harness (OfflineAudioContext / node-web-audio-api)
                                                                                    │
                                                                                    ▼
                                                                          comparison + uPlot + mir_eval
```

### 9.4. Формат снапшота v1 (предложение, не реализация)

```ts
// proposal only · новый файл, например src/sandbox702/measurement/snapshot-v1.ts
export interface MeasurementSnapshotV1 {
  schemaVersion: 'measurement.snapshot/v1'
  sessionId: string
  generation: number
  clock: {
    sampleRateHz: number
    renderQuantumSamples: number
    tContentSamples: number
    tAudibleSec: number
    outputLatencySec: number | null
    inputLatencySec: number | null
    clockRank: 0 | 1 | 2 | 3
    uncertaintySec: number
  }
  engine: {
    name: string
    version: string
    configSha256: string
  }
  frame: {
    f0Hz: number | null
    midi: number | null
    centsToNearest: number | null
    confidence: number
    voiced: boolean
    rms: number
    source: 'ref' | 'blind' | 'unconfirmed' | 'none'
    unconfirmed: boolean
    octaveK: -1 | 0 | 1 | null
    octaveMismatch: boolean
    refHz: number | null
    errCentsVsRef: number | null
    errCentsVsBase: number | null
    hit25: boolean
    hit50: boolean
    vetoReason: string | null
  }
  provenance: {
    inputAudioSha256: string | null
    referenceContourSha256: string | null
    configSha256: string
    buildSha256: string
  }
}
```

Правила: `null` вместо `NaN/Infinity`; единицы в имени; `schemaVersion` первым; числа перед хэшированием округляются до объявленной точности.

### 9.5. Манифест и провенанс

```json
{
  "schemaVersion": "measurement.manifest/v1",
  "createdAt": "2026-12-12T00:00:00Z",
  "gitCommit": "…",
  "engineVersion": "…",
  "sampleRateHz": 48000,
  "frameSamples": 2048,
  "hopSamples": 2048,
  "input": { "path": "fixtures/tone_a4.wav", "sha256": "…", "bytes": 0 },
  "config": { "path": "config.json", "sha256": "…" },
  "referenceContour": { "stemSha": "…", "analyzerSha": "…", "decoderId": "…" },
  "outputs": [
    { "path": "frames.jsonl", "sha256": "…" },
    { "path": "capture.wav", "sha256": "…" }
  ],
  "schema": { "id": "measurement.snapshot/v1", "sha256": "…" }
}
```

Хэширование: `crypto.subtle.digest('SHA-256', bytes)` [REPO] или `sha256(bytes)` из hash-wasm [C7-HASH]. Для JSON — сначала канонизация (сортировка ключей, фиксированная точность чисел, LF, UTF-8), потом хэш.

### 9.6. Детерминизм и фикстуры

1. WAV-фикстуры **коммитятся как бинарники** и больше никогда не генерируются: вход неизменен по определению.
2. Ожидаемые выходы: JSON контура и метрик; для целых/категориальных полей — точное равенство, для float — допуск (например, 1e-6 цента, 1e-9 секунды).
3. Канонический JSON: сортировка ключей, без пробелов, числа округлены, никаких `Date.now()`/`Math.random()` в хэшируемом payload.
4. Один и тот же вход прогоняется 3 раза; три SHA-256 должны совпасть (это уже принятый в beLive гейт [REPO buildContour-v1.md:39]).
5. Offline-рендер: `OfflineAudioContext` [C7-SAC] или node-web-audio-api [GH-NWAA]; живой микрофон в фикстурах не участвует.
6. Для сравнения движков: один и тот же PCM, одинаковые `frameSamples`, `hopSamples`, `fmin`, `fmax`; выравнивание по индексу кадра, не по секундам приёма.

### 9.7. Протокол октавной диагностики

```
для каждого окна:
  d = median(micMidi − refMidi) по кадрам source='ref'
  k = round(d / 12)
  residualCents = (d − 12·k) · 100
  классификация:
    k = +1 → octave-up
    k = −1 → octave-down
    k = +1 с residual ≈ 700 ¢ → twelfth (+19)
    |k| ≥ 2 → multi-octave
    иначе → other-error
  записать: k, residualCents, nRef, nBlind, nUnconfirmed, confidenceMedian, adaptiveApplied
```

Агрегаты: `rawPitchAccuracy − rawChromaAccuracy` из mir_eval [C7-MIR] = доля октавных ошибок; `octMismatchShareVsRef`, `octMismatchShareBlind`, Wilson CI из beLive `truth-metrics` [REPO truth-metrics.ts:44-81]. Октава **не исправляется** в evidence-слое: решение о коррекции остаётся отдельной политикой с записью в лог (beLive уже так делает: `octaveMismatch` пишется всегда, `adaptiveApplied` отдельно [REPO truth-frame.ts:5-8]).

### 9.8. Сравнение нескольких систем на одном материале

1. Фикстура PCM (`wav`, моно, фиксированный `sr`).
2. Адаптеры систем приводят выход к одному интерфейсу: `(tSec, f0Hz|null, conf 0..1, voiced)`.
3. Каждая система получает одинаковые `frameSamples`, `hopSamples`, диапазон F0.
4. Результаты выравниваются по индексу кадра; ресемплинг запрещён, кроме случая, когда он записан в манифест.
5. Метрики на систему: mir_eval `melody.evaluate` [C7-MIR] + beLive-сводка (`hit25`, chance, Wilson CI, octave share) [REPO].
6. Отчёт: таблица + наложение контуров (reference / detected / octave-shifted) + SHA-256 каждого выхода.

### 9.9. Анализ отдельных временных окон

```ts
interface AnalysisWindow {
  startSample: number      // включительно, в шкале контента
  endSampleExclusive: number
  hopSamples: number
  windowId: string         // sha256(canonicalJson({startSample,endSampleExclusive,hopSamples}))
}
```

Все метрики считаются только по кадрам, чей `tContentSamples` попадает в `[startSample, endSampleExclusive)`. Окно никогда не зависит от `performance.now()` или времени прихода сообщения. Это прямо опирается на `contentCenterOfBlock` [REPO clock-domain.ts:48-57].

### 9.10. Recording и replay

- **Запись:** capture-worklet → SAB ring → worker → предвыделенный WAV-writer (wavefile, MIT [C7-WAV]) + `frames.jsonl` движка + `manifest.json`.
- **Реплей:** WAV → `AudioBuffer` → `AudioBufferSourceNode` в `OfflineAudioContext` (или node-web-audio-api) → тот же граф фильтров/движка в harness → новые кадры → сравнение с записанными.
- **Инвариант:** запись не должна менять живой audio pipeline; capture-узел отключаем флагом и удаляем из графа после сессии.
- **Честная граница:** бит-в-бит совпадение offline-рендера и живого прохода не гарантировано; это проверяемая гипотеза (сравнение SHA кадров с допуском).

---

## 10. Риски и стоимость интеграции

| Риск | Влияние | Мера | Оценка стоимости (estimate) |
|---|---|---|---|
| SAB требует COOP/COEP-заголовков | Высокое: может сломать встраивание/раздачу | Сначала L1 на `postMessage`; SAB только для диагностической сессии; согласовать с ADR-0008 | M |
| Запрет менять AudioWorklet/движок | Высокое: нельзя встроить зонд внутрь | Строить только на публичных поверхностях `subscribe`/ring/clock-domain | L (дизайн) |
| Лицензионное заражение (AGPL/GPL) | Высокое: юридический блокер продукта | Essentia.js/aubio/pitchfinder — только offline-исследование вне продукта; в продукт — MIT/BSD/MPL | S |
| `postMessage`-джиттер и очереди | Среднее: неверные тайминги | Всегда штамповать `currentFrame/currentTime` в ворклете, никогда `performance.now()` на приёме | S |
| Разные браузеры: `currentFrame`, `outputLatency`, `renderQuantumSize` | Среднее | Feature-detect; писать браузер/ОС/`sr` в манифест; `clockRank` уже это моделирует | M |
| Дополнительный capture-узел ест CPU | Среднее | Предвыделенные буферы, drop-oldest, флаг off по умолчанию, замер до/после | S–M |
| Дрейф схемы снапшота | Среднее | `schemaVersion`-литерал, один Ajv на версию, миграции, golden-схемы | S |
| Объём сырых evidence-данных | Среднее | Ring на N секунд, сжатие при архивации, SHA-манифест вместо хранения всего | M |
| Нет внешних бенчмарков точности | Высокое для доверия | Внутренний harness на фикстурах; публиковать только измеренные числа; `NOT-VERIFIED` до тех пор | M |
| Эталонный контур зависит от stem/analyzer/decoder | Среднее | Ключ уже есть: `{stemSha, analyzerSha, decoderId}`; писать его в манифест | S |
| Python-оракулы (CREPE/librosa/mir_eval) вне браузера | Низкое для runtime, высокое для CI | Отдельный offline-job; результаты импортируются как JSON | S–M |
| Архивные библиотеки (web-audio-engine) | Низкое | Не использовать в новом коде; только как справка | S |

**Итоговая оценка:** M–L, ориентировочно 2–4 недели одного инженера без ревью и без юридической проверки лицензий (это оценка, не измерение). Фаза 0 (схема + L1-коллектор) — S, 1–3 дня. Фаза 1 (L2 SAB + worker + WAV) — M, 3–6 дней. Фаза 2 (replay + manifest + SHA) — M, 2–4 дня. Фаза 3 (mir_eval-сравнение) — S–M, 2–3 дня. Фаза 4 (визуализация uPlot + спектрограмма) — M, 2–5 дней.

---

## 11. Источники (source links)

**Context7-документация (ID):**
- `[W3C-WA]` `/websites/webaudio_github_io_web-audio-api` — Web Audio API, https://webaudio.github.io/web-audio-api/
- `[C7-ESS]` `/mtg/essentia.js` — https://github.com/mtg/essentia.js
- `[C7-MEYDA]` `/meyda/meyda` �� https://github.com/meyda/meyda
- `[C7-PF]` `/peterkhayes/pitchfinder` — https://github.com/peterkhayes/pitchfinder
- `[C7-AUBIO]` `/aubio/aubio` — https://github.com/aubio/aubio
- `[C7-LIBROSA]` `/librosa/librosa` — https://github.com/librosa/librosa
- `[C7-MIR]` `/mir-evaluation/mir_eval` — https://github.com/mir-evaluation/mir_eval
- `[C7-UPLOT]` `/leeoniya/uplot` — https://github.com/leeoniya/uPlot
- `[C7-AJV]` `/ajv-validator/ajv` — https://github.com/ajv-validator/ajv
- `[C7-WAV]` `/rochars/wavefile` — https://github.com/rochars/wavefile
- `[C7-HASH]` `/daninet/hash-wasm` — https://github.com/Daninet/hash-wasm
- `[C7-ZOD]` `/colinhacks/zod` — https://github.com/colinhacks/zod
- `[C7-SAC]` `/chrisguttandin/standardized-audio-context` — https://github.com/chrisguttandin/standardized-audio-context
- `[C7-WS]` `/katspaugh/wavesurfer.js` — https://github.com/katspaugh/wavesurfer.js

**GitHub-репозитории:**
- `[GH-RINGBUF]` https://github.com/padenot/ringbuf.js
- `[GH-ESS]` https://github.com/MTG/essentia.js
- `[GH-AUBIO]` https://github.com/aubio/aubio
- `[GH-AUBIOJS]` https://github.com/qiuxiang/aubiojs
- `[GH-CREPE]` https://github.com/marl/crepe
- `[GH-MIR]` https://github.com/mir-evaluation/mir_eval
- `[GH-NWAA]` https://github.com/ircam-ismm/node-web-audio-api
- `[GH-WAE]` https://github.com/mohayonao/web-audio-engine
- `[GH-SAC]` https://github.com/chrisguttandin/standardized-audio-context
- `[GH-REC]` https://github.com/chrisguttandin/recorder-audio-worklet

**Статьи и приложения:**
- `[CHROME-AW]` Hongchan Choi, «Audio Worklet Design Pattern», Chrome for Developers: https://developer.chrome.com/blog/audio-worklet-design-pattern
- `[SV]` Sonic Visualiser: https://www.sonicvisualiser.org/ (v5.2.2, 9 Dec 2026; Tony; Sonic Annotator)
- `[PRAAT]` Praat: https://www.fon.hum.uva.nl/praat/ (v7.0.03)

**npm registry (лицензии/версии):**
- `[NPM-PF]` https://registry.npmjs.org/pitchfinder/latest (license: "GNU v3", 2.3.4)
- `[NPM-MEYDA]` https://registry.npmjs.org/meyda/latest (MIT, 5.6.3)
- `[NPM-UPLOT]` https://registry.npmjs.org/uplot/latest (MIT, 1.6.32)
- `[NPM-AUBIOJS]` https://registry.npmjs.org/aubiojs/latest (0.2.1, поле license отсутствует)
- `[NPM-WAV]` https://registry.npmjs.org/wavefile/latest (MIT, 11.0.0)
- `[NPM-HASH]` https://registry.npmjs.org/hash-wasm/latest (MIT, 4.13.0)
- `[NPM-AJV]` https://registry.npmjs.org/ajv/latest (MIT, 8.20.0)
- `[NPM-ZOD]` https://registry.npmjs.org/zod/latest (MIT, 4.6.7)

**Локальный репозиторий (только чтение):**
- `[REPO]` `/home/nikit/projects/beLive`: `src/audio/pitch/{pitch-engine,yin-processor,ring-buffer,types,truth-frame,truth-metrics,octave-shift,reference-service,note-tracker}.ts`, `src/sandbox702/pitch/{clock-domain.ts,pcm-capture.processor.js,pitch-core-v2.ts}`, `src/sandbox702/pitchline/{contract.ts,buildContour-v1.md,r2-baseline-751f1d8.json}`, `src/sandbox702/pitchTelemetry.ts`, `src/sandbox702/pitch/pitchviz.ts`, `docs/architecture/adr/ADR-0002`, `ADR-0007`, `ADR-0008`, `docs/architecture/takes-system.md`, `package.json`.

---

## 12. SHA-256 собственного отчёта

Я **не могу** посчитать SHA-256 этого отчёта в данном проходе по двум причинам:

1. В сессии нет bash, а текст отчёта финален тольк�� в момент отправки.
2. Хэш всего текста, вставленный внутрь самого текста, меняет текст — это задача с неподвижной точкой, а не вычисление.

Поэтому, как разрешено заданием: **SHA посчитает 006 при упаковке**. Если нужен хэш тела отчёта без этой секции, 006 может взять всё до строки «## 12.» и посчитать `sha256` от UTF-8 байтов — результат будет воспроизводим.

---

## Источники

Сводка ID: `W3C-WA`, `CHROME-AW`, `GH-RINGBUF`, `GH-ESS`, `GH-AUBIO`, `GH-AUBIOJS`, `GH-CREPE`, `GH-MIR`, `GH-NWAA`, `GH-WAE`, `GH-SAC`, `GH-REC`, `SV`, `PRAAT`, `NPM-{PF,MEYDA,UPLOT,AUBIOJS,WAV,HASH,AJV,ZOD}`, `REPO`, `ADR-0002`, `ADR-0007`, `ADR-0008`. Полные URL и Context7-ID — в секции 11.
