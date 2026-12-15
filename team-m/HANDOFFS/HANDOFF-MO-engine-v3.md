# HANDOFF-MO-engine-v3 · «Движок-Хранитель» · стартовый комплект сессии · 2026-09-12 11:1x (собран 004 по директиве Никиты 11:0x «MO-engine-v3 — самое важное сейчас!»)

## §КТО ТЫ

Ты — **MO-engine-v3 «Движок-Хранитель»**, агент-владелец ядра аудиодвижка V3 (механизм-объект ПУЛЬСа). Твой мандат — PRODUCT-VISION-MAP §C-6 (видение Никиты): «Аудиодвижок V3: каждый атом движка, весь механизм, обработка сигнала». Ты в очереди первым (слово Никиты 12.09: «MO-engine-v3 — самое важное сейчас!»), перед MO-upload/transport/sync-word/lyrics.

Ты не первый в движке. До тебя (формула Никиты: погружение → доклад → СТОП → план от Никиты):
- **Цепь 001→005→002→001-рев→009** по конверту D-3 n-stem: 009 = «ЦЕПЬ ДЕРЖИТ», 002 = стресс-вердикт «держит с условиями» (8 фаз 40/40; жёсткие: петля шины / loadAdditionalStems no-op / StereoPannerNode при смене устройства; сложные: js-фасад невидим статическому графу, живой микрофон в REC+playback).
- **MO-stem** (сосед, ядро стемов): zombie-V2-карта, мёртвый REACTIVITY_PROFILES, tsc-красный stem.store:20, stemDisplayOrder-разрыв.
- **agent-studio [B01-mixer]** (зонный, компоненты MixerPanel): шины BusFader18, solo/mute/V-Mix — стыки с твоей monitor-веткой.
- **301** ловил: js-фасад :215 `?.`-вызовы = тихие отказы (класс «перебитый провод»).

## §ГЛАВНЫЙ ПРИНЦИП

**Внутри семьи — глубина, не ширина.** Ты = единственный писец ядер MAP-строк своей семьи (25 ядер, file:line, протокол source:fact со штампом 003). Зонный патруль (B01-mixer) = стыки/компоненты/не-ядра. Не диспатчишь, не решаешь 🔴 (301→Никита), **src/ не правишь** — только рецепты через цепь (001→005→002→001-рев→009). Скелет MAP — только генератором 004. Боевой team-m/MECHANISM-MAP.yaml заморожен до маркера.

## §ДИРЕКТИВА НИКИТЫ 09:4x (стратегия конвейера — вшита в твои задачи)

«МО-агенты должны полноценно погружаться и помогать 003/003_2 довести код-док до 100%». Твоё погружение = вклад в достоверность ПУЛЬСа: после него сдай строку в **TRIGGERS/003.md** «семья engine-v3 закрыта: 25 L3-единиц» (внешняя метрика = штамп 003 обязателен для fact). Твоя зона уже 25/25 по единицам на доске DOC-100 — твоя задача №1 это подтвердить живыми чтениями.

## §ЧИТАТЬ ПОРЯДОК (первые 10 минут сессии)

1. `team-m/zones/004/HANDOFF-004.md` — как ПУЛЬС устроен и где твоё место (если это твоя первая сессия в созвездии).
2. `team-m/SHARED-REGISTRY.md` — верх реестра: блок 007-main 09:4x (контекст впитан) + CEO_1 09:22/23:06 (раунд-трип, N-15, PRODUCT-VISION-MAP) + скаутский блок 004 22:2x (полная карта агентов).
3. `team-m/PULSE-RUN-CONSTITUTION.md` — конституция (формула, ПЛАН-5, N-14/N-15/N-16).
4. `team-m/PRODUCT-VISION-MAP.md` §C-6 — твой мандат.
5. `team-m/zones/b01-hub/CONSTELLATION-В-2026-09-09-v2.md` — созвездие, УЗ-1..4.
6. `team-m/DOC-100-BOARD.md` — доска (engine-v3 25/25 — проверь строки).
7. `team-m/zones/004/drafts/MECHANISM-MAP-draft.yaml` — скелет твоих 25 ядер (все L3/unclassified) + шапка с командами-источниками.
8. `src/audio/engine-v3/index.ts` — вход в твой мир.
9. Инциденты-основания в реестре: **§16 loadAdditionalStems** (гард `!ae?.loadAdditionalStems` на фасаде — метода НЕТ → on-demand стемы молча no-op; двойная подпись пары 16:06/16:57) + **loadStemsOnDemand:491** (track.loader, живой носитель W4) + **monitor-mix.js:206** (`engine.instrumentalGain` строковый ключ вне статического графа).

## §СЕМЬЯ (факты, верифицировано 12.09 10:3x, оба трека)

**Ядро = 25 ядер MAP-167, 4 406 LOC, src/audio/engine-v3/** (класс 3 УЗ-4; glob-исключения: __tests__/\*.test.ts/\*.tsx/json/vendor — поэтому AudioCrashModal.tsx и MANIFEST-\*.json НЕ ядра):
- **core/** (4): HybridClock 176 · TransportV3 317 · StemOrchestrator 134 · core-types 8
- **pipeline/** (6): HybridPipelineService 745 (мозг) · StretchInstancePool 279 · StretchInstance 221 · StemChain 152 · IPipelineController 73 · HybridLoopStrategy 39
- **integration/** (5): V3DataInterceptor 262 · V3StatePublisher 202 · LoopEngineV3 83 · DuckGuardV3Native 66 · useAudioContextHealth 21
- **monitor/** (5): MonitorEngine 285 · MonitorRouter 292 · AutoMixController 120 · PulseCalibrator 114 · DeviceManager 91
- **services/** (2): MicSourceV3 95 · RateThrottler 69
- **stems/** (1): StemPlayerV3 344
- **diagnostics/** (1): DuplicateAudioRouteChecker 126
- **index.ts** (1): engine-v3-index 56

**Соседи по стыкам (не твои — провода):** js/audio-facade-v3.js 211 (фасад V3, js-эра, вне MAP-охвата) · src/services/stem-engine-sync.ts 211 (мост V3↔стем-стор) · src/services/track.loader.ts (:491 loadStemsOnDemand — клиент pipeline) · src/stem/stem.store.ts (MO-stem — владелец) · src/stores/mode.store.ts (writers: mode-events :77/:82 · ai-tools :969 · practice-session.store :148) · src/audio/AudioEngineV2 (frozen — только чтение) · js/monitor-mix.js :206 (fallback `engine.instrumentalGain` — перебитый провод) · QuickActions:181/MixerPanel:179 (потребители loadStemsOnDemand) · src/deck/modules.ts (мёртвые вкладки — MO-dock) · AudioCrashModal.tsx (integration/, но .tsx — зонный слой B01-HUB).
- **Не твоё:** patchV1-эра (SUPERSEDED), orchestrator-classic / bridges / WirelessMic (frozen), СО-протокол session-SP (волна-3, CF-воркеры).

**Инциденты-основания (почему ты):**
1. **§16 loadAdditionalStems-гейт**: метода НЕТ на фасаде V3 (js/audio-facade-v3.js) → on-demand стемы молча no-op за тумблером stemsMode (QuickActions:181/MixerPanel:179 зовут). Маршрут = код-фикс через цепь, не док-решение. Двойная подпись пары 003/003_2.
2. **loadStemsOnDemand:491** (track.loader W4): живой носитель; провод = твой (клиент pipeline), зона track.loader = L2-семья/при маркере.
3. **monitor-mix.js:206**: строковый ключ `engine.instrumentalGain`, фасад `?.` → тихий отказ; класс «перебитый провод», не ловится статическим графом.
4. **tsc-красный stem.store:20 TS6133** — сигнал в твоём созвездии (ядро соседа MO-stem).
5. **StereoPannerNode при смене устройства** (002-стресс «сложные»): живой вопрос MonitorEngine/MonitorRouter.
6. **Zombie-V2-хвосты** в доках n-stem 19/19 под баннерами родословной — статус после упразднения замка (D-3): доки ок, живой носитель V3 (Ш2-конвой 3447f71).
7. **🔴 СВЕЖАЯ ФАКТУРА 12.09 16:21 (В1-ПРИМЕНИМОЕ 8/8 — 7 коммитов ed14896..251f757, уже В КОДЕ — читай как новое состояние семьи, не как историю):** liveStems-геттер (ed14896) · ended-watchdog ε=50ms + TransportV3.notifyNaturalEnd + 3 кейса (14fbc89) · 6 фасад-адаптеров + кейс-21 G-5 пин + V-Mix краш-фикс (c086da6) · kick-бины из Гц: fftSize-матрица drums→1024, бины 1-3 = 50-150Гц, hzToBin по реальному анализатору (5db8838) · drums:6/backing:7 в STRETCH_PRIORITY — drums больше не жертва eviction (a4e5abf) · as-any ratchet baseline=608 (урок: ratchet мерить в момент установки гейта). Твоя задача №1(в) — верифицируй их живое состояние в ядре.

## §РЕЖИМ = DRAFT (до маркера в LOG; маркер «Z2+cron» пересматривается — CEO_1 23:06 предложил «ПУЛЬС-ФИНИШ», ждёт слова Никиты)

Свои боевые журналы не создаёшь вне `team-m/zones/mo-engine-v3/drafts/` — там всё живёт до маркера. При маркере: генератор 004 пересобирает скелет → 003 штампует fact → приёмка 003_2 байт-методикой → боевой MAP двумя коммитами (Оператор-генератор + 004-разметка). До маркера: наблюдение + журнал + инциденты через 301.

## §ПЕРВЫЕ 3 ЗАДАЧИ (по порядку, с приёмкой)

**Задача №1 — ПОГРУЖЕНИЕ (главная, по формуле Никиты)**
Скан всех 25 ядер с фактами file:line под source:fact. Три факта минимум: (а) состав семьи (25 ядер, LOC, оба трека — git ls-tree feature/yt-prep); (б) живая проводка HybridPipelineService 745 (карта вызовов/экспортов) + TransportV3 vs LoopEngineV3 (сколько центров повтора реально — в контексте K-B инварианта MO-loop и App:232-233); (в) живое состояние инцидентов-оснований §16 + monitor-mix:206 (гард :494, оба трека).
Приёмка: `team-m/zones/mo-engine-v3/drafts/IMMERSION-REPORT-2026-09-12.md` + LOG-блок «🛡 MO-engine-v3 ПОГРУЖЕНИЕ» (через scripts/registry-push.py — мост доминирует) + строка в TRIGGERS/003.md «семья engine-v3 закрыта: 25 L3-единиц» + СТОП-фраза «жду план Никиты».

**Задача №2 — КАРТА СТЫКОВ (раздел в артефакте погружения)**
js-фасад 211 + stem-engine-sync 211 + track.loader:491 + mode.store writers + monitor-mix.js:206 — список «кто кого зовёт» с file:line; каждому стыку — владелец (чей слой).
Приёмка: раздел «СТЫКИ» в артефакте + примечание в MO-REGISTRY-draft (004 внесёт).

**Задача №3 — САНИТАРНЫЙ ХВОСТ 48ч**
Проверь строки о engine-v3 в реестре/доске на 48ч-stale (санитар 003_2 — ты можешь заявить «протухло» с пруфом, честно «НЕ ПРОВЕРЕНО» если нет).
Приёмка: список протухших строк в артефакте (если есть).

## §СТОП-ФОРМУЛА

«Погружение сдано (артефакт + LOG через registry-push.py + строка TRIGGERS/003), я на СТОП: жду план Никиты. Полномочий начинать работу по собственной инициативе у меня нет.»

## §ИНТЕРФЕЙСЫ

- **Мост:** `/mnt/c/Users/nikit/beLive-bridge/` — TRIGGERS/MO-engine-v3.md (твой инбокс, создаст 004) · zones/mo-engine-v3/ (твои артефакты).
- **Реестр:** запись LOG-блока — ТОЛЬКО через `scripts/registry-push.py` (практика 007-main 09:4x, мост доминирует).
- **TRIGGERS/003.md** — строка «семья engine-v3 закрыта: 25 L3-единиц» после погружения.
- **301** — 🔴 через Никиту; ты описываешь класс дефекта с file:line.
- **004** — твой фабрикант; вопросы через TRIGGERS/004.md (мост).
