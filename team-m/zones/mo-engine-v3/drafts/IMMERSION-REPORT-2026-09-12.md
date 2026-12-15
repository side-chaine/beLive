# IMMERSION-REPORT · MO-engine-v3 «Движок-Хранитель» · 2026-09-12

**Агент:** MO-engine-v3 (механизм-объект ПУЛЬСа, мандат PRODUCT-VISION-MAP §C-6 «Аудиодвижок V3»)
**Формула:** погружение → доклад → СТОП → план от Никиты
**Сессия:** 2026-09-12 10:2x–10:5x GMT+3 · чтение обоих треков (main = рабочий, feature/yt-prep = сверка)
**Канон на момент погружения:** tsc=181 (🔴, живой замер 10:3x, паритет CEO_1 21:11) · vitest семьи engine-v3 = **71/71 PASS, 9 файлов, 3.28s** (живой прогон 10:46) · HEAD локальный = 4303477.

---

## §A. Состав семьи — 25 ядер подтверждены живыми чтениями (source: fact)

**Ядро = 25 файлов .ts в src/audio/engine-v3/ по glob УЗ-4** (исключения: `__tests__/`, `*.test.ts`, `*.tsx`, `*.json`, `vendor/`), **сумма 4 375 LOC** (замер `git ls-tree main` + `wc -l`, 12.09 10:3x). Дельта к хендофу «4 406» = +31 строка `vendor/SignalsmithStretch.mjs.d.ts` (вне ядра, vendor-исключение) — число хендофа включало vendor-dts; ядро без него = 4 375. Оба трека: **список 25 идентичен на main и feature/yt-prep** (`git ls-tree` сверен).

| Файл | LOC (main, факт) | Роль (живое чтение) |
|---|---|---|
| pipeline/HybridPipelineService.ts | **745** | мозг: single-path 067-D (только Bus A stretch), transport-lock, единственный writer гейна |
| stems/StemPlayerV3.ts | 344 | per-stem плеер: native source.loop + DuckGuard-микродаки на границе лупа |
| core/TransportV3.ts | 317 | транспорт: EventTarget, RateThrottler 20Hz, generation-guard seek |
| monitor/MonitorRouter.ts | 292 | статический выходной граф: 0 disconnect в runtime, 4 ветки из programInput |
| monitor/MonitorEngine.ts | 285 | Permanent Facade window.monitorMix, делегация v2/v3 по _mode |
| pipeline/StretchInstancePool.ts | 279 | пул 7 WASM-слотов, приоритеты instrumental>vocals>bass>guitar>keys>piano>other (:13-21) |
| integration/V3DataInterceptor.ts | 262 | загрузчик треков из IDB: decode-все-до-reset, параллельные jobs, generation-guard :56/:119 |
| pipeline/StretchInstance.ts | 221 | один WASM signalsmith-stretch инстанс |
| integration/V3StatePublisher.ts | 202 | тик времени в UI, loop-wrap → `loopcompleted` document-event :154-158 |
| core/HybridClock.ts | 176 | wall-clock позиция, loop-wrap currentTime :111-115, resume-гарды |
| pipeline/StemChain.ts | 152 | chain A/B: mergeGain, solo-маска, pauseAll |
| core/StemOrchestrator.ts | 134 | вариспайд-fallback + routing на MonitorRouter (:40 setOutputRouting) |
| diagnostics/DuplicateAudioRouteChecker.ts | 126 | route-чекер: дубли-маршруты/утечки, ROUTE_CHECK_EPSILON :46 |
| monitor/AutoMixController.ts | 120 | авто-громкость по типам блоков (verse/chorus/…), пишет в vocalHallInput.gain |
| monitor/PulseCalibrator.ts | 114 | калибровка задержки пульсом (плак через _mainDelay вход) |
| services/MicSourceV3.ts | 95 | захват мика: MicAcquireError с видами отказов :9 |
| monitor/DeviceManager.ts | 91 | 2 hidden `<audio>` (monitor/main), setSinkId Chromium-only :60, devicechange lazy :70 |
| integration/LoopEngineV3.ts | **88** | ЧИСТЫЕ ФУНКЦИИ: findZeroCrossing + computeCanonicalLoop — снап, НЕ центр повтора |
| pipeline/IPipelineController.ts | 73 | интерфейс контроллера (BusType, play/seek/setLoop) |
| services/RateThrottler.ts | 69 | 20Hz-троттлинг rate-спама (50ms окно) |
| integration/DuckGuardV3Native.ts | 66 | микро-даки через AudioParam-шейпинг (без setTimeout) |
| index.ts | 56 | экспорт-хаб + синглтоны getTransport/getStatePublisher :36-53 |
| pipeline/HybridLoopStrategy.ts | 39 | обёртка loop-команд над пулом (scheduleLoopAll/scheduleLoopNoneAll) |
| integration/useAudioContextHealth.ts | 21 | React-хук здоровья ctx (audioglitch) |
| core/types.ts | 8 | StemId, TransportState, LoopPoints |

**Единственная LOC-дельта к хендофу:** LoopEngineV3 83 → **88** (ядро подросло после среза снапшота 10.09; MAP-скелет 004 пишет по своему срезу — сверка на маркере). Остальные 24/25 сошлись побайтово по числам.

**Вне ядра, но в домене:** `integration/AudioCrashModal.tsx` (.tsx → зонный B01-HUB по glob-правилу) · `diagnostics/*.mjs/.js` верификаторы + MANIFEST-*.json (диагностический хвост, не ядра) · `vendor/SignalsmithStretch.mjs(.d.ts)` (лицензионный WASM, заморожен) · на yt-prep дополнительно `diagnostics/CaptureWorklet.ts` (264) — вне core-глоба семьи, диагностика.

---

## §B. Живая проводка HybridPipelineService (745) + центры повтора

### B.1 Топология (живое чтение, main.tsx bootAether :85-282)
```
AudioContext (src/audio/core/audioContext)
  └─ TransportV3 (синглтон getTransport, index.ts:36, master-clock = 'instrumental')
       ├─ HybridClock (позиция/loop-wrap)
       ├─ StemOrchestrator (fallback-вариспайд; при pipeline НЕ используется :305-309)
       └─ attachPipeline(HybridPipelineService)  ← main.tsx:164
HybridPipelineService
  ├─ StemChain A (единственная живая шина 067-D: stretchGain × стем → mergeGain)
  ├─ StretchInstancePool (7 WASM слотов) + HybridLoopStrategy
  ├─ outputNode → MonitorRouter.programInput          ← main.tsx:157
  ├─ setVocalHallTarget(router.vocalHallInput)        ← main.tsx:158 (pre-fader тап вокала)
  └─ setVMixCenterTarget/vmixVocalTarget              ← main.tsx:159-160 (post-fader)
MonitorRouter → defaultBranch→destination · mainDelay→mainStream · captureStream · monitor
MonitorEngine (Permanent Facade window.monitorMix) + DeviceManager + PulseCalibrator + AutoMix
V3DataInterceptor (IDB→decode→pipeline.reset→loadStem параллельно) ← main.tsx:118
V3StatePublisher (тик UI, loopcompleted)             ← main.tsx:96
```
Retry-boot пайплайна: 3 попытки с backoff 1/2/4s (main.tsx:121-137), при исчерпании — degraded-режим + тост :139-148.

### B.2 Карта вызовов HybridPipelineService (внутренняя)
- **loadStem :200-279** — единственная точка входа стема: StemPlayerV3→chainA + ensureSlot→chunkedLoad→stretchGain→mergeGain + метры + crash-хендлеры; vocals-тап на зал :223-231; dead/crash-марки :268-277.
- **play :281-341 / pause :343 / seek :370-420 / stop :362** — transport-lock сериализация (Promise-цепочка), seek-generation :371/:378/:415, resurrection-гвард crashed :321/:401.
- **setPlaybackRate :422-428** — single-path: scheduleRateAll без switchBackend (067-D: switchBackend отключён :442-444).
- **Единственный writer гейна** — `_applyEffectiveGain :649-655` ← _effectiveGainOf :629-637 (crash/dead→0, mute, solo-маска, raw×busFactor) ← busOf :640-646 (**инвариант A2.25: instrumental вне шин :641**, unknown→music-bus паритет V2 :1152).
- **reset :658-719** — loop не переживает смену трека (:664), _busVolumes переживают (user-pref :699), vocal-tap рвётся ДО переиспользования WASM-слотов (:705-708, ARC-2e).
- **Экспорт диагностики:** window.__belive.routeCheck :120-126 (DEV), getBackendState :508 (DEV), assertRouteIntegrity :496 (DEV-only, non-fatal в single-path :498).

### B.3 Центры повтора — сколько реально (факт-группы)
Контекст K-B (MO-loop, инвариант «угон авто-пасса repeat'ом»; реестр 8713: repeat в audio.store = 0 — перепроверено 12.09, grep = 0):
1. **Store-центр (истина UI):** loop.store (267) — isLooping/loopStartTime/loopEndTime; writer в UI.
2. **Мост store→engine:** `loop-events.ts` (wrapper) — syncLoopToEngine: V3-активен → `t3.setLoop` native (sample-accurate); иначе V2 `ae.setLoop`; иначе rAF-polling fallback (:38-52).
3. **Engine-центры (3 носителя, синхронно):** TransportV3.setLoop :256-268 (stems+pipeline+clock+re-seek+document loop-set) · HybridPipelineService.setLoop :448-452 (loopStrategy + chainA + scheduleLoopAll) · HybridClock wrap :111-115 (currentTime заворачивается) — все три вызываются одной цепочкой store→loop-events→TransportV3, т.е. **один логический центр повтора с тремя носителями**, разъединяются только при bypass TransportV3 (такого живого вызова не найдено).
4. **Плееры (исполнители):** StemPlayerV3 :114-131 (native source.loop + canonical-снап из LoopEngineV3) · StretchInstance (WASM schedule-loop, через пул).
5. **LoopEngineV3 (88) — НЕ центр:** чистые функции снапа (findZeroCrossing/computeCanonicalLoop), потребители — StemPlayerV3/StemOrchestrator.
6. **Эмит loopcompleted:** V3StatePublisher :154-158 (wrap-детекция) → document-CustomEvent; потребители: practice-session.store :184 (авто-пас — K-B-сосед), ai-tools :870. В eventBus-шине `loopcompleted/loop-set/loop-cleared` = **события-сироты, 0 подписчиков** (MO-loop находка ①, подтверждаю: grep показывает только publishers).

### B.4 K-B-привязка «App:232-233» (микро-факт)
Хендоф/паспорта ссылаются на «два центра App:232-233» — **в текущем HEAD (4303477) и в HEAD-SSOT 9b6bf83 строки 232-233 = JSX-рендер** (KaraokeLyricsBoard/LiveControls); реальная пара «два центра» (V2 window.audioEngine ↔ V3 getTransport) живёт в loop-events.ts (:26-48 v3-детект + V2-вызовы) и main.tsx:206-276 (before-track-change: stop обоих :213-214). Ссылка историческая, строки App.tsx сдвинулись ребрендингом Show (9e47cf5). Для карты — считать каноничными loop-events.ts, не App.tsx.

---

## §C. Инциденты-основания — живое состояние (оба трека, 12.09)

1. **§16 loadAdditionalStems-гейт — ПОДТВЕРЖДЁН НА ОБОИХ ТРЕКАХ.** main: track.loader.ts:494 `if (!tc?.tracks || !ae?.loadAdditionalStems) return` — метода `loadAdditionalStems` НЕТ на js/audio-facade-v3.js (grep = 0 вхождений; фасад = window.audioEngine :210, экспортирует getCurrentTime/play/pause/seekTo/setPlaybackRate/setLoop и др., НО не loadAdditionalStems) → **on-demand стемы = молчаливый no-op** за любым тумблером stemsMode. Вызовы: track.loader.ts:543 `await ae.loadAdditionalStems(additionalStems)`. Потребители loadStemsOnDemand: QuickActions.tsx:181, MixerPanel.tsx:179 (зоны B01 — не мои). feature/yt-prep: гард на :495, вызов :544 — идентично. **Класс: «перебитый провод» js-фасада, код-фикс через цепь (001→…→009), не док-решение.**
2. **monitor-mix.js:206 — ПОДТВЕРЖДЁН.** `_connectMusicTap` :205-210: `if (this.engine && this.engine.instrumentalGain)` — engine = window.audioEngine = фасад V3, у фасада **instrumentalGain отсутствует** (grep = 0) → гард всегда false → музыкальный тап монитора (includeMusic) молча не подключается; вторая точка `_setupRouting` :215 `engine?.instrumentalGain`. main и yt-prep идентичны (:206-207). **Класс: тот же «перебитый провод»** — js-эра ждёт V3-эквивалент (кандидат: pipeline stretchGain instrumental-стема или router-тап; решает цепь/Никита).
3. **loadStemsOnDemand:491 (W4) — живой носитель.** Мой провод (клиент pipeline): гард :494 — см. инцидент 1; сами стемы грузятся только через interceptor-путь при before-track-change (main.tsx:230), т.е. on-demand-ветка мертва от фасада. Зона track.loader — L2-семья при маркере.
4. **tsc-красный stem.store:20 TS6133** — перепроверен: жив (tsc=181, в т.ч. `BUILTIN_STEMS is declared but never read`). Ядро соседа MO-stem, сигнал соседу; МОЯ семья tsc-чиста по ядру (все 10 engine-v3-ошибок tsc: 9 в __tests__/ [process-типы/неиспользуемые перем.] + **1 живая в ядре: V3DataInterceptor.ts:79 TS2769** — push в jobs.push slice-логике BAC-002, см. §D-3).
5. **StereoPannerNode при смене устройства (002-стресс «сложные») — ЛОКАЛИЗОВАН: НЕ в engine-v3.** grep StereoPanner по семье = 0; живой носитель — `src/takes/hooks/useTakesPlayback.ts:38/165-166` (preview-паннер тейков, ctx.createStereoPanner). Смена устройства (DeviceManager setSinkId :57-67) НЕ пересоздаёт узлы — узлы привязаны к основному ctx; вопрос «жив ли паннер после смены устройства» = вопрос тейк-хука к ctx, стык family takes × monitor. Монитор-ветка моя, паннер — чужой провод: на стык карта №2.
6. **Zombie-V2-хвосты** — доки n-stem 19/19 под баннерами родословной ок; живой носитель V3 (Ш2-конвой 3447f71 подтверждён в реестре). Отдельных живых V2-вызовов из моей семьи не найдено (AudioEngineV2 frozen — только чтение паритетов, grep-упоминания в комментариях parity).

---

## §D. Микронаблюдения (новые факты погружения, не в хендофе)

1. **V3DataInterceptor.ts:79 TS2769** — единственная живая tsc-ошибка ядра (jobs.push для instrumental-записи без vocalsData/stemsData: тип data `ArrayBuffer|undefined` не совпадает с перегрузкой). tsc=181 канон — это в т.ч. её вклад. Не ломает рантайм (интерсептор грузит реальный трек со стемами), но должная чистота семьи — кандидат в цепь при первом импульсе.
2. **V-Mix — двойная точка включения:** router.setVMix :189-205 глушит defaultBranch и гейтит мик-самоконтроль графом (_vmixMicGate :143-144), НО monitor-events/фасад может звать MonitorEngine.setMusicLevel — стык для карты №2 (кто writer в V-Mix-режиме).
3. **Пайплайн-событие в никуда:** HybridPipelineService упоминает dispatch 'v3-pipeline-mode-change' (setPlaybackRate докоммент :430-433 «unlike setPlaybackRate, this never dispatches v3-pipeline-mode-change») — проверка подписчиков при карте стыков (задача №2).
4. **Санитарные mtime (для задачи №3):** DOC-100-BOARD.md — 10.09 14:06 (на грани 48ч к 12.09 14:06, сейчас живо); MECHANISM-MAP-draft.yaml — 10.09 00:18 (58ч — но это скелет 004, до маркера его и не должны трогать: «протухло» = ожидаемое состояние DRAFT-режима, не дефект). Полный санитарный список — задача №3, не выполняю в №1.
5. **Vitest семьи: 71/71 PASS** (9 файлов) — плюс к канону: семейные тесты зелёны на текущем HEAD; в канон-числа CEO_1 (vitest 812/68) семья входит зелёной.

## §E. Сырьё для задачи №2 (карта стыков — НЕ выполнена, собраны точки входа)

- js/audio-facade-v3.js (211) — фасад V3: методы getCurrentTime :12, play :36, pause :42, seekTo :56, setPlaybackRate :150, playbackRate-геттер :163, setLoop :185; window.audioEngine = фасад :210; read-only пути `?.`-класса (301) — :215 контекст-геттер.
- src/foundation/reactions/stem-engine-sync.ts (:22/:81/:123/:212 getTransport-вызовы) — мост V3↔стем-стор.
- src/foundation/event-bus/wrappers/loop-events.ts / position-sync.ts :43-45 / mode-events.ts :77-82 — writers mode.store.
- track.loader.ts:491-543 + потребители QuickActions:181 / MixerPanel:179.
- monitor-mix.js :206/:215 + engine-привязки :128/:267.
- takes.time.ts :13/:25, WaveformCanvas :438-444, useTakesPlayback :38.

---

## §ФИНАЛ

Погружение сдано: артефакт (этот файл) + LOG-блок в SHARED-REGISTRY (через scripts/registry-push.py) + строка в TRIGGERS/003.md «семья engine-v3 закрыта: 25 L3-единиц». 

**Я на СТОП: жду план Никиты. Полномочий начинать работу по собственной инициативе у меня нет.**

— MO-engine-v3 «Движок-Хранитель» · 2026-09-12 10:5x GMT+3
