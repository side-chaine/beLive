# 🗄 ОБЪЕКТ 6+7 · TAKES / RECORDING + QUEST / EXERCISES

**Разведчик:** explore · **Принято:** 007, 11.12 · ветка `pitch-solutions-2026-12-10` · READ-ONLY.
**Масштаб:** takes 25 файлов / 6 394 строки · exercises 28 / 3 770 · practice 3 файла.

---

## 1. Инвентарь

| Подсистема | Файлы (строк) |
|---|---|
| Takes · запись | `takes.recorder.ts` (201), `takes.recorder.bitrate.test.ts` (97) |
| Takes · мета/хранение | `takes.store.ts` (179), `takes.types.ts` (66), `takes.assets.ts` (106), `pin-semantics.test.ts` (95) |
| Takes · маршрутизация | `takes.duck.ts` (79), `takes.time.ts` (46) |
| Takes · воспроизведение | `hooks/useTakesPlayback.ts` (268) |
| Takes · хуки | `usePracticeInterrupt.ts` (135), `useTakeDelete.ts` (62) |
| Takes · waveform runtime | `live-trail-controller.ts` (256), `live-waveform-accumulator.ts` (200), `live-trail-renderer.ts` (234) |
| Takes · waveform config | `waveform-skins.ts` (101), `waveform-tier-config.ts` (112) |
| Takes · UI | `TakesPanel.tsx` (1671), `TakesControlStrip.tsx` (993), `TakesToolbar.tsx` (241), `TakeSlot.tsx` (233), `TakesCanvas.tsx` (209), `TakeControls.tsx` (77) |
| Exercises · store | `exercise.store.ts` (458) |
| Exercises · runtime/types | `exercise.runtime.ts` (143), `exercise.types.ts` (131), `exercise.scope-resolver.ts` (40) |
| Exercises · interruption | `exercise.interruption.ts` (180) |
| Exercises · recipes | `exercise.recipes.ts` (87) |
| Exercises · 7 генераторов | echo (67), fill-select (66), backing-ladder (144), tempo-ladder (137), trade (109), call-response (88) + index (22), generator.types (124), gen-id (7) |
| Exercises · UI | QuestEntrySurface (420), QuestCompletionMoment (195), ExerciseStrip (146), TempoSetupModal (125), RecipeCardPopover (17) |
| Exercises · тесты | 8 файлов, 134 теста; из них **94 теста проверяют одну функцию** `isExerciseExecutionLocked` |
| Practice | `practice-scenarios.ts` (368), `billy-action-runner.ts` (144), `practice-messages.ts` (48) |
| Practice/stores | `practice-session.store.ts` (504), `recording.store.ts` (137) |

---

## 2. Поток

### Запись тейка → training/final → хранение → показ

| Шаг | Факт |
|---|---|
| Триггер | клик по слоту `TakeSlot.tsx:38-50` → `TakesControlStrip.tsx:937-943` → `handleRecord` (`:137`) |
| Пре-ролл | `PRE_ROLL_SEC = 3` (`TakesControlStrip.tsx:81`); рекордер стартует ДО seek/play (`:183-203`); countdown `:207-283` |
| Store-запись | `startRecording` (`:287`) → `takes.store.ts:81-86` (пин блока) |
| Trim/late | `:291-303`; скрытые поля `__trimStartSec/__tempoRate/__takeKind` (`:326-328`); `lateStartOffsetSec` (`:331-332`) |
| Стоп | interval 100 мс (`:349-352`) + safety (`:356-359`) → `handleStop` (`:668-735`) |
| Blob/мета | `takeAssets.store` (`:696`) → `TakeMeta status:'processing'` (`:701-708`) → `finishRecording` (`:709`; `takes.store.ts:88-102`) |
| Декод | асинхронно `:710-729`: peaks(200) → `cacheDecoded` (`:719`) → `bumpAssetRevision` (`:720`) → `status:'ready'` (`:726`) |
| Классификация | генераторы пишут `takeKind`: tempo-ladder `training/final` (`tempo-ladder.generator.ts:108`), trade `training` (`trade.generator.ts:90`); читается только для rate при preview (`useTakesPlayback.ts:148-154`) и overwrite-guard (`TakesControlStrip.tsx:153-155`) |
| Хранение | in-memory `Map` (`takes.assets.ts:19-20`); очистка при смене трека `takes.store.ts:165-177` |
| Показ | peaks reference/compare (`TakesPanel.tsx:560-603`) → слои `TakesCanvas.tsx:109-116`; A/B `TakesPanel.tsx:105-108`; playback `useTakesPlayback.ts:102-232` |

### Упражнение → раунды → тейки

| Шаг | Факт |
|---|---|
| Вход | карточка `QuestEntrySurface.tsx:236-244` → `handleCardClick` (`:86-106`) → `startRecipe` (`exercise.store.ts:149-153`) → генератор |
| Активация | `startExercise` (`exercise.store.ts:155-203`), `roundCapture` init (`:159-170`) |
| Шаг/раунд | `advanceToNextStep` (`exercise.store.ts:205-293`) через `advanceExerciseCursor` (`exercise.runtime.ts:58-91`) |
| Триггер записи | `shouldTriggerRecord` (`exercise.store.ts:120`) → `TakesControlStrip.tsx:834-867` |
| In-flight раунды | continuation/first window `TakesControlStrip.tsx:520-563` / `565-643`, финализация `:389-506` |
| Слоты тейков | `slot:'next'` → `getNextEmptySlot` (`takes.store.ts:157-163`, жёстко 3 слота) |

---

## 3. Мёртвое / сиротское (grep-доказательства)

| Что | Где | Доказательство |
|---|---|---|
| `handleInFlightStop` + ref (~90 строк) | `TakesControlStrip.tsx:69,740-829,831` | ref только присваивается, нигде не читается |
| `RecipeCardPopover` | `exercises/components/RecipeCardPopover.tsx` | нет импортёров |
| `lastLoggedTakeIdRef` | `TakesPanel.tsx:201,286-315` | только присваивания |
| Пустой canvas-mount effect | `TakesPanel.tsx:461-464` | тело — комментарий |
| Дубль effect 2f | `TakesPanel.tsx:869-918` | побайтово равен 2d `:817-866` |
| Ветка `__reference__` | `useTakeDelete.ts:17,35-38` | `playingTakeId` никогда не получает это значение |
| `setPlayingTakeId` в API хука | `useTakesPlayback.ts:25,266` | потребители не деструктурируют |
| API контроллера только для тестов | `live-trail-controller.ts:108,221,230,239,246,253` | вызовы только в `.test.ts` |
| `takeAssets.has/size` | `takes.assets.ts:85-92` | нет вызовов |
| `mimeToExtension` | `takes.recorder.ts:29` | нет импортёров |
| `peaksReady` | `takes.types.ts:26`; пишется в `TakesControlStrip.tsx:453,480,705,726,787,814` | ни одного чтения |
| `lateStartOffsetSec` | `takes.types.ts:32`; `TakesControlStrip.tsx:331-332,439-444,698,778` | только лог `[SYNC]` |
| `TakeStatus 'recording'/'error'` | `takes.types.ts:7` | код ставит только `processing`/`ready` |
| Store-actions без вызовов | `exercise.store.ts:295,376,380` | только определения |
| `lockedSlot` | `exercise.store.ts:164,255` | не читается для authority |
| `repeatPass` — пустая заглушка | `practice-session.store.ts:435-438` | кнопка `PracticeSessionCard.tsx:179` ничего не делает |
| `random-blocks` | `practice-scenarios.ts:19` | отсутствует в `SCENARIOS` (`:104-231`) |
| `restoreActions` сценариев | `practice-scenarios.ts:51,96,175,227` | нигде не исполняется |
| `ScenarioMeta` | `practice-scenarios.ts:35,46` | ни одного чтения `meta` |
| `createPracticeAbortController` | `billy-action-runner.ts:142` | нет вызовов |
| Bridge-функции прерывания | `exercise.interruption.ts:128,156,177` | без вызовов |
| `getScenarioOptions` | `practice-scenarios.ts:259` | нет вызовов |
| `_onCompareModeChange` | `TakesControlStrip.tsx:36` | никогда не вызывается |
| `_visibility` | `QuestEntrySurface.tsx:40` | игнорируется |
| Ветка call-response в карточках | `QuestEntrySurface.tsx:97-98` | `special` не попадает в `visibleRecipes` (`:55-65`) |

---

## 4. Два записывающих контура

| Аспект | Глобальная запись (`recording.store`) | Takes (`takes.recorder` + strip) |
|---|---|---|
| Триггер | `PresenterDock.tsx:308-317` | `TakeSlot.tsx:38-50` / `TakesControlStrip.tsx:137` |
| Источник | экран + program capture audio (`recording.store.ts:32-35,43`) | только raw mic (`takes.recorder.ts:6,116`) |
| Формат | `video/webm;codecs=vp8,opus` (`recording.store.ts:71-73`) | `audio/webm;codecs=opus` / `audio/mp4` (`takes.recorder.ts:15-19`) |
| Битрейт | профиль performance (`recording.store.ts:29-30,77-78`) | жёстко 128 kbps (`takes.recorder.ts:44-51`) |
| Результат | скачивание `.webm` (`recording.store.ts:87-98`) | in-memory `takeAssets` (`takes.assets.ts:19-20`) |
| Состояние | `isRecording/duration` (`recording.store.ts:20-21,110-114`) | `isRecording/recordingSlot` (`takes.store.ts:57-58`) |
| CSS-атрибуты | не ставит | `data-recording-active/takes-recording` ставит только takes-events (`takes-events.ts:37-48`); от них зависят word-effects (`word-effects.css:509+`) |
| Пересечение | `stem-reactive.ts:43` читает ОБА флага; общий `micSource`; оба создают MediaRecorder | — |
| 🔴 Расхождение | В V3 `startRecording` молча выходит (`recording.store.ts:50-53`) уже после `getDisplayMedia` (`:32`): displayStream не остановлен, ошибки нет, UI не уведомлён | V3-путь micSource полностью поддержан (`takes.recorder.ts:93-108`) |

---

## 5. Магические числа (ключевые)

| Значение | Где |
|---|---|
| 3 слота | `takes.types.ts:43`, `takes.store.ts:159`, `TakesControlStrip.tsx:912` |
| Pre-roll 3 с; порог countdown 0.5 с | `TakesControlStrip.tsx:81,178,207` |
| 100 мс timeCheck | `TakesControlStrip.tsx:349,535,624` |
| Safety +5 с; listen-fallback +2 с | `TakesControlStrip.tsx:356,550,636`; `TakesPanel.tsx:1247` |
| Blob < 500 байт — мусор | `TakesControlStrip.tsx:422,763` |
| Retry 15×200 мс; advance `max(1000, dur+300)`; fallback 1500 мс | `TakesPanel.tsx:1060-1061,1098-1099,1114-1120` |
| Abort-message 3500 мс | `TakesPanel.tsx:90` |
| Auto-follow каждый 15-й кадр; progress ∈ [−0.05, 1.05] | `TakesPanel.tsx:691,673` |
| Peaks 500 (panel/canvas) vs 200 (strip) | `TakesPanel.tsx:577,601`; `TakesCanvas.tsx:42,52`; `TakesControlStrip.tsx:467,716,801` |
| Live-trail height 180 (жёстко); canvas min 120, padding 8 | `TakesPanel.tsx:369,387,437,374-377` |
| 384 бара, FFT 2048 (все 4 тира одинаковы) | `waveform-tier-config.ts:32-69` |
| `analyser.fftSize = 1024`, smoothing 0.1 | `takes.recorder.ts:132-133` |
| Skin `#ffa500`; outer alpha 0.45, inner width 0.42 | `waveform-skins.ts:37-80`; `live-trail-renderer.ts:166,171` |
| 128 000 bps; тестовый пол 96 000 | `takes.recorder.ts:44`; `takes.recorder.bitrate.test.ts:95` |
| Темп: шаг 0.05, старт 0.9; practice cap 1.0; bpm-ramp старт 0.8 | `tempo-ladder.generator.ts:61,71`; `practice-session.store.ts:230,354`; `practice-scenarios.ts:77,82` |
| Tempo-модалка 50–150, шаг 5 | `TempoSetupModal.tsx:61-63` |
| Trade: wait 3 с | `trade.generator.ts:61` |
| Guide vocal 0.25 | `exercise.runtime.ts:19` |
| Practice: totalPasses 4; suggestions slice(0,4) | `practice-session.store.ts:220,234`; `practice-scenarios.ts:367` |
| Задержка действий 500 мс | `billy-action-runner.ts:56,90` |

---

## 6. Имена моделей/агентов

| Факт | Где |
|---|---|
| LLM-имён (Claude/GPT/Sonnet/GLM/Qwen…) в `src/takes`, `src/exercises`, `src/practice` **нет** | grep по зонам — 0 |
| Номер агента в комментарии | `TakesPanel.tsx:657` — «006/TASK-010» |
| Номер агента в доке | `docs/architecture/takes-system.md:10` — «Agent 007» |
| Персона | `practice/billy-action-runner.ts:2` — «Billy Action Runner» |
| Имена моделей в team-m | `team-m/CHANNEL-quest.md:3` «GLM 5.3»; `:6,:15,:68` «GPT»; `:27` «006» |
| Владелец спеки | `team-m/BILLY-EAR-QUEST-SPEC-v1-2026-11-30.md:3` «702» |

---

## 7. Сверка доков с кодом

| Утверждение дока | Код |
|---|---|
| «Default learner popover = stable-2 only», smoke hidden (`takes-system.md:145,879-881`) | `QuestEntrySurface.tsx:55-65` показывает stable(2)+smoke non-hidden(3) = 5 карточек; `visibility` игнорируется (`:40`) |
| «Repository contains full recipe library (5 recipes)» (`takes-system.md:892`) | 7 рецептов (`exercise.recipes.ts:79-87`); `exercises-system.md:4` сам говорит «7 recipes» |
| «not session-only» (`takes-system.md:416`) vs «Recording remains session-only» (`:867`) | In-memory Map + очистка при смене трека (`takes.assets.ts:19-20`; `takes.store.ts:165-177`) — **второе верно** |
| Карта файлов (`takes-system.md:225-232`) | не упомянуты `takes.time.ts`, `takes.duck.ts`, `hooks/`, `waveform/` — фактически ключевые |
| Ссылки (`takes-system.md:19`, `practice-experience-layer.md:5`) | `pitch-integration-report.md` и `quest-scenario-system.md` отсутствуют |
| «7 recipes, generator architecture, RoundCaptureState, CompletionMoment, ScenarioMixOverride» (`exercises-system.md:4`) | совпадает |
| «Take cards (slots 0-5)» (`practice-experience-layer.md:73`) | 3 слота (`takes.types.ts:43`) |
| Practice-док (2024) | не описывает фактический слой `practice-session.store.ts` + `practice-scenarios.ts` (Wave G) |
| `CHANNEL-quest.md:27`: TakesPanel:1486, TakesControlStrip:212 | фактически `TakesPanel.tsx:1456-1479`, `TakesControlStrip.tsx:208` |
| Ear-quest spec | реализации нет: в src нет ear-quest/blind-pairs; `octFlag` живёт только в питч-песочнице |

---

## 8. Топ-риски

| # | Риск | Где |
|---|---|---|
| R1 | V3: глобальная запись молча выходит, display-stream остаётся живым, ошибки нет | `recording.store.ts:32,50-53` |
| R2 | In-flight/round finalize теряет `tempoRate/takeKind` и не делает `bumpAssetRevision` | `TakesControlStrip.tsx:445-456,488` vs `:701-708,720` |
| R3 | Двойная authority фазы `pre-recording → recording` | `exercise-events.ts:27-38`; `TakesControlStrip.tsx:530,615` |
| R4 | Три почти одинаковых commit-пайплайна уже разошлись | `TakesControlStrip.tsx:389-506,668-735,740-829` |
| R5 | FFT mismatch: analyser 1024, scratch 2048 → хвост не обновляется | `takes.recorder.ts:132`; `waveform-tier-config.ts:35`; `live-trail-controller.ts:61` |
| R6 | `rampMs` молча игнорируется — плавный fade вокала не работает | `takes.duck.ts:14-18`; `TakesControlStrip.tsx:260` |
| R7 | Session-only: тейки исчезают при смене трека/перезагрузке | `takes.assets.ts:19-20`; `takes.store.ts:165-177` |
| R8 | Smoke/special-политика нарушена | `QuestEntrySurface.tsx:40,55-65` |
| R9 | Playback-функции висят на объекте store вне state | `useTakesPlayback.ts:246-260`; `TakesPanel.tsx:1087` |
| R10 | Дубль prep-context effect дважды пишет громкости | `TakesPanel.tsx:817-866,869-918` |
| R11 | 1671-строчный `TakesPanel` = UI + оркестрация + playback + canvas | `TakesPanel.tsx:710-1385` |
| R12 | Кнопка «повтор прохода» — no-op | `PracticeSessionCard.tsx:179`; `practice-session.store.ts:435-438` |

**Кандидаты на удаление:** `handleInFlightStop`+ref · `RecipeCardPopover.tsx` · дубль effect 2f · `lastLoggedTakeIdRef` · ветка `__reference__` · `mimeToExtension` · `takeAssets.has/size` · `peaksReady`/`lateStartOffsetSec` · `random-blocks` · `restoreActions`/`ScenarioMeta` · `createPracticeAbortController` · bridge-функции прерывания · `getScenarioOptions` · `setRoundCapture`/`setRoundCaptureLockedSlot`/`skipStep` · 4 дублирующих guard-теста → один параметризованный · 4 идентичные waveform-конфигурации → одна.
