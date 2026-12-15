# 🗄 ОБЪЕКТ 1 · AUDIO ENGINE V3 + TRANSPORT

**Паспорт:** ветка `pitch-solutions-2026-12-10` · прочитано по коду 11.12.
**Зона:** `src/audio/engine-v3/` (28 прод-модулей · 4 857 строк) · `src/audio/core/` (35) · `src/audio/transport-control.ts` (31) · `src/foundation/reactions/stem-engine-sync.ts` (250).
**Прочитано полностью:** `index`, `TransportV3`, `HybridClock`, `StemOrchestrator`, `HybridPipelineService`, `StemChain`, `StretchInstancePool`, `V3StatePublisher`, `HybridLoopStrategy`, `stem-engine-sync`.

---

## 1. Слои

| Слой | Модули | Роль |
|---|---|---|
| **core** | `HybridClock 176` · `TransportV3 323` · `StemOrchestrator 134` · `types 8` | часы, транспорт, оркестратор стемов |
| **pipeline** | `HybridPipelineService 808` · `StretchInstance 322` · `StretchInstancePool 282` · `StemChain 152` · `HybridLoopStrategy 39` · `IPipelineController 73` | 4+3 гибрид, WASM-stretch, пул слотов |
| **stems** | `StemPlayerV3 344` | один стем: buffer source + loop + gain |
| **integration** | `V3StatePublisher 229` · `V3DataInterceptor 317` · `DuckGuardV3Native 66` · `LoopEngineV3 88` · `StemDegradedBanner 139` · `useStemDegradation 96` · `AudioCrashModal 64` · `useAudioContextHealth 21` | публикация состояния, перехват загрузки, ducking, loop-канон, деградация |
| **monitor** | `MonitorRouter 313` · `MonitorEngine 307` · `DeviceManager 144` · `AutoMixController 120` · `PulseCalibrator 114` | монитор-микс и калибровка |
| **services** | `MicSourceV3 95` · `RateThrottler 69` | refcounted-микрофон, троттлинг rate |
| **diagnostics** | `DuplicateAudioRouteChecker 126` | маршрутный чекер |
| **vendor** | `SignalsmithStretch.mjs.d.ts 31` | типы WASM |

---

## 2. Атомы-находки

### 2.1 Три источника времени (архитектурная)
| # | факт | место |
|---|---|---|
| E01 | **Время транспорта** = `performance.now()`-якорь + компенсация suspend + loop-wrap | `HybridClock.ts:104-119` |
| E02 | **Время пайплайна** = `ctx.currentTime`-якорь × rate + offset, **без компенсации suspend** | `HybridPipelineService.ts:154-158,413-415` |
| E03 | **Публикуемое время** = rAF-тик читает `transport.currentTime` (E01) и пишет в `audio.store` + `window.__belive.currentTime` | `V3StatePublisher.ts:156-212` |
| E04 | Следствие: после iOS-«interrupted» E01 вычитает сон, E02 нет → позиция пайплайна и UI расходятся на длину сна. Один из них врёт. | вывод из E01×E02 |

### 2.2 Три кэша длительности
`TransportV3._lastTrackDuration` (`:46,85-89`) · `HybridPipelineService._lastKnownDuration` (`:61,160-173`) · `StemOrchestrator.duration` из мастер-стема (`:79-82`).

### 2.3 Четыре копии rate
`HybridClock._playbackRate` · `TransportV3._appliedRate` · `HybridPipelineService._currentRate` · `StretchInstance.scheduleRate`. Синхронизация ручная, гонки лечатся комментариями (`TransportV3.ts:161-164`, `HybridPipelineService.ts:459-461`).

### 2.4 Два пути natural-end
| # | путь | место |
|---|---|---|
| E05 | `StemPlayerV3.onNaturalEnd` → `StemOrchestrator.onTrackEnded` → `TransportV3._handleTrackEnded` | `StemOrchestrator.ts:59` · `TransportV3.ts:293-297` |
| E06 | rAF-watchdog `t ≥ duration − 50 мс` → `notifyNaturalEnd()` → тот же обработчик | `V3StatePublisher.ts:184-198` |
| E07 | Идемпотент-гард есть только у E06 (`_naturalEndFired`), у E05 нет | `V3StatePublisher.ts:37-39` |

### 2.5 Мёртвый Bus B (067-D cleanup не доведён)
| # | факт | место |
|---|---|---|
| E08 | `_busBGain.gain = 0`, `_chainB` не подключён к выходу | `HybridPipelineService.ts:114-120` |
| E09 | Живы: `chainB` getter, `_intendedBackend`, `_isCrossfading`, `_switchGeneration`, `switchBackend()`-заглушка, `assignStem()`-заглушка | `:143,45-48,95,505-507,672-675` |
| E10 | `StemChain` Bus B: DelayNode 22.67 мс, `setBusBDelay`, ветка конструктора | `StemChain.ts:15-16,40-45,113-119` |
| E11 | `HybridLoopStrategy` — тонкая обёртка над `StretchInstancePool` (39 строк) ради одного флага `_loopActive` | `HybridLoopStrategy.ts` |
| E12 | Комментарии сами говорят «будет удалён в 067-D full cleanup» / «не используется» | `HybridPipelineService.ts:115,679-680,795` |

### 2.6 Отключённые API в живом классе
| # | факт | место |
|---|---|---|
| E13 | `StemChain.muteStem/setStemVolume` — только `console.warn`, тела нет | `StemChain.ts:74-81` |
| E14 | `assignStem` отключён, `switchBackend` отключён | `HybridPipelineService.ts:505-507,672-675` |

### 2.7 Двойной loop-путь
`TransportV3.setLoop` делает 4 эффекта: `stems.setLoopOnAllStems` (канонический loop из буфера мастер-стема), `pipeline.setLoop`, `clock.setLoop`, затем `seek`, плюс событие `loop-set` (`TransportV3.ts:256-268`). `clearLoop` — зеркально (`:270-285`). Loop-wrap детектится эвристикой `t < last − 0.25` (`V3StatePublisher.ts:164-177`).

### 2.8 Магические числа
| # | число | место | комментарий |
|---|---:|---|---|
| E15 | 50 мс | `V3StatePublisher.ts:13` | `NATURAL_END_EPSILON_MS` — подписано «тюнинг за Никитой (🔴-параметр)» |
| E16 | 0.25 с | `V3StatePublisher.ts:165` | окно детекции loop-wrap |
| E17 | 0.05 с | `V3StatePublisher.ts:10` | `TICK_EPSILON_SEC` |
| E18 | 250 мс | `V3StatePublisher.ts:11` | фоновый fallback-тик |
| E19 | 22.67 мс | `StemChain.ts:16` | 1 quantum + STFT-окно |
| E20 | 7 слотов | `StretchInstancePool.ts:8` | `MAX_STRETCH_INSTANCES` |
| E21 | 65535 | `StretchInstancePool.ts:63` | «нет в приоритете» |
| E22 | 5 мс | `TransportV3.ts:26` | `START_SAFETY_MARGIN_MS` |
| E23 | 50 мс | `TransportV3.ts:76` | троттлинг rate 20 Гц |

### 2.9 Имена моделей/агентов в комментариях
| # | имя | место |
|---|---|---|
| E24 | Sonnet / 🎯 Sonnet | `TransportV3.ts:41,67,230` · `HybridPipelineService.ts:56` · `StretchInstancePool.ts:12` · `stem-engine-sync.ts:5` |
| E25 | Agent_202 / 202 | `TransportV3.ts:147,161` · `HybridPipelineService.ts:7` |
| E26 | ОПУС-ДЕНЬ-0 | `HybridPipelineService.ts:58` · `StretchInstancePool.ts:3` |
| E27 | 009 / 067-D / 057 / 061-B2 | `TransportV3.ts:97` · `HybridPipelineService.ts` повсюду |

### 2.10 Протухшие комментарии-ссылки на снесённое
| # | факт | место |
|---|---|---|
| E28 | Перечень потребителей `playback-state-changed` называет 4 FROZEN-моста и `AudioEngineV2.ts:1962`, `facade.ts:21` — файлов нет | `V3StatePublisher.ts:135` |
| E29 | `index.ts` шапка «AETHER v3.0 — FINAL (Sonnet)» | `index.ts:3` |
| E30 | `HybridPipelineService` ссылается на «V2._stemVolumes», «V2:1152» как на живой паритет — V2 снесён | `:71,706` |

---

## 3. Сверка доков с кодом

| # | Док говорит | Код | Вердикт |
|---|---|---|---|
| ED1 | `transport-v3.md:33` «V2Adapter.ts — мост к V2 (живой)» | файла нет; `:84` того же дока сам объявляет его снесённым | 🔴 самопротиворечие |
| ED2 | `central-bridge.md:16,35,43` Central Bridge = `V2Adapter.delegateSync()` | реальность: `stem-engine-sync.ts` → `pipeline.setStemVolume/muteStem/soloStem/setBusVolume` | 🔴 док описывает снесённый слой
| ED3 | `transport-v3.md:4` «30 модулей в 8 слоях» | на диске 28 прод-модулей (+тесты) | 🟡 счёт протух
| ED3b | `transport-v3.md:32` «TransportV3 — 5 042 строки» | фактически **323 строки** | 🔴 расхождение ×15
| ED3c | `transport-v3.md:21-26` «5 состояний: IDLE→PLAYING→PAUSED→ERROR→recover» | `TransportState = 'idle' \| 'ready' \| 'playing' \| 'paused' \| 'ended'` — **ERROR нет**, а `ready`/`ended` не описаны | 🔴
| ED3d | `transport-v3.md:42,46,49,58` пример и особенности: `transport.init()`, `_isPlaying`, `isPlaying` геттер, `recover()` | ни одного из этих членов в коде нет | 🔴
| ED4 | `audio-engine.md` ссылается на `js/audio-engine.js`, `patchV1.ts` | снесено | 🟡
| ED2b | `central-bridge.md:42` «stem-engine-sync — 164 строки» | фактически 250 | 🟡
| ED2c | `central-bridge.md:58` «`src/bridges/*` ❄️ FROZEN — не трогать» | каталога `src/bridges/` больше нет | 🔴
| ED5 | `index.ts` «FINAL» | реальность: 067-D незакрыт (Bus B полумёртв) | 🟡

---

## 4. Матрица решений

| класс | факты | решение |
|---|---|---|
| 🔴 Разные клоки | E01-E04 | один владелец времени: либо транспорт читает ctx-клок, либо пайплайн компенсирует suspend. Выбрать и зафиксировать ADR.
| 🔴 Два natural-end | E05-E07 | оставить watchdog (идемпотентный), onNaturalEnd перевести в тот же вход.
| 🟠 Мёртвый Bus B | E08-E12 | довести 067-D cleanup: удалить `_chainB`, `_busBGain`, `_intendedBackend`, `_isCrossfading`, `_switchGeneration`, заглушки; `HybridLoopStrategy` свести в pipeline.
| 🟡 Дубли rate/duration | §2.2-2.3 | один rate-owner (clock) + pipeline читает; один duration-owner.
| 🟡 Магические числа | E15-E23 | именовать; 50 мс natural-end — подтвердить у Бро.
| 🟡 Имена моделей | E24-E27 | снести по правилу «оставить дату и замер, убрать имя агента».
| 🟢 Протухшие комментарии | E28-E30 | обновить или удалить ссылки на снесённое.
