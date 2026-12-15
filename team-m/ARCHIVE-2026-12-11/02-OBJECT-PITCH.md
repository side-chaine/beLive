# 🗄 ОБЪЕКТ 2 · PITCHLINE / ДЕТЕКТОР ВЫСОТЫ

**Паспорт:** ветка `pitch-solutions-2026-12-10` · HEAD `93abfd9` · прочитано по коду 11.12.
**Зона:** `src/sandbox702/pitch/` (41 модуль) · `src/sandbox702/pitchline/` (20) · `src/sandbox702/upcoming-notes.ts` · `src/audio/pitch/` (12) · `src/components/pitchviz/` · `src/components/PitchTab.tsx` · `src/sandbox702/R3LivePanel.tsx`.
**Объём прочитанного кода:** ~11 858 строк в классифицированном ядре + тесты 197 файлов по всему src.

---

## 1. Слои (L0 → L8)

| Слой | Что | Модули |
|---|---|---|
| **L0** | сырьё и примитивы | `yin-core` (CMND, parabolic, dips) · `octave-evidence` (Hann/Goertzel/prominence) · `types` · `config` |
| **L1** | ядро HMM | `pitch-core-v2` (YIN-CMND → Beta(2,18) → HMM 2×N → fixed-lag Viterbi) · `dip-select` |
| **L2** | окно и октавы | `window-v2` (окно ±300¢, полулаг) · `source-gate` (вето ref/blind) · `period-gain` · `odd-comb` · `spectral-curvature` |
| **L3** | офлайн-слои поверх ядра | `octave-evidence` · `subharmonic-lift` · `upcoming-notes` (октавные ветки `shorten/lengthen/both/fundamental`, residue) |
| **L4** | сегментация в ноты | `upcoming-notes`: `stabilizeFrames` → `segmentByHysteresis` → `markOctaveAmbiguity` |
| **L5** | PitchLine-продукт | `contract` → `buildContour` → `f1-source` → `f1-precompute.service` → `f1-persistent-cache` · `metrics` · `noteOps/editSet` · `operators` · `smoothing` · `curve-paths` |
| **L6** | живой детект и публикация | `audio/pitch/pitch-engine` · `yin-processor.js` · `yin-detect` · `PitchEngineV2Adapter` · `clock-domain` · `RefTrack` · `metrics/analyze-log` · `pitchviz` |
| **L7** | карточка R3 и суд | `hit-signal` · `card-params` · `card-source` · `verdict-adapter` · `r3-live-cadence` · `R3LivePanel` |
| **L8** | лаборатория | 21 сиротский модуль (см. §2г): miss-decomposition, granularity, graph-components, boundary-following, ref-boundary-evidence, ref-period-probe, run-populations, decision-gate, note-score, pass-digest, LatencyModel, loopback-calibration, live-clock, spectral-curvature, r2, matchNotes, hopCost, operators, editSet, noteOps, bth-probe-fixture |

---

## 2. Матрица модулей

### 2а. Живой детектор `src/audio/pitch/` (12 · 1 876 строк)

| модуль | строк | потребитель | роль | вердикт |
|---|---:|---|---|---|
| `pitch-engine.ts` | 358 | PitchTab, useLivePitchFeed, pitch-visual-bridge | прод-обёртка: worklet + AnalyserNode + ring | 🟢 живой |
| `yin-processor.js` | 222 | worklet по URL | аудио-тред YIN + octLock + rangeClamp + median + autoCal | 🟡 живой, но с легаси-эвристиками |
| `yin-detect.ts` | 200 | pitch-engine (main-thread путь) | ДОСЛОВНАЯ копия worklet на главном потоке | 🔴 дубль |
| `reference-service.ts` | 159 | REF-контур (F13/скоринг) | офлайн-эталон, окно семейства октав | 🟢 живой |
| `truth-frame.ts` | 185 | truth-метрики | контракт истины | 🟢 |
| `truth-metrics.ts` | 206 | тесты truth | метрики истины | 🟡 test-only |
| `types.ts` | 93 | все | WorkletMessage и пороги SCORE/VAD | 🟢 |
| `note-tracker.ts` | 176 | PitchTab, PianoKeyboard, pitchviz/notes | жизненный цикл нот | 🟢 |
| `ring-buffer.ts` | 54 | pitch-engine | ring для визуала | 🟢 |
| `note-quantizer.ts` | 80 | PitchTab, PianoKeyboard | квантование + октавный guard 3 кадра | 🟢 |
| `octave-shift.ts` | 111 | скоринг | оценка k ∈ {−1,0,1} по 3 с | 🟢 |
| `pitch-visual-bridge.ts` | 32 | legacy `pianoKeyboard` | мост на глобал | 🟡 boundary |

### 2б. V2-адаптер и ядро `src/sandbox702/pitch/` (13 · 2 030 строк)

| модуль | строк | потребитель | вердикт |
|---|---:|---|---|
| `PitchEngineV2Adapter.ts` | 677 | PitchVizBridge, PitchTab (только DEV) | 🟢 ядро V2-пути |
| `pitch-core-v2.ts` | 292 | адаптер | 🟢 HMM/Viterbi |
| `dip-select.ts` | 146 | pitch-core-v2 | 🟢 |
| `yin-core.ts` | 67 | адаптер, upcoming-notes | 🟢 |
| `window-v2.ts` | 112 | адаптер | 🟢 |
| `source-gate.ts` | 81 | адаптер | 🟢 |
| `config.ts` | 39 | всё | 🟡 часть полей мёртвая (`hop`) |
| `types.ts` | 119 | всё | 🟢 |
| `clock-domain.ts` | 201 | адаптер | 🟢 |
| `context.ts` | 39 | PitchTab/тесты | 🟡 `refHistory`/`refHzAt` дублируют RefTrack |
| `RefTrack.ts` | 97 | адаптер | 🟢 |
| `createPitchEngine.ts` | 20 | PitchTab, useLivePitchFeed, PitchVizBridge | 🟢 точка подмены |
| `r1-live-dump.ts` | 140 | адаптер (DEV) | 🟡 диагностика в проде-коде |

### 2в. Офлайн-детектор и пост-слои (5 · 1 790 строк)

| модуль | строк | потребитель | вердикт |
|---|---:|---|---|
| `upcoming-notes.ts` | 965 | useLivePitchFeed, a8-raw-source, useUpcomingNotes, f1-source | 🔴 монолит, распилить |
| `octave-evidence.ts` | 202 | upcoming-notes, oct-probe | 🟢 |
| `odd-comb.ts` | 253 | upcoming-notes | 🟢 |
| `subharmonic-lift.ts` | 264 | upcoming-notes | 🟢 |
| `period-gain.ts` | 106 | upcoming-notes | 🟢 |

### 2г. Лаборатория (21 · 3 293 строки) — **ни одного прод-импортёра**

`miss-decomposition 191` · `granularity 199` · `graph-components 89` · `boundary-following 188` · `ref-boundary-evidence 192` · `ref-period-probe 153` · `run-populations 176` · `decision-gate 128` · `note-score 191` · `pass-digest 55` · `LatencyModel 88` · `loopback-calibration 170` · `live-clock 227` · `spectral-curvature 117` · `r2 157` · `matchNotes 128` · `hopCost 127` · `operators 145` · `editSet 98` · `noteOps 96` · `bth-probe-fixture 378`.

> Это исследовательский аппарат раундов R1–R6: превосходные шапки и инварианты, но в продукт не подключены. Решение Бро: оставить как «лабораторию» в отдельной папке, или снести. Сейчас они лежат вперемешку с прод-кодом.

### 2д. Публикация/телеметрия/карточка (10 · 1 651)

`pitchviz 371` (store + полотно) · `hit-signal 306` · `card-params 264` · `metrics 94` · `analyze-log 164` · `reference-line 191` · `card-source 61` · `verdict-adapter 12` · `r3-live-cadence 11` · `R3LivePanel 177`.

### 2е. PitchLine-продукт (9 · 1 218)

`buildContour 168` · `f1-source 169` · `f1-precompute.service 253` · `f1-persistent-cache 162` · `metrics 175` · `smoothing 46` · `curve-paths 43` · `dev-diagnostics 57` · `contract 145`.

---

## 3. Матрица канонов (числа)

| константа | значение | место | происхождение | согласовано? |
|---|---:|---|---|---|
| θ_win | **0.8** | `config.ts:11` | замер 902 16.11: при 1.3 уходит 68 % шума | ✅
| tolerance | 0.10 | `config.ts:12` | допуск к depthMin | ✅
| octMargin / halfLagFloor | 0.02 / 0.30 | `config.ts:13,16` | Р4 октавный запас | ✅
| octConfFloor | 0.12 | `config.ts:19` | порог vmass | ✅
| frameSize / hop / tickMs | 2048 / **512** / 46 | `config.ts:21-23` | hop мёртв в живом mic-пути (адаптер берёт `buf.length` = 2048) | ⚠️
| fmin/fmax | 65.4 / 1046.5 | `config.ts:24-25` | голос C2–C6 | ✅
| Beta(2,18), switch/noTrough | 0.01 / 0.01, 16 порогов | `pitch-core-v2.ts:84-86` | канон pYIN-подобного HMM | ✅
| max jump | `min(12, max(2, round(35.92·12·hop/sr)))` | `pitch-core-v2.ts:200` | **35.92 нигде не объяснено** | 🔴
| absGate | 0.003 | `config.ts:28` | пол тишины | ✅
| ref live/hold | 60 / 120 мс | `context.ts:9` | N4 | ✅
| δ_gain | 0.01 | `period-gain.ts:23` | синтетика Гвен, sqrt(p99·p10) | 🟡 не пересчитан на корпусе
| π_odd | 27.25 | `odd-comb.ts:113` | синтетика 402/402, зазор 22.4× | 🟡 не на нашем корпусе
| π_prominence | 6.6 | `octave-evidence.ts:60` | две канарейки | 🟡 не на корпусе
| θ_sublift | 0.02 | `subharmonic-lift.ts:85` | Youden J на BTH | 🟡 один стем
| κ_curv | 6.33 | `spectral-curvature.ts:47` | справочный Гвен | 🟡 не выведен у нас
| zoneIn / zoneOut | **35.8 / 50** | `hit-signal.ts:64,70` | 50 − 14.17; 14.17 = p90 шага медианы 11 266 пар | ✅ ратифицировано
| windowFrames / depthMax / octaveCents | **7 / 0.5 / 600** | `hit-signal.ts:229-233` | хардкод в `hitParamsFrom` | 🔴 против правила «пороги не хардкодятся»
| jumpCents / confirm / gap / minNote | 300 / 2 / 1.5·hop / 6·hop | `contract.ts:128-141` | PitchLine | ✅
| lineConfFloor | 0.5 | `contract.ts:127` | линия | ✅
| HOP_MS_A/B | 23.2199 / 11.60995 | `hopCost.ts:7-8` | 1024/44100 и половина | 🟡 расчётная константа в коде

---

## 4. Атомы-находки (file:line)

### 4.1 Мёртвый / легаси код
| # | факт | место | риск |
|---|---|---|---|
| A01 | Bus B мёртв: `_busBGain.gain.value = 0`, `_chainB` не подключён, но живут `chainB` getter, `_intendedBackend`, `_isCrossfading`, `_switchGeneration`, `switchBackend()`, `assignStem()`-заглушка | `HybridPipelineService.ts:111-121,143,505-507,672-675` | ⚠️ путаница, мёртвые ветки в горячем классе |
| A02 | `StemChain` держит Bus B-ветку DelayNode 22.67 мс, хотя Bus B не играет | `StemChain.ts:15-16,40-45` | ⚠️
| A03 | `LatencyModel` описывает `physFactor 0.8` как действующий дефолт, а `clock-domain` и адаптер объявляют его удалённым | `LatencyModel.ts:13,30` vs `clock-domain.ts:7,73` | 🔴 противоречие + сирота
| A04 | 21 лабораторный модуль без прод-импортёра | §2г | ⚠️ 3 293 строки «рядом с боем»
| A05 | `r1-live-dump`, `oct-probe`, `a8-probe`, `roll-preview`, `perf-probe` — диагностика в боевом дереве | `r1-live-dump.ts`, `oct-probe.ts`, ... | ⚠️

### 4.2 Дубли
| # | факт | место |
|---|---|---|
| A06 | **Три YIN-реализации**: `yin-core.ts` (CMND от τ=1 + floor₀ 1e-4), `yin-processor.js` (без floor), `yin-detect.ts` (копия worklet) | `yin-core.ts:16-40` · `yin-processor.js:108-121` · `yin-detect.ts:72-83` |
| A07 | `median()` повторён ≥8 раз | `subharmonic-lift:114` · `buildContour:17` · `reference-line:76` · `octave-shift:28` · `matchNotes:40` · `operators:27` · `smoothing:14` · `boundary-following:18` |
| A08 | `q()`-квантиль повторён ≥5 раз | `card-params:29` · `granularity:91` · `run-populations:35` · `ref-boundary-evidence:74` · `miss-decomposition:172` |
| A09 | `c1Need` дословно трижды | `miss-decomposition:41` · `granularity:24` · `run-populations:22` |
| A10 | `deriveDipDepth` две РАСХОДЯЩИЕСЯ копии: run-populations считает `q90C == 0` идеальным, granularity на нём возвращает null | `run-populations.ts:51-68` vs `granularity.ts:101-113` | 🔴 разные ответы на одном входе
| A11 | `hzOf()` трижды | `octave-evidence:63` · `subharmonic-lift:112` · `ref-period-probe:22` |
| A12 | `energyAt` (upcoming-notes) и `goertzel` (octave-evidence) — одна математика, две копии | `upcoming-notes.ts:191-202` vs `octave-evidence.ts:77-86` |
| A13 | ≥8 почти одинаковых «Frame»-контрактов | `upcoming-notes:387` · `pitchline/contract:9` · `pitchviz/contract` · `EvidenceRow:23` · `SubLiftRow:65` · `F1Row:16` · `PFrame` · `BFrame` · `RFrame` · `GFrame` · `FrameLike` |

### 4.3 Опасные эвристики живого движка
| # | факт | место |
|---|---|---|
| A14 | `_autoCal`: после 50 уверенных кадров с медианой <200 Гц диапазон сужается до **600 Гц** — вокал выше молча делится пополам | `yin-detect.ts:193-198` · `yin-processor.js:213-218` | 🔴 кандидат на «болтание по октавам»
| A15 | `_rangeClamp`: `while (f < lo) f *= 2; while (f > hi) f /= 2` — молчаливая подмена октавы | `yin-detect.ts:174-178` · `yin-processor.js:189-193` |
| A16 | `_octLock`: эвристики 1.8–2.2 → ÷2, 0.45–0.55 → ×2, 1.4–1.6 → ÷1.5 при conf<0.85 | `yin-detect.ts:163-172` · `yin-processor.js:176-185` |

### 4.4 Продуктовые факты
| # | факт | место |
|---|---|---|
| A17 | **В проде работает V1-YIN**, а не V2-окно: `createPitchEngine` возвращает V2 только при `import.meta.env.DEV` | `createPitchEngine.ts:18` |
| A18 | В живом mic-пути hop = длина буфера 2048, `PITCH_V2_CONFIG.hop=512` не участвует | `PitchEngineV2Adapter.ts:261` |
| A19 | `topK: []`, `entropy: 0` в каждом V3-кадре — полифонии нет по контракту | `PitchEngineV2Adapter.ts:428-429` |
| A20 | `hitParamsFrom` хардкодит `windowFrames:7`, `depthMax:0.5`, `octaveCents:600` вопреки правилу контракта «пороги приходят в meta» | `hit-signal.ts:216-235` |
| A21 | Кэш F1 ключуется `PRECOMPUTE_PARAMS = f1Params(48000, 1024)` независимо от реального SR трека | `f1-precompute.service.ts:49,155-161` |
| A22 | `exportVocals` кэш кадров ключуется только URL + optionsKey (без trackId/generation) | `upcoming-notes.ts:887-910` |

### 4.5 Магические числа без вывода
| # | факт | место |
|---|---|---|
| A23 | `35.92` в формуле максимального скачка HMM | `pitch-core-v2.ts:200` |
| A24 | `0.02322` fallback шага кадра (1024/44100) зашит литералом | `framesToNotes:162`, `segmentByHysteresis:533` |
| A25 | `EPSILON=0.0005` в DEV-диагностике backend | `HybridPipelineService.ts:573` |
| A26 | `250 мс` паузы перед retry загрузки WASM | `HybridPipelineService.ts:235` |
| A27 | `±6` полутонов при снапе midiF, `±2/±3` окна медиан, `40` кадров истории | `upcoming-notes.ts:430,574` |

### 4.6 Имена моделей/агентов в коде (к сносу)
| # | имя | счёт по src | примеры |
|---|---|---:|---|
| A28 | Гвен / Gwen / Gwen_iss_2/3 | 35 + 27 | `octave-evidence.ts:1`, `odd-comb.ts:4`, `hit-signal.ts:66` |
| A29 | Sonnet / Соннет | 20 + 9 | `TransportV3.ts:41,67`, `HybridPipelineService.ts:56`, `StretchInstancePool.ts:12` |
| A30 | Центр_72 / Центр_12 | 8 + 2 | `subharmonic-lift.ts:1`, `PitchEngineV2Adapter.ts:61` |
| A31 | ОПУС-ДЕНЬ-0 / Agent_202 | 2+ | `HybridPipelineService.ts:7,58`, `TransportV3.ts:147` |
| A32 | Пич_з (ZCode) / 902 / 702 / 007 | 100+ | почти каждый файл шапкой |

---

## 5. Сверка доков с кодом

| # | Док говорит | Код | Вердикт |
|---|---|---|---|
| D1 | `transport-v3.md:33` «V2Adapter.ts — мост к V2» | файла нет; тот же док `:84` сам пишет «V2Adapter тоже снесён Волной B» | 🔴 самопротиворечие дока |
| D2 | `central-bridge.md:16,43` Central Bridge = `V2Adapter.delegateSync()` | реально `src/foundation/reactions/stem-engine-sync.ts` → `pipeline.setStemVolume/...` | 🔴 док описывает снесённый мост |
| D3 | `docs/architecture/README.md` и `lrc-parser-service.md` | `src/services/lrc-parser.service.ts` снесён (сам док помечен историческим) | 🟡 ожидаемо |
| D4 | gwen3 `02-CONTRACT` правило 5: «Пороги не хардкодятся, они приходят в meta» | `hitParamsFrom` хардкодит 3 порога | 🔴 |
| D5 | `ROADMAP-FUTURE-PITCH` «`topK=[]` на адаптере:428» | совпадает | ✅ |
| D6 | `ROADMAP-FUTURE-PITCH` «note-score мёртв вне тестов» | подтверждено: 0 прод-импортёров | ✅ |
| D7 | `takes-system.md` живой статус, ссылки на `AudioEngineV2.ts`, `MicrophoneManager.ts`, `patchV1.ts` | файлов нет | 🟡 исторические ссылки в «живом» доке |
| D8 | `show-architecture.md` ссылается на `src/hooks/useMouseIdle.ts` | файла нет | 🟡 |
| D9 | `n-stem-architecture.md` шапка живая, тело V2-эры | почти всё помечено `🏭 [V2-эра]` | 🟢 самодекларация честная |
| D10 | `CHANNEL-pitch` (сентябрь): YIN-octLock «не должен прыгать октавами» | octLock жив в проде | 🟡 обещание не выполнено |

---

## 6. Матрица решений по мусору

| класс | модули/факты | решение |
|---|---|---|
| 🔴 Дубли-источники истины | A06 три YIN · A10 две deriveDipDepth | свести к одному; вторую копию удалить |
| 🔴 Опасные легаси-эвристики | A14 autoCal · A15 rangeClamp · A16 octLock | вынести за флаг, измерить, удалить после A/B |
| 🟠 Мёртвые ветки в живом | A01-A02 Bus B | удалить в рамках 067-D full cleanup |
| 🟠 Исследовательская лаба | A04 21 модуль · 3 293 строки | перенести в `src/lab/pitch/` (не в боевой бандл) |
| 🟡 Диагностика в проде | A05 | оставить только DEV-gated, собрать в один `pitch-diagnostics.ts` |
| 🟡 Магические числа | A23-A27 | именовать/выводить, `35.92` объяснить или заменить замером |
| 🟡 Имена моделей | A28-A32 | снести из комментариев, оставить даты и замеры (см. отдельный план) |
| 🟢 Контракты-дубли | A13 | один `Frame`-базовый тип + расширения |

---

## 7. Вопросы Бро

1. Лабораторию (3 293 строки, 21 модуль) — в `src/lab/`, в отдельную ветку, или снести?
2. Прод-путь V1-YIN оставляем до вердикта V2 или сразу переводим на V2-окно?
3. Авто-калибровку (A14) выключаем флагом в этой волне или ждём смоука глазами 006?
