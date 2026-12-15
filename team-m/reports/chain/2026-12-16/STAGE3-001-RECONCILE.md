# 001 · RECONCILER · ОТВЕТ НА АТАКУ 002

Все замечания 002 проверены по исходникам/отчётам чтением. Ниже — приём/отклонение по каждому удару, обновлённый вывод и остаток NOT-VERIFIABLE.

## TASK-01 · WHOLE-VOICE-RENDER-TRACE

**У1 (whole-окно по ref) — ПРИНЯТО.** `session-viewport.ts:74-76` берёт `[-0.3, tMax+0.3]`; `PitchCanvas.tsx:380` — `tMax` = последний кадр `p.data.ref` (`[]`→0); в `vp.tick` идёт только `tMax` (`:425`), `dur`/`getDur` в вьюпорт не передаётся (`:515` — только в `draw`). `RehearsalRail.tsx:47,87-89` действительно даёт `voice-only`. Сверх 002: при пустом `p.data.ref` и полном F1 окно всё равно `[-0.3,0.3]` — `f1Range` (`:407-415`) влияет только на вертикаль/hold, не на горизонталь whole. Патч-концепт (`tMaxDra=max(ref,voice,dur)`) — в план правок, не в эту сессию.

**У2 (alpha 0.16 мёртв) — ПРИНЯТО.** `PitchCanvas.tsx:1461` ставит 0.16, но `notes-render.ts:47` жёстко `globalAlpha = 0.8` для voice и `:49` сбрасывает в 1; `coarse` body=5 (`:35`); `buildNotes` вызван без opts (`:1462`) → дефолт `QUANT_PORT.confFloor=0.5` (`notes.ts:21`), тогда как линия — `meta.confFloor=0.12`; `toSeg` для Voice ставит `source:'ref'` (`:1441`). Формулировку «кирпичи — приглушённый фон» снимаю.

**У3 + УСИЛЕНИЕ — ПРИНЯТО частично.** Смена стиля рвёт run (`PitchCanvas.tsx:1407-1408`), контраст compact/whole не опровергает, а требует замера; зонд `__pviz.selfTest()` (`:565-566`) + `__pvizDraw` (`:1581-1596`) реально считают `runs/edges/notesOut` без нового кода. `accept7-no-glue` (`:1686`) на бридже вакуумен: `st=stepSec=1000/1000=1 с` (`PitchVizBridge.tsx:309`). Отклоняю только жёсткость «условие не доказано ⇒ PASS не выполнен»: PASS допускает «данных мало + минимальное измерение» — оно и остаётся.

**Обновлённый вывод.** «Отдельного whole-поломанного рендера» по-прежнему не видно, но у дефекта минимум 3 слоя: (а) фрагменты от null-кадров (`core.ts:58`, 730/1313 null); (б) кирпичи с alpha 0.8 + квантовка в midi + confFloor 0.5 — вероятные «ступени»; (в) отдельный сценарий «в самом начале»/пустое полотно при `ref` короче `voice` или пустом (`tMax` только по ref). Приоритет — (б)+(а) для shown OWNER сессии, (в) — отдельный баг вьюпорта.

**NOT-VERIFIABLE:** доминирование слоёв в пикселях; распределение `conf/vetoReason`; фактический `presentationMode`; реальный `W/fpp`. **Минимальное измерение:** в существующем DEV-зонде на том же буфере снять `__pviz.selfTest()` (`drawn.runs/edges` по track), `__pvizDraw` (`w0/w1`, `byTrack`, `notesDrawn`), `__pvizStore.getState().voice` (гистограмма null и `conf<0.12`); файл — отчёт TASK-01, без правок кода.

## TASK-02 · VOICE-RENDER-REFERENCE-DESIGN

**У1 (предикат Voice без `source`) — ПРИНЯТО.** `contract.ts:28-35` (`VoiceFrame`) не имеет `source/unconfirmed/residue`; `toSeg` (`PitchCanvas.tsx:1441-1443`) подставляет `source:'ref'`; `useLivePitchFeed.ts:277-282,290-293` выбрасывают `source` у blind. Предикат для Voice: `f0Cents!==null && conf>=confFloor && vetoReason!=='scream'` (как `voiceStyleOf`, `core.ts:185-187`). Расширять `VoiceFrame` = менять golden-модуль бриджа → только отдельным GO.

**У2 (generation не наблюдаемо) — ПРИНЯТО.** `filterByGeneration` уже в `bridgePublication` (`PitchVizBridge.tsx:167`); `toVoice`/`toPresentation` не заполняют `generation` (хотя поле есть, `contract.ts:34`). Условие сегмента: `Δt > gapLimit` или немонотонный `t` + no_pitch/silence; generation — только там, где поле реально есть (bridge-voice), иначе убрать из критерия.

**У3 (один painter vs migration, fpp) — ПРИНЯТО.** `fpp` считается от `stepSec` (`PitchCanvas.tsx:1165`), на бридже `stepSec=1 с` → `fpp≈0.02-0.06`, envelope не включается; в контракт: `fpp = span / median(Δt) / W`. `paintF1Reference` (`:1171-1346`) — отдельная функция; честно фиксирую «2 painter'а с общим ядром сегментации» либо явный перевод F1. Тест №1: исключить `split` (`voicePanelModel`, `:744`).

**УСИЛЕНИЕ — ПРИНЯТО.** Инварианты `accept7-no-glue` (`:1686`), `bug4-no-edge-over-seam` (`:1687`), `uncertain-not-solid` (`:1715-1719`), `port-conf-floor` (`note-checks.ts:95`) сохранить или дать замену в migration scope.

**Обновлённый вывод.** Контракт «сегменты → LOD-рендер → один X(t)» остаётся; правки: Voice-предикат по имеющимся полям, разрыв по времени/монотонности вместо generation, `fpp` по медиане Δt, явные 2 painter'а и приёмочные инварианты в scope.

**NOT-VERIFIABLE:** реальная производительность агрегации (не запускалось); фактический `W` и `fpp` в whole. **Минимальное измерение:** запись `__pvizDraw.w0/w1`+`W`+`span` на той же сессии; бенч чистой функции на 100k синтетических кадров — отдельным GO.

## TASK-03 · QG-F1-V0.2-REVIEW

**У1 (M4: frameSize 2048/hop 1024) — ПРИНЯТО.** В golden `opts.frameSize=2048, hopSize=1024`; `DRAFT:34` — `timeSec=(i+1)*1024/48000`; `DRAFT:41` «≥2 кадров (≥42.7 мс)» смешивает 2 хопа (42.7 мс) и покрытие двух 2048-окон (85.3 мс). В pre-reg задать формулу длительности события (`n*hop` или `(n-1)*hop+frameSize`) и пересчитать 42.7/64.

**У2 (CTRL-01..03 двойного использования) — ПРИНЯТО.** `DRAFT:95-97` = те же окна, что `DRAFT:138`; baseline `DRAFT:125-136` считается по всей песне. В pre-reg: primary-метрики «минус окна CTRL-01..03» + отдельный отчёт «с CTRL»; в schema — `excludedWindows`.

**У3 (знаменатели/маргины) — ПРИНЯТО.** `DRAFT:34` уже фиксирует базу frame-метрик = спаренные voiced-кадры; пробел — знаменатель событий и missing-политика. Добавляю таблицу «M1–M10 → числитель → знаменатель → missing-политика», численные non-inferiority margins для M5/M6/M1, поправку на множественность по всем семействам (не только SYN).

**УСИЛЕНИЕ (M7/reference-line) — ПРИНЯТО, NOT-VERIFIABLE снят.** Прочитано: `reference-line.ts:67-72` (`gapMs:200`, `markerThresholdCents:180`), `reference-line-feed.ts:100-126` (`gapAtPoint` → на первом voiced после гэпа `f0Cents=null, source='none', vetoReason='line-gap'`). Правило в pre-reg дословно с `file:line`.

**Обновлённый вывод.** v0.1 — каркас, не контракт; v0.2 обязателен с 5 закрытыми дырами (длительность события, CTRL-окна в primary, таблица знаменателей+missing, margin'ы+mult-testing, M7-правило из кода).

**NOT-VERIFIABLE:** числа baseline пересчитаны не мной (взяты из `DRAFT:121-140`); `SYN/HELD` не существуют как файлы. **Минимальное измерение:** один прогон baseline-скрипта с SHA (`053f32f9…`) и утверждённый §8-решения OWNER (генератор, пороги, held-out).

## TASK-04 · YIN-N01-N02-N03-CAUSAL-REVIEW

**У1 (период блока 2048, ×2) — ПРИНЯТО, моя ошибка.** `yin-processor.js:19` `_size=2048`, `_analyze()` раз в 2048 (`:80-85`), комментарий `:9` ~21.5 Hz@44.1k. Значит 4 записи кольца = `4*2048/sr` = **170.7 мс@48k / 185.8 мс@44.1k**, типично 2 блока ≈85-93 мс (не 85-93 макс/43-46 тип). `YinDetector(2048)` + `setInterval 46` (`pitch-engine.ts:174,180-185`) — та же величина. Ожидания MED-01/SYN-08 пересчитать на 2048/sr.

**У2 (матрица V1/V2/prod) — ПРИНЯТО.** `createPitchEngine.ts:18`: прод → V1; DEV → V2. Матрица: прод-mic = `yin-processor` (N-01/02, N-03 нет); прод-vocal = `YinDetector` (N-01/02, N-03 нет); DEV-mic = `pcm-capture` (`PitchEngineV2Adapter.ts:585-588`, N-03); DEV-vocal = `pitch-core-v2` без YIN-медианы (grep adapter/core — совпадений нет; полный файл ядра не прочитан). Приоритет N-03/N-02/N-01 верен для DEV-пути OWNER (`localhost`+golden `env:DEV`), но для прод-артефакта переворачивается.

**У3 (N-03 спавл + дыра) — ПРИНЯТО.** `pcm-capture.processor.js:20-22` ранний `return` без сброса `_filled/_buf/_blockStartFrame` → блок склеен из до- и после-разрыва, метка старая (`:26-29`); `PitchVizBridge.tsx:380` отбрасывает `tContent<=last` → дыра в Voice. В тест N-03 добавить «блок не содержит сэмплов до разрыва»; триггер `!input[0]` — помечен «если достижим».

**УСИЛЕНИЕ (количественный N-02) — ПРИНЯТО.** При `_medW=5` (`:40-43`) медиана выходит из старого значения только на 3-м новом voiced (`_median`, `:197-208`) → до 3 периодов блока ≈128-139 мс ложной высоты (42.7/46.4 мс ×3) до фикса; вписать в SYN-08 как before.

**Обновлённый вывод.** N-01/N-02 статически подтверждены (V1-путь), N-03 — в V2-mic (`pcm-capture`); ни один не объясняет offline 8.69% (F1 идёт через `yin-core.computeCmnd` + `stabilizeFrames`, медианы нет). Приоритет условный по пути, не абсолютный.

**NOT-VERIFIABLE:** runtime-величины/частота; достижимость `!input[0]` в Chrome; полный `pitch-core-v2.ts`. **Минимальное измерение:** read-only счётчик в DEV-уже-логируемых `S2LOG`/`blockIndex` (или unit-фикстуры MED-01..03 по GO); дочитать `pitch-core-v2.ts` целиком.

## TASK-05 · PHASE3A-REMAINDER-CLOSURE

**У1 (11 модулей, включая PitchVizBridge) — ПРИНЯТО.** `golden-04-offline-v2.json` `producer.treeId.modules` и `META.md:8-19` подтверждают 11 имён: useLivePitchFeed, upcoming-notes, yin-core, createPitchEngine, PitchEngineV2Adapter, pitch-core-v2, config, **PitchVizBridge.tsx**, pitch-engine, reference-line-feed, reference-line. Выписываю все 11 в реестр.

**У2 (сверить SHA по отчётам) — ПРИНЯТО и ИСПРАВЛЯЮ СЕБЯ.** `META.md:6,9-19` даёт tree-SHA (`useLivePitchFeed c8777aec`, `reference-line-feed 28dfbf2c`) и served-SHA (`b367e54f`, `5637a970`). Но по брифингу текущий `PitchVizBridge.tsx = c892a372…`, а golden = `5d242130…` ⇒ **расхождение уже есть и у PitchVizBridge**, не только у adapter (`7957719a→c997d79d`, OWNER CONFIRMED). Мой тезис «10/11 = golden» неверен: подтверждённо ≥2/11 отличаются; текущие SHA остальных 9 в брифинге не даны → NOT-VERIFIABLE, а не «не могу». Разделяю: «нет bash» (пересчёт 9 файлов) vs «нет данных» (окна/рантайм).

**У3 (§8 QG OPEN блокирует P4) — ПРИНЯТО.** `DRAFT:168-175` — 6 решений (генератор, пороги, held-out, корпус, STAB-01, Phase 3b). Добавляю строку «QG v0.2 §8 — OPEN, владелец OWNER/CEO, блокирует P4/генератор/HELD».

**УСИЛЕНИЕ («кто перезапрашивает») — ПРИНЯТО.** `SWODNY:14,73-75` подтверждает: `reactCommit/displayDelivery` = B3 `preCallSourceObserved`; `stats.det` полного стема — excerpt. Новый столбец «не закрывается этим отчётом / кто и что запрашивает» (006 → новое окно/браузер, не артефакт).

**Обновлённый вывод.** P0–P3 = ACCEPT только для исходного снимка; зафиксирован **второй дрейф** (`PitchVizBridge`), требующий OWNER CONFIRMED/записи в реестр до любых дальнейших правок. Ничего не переведено в PASS из косвенных данных.

**NOT-VERIFIABLE:** текущие SHA 9 из 11 файлов; реальные прогоны/окна. **Минимальное измерение:** один read-only `sha256sum` 11 путей от 007/006 → таблица «golden / текущий / OWNER-статус»; без правок кода.

## TASK-06 · SYSTEM-WIDE-ROADMAP-AND-RISK-REVIEW

**У1 (зона A не безопасна) — ПРИНЯТО.** `META.md:9,18` + `golden-04`: `useLivePitchFeed.ts` и `reference-line-feed.ts` лежат в `components/pitchviz/` и входят в 11 golden-модулей. Заменяю глоб на явный список разрешённых не-golden файлов: `PitchCanvas.tsx`, `notes.ts`, `notes-render.ts`, `core.ts`, `session-viewport.ts`, `PitchFullscreen.tsx`, `RehearsalRail.tsx` (+ новый модуль); запрещено всё из 11 списка.

**У2 (F1 не использует med7nc) — ПРИНЯТО, исправляю зависимость №1.** `f1-source.ts:169` = `stabilizeFrames`, F1-путь: `analyzeVocalsFrames` (`upcoming-notes.ts`, golden) → `stabilizeFrames` → `buildContour`. `applyReferenceLine` вызывается в `useLivePitchFeed.ts:336,538` (live-ref, и по `_offlineFrames` из `analyzeVocalsFrames`, `:379` → med7nc), но не в F1-рендере (`paintF1Reference`, `:1474-1476`). Общая точка A↔F1 = golden-файлы `useLivePitchFeed.ts`/`upcoming-notes.ts`, а не `med7nc` в F1.

**У3 (risk R6 DIRTY/007Git) — ПРИНЯТО.** В golden `producer.treeId.dirty:455` (`note: dirty-файлы`), `META.md:6`: served≠tree SHA. Добавляю R6: любой `checkout/stash/reset/branch switch` 007Git ломает верифицируемость TREE-ID/golden SHA; вероятность средняя, урон высокий; до регистрации SHA — только read-only git; владелец 007Git, контроль 007.

**УСИЛЕНИЕ (порядок baseline) — ПРИНЯТО.** Меняю execution order: (0) OPTIMUS read-only baseline ДО фикса A → (1) решение по TASK-02 + малый фикс A в не-golden файлах → (2) QG v0.2 pre-registration → (3) закрыть Phase 3a остатки/errata → (4) после QG — detector/Phase 3b.

**Обновлённый вывод.** «Широкий фронт» сохраняется, но безопасная зона A сужена; добавлен R6 и второй дрейф `PitchVizBridge`; порядок исправлен так, чтобы baseline был «до».

**NOT-VERIFIABLE:** фактические цифры OPTIMUS; состояние 007Git/N-9 (только сводки брифинга); текущие SHA 11 модулей. **Минимальное измерение:** read-only `sha256sum` 11 модулей + существующие артефакты OPTIMUS/007Git; новых прогонов не требует.
