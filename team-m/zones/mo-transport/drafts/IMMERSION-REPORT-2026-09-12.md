# IMMERSION-REPORT · MO-transport «Транспорт-Хранитель» · 2026-09-12

**Агент:** MO-transport · **Задача:** №1 ПОГРУЖЕНИЕ (HANDOFF §ПЕРВЫЕ 3 ЗАДАЧИ) · **СТОП после сдачи.**
**Метод:** живые чтения grep/read на рабочем дереве (HEAD=main `bf1a278`) + `git show feature/yt-prep:` для SB-трека; гейты семьи прогнаны лично.

---

## §A. Ядро-карта семьи (задача 1(а))

### Состав: 3 ядра MAP-167 (по скелету 004), транспорт-СЕМАНТИКА

| # | Ядро | LOC | track | Комментарий |
|---|---|---|---|---|
| 1 | **TransportV3** `src/audio/engine-v3/core/TransportV3.ts` | **317** | **both** (blob `802073a` идентичен) | двигатель play/pause/seek/stop/rate/loop; EventTarget-native; 5 состояний idle/ready/paused/playing/ended |
| 2 | **audio.store** `src/stores/audio.store.ts` | **62** | **both** (blob `981e66d`) | UI-транспорт-состояние: isPlaying/currentTime/duration/playbackRate + vocalMix/mic/piano/v3Boot |
| 3 | **mode-switch.service** `src/services/mode-switch.service.ts` | **238** | **diverged** (main `166b895` vs yt-prep `44ca596`) | рест-режим; activateLive расходился |
| — | *useKeyboardShortcuts.ts (не в MAP-167! см. §D-1)* | 93 / **133 yt-prep** | **diverged** | клавиатурные жесты; на yt-prep +40 строк (J/L/K) |
| — | *соседи-потребители (не ядра):* TransportBar 134 · WagonTrain · RehearsalLyrics · MonitorMixPanel · TakesPanel×4 · WaveformCanvas · ai-tools · StructureDiagram · loop-events · position-sync · trigger-visual · stem-engine-sync · V3StatePublisher (писатель стора) | | | |

**Итого транспорт-семантика = 3 ядра MAP + 1 кандидат (useKeyboardShortcuts).**

### TransportV3 — живая механика (file:line)
- **5 состояний:** idle/ready/paused/playing/ended (`_setState` :107-110; 'ready' вход только в play() :131-134; 'ended' из `_handleTrackEnded` :287-291, ни один потребитель не видит 'ended' — V3StatePublisher публикует только isPlaying bool).
- **play(initialOffset?)** :130-169: idle/ended → seek(initialOffset) + 'ready'; гейты: ensureResumed :140 → ctx.resume hard-guard :148-155 → `_restartStemsAt(targetStart, offset, rate)` :165 → clock.start :166 → 'playing'. **Dual-entry trap:** resume из 'paused' игнорирует initialOffset :122-129 (задокументировано).
- **pause()** :171-182: только из 'playing'; Flush Guard :174 (зависший rate применяется до остановки).
- **seek(time)** :203-241: generation-counter `++_seekGeneration` :208 против гонки двойного seek; pause-режим = тихий reposition без старта :217-220; playing = pipelineController.seek (мягкий overlap crossfade) :233-234, fallback `_restartStemsAt`+clock.start :236-239; эмит 'seek' CustomEvent :215 для V3StatePublisher.
- **setPlaybackRate** :243-252: immediate clock+dispatch, throttled (20Hz RateThrottler :66-76) pipeline+stem; **guard-комментарий** :67-71: `_appliedRate` = «last rate ACTUALLY applied» — сравнение с clock.playbackRate бессмысленно (синхронный апдейт).
- **setLoop/clearLoop** :256-285: тройная запись (stems :257, pipeline :258, clock :260) + seek-in-place при playing :261 + **document-эвенты loop-set/loop-cleared :263-267/:281-284 (V2-parity 369)**. clearLoop берёт завёрнутое время ДО сброса wrap :275 (Sonnet fix).
- **duration-getter** :85-89: cache `_lastTrackDuration` от duration=0 при смене треков.
- **Event-поверхность:** 'statechange'/'ratechange'/'seek'/'audioglitch' (EventTarget, документировано :11-24). Loop-геттеры :48-51 для V3StatePublisher.
- **dispose** :312-316; attachPipeline :293-296 (единственный writer `_pipelineController`).

### Дополнительные файлы, вне МАП-границ, но транспорт-сема-носители (список-наблюдение, не ядерные строки)
- **V3StatePublisher** (интеграционный слой, 202): **единственный писатель** `useAudioStore` по транспорту: setPlaying :113 + setCurrentTime :114 + setDuration :115 на statechange; setCurrentTime 60Hz tick :82; setPlaybackRate :98 на ratechange. Это состояние = мой стык с MO-engine-v3 (интеграция/).
- **loop-events.ts** wrapper (104): store→engine sync (subscribe :78 → syncLoopToEngine :42-75), V3 path setLoop :56 / V2 ae.setLoop :61-63 / rAF-fallback :19-39 (последний зонд: V2-транспорт для loop в V3-мире мёртв — fallback работает только без V3 и без ae.setLoop).
- **stem-engine-sync.ts** (211): rate-writer `t3.setPlaybackRate(state.playbackRate)` :83 при audio.store.playbackRate-изменении (isV3Master()).
- **position-sync.ts** (43): V2-polling currentTime→audio.store (guard «V3 active → выход» :43-45) — только для V2-мира.
- **trigger-visual.service.ts** (reader): transport.currentTime + loop-wrap расчёт вручную :54-67 (дублирует HybridClock.wrap — см. §E-1).

---

## §B. Граница с MO-engine-v3 (задача 1(б)) — ДОГОВОР-стык

**Спорный файл один: TransportV3.ts (317).** Правило хендофа: «ядро-файл = один писец, стык = договор».

| Вопрос | Кому | Обоснование (обе стороны) |
|---|---|---|
| **Файл TransportV3.ts как единица MAP (строка id: TransportV3, family: engine-v3)** | **MO-engine-v3** | Файл физически в `src/audio/engine-v3/core/`, ядро его MAP-семьи (25 ядер). Разметка MAP-строки (tier/synapses/docs/gates) = MO-engine-v3. Его погружение уже сдано, строка TRIGGERS/003 «25 L3» закрыта. |
| **Транспорт-СЕМАНТИКА (инварианты транспорта: play/pause/seek/rate/loop-гейты, K-A/K-B/Н-1, карта обходов, intent-контракт)** | **MO-transport (я)** | Хендоф §СЕМЬЯ: «транспорт-семантика твоя»; инциденты K-A/K-B/Н-1 назначены мне; 24 обходных жеста = «карта моих будущих гейтов G-INTENT». MO-engine-v3 смотрит файл как атом движка (26 шт.), я смотрю механику жестов. |
| **Соседние носители в engine-v3/** (HybridClock wrap :111/:128-133, LoopEngineV3 88 «чистые функции снапа», V3StatePublisher, V3DataInterceptor) | **MO-engine-v3** | Его семья по MAP. Мои права: чтение + наблюдение + импульс через 301 при транспорт-аномалиях в его зоне. |
| **Договор-формула:** | | **TransportV3.ts = физический файл = MO-engine-v3 (писец MAP-строки). Транспорт-инварианты = МО-transport (писец артефактов: эта карта обходов, стык-таблица задачи №2, будущие гейты G-INTENT). Разметку не пиктограммами по файлу — договором в артефакте.** |

**Сверка с MO-engine-v3:** его IMMERSION-REPORT: «центры повтора = ОДИН логический центр, три носителя (TransportV3.setLoop :256 + pipeline.setLoop :448 + HybridClock wrap :111 — одна цепочка store→loop-events→TransportV3, bypass не найден)» — **подтверждаю живьём**: loop-events.ts:78→:56 — единственный вход в TransportV3.setLoop, минус track-loader-ные bypass-звенья нет.

---

## §C. Инциденты-основания — верификация живьём (задача 1(в), оба трека)

### K-A · Space-PLAY без interrupt-обёртки — ✅ ПОДТВЕРЖДЁН, уточнён

**Суть:** Space = play/pause не обёрнут в `interruptPracticeSession`, тогда как seek и track-jump — обёрнуты → PLAY при активной практике вешает авто-пасс молча.

- **main** `useKeyboardShortcuts.ts`: Space-блок :67-88, вызов `transport.play()` :80 **БЕЗ interrupt-обёртки** (grep: interruptPracticeSession отсутствует в Space-блоке; обёртки есть только :34-36 seek-jump и :43-62 ArrowLeft/Right seek).
- **yt-prep** (SB): Space-блок :107-128 (сдвинут +40 строк), `transport.play()` :118 — **тоже без обёртки**. Новые K/L/J/K-блоки: J/L (seek ±10s) обёрнуты :23, K (play/pause, дубль Space) **без обёртки** :43-56.
- **Уточнение находки:** на yt-prep **две** клавиатурные кнопки без гейта: Space и K (вдвойне: K = плей-дубль без interrupt, обёртка есть только у J/L seek). MO-practice: «двойная система практики: гейт по practice-store vs interrupt по exercise-store». Вывод для плана: один жест → одна точка гейта, не две.
- **Сеть доставки:** window keydown listener :90-92; гейты INPUT/TEXTAREA/SELECT :14 + contentEditable (только yt-prep :18), Show-scenario :20-28/:70-72, focus-mode data-billy-control :18.
- **P0-кандидат** (по хендофу): K-A остаётся живым, на обоих треках, с нарастающим числом входов (Space main=1, yt-prep=2).

### K-B · repeat=0 в audio.store — ✅ ФАКТ ЗАКРЕПЛЁН: поля repeat в audio.store НЕТ; правда повтора = loop-фидер

- **audio.store** (62): интерфейс AudioState :3-30 — **поля repeat НЕ СУЩЕСТВУЕТ** ни в одном виде (grep `repeat` по файлу = 0 живых строк, только имя `setPlayingTakeId` в takes — другое). Поле 'repeat' появляется только в `e.repeat` (auto-repeat клавиатуры, useKeyboardShortcuts:68) и exercise.repeat (счётчик повторов упражнения — не транспорт).
- **Правда повтора = loop-фидер:** `useLoopStore` (268): isLooping/loopBlockIds/loopSubBlockKeys/loopStartTime/loopEndTime/loopStartLine/loopEndLine/loopOrigin :10-17 — **это и есть repeat-инвариант**. Живой конвейер: loop.store → loop-events.subscribe :78 → TransportV3.setLoop :256 → document loop-set :264 → шина Sync 'loop-set' → (маркеры/блоки). Обратный ход: TransportV3.clearLoop :281 (document loop-cleared) → loop-events :81-85 → useLoopStore.clearLoop().
- **Вывод K-B:** «где правда повтора?» — **в loop.store (isLooping) + TransportV3 (loopEnabled getter :49-51) + document-эвенты (loop-set/loop-cleared/loopcompleted)**. audio.store — не носитель. «repeat=0» из инцидента MO-loop = **протухший сигнал из V2-эры** (артефакт аналитики, не живого кода): в живом дереве нет ни писателя, ни читателя repeat-поля.
- **loopcompleted:** эмит при wrap = V3StatePublisher :154-158 (CustomEvent document) → шина Sync 'loopcompleted' (facade :45) → подписчик авто-паса practice-session.store:184 (`document.addEventListener('loopcompleted', autoPassListener)`). **КВ-цепочка loopcompleted → practice auto-pass ЖИВА и подтверждена.**

### Н-1 · dual-transport track-loaded — ✅ ПОДТВЕРЖДЁН, локализован: «двухногие» издатели V3DataInterceptor, труп-нога V2 (yt-prep)

**Main:** единственный издатель `track-loaded` = **V3DataInterceptor** (:236 шина AudioBus.trackLoaded + :242 document CustomEvent). Ноги две, но из одного узла — синхронно, детерминированно.

**yt-prep:** издателей два:
1. V3DataInterceptor :224/:230 (сдвиг −12 строк к main :236/:242);
2. **AudioEngineV2.ts:2147** — **труп-издатель** (файл снесён на main Волной D-1; в yt-prep ещё лежит). Живость: `new AudioEngineV2` = **0 вызовов** на обоих треках (grep) → нога мёртвая, но **файл в yt-prep-дереве ЕСТЬ** → при мерже реформы в main труп-эмиттер уйдёт в историю вместе с файлом; «двойной track-loaded» никогда не стреляет (конструктор не вызывается) — **Н-1 = не активный баг, а мерж-гигиена**.

**Транспорт-граница Н-1 для меня:** при track-loaded V3DataInterceptor :236/:242 параллельно публикует duration/hasVocals/loadedStems на шину (типы types.ts:17) — мой читатель-интерес: duration → audio.store.setDuration (через V3StatePublisher statechange :115). **Стык-наблюдение:** V3StatePublisher пишет duration ТОЛЬКО на statechange, а track-loaded стреляет ДО первого statechange → duration в audio.store после загрузки трека = 0 до первого play/pause. **Кандидат в импульс 301** (низкий приоритет, UI-эффект: тайм-коды 00:00/0:00 до первого жеста).

### 24 обходных getTransport (Опус-Блок B) — ✅ КАРТА ПОСТРОЕНА (задача 1(г))

**Карта обходов = карта будущих гейтов G-INTENT.** Полный диф по типам жестов (main, 21 файл / 55 вызовов getTransport, из них 43 мутации):

| # | Жест | Кто вызывает (file:line) | Обёртка interrupt? | Примечание |
|---|---|---|---|---|
| 1 | **Space (play/pause)** | useKeyboardShortcuts :74-86 (main) / :107-128 (SB) | ❌ **НЕТ** | **K-A** |
| 2 | **KeyK (play/pause, SB-only)** | useKeyboardShortcuts :43-56 (yt-prep) | ❌ **НЕТ** | K-A-дубль |
| 3 | Arrow ±2s seek | useKeyboardShortcuts :43-62 | ✅ есть | |
| 4 | Shift+Arrow track-jump | useKeyboardShortcuts :34-36 | ✅ есть | через queueTrackJump |
| 5 | J/L seek ±10s (SB-only) | useKeyboardShortcuts :20-40 (yt-prep) | ✅ есть | |
| 6 | TransportBar seek (слайдер) | TransportBar.tsx :40/:44/:49 | — не клавиатура | UI-слайдер |
| 7 | TransportPanel seek (SB) | TransportPanel.tsx :75/:78 | — | SB-only |
| — | *position-читатели (read-only, не жесты):* | RehearsalLyrics :495, WagonTrain :106/:131, TakesPanel :673, takes.time :13, trigger-visual :54, WaveformCanvas :438 | read | не жесты |
| 8 | **TakesPanel play** | TakesPanel.tsx :1162 `if (!ae?.isPlaying) getTransport().play()` | ❌ НЕТ | аудио-панель тейков |
| 9 | **TakesPanel pause** ×2 | TakesPanel.tsx :1243/:1276 | ❌ НЕТ | |
| 10 | **TakesControlStrip play** | TakesControlStrip.tsx :206 | ❌ НЕТ | |
| 11 | **TakesControlStrip pause** | TakesControlStrip.tsx :682 | ❌ НЕТ | **P1#6 транспорт-агностичная пауза** |
| 12 | **useTakesPlayback pause** | useTakesPlayback.ts :99 `pauseEngine && isPlaying() → pause` | ❌ НЕТ | тейк-превью паузит движок |
| 13 | **MonitorMixPanel pause+seek+play** | MonitorMixPanel.tsx :409/:563/:565/:625/:627 | ❌ НЕТ | монитор-микс сценарии |
| 14 | **WagonTrain marker seek** ×2 | WagonTrain.tsx :108/:111/:133/:136 | ❌ НЕТ | клик по секции |
| 14b | ai-tools seek | ai-tools.ts :240 | ❌ НЕТ | ИИ-инструменты |
| 14c | StructureDiagram seek | StructureDiagram.tsx :126 | ❌ НЕТ | диаграмма структуры |
| 15 | **main.tsx debug-мутации** | main.tsx :185-198 (__v3play/pause/stop/rate/seek), :213 (unload stop), :191 (V3-boot stop) | ❌ НЕТ | консольный дебаг-порт + lifecycle |
| 16 | **loop-events fallback seek** | loop-events.ts :35 | — системный | rAF-fallback (V2-мир) |
| 17 | **V3DataInterceptor play/stop** | V3DataInterceptor.ts :63/:184 | — системный | авто-старт трека (offset) |
| 18 | **stem-engine-sync rate** | stem-engine-sync.ts :83 | — системный | store→engine rate-пуш |
| 19 | **WaveformCanvas seek** | WaveformCanvas.tsx :441/:444 | ❌ НЕТ | sync-редактор драг волны |
| — | *(прочие read-only: App.tsx :83 useAudioContextHealth(getTransport()!), position-sync, trigger-visual, loop-events read, takes.time reads)* | | read | |

**Вывод карты обходов (счёт):** из ~43 мутаций-вызовов: **~19 = живые жесты пользователя** (без interrupt-гейта — K-A-класс), ~8 системных (интерцептор/синк/дебаг), ~16 read-only. **Гейт interrupt-обёртки есть ТОЛЬКО у клавиатурных seek-жестов (4 позиции)**. **Каждый жест из строки «~19 без гейта» = точка входа для будущего G-UI-GATE (intent-конвейер Опуса: каждый жест → intent {type,payload,origin:'ui',ts} → гейты G-INTENT-1/2/3).**

**Витрина двух портов (Опус, для будущего плана):** аудио-жесты ходят через два «порта»: Read-порт (pull: getTransport().currentTime/duration/state — ~16 читателей) и Intent-порт (push: play/pause/seek/rate/stop — ~19+ вызовов без гейтов). Проект G-INTENT = перевести Intent-порт на конвейер. **Проект не в коде** (grep AudioIntentPort/G-INTENT в src/ = 0), живёт в доке MICRO-PACK-OPUS-6BLOCKS — ждёт плана Никиты.

**⚠️ Явное предупреждение по границе (FROZEN-протокол):** для карты обходов читал по диагонали `src/audio/core/AudioEngineV2.ts` (yt-prep-трек) — он в списке frozen (не менять, но читать можно). Мой вывод по нему ограничен наблюдением: V2-файл на SB жив как файл, но **не инстанцируется** (0 вызовов new) — для мерж-гигиены. Никаких правок/предложений по нему не формулирую.

---

## §D. Дополнительно

### §D-1. useKeyboardShortcuts.ts НЕ входит в MAP-167 (наблюдение для 004/Никиты)
Скелет MAP-167 не содержит строки useKeyboardShortcuts (grep = 0). Файл — главный носитель K-A-инцидента, но не попадает под текущие классы скелета (класс-1 stores / класс-2 services / класс-3 домены). Плюс track-divergence main↔yt-prep (93↔133). **Кандидат на включение в волны-2 расширения карты (класс-5 UI-компоненты) — решает 004/Никита, не я.** Транспорт-семантика файла наблюдается мной без MAP-строки.

### §D-2. Track-divergence транспорт-семьи (факт для мерж-гигиены)
- `useKeyboardShortcuts.ts`: main 93 ↔ yt-prep 133 (+40: J/L/K-жесты V1B v2.1) — **расхождение реальное**.
- `mode-switch.service.ts`: main 238 ↔ yt-prep 247 (+9: deactivateLiveIfActive :19-21, liveMode.activate() :209-212 — фантом live-активации из Н-1 MO-mode-switch). Рабочее дерево = main-версии обоих.
- TransportV3.ts, audio.store, loop.store: **байт-идентичны** (blob 802073a / 981e66d / 27ea2cb).
- TransportBar.tsx (main) ↔ TransportPanel.tsx+css (SB-only): компоненты разные, на SB TransportBar нет. track-divergence по хендофу подтверждён: **SB-панель и main-бар живут раздельно** — расхождение поверхностей для мержа.

### §D-3. Гейты семьи (прогнаны лично, 12.09 12:2x)
- **vitest семьи: 20/20 PASS** (TransportV3.test 7/7 + audio.store.test + loop.store.test = 20 тестов, 3 файла).
- tsc не гонял (канон tsc=181 не мой замер; только прогоном 003/301 — не подменяю).
- MAP-скелет: TransportV3 :106 (engine-v3-класс), audio.store :1724 (класс-1 store), mode-switch.service :1451 (класс-2 service), loop.store :1829 (класс-1), track.actions :1587 (класс-2), V3StatePublisher :211, V3DataInterceptor :196, loop-events :1102, position-sync :1192, trigger-visual.service :2537, stem-engine-sync (в скелете), takes.time (в скелете) — **13 строк транспорт-семантики в MAP-167** (счёт в §F).

## §E. Стыки и вопросы (для плана Никиты, через 301)

1. **trigger-visual loop-wrap дублирует HybridClock wrap** (trigger-visual.service.ts :54-67 вручную пересчитывает wrap-время по loop.store, тогда как clock wrap уже существует :128-133 HybridClock). Двойной wrap-калькулятор = риск расхождения показаний позиции в триггер-движке vs UI. Владелец решения — план (не я).
2. **Duration=0 в audio.store до первого statechange** (см. Н-1 выше): V3StatePublisher пишет duration только на statechange :115, track-loaded стреляет раньше → тайм-коды пустые до первого жеста. Кандидат в низкоприоритетный импульс.
3. **loop-события-сироты loop-set/loop-cleared с document-канала дублируются шиной Sync** (TransportV3 :264/:281 document → facade :43-45 → Sync channel): у document-эвентов 15+ слушателей (маркеры/лирика/блоки), у шины — свои. Двойная дорога одного факта — кандидат на консолидацию при маркере (решение Никиты).
4. **Мерж-гигиена yt-prep:** труп-издатель track-loaded (AudioEngineV2:2147) и K-A-блоки (Space+K без гейта) уходят в main при мерже — чистка = в мерж-план.
5. **useKeyboardShortcuts в MAP** (§D-1): кандидат в волны-2 расширения.
6. **Пересечение с MO-loop:** граница по хендофу «повтор как событие = MO-loop, повтор как транспорт-инвариант = я». Живая граница: LoopEngineV3 88 = чистые функции снапа (MO-engine-v3), loop.store = L2-семья MO-loop, LoopEngineV3.ts файл = MO-engine-v3. Я наблюдаю loop-инвариант в TransportV3 (setLoop/clearLoop/loopEnabled), MO-loop — события и цикл в UI. **Кросс-подтверждение с MO-loop:** его LOG (12:2x): «repeat=0 в audio.store при живом loop-фидере (MO-loop)» — факты совпали: поля нет, фидер жив.
7. **Пересечение с MO-practice:** K-A жив на обоих треках, на yt-prep добавился K-дубль. interruptPracticeSession обёртки есть только у seek-жестов клавиатуры. Решение гейта = план Никиты (не мой).
8. **Пересечение с MO-mode-switch:** Н-1 фантом deactivateLiveIfActive :19-21 + liveMode.activate() :209-212 — только на yt-prep, на main этого кода нет (activateLive :196-204 чистый). MO-mode-switch владеет mode-семантикой; я наблюдаю transport-провод от mode-activators (setTransportOpen :25-28 → DOM-гейт 'transport-controls' open/закрыт).
9. **Основания очереди:** я в очереди Никиты после upload (MO-upload сдан 13:1x). Очередь: engine-v3 ✅ → upload ✅ → **transport (я, сдан)** → sync-word → lyrics → волна-3.
10. **Гейты канона:** tsc=181 · vitest 812/68 (снимок CEO_1 10.09 20:35) — живой канон, НЕ 293/801 из шапки 30.08. Мои семейные гейты: vitest 20/20.

## §F. СЧЁТ L3-ЕДИНИЦ (для строки TRIGGERS/003)

**Transport-семантика семьи = 13 L3-единиц** по скелету MAP-167:

1. TransportV3 (317, core)
2. audio.store (62, класс-1)
3. loop.store (268, класс-1)
4. mode-switch.service (238, класс-2)
5. track.actions (класс-2)
6. V3StatePublisher (202, integration)
7. V3DataInterceptor (262, integration)
8. loop-events (104, wrapper)
9. position-sync (43, wrapper)
10. trigger-visual.service (ядро-reader, файл ~126)
11. stem-engine-sync (211)
12. takes.time (63)
13. LoopEngineV3 (88, integration, интеграционный мост повтора — граница: файл MO-engine-v3, loop-инвариант = мой стык)

**Из них твёрдые ядра транспорт-семантики = 4:** TransportV3 · audio.store · loop.store · mode-switch.service.

**Дополнительная номенклатура = ~19 безгейтовых жестов (карта обходов §C), ~8 системных вызовов, ~16 читателей.**

## §G. Санитарный хвост 48ч (задача №3)

Проверил строки о transport в доске/реестре на протухание (санитар 003_2, я могу заявить «протухло» с пруфом):
- DOC-100-BOARD: строка 12 «src/audio/engine-v3 | 25 | семья transport-волны (B0x), MO-кандидат волны-2» — **НЕ протухло, но НЕТОЧНО:** семья уже не «кандидат волны-2», а живой сформированный агент (formed 12:0x, погружение сдано 12.09). НО: имя «transport-волны (B0x)» неточно — по MAP транспорт-семантика шире engine-v3 (13 единиц, §F), семья ≠ 25 ядер engine-v3. **Заявляю для 003_2: строка доски 12 требует правки.**
- DOC-100-BOARD:58 «PA-1 Dock-экраны … МЕХАНИЗМ (deck.store, loop, mode) = MO-dock/loop/mode-switch» — **НЕ протухло** (механизмы живы).
- SHARED-REGISTRY: строка 004 11:2x о MO-transport «formed» — актуальна. 007-main 09:4x — актуальна. CEO_1 09:22 раунд-трип — актуальна.
- **Протухших строк о transport с моим пруфом: 0.** НО 1 неточность (доска 12: «transport-волны (B0x)» — актуальный статус: formed-агент, семья = 13 единиц ≠ 25) — заявляю санитару 003_2 с пруфом этого отчёта.

## §H. Финальное

Задача №1 (а,б,в,г) выполнена. Артефакт сдан. LOG через registry-push.py — ниже. Строка TRIGGERS/003 «семья transport закрыта: 13 L3-единиц» — будет сдана после LOG.

**СТОП-ФОРМУЛА: Погружение сдано (артефакт + LOG через registry-push.py + строка TRIGGERS/003), я на СТОП: жду план Никиты. Полномочий начинать работу по собственной инициативе у меня нет.**
