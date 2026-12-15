# IMMERSION-REPORT · MO-practice «Практика-Хранитель» · 2026-09-10 14:1x

**FINGERPRINT:** `ИМПУЛЬС MO-practice · mechanism:practice-session.store · class:immersion-map`
**Модель:** GLM 5.3 Free (tokenrouter) · Linux · main 4223ff8 (HEAD на момент доклада; f19ecd6 в паспорте — за ним 2 коммита, оба docs) + SB feature/yt-prep (primary). Объект: семья practice + exercises-домен (18 MAP-строк).
**Внешняя метрика (прогон 14:12):** vitest по семье `src/exercises + src/practice + practice-session.store` = **8 файлов / 138 тестов PASS**.

## A. КАРТА СЕМЬИ (18 ядер, оба трека)

**Слой-1 «сессии практики» (мой главный слой):**
1. **Ядро-стор практики** `src/stores/practice-session.store.ts` — 486 строк, zustand БЕЗ persist. Снапшот-интерфейс PracticeSnapshot :19-26 (playbackRate/mode/stemVolumes/hadLoop/vocalMixEnabled/stemsEnabled) · captureSnapshot :82-96 (читает 4 стора: audio+mode+stem+loop :83-86; stemVolumes копирует напрямую :91) · restoreSnapshot :101-156 (rate :107-113 + stemVolumes :116-124 + VMix :127-135 + loop-clear :138-140 + mode через beLiveSwitchMode :143-150 + stemsEnabled raw-setState :153-155) · гейт-флаг _isPracticeRateChange :161 (safety-sync игнорирует свои rate-правки :471) · авто-пасс-листенер loopcompleted :172-192 (nextPass по кругу лупа при isAutoAdvance) · 12 мутаторов, из них 6 lifecycle (startPractice :208 / endPractice :261 / cancelPractice :294 / restoreAndCancel :306 / completeAndKeep :274 / nextPass :324) · старт-нормализация :209-211 (повторный start = endPractice старой) · авто-clamp rate < 1.0 :338.
2. **Канал событий практики** `src/foundation/event-bus/channels/practice.ts` + facade-мосты :55-60 (6 legacy-типов → 1 'practice:state-changed' на Practice-канале). **Сирота:** PracticeBus-публикатор 0 вызовов вне index.ts; фасадные 'practice:*' legacy-типы 0 подписчиков на eventBus — фактический транспорт = document-CustomEvent `practice:started|ended|...` (emitPracticeEvent :163-167 → dispatchEvent). AiExpertPanel:215-217 — единственный слушатель (3 строки).
3. **Словарь сценариев** `src/practice/practice-scenarios.ts` — 368 строк, 3 реализованных сценария (bpm-ramp :67 / focus-mix :107 / section-breakdown :191) из 4 id (random-blocks :19 — **тип объявлен, определения НЕТ**) · AVAILABLE_SCENARIO_IDS :243-247 (3) · контекст/прогресс-типы :21-33 · helpers resolveTargetBlock :277 / suggestScenarios :319 / getScenarioOptions :259 (возвращает ТОЛЬКО bpm-ramp :266-273).
4. **Раннер действий** `src/practice/billy-action-runner.ts` — 144 строки. runPracticeActions :48-114: серийное исполнение executeToolCall (ai-tools) с delayMs-паузами (default 500 :56), stop-on-failure :83, AbortSignal :64.
5. **Сообщения** `src/practice/practice-messages.ts` — 48 строк. buildStartMessage :7 / buildErrorMessage :42 — детерминированные тексты из ToolCallResults.

**Слой-2 «упражнения» (exercise-домен, 15 MAP-строк):**
6. **Ядро-стор упражнений** `src/exercises/exercise.store.ts` — 458 строк, zustand БЕЗ persist. activeExercise :35 · savedVolumes/savedPlaybackRate/savedVmix :41-43 (снапшот-поля для interrupt-restore) · scenarioMixOverride :54/:147/:185 (микс-переопределение: setScenarioMixOverride :408, setInstrumentalOverride :412, setVocalOverride :422, clear :432) · lifecycle: startRecipe :149 (recipes → startExercise) / startExercise :155 / advanceToNextStep :205 (№17-TRACE stack-лог в DEV :208-211) / cancelExercise :299 / completeExercise :319 (CompletionMoment :325-337) · roundCapture-механика :158-170/:231-262 (multi-window-запись) · sessionProgress-аккумуляция :196-201.
7. **Interrupt-ядро** `src/exercises/exercise.interruption.ts` — 180 строк. **isPracticeSessionActive :55-58** = `activeExercise && phase!=='idle' && phase!=='exercise-complete'` — читает EXERCISE-стор (нейминговая мина: «practice»-семантика на exercise-сторе) · interruptPracticeSession :72-117: no-op-путь :76-82 · хендлеры-registry :84-91 (usePracticeInterrupt:124 — единственный registrant 'takes-control-strip') · restore volumes :94-103 · cancelExercise :107 · действие после :110-116 · runWithPracticeInterruption :128-134 · window-bridge __belivePracticeInterruption :156-172 (init вызывается — проверить где; grep: initPracticeInterruptionBridge 0 вызовов вне файла = **мост мёртв**).
8. **Runtime-ядро** `src/exercises/exercise.runtime.ts` — 143 строки. resolveBackingVolumes :10-25 (5 режимов) · advanceExerciseCursor :58-91 (round/step-курсор) · getPhaseForStepAction :36-49 · getExerciseProgressDisplay :93-123 (iconMap 🎧🎤⚖️⏸) · isExerciseExecutionLocked :133-143 (listening/pre-recording/recording).
9. **Рецепты** `src/exercises/exercise.recipes.ts` — 87 строк. recipeFromGenerator-фабрика :36-50 + 7 рецептов через генераторы (echoDrill :56, repeat3TakeChallenge :62, callAndResponse :64, backingOnly :66, acappellaBoss :68, tempoLadder :70, trade :77) · EXERCISE_RECIPES :79-87.
10. **Скоуп-резолвер** `src/exercises/exercise.scope-resolver.ts` — 40 строк. resolveExerciseScope :9-39: block → lineRange → маркеры → time-range.
11. **Типы** `src/exercises/exercise.types.ts` — 131 строка. Exercise/Step/Scope/Goal/Repeat :49-63 · RoundCaptureState :108-115 · ScenarioMixOverride :117-120 · CompletionMoment :122-130.
12-18. **Генераторы ×7** `src/exercises/generators/` (1022 строк всего, 8 файлов): echo :34-66+ (Listen→Record, 3 раунда) · fill-select (3-Take) · call-response · tempo-ladder :114 · trade (hidden/special) · + **backing-ladder.generator.ts :144 НОСИТ ДВА генератора** (backingOnly + acappellaBoss — index.ts:19; поэтому 7 генераторов = 6 файлов + gen-id.util :7 `ex-${prefix}-${blockId}-${Date.now()}` + generator.types :124 (GeneratorDef+CapabilityMetadata) + index :22). MAP-сверка: 15 exercises-строк = 15 фактических файлов (10 ядер + 5 генератор-хвостов) — полный охват, расхождений нет (grep 14:5x).

**Потребители practice-стора (7 файлов, grep 14:0x):** V3StatePublisher (комментарий-упоминание E20 :96 — rate dual-fire) · PracticeSessionCard (14 полей :14-27, «Следующий круг» :33-60) · StructureDiagram (targetBlockId-подсветка :46) · ai-tools (snapshot-отчёт :693+ · stem-compare :788+) · AiExpertPanel (активация сценариев :614-649: getSnapshot→startActions→restoreAndCancel при фейле→startPractice) · ControlDeck (isPracticeActive-гейт :69 + BpmButtons disabled :331-332 + practice-удушение tempo-drag см. стыки) · practice-scenarios (import PracticeSnapshot-типа :15).

**Границы (fingerprint-дедуп):** тейки/TakesPanel/QuestEntry = B02 agent-quest · stemVolumes-снапшот-семантика = MO-stem (пересечение :82-96 подтверждено его досье §A-6 — дедуп-вопрос открыт) · ControlDeck/DeckBar-гейты = MO-dock · V3StatePublisher = MO-v3-interceptor (L2) · авто-пасс×loopcompleted = MO-loop (K-B сосед).

## B. ТРИ ФАКТА-СЮРПРИЗА (file:line)

1. 🔴 **K-A «двойная система практики» — НАЙДЕНА И ОПИСАНА ЦЕЛИКОМ (детали §C).** Две пары «гейт vs прерывание» живут на РАЗНЫХ сторах и не знают друг о друге: гейты читают practice-store (ControlDeck:69/331-332: `isPracticeActive → disabled`), прерывания читают exercise-store (interruption:55-58: isPracticeSessionActive). Пользователь в сценарии (isActive=true, activeExercise=null) жмёт PLAY — interruptPracticeSession молча no-op'ается :76-82, транспорт играет, луп завершается → авто-пасс nextPass срабатывает (обёрнутый в interrupt PLAY не оборвал практику), rate +5% за спиной пользователя.
2. 🔴 **Третья система событий практики = документ-события, фактический транспорт (vs eventBus-мир мёртв).** facade.ts:55-60 мапит 6 legacy-типов 'practice:*' на 1 eventBus-событие 'practice:state-changed', но: (а) PracticeBus-публикатор (channels/practice.ts) вызывается 0 раз вне re-export index.ts:9; (б) на eventBus 'practice:*' 0 подписчиков; (в) реальный транспорт — document-CustomEvent из emitPracticeEvent (practice-session.store:163-167). Итого: **MAP-строка practice (channels/practice.ts) = мёртвый публикатор, сирота**; живой транспорт — document-мир, который в MAP не представлен как synapse.
3. 🔴 **Restore-путь VMix на SB откатился в легаси (track-divergence, вопреки паспорту «байт-идентичны»).** main: restoreSnapshot :129-134 ведёт VMix через monitorRouter.setVMix (новый путь); SB: тот же блок ведёт `ae?.enableVocalMix?.()` (window.audioEngine-легаси). Аналогично interruption :94-103: main восстанавливает через stem.store (W4a: «единственный живой канал громкостей»), SB — через ae.setVolumes + audio.store-зеркало (поля-REMOVED-старый мир). Паспорт HANDOFF «ядра байт-идентичны main↔SB» — **ложен для 2 файлов семьи** (practice-session.store diff 19 строк, interruption diff 33 строк; проверено git diff 14:0x). Приоритет-инструкция «primary = SB» значит: живая практика восстанавливает громкости через мёртвый легаси-путь на primary-треке.

## C. K-A-КАРТА: ДВОЙНАЯ СИСТЕМА ПРАКТИКИ (наблюдательно, рецепт — в план)

**Две параллельные «практики» (терминологическая мина):**
- **practice-session.store** («сценарная практика»: bpm-ramp/focus-mix/section-breakdown, Wave G, авто-пассы по loopcompleted, AiExpertPanel-активация) — активность = `isActive`.
- **exercise.store** («упражнения Quest»: echo/3-take/trade..., step-механика, тейки) — активность = `activeExercise`.

**Кто гейтит по practice-store:** ControlDeck.tsx:69 (isPracticeActive) → BpmButtons disabled :332, rate-display :331. Никто больше.

**Кто interrupt-ит по exercise-store (interruption:55-58):** 25 вызовов/9 файлов: TransportBar:35 (seek) · ControlDeck ×5 (:150 таб, :334 BPM, :514 Sync, :530 DNA, :552 toggle) · WagonTrain ×4 · TakesControlStrip ×5 · TakesPanel :1418/:1595 · ExerciseStrip ×2 · useKeyboardShortcuts ×2 (Shift+Arrow jump :38-43, Arrow seek :46-55). SB-добавка: TransportPanel:153 (handlePlayPause), DeckBar :68/:209/:285/:353/:382 (неоны БЕЗ interrupt — MO-dock находка подтверждается).

**Где молча вешается авто-пасс (K-A-сердце):**
1. **Space-PLAY (useKeyboardShortcuts:67-88) — ЕДИНСТВЕННЫЙ транспорт-контрол без interrupt-обёртки.** Все прочие (TransportBar-seek, SB TransportPanel-play, Shift+Arrow, Arrow) обёрнуты; глобальный Space — нет: `transport.play()` голый :79-88 (плюс вложенный транспорт-else :84-87 с дублем getTransport()). Сценарий активен (practice-store isActive=true, exercise-store activeExercise=null) → isPracticeSessionActive()=false → PLAY молча не прерывает; луп докручивается → loopcompleted (V3StatePublisher:158 / SB AudioEngineV2:1509) → autoPassListener :175-181 (гейт: isActive && running && isAutoAdvance && !isPassInProgress) → nextPass :324 → rate +5% незаметно. **Игрок не знает, что практика жива и съедает темп.**
2. Неон-кнопки DeckBar (SB :169-176) без гейта/без interrupt — MO-dock аномалия №3 = K-A-осколок (их зона, подтверждено).
3. Временной люфт cancelExercise: transport.play() внутри interruptPracticeSession:110-116 выполняется ПОСЛЕ cancelExercise :107 — но cancel НЕ сбрасывает rate (cancelExercise :299-317 чистит только exercise-поля; rate-restore делает TakesPanel:959-971 по savedPlaybackRate). PLAY при УПРАЖНЕНИИ (activeExercise=true): прерывание чисто, но rate восстанавливается только если exercise-флоу успел setSavedPlaybackRate; в противном случае PLAY стартует на «упражненном» темпе.

**Орбита K-A (мелкие подтверждения):** событие 'practice:pass-complete' document-мир (emitPracticeEvent :401) vs facade 'practice:pass-complete' → eventBus (0 подписчиков) — третий канал дрейфа · ai-tools:870-872 слушает 'playback-rate-changed' в diagnose-режиме (document-мир :97) — не синкан с practice-флагом.

## D. ГРАНИЦА НАБЛЮДЕНИЯ (УЗ-3)

Код не тронут (только чтение + git diff между HEAD). Рецепты — только через цепь (Оператор через 007). Frozen не задет: AudioEngineV2 читан только grep'ом (эмиттер loopcompleted :1509 на SB) — правки нет и не предлагается здесь (рецепт в плане). Предложение правки в ЧУЖОЕ ядро (ai-tools, ControlDeck, shortcuts) = эскалация 301/план Никиты, не импульс.

## E. ОТКРЫТЫЕ ВОПРОСЫ ДЛЯ ПЛАНА НИКИТЫ (не рецепты, а развилки)

1. **K-A-развилка (главная):** двоить «практику» на два стора или разводить семантики? Варианты для плана: (а) гейтить транспорт по practice-isActive тоже (гейт в Space-обработчике) (б) учить interruptPracticeSession видеть practice-store (в) визуальный индикатор живой практики на транте. Решение — Никита; наблюдение с file:line уложено.
2. **Дедуп-вопрос MO-stem:** captureSnapshot practice :82-96 (stemVolumes напрямую :91) vs stem.store captureSnapshot :289 (0 вызовов вне тестов) vs rehearsal-trigger.bridge :386 — три снапшот-механизма громкостей. Схлопнуть в один? (fingerprint-дедуп, brother-зона).
3. **Мост practice-facade:** PracticeBus (channels/practice.ts) мёртв — живой транспорт document-CustomEvent. Переносить practice-события в eventBus-мир (и тогда synapse в MAP) или признать document-мир каноничным и вычистить мёртвый фасад-мост? (влияет на MAP-строку practice).
4. **random-blocks :19:** тип id объявлен, сценария нет — вычистить или реализовать?
5. **initPracticeInterruptionBridge 0 вызовов** (window-мост __belivePracticeInterruption мёртв) — кандидат на вычистку (рецепт через цепь).
6. **SB-регресс VMix/volume-restore (факт №2/§B-3):** primary-трек восстанавливает громкости через window.audioEngine-легаси, main — через stem.store W4a. Куда сходить? (fingerprint: track-divergence).
7. **getScenarioOptions :259-274 возвращает только bpm-ramp** — UI-потребитель? (AiExpertPanel-саджесты vs getScenarioOptions — сверить с B02).
8. **randomNextStep / Pace-инварианты** — см. exercise.runtime advanceExerciseCursor :76-83: repeat.mode 'until-filled' не проверяет filledTarget в advance (кто инфорсит? — TakesPanel-флоу). Наблюдение для Quest-стар.

## F. СХОДСТВО/ОТЛИЧИЕ С МОИМИ БРАТЬЯМИ

- **MO-stem §A-6** (captureSnapshot-дубликат) — подтверждаю его находку с моей стороны: practice :82-96 свой снапшот, stem.store-снапшот мёртв. Пересечение = fingerprint-дедуп (моя строка practice-session.store).
- **MO-dock ATOM-DOSSIER §G** (неоны без practice-гейта) — подтверждаю: неоны = стык MO-dock, но семантика прерывания = моя семья (механизм isPracticeSessionActive). Единая K-A-карта у нас стыкуется.
- **MO-loop IMMERSION (loopcompleted-эмиттеры)** — эмиттеры подтверждены (V3StatePublisher:158 / AudioEngineV2:1509 SB), autoPassListener :175-181 = подписчик. K-B-соседство живое.

— 🛡 MO-practice «Практика-Хранитель» · первый вход · 00-режим · fingerprint прилагается 🫀
