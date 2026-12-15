# PULSE 2.0 · SPEC v2 · 001 · 2026-10-19

**Переформулировка:** один пульт; opencode — истина; дверь — детерминированный PULSE-инструмент с durable-очередью, LLM — worker.

## 1. РЕШЕНИЯ ПО 20
- PS-01 ПРИНЯТО: gate-файл `PULSE/gates/<bundle>/<task>.json` `{bundle,task,phase,rev,pass,evidence,by}`; dispatch ≥ РЕАЛИЗАЦИЯ только при 005+009 pass и `rev=task.rev`, иначе `waiting-gate`.
- PS-02 ПРИНЯТО: `idem=sha256(bundle:task:step:agent:promptSha)`; `promptRev` — производная; `promptSha` в Dispatch.
- PS-03 ПРИНЯТО: title `BE:<bundle>:<agent>:<task>:<step>:<idem8>`; первый message `PULSE_DISPATCH` — единственная истина связи; нет header → `unknown`.
- PS-04 ПРИНЯТО: durable `queued→sent→delivered→running→waiting/done|failed`; reconcile по маркеру; kill между шагами не даёт вечного running/дубля.
- PS-05 ПРИНЯТО: PULSE только reject/defer; allow — человек в RIGHT, привязан к `dispatchId`; auto-allow запрещён.
- PS-06 ПРИНЯТО: `journal.lock/` mkdir + writer lease; append и seq под lock; PULSE — единственный писатель; UI флагует дубли/дыры.
- PS-07 ПРИНЯТО: `BUNDLES/INDEX.json` атомарно пишет 001/CLI; PULSE читает один файл; UI не делает readdir; неизвестный bundle → `UNASSIGNED`.
- PS-08 ПРИНЯТО: messages — данные; инструменты детерминированы; LLM-worker не может allow или dispatch; `/config` не читаем.
- PS-09 ПРИНЯТО: `callerSid` из tool-context; членство в `bundle.agents`; неизвестный caller → reject.
- PS-10 ПРИНЯТО с правкой: evidence `{kind,ref,sha256,verifiedBy}`; ref существует, sha совпадает; `verifiedBy != producer`; 009 проверяет 007/CEO.
- PS-11 ПРИНЯТО: M1 composer OFF; M2 composer через `PULSE kind:chat`; прямой `sendChat` — только debug.
- PS-12 ПРИНЯТО: claim того же агента → `held`; активный overlap → `conflict`; verify сверяет surface с claim.
- PS-13 ПРИНЯТО с правкой: room pinned на MO/CEO bundle, не на PULSE; префиксы `[agent]`; room не имеет dispatch-власти; `Bundle.rules` в каждом dispatch.
- PS-14 ПРИНЯТО механизм / ОТБИТО формулировка: inbox+heartbeat+depth+restart-resume; «PULSE не SPOF» неверно — единственный диспетчер by design, durability убирает потерю, не простой.
- PS-15 ПРИНЯТО: heartbeat = session event + tool state; порог по стадии; stale — бейдж.
- PS-16 ПРИНЯТО: `unknown` + возраст на каждой панели; last-known приглушён; poll/SSE раздельно.
- PS-17 ПРИНЯТО: терминальность per attempt; поздний done = `supersedes`; idle при open step = «молчит».
- PS-18 ПРИНЯТО: owner/deputy/deadline; `role.silent` → waiting; авто-проход запрещён; BRO — финальный.
- PS-19 ОТЛОЖЕНО: M1 — snapshot+tail+cursor; виртуализация по измеренному порогу.
- PS-20 ПРИНЯТО: `UNASSIGNED` + счётчик; progress=`done/(total−dropped−frozen)`; 0 → N/A; пульс после BRO.test.

## 2. F1 · DURABLE DOOR
- Два слоя: детерминированный PULSE-инструмент (validate → idem → journal/lock → `PULSE/inbox/<idem>.json` → prompt) + LLM-worker (маршрутизация/резюме; без tool не пишет).
- Content-idem: idem включает sha256 текста; повтор = существующий Dispatch, второй prompt не создаётся.
- Состояния: `queued|sent|delivered` — транспорт, `running|waiting|done|failed` — исполнение; терминальные per attempt.
- Маркер: первый message `PULSE_DISPATCH idem=<idem> {header}`; title только display.
- Reconcile: inbox ↔ сессии по маркеру; 204 без маркера после grace → `waiting-owner`.
- No blind retry: повтор только если маркера нет, assistant-turn нет, попытка помечена; иначе человек.
- Queue depth: счётчики по состояниям + возраст старейшего; worker берёт один item.
- SPOF: очередь на диске переживает рестарт; второй диспетчер не вводим.

## 3. F2 · AUTHORIZATION & GATES
- Gate 005/009: пишут только они, в `PULSE/gates/...`; PULSE читает; нет pass/stale rev/phase mismatch → `waiting-gate`.
- callerSid: из tool-context; неизвестный/не член bundle → reject; в UI видно, кто действует.
- Permission: PULSE reject/defer-only; allow — человек в RIGHT, карточка с `dispatchId`+`callerSid`+scope.
- Evidence: `{kind,ref,sha256,verifiedBy}`; ref в файл/commit/run; sha сверяется; verifiedBy != producer.
- Честность: схема доказывает существование/авторство, не истину; истину даёт независимый verifier + воспроизводимый ref.

## 4. F3 · IDENTITY & DISCOVERY
- Title: `BE:<bundle>:<agent>:<task>:<step>:<idem8>` — display; первый `PULSE_DISPATCH` — identity.
- SessionLink: из header, кэшируется; title не источник; legacy без header → `UNASSIGNED`.
- Discovery: `BUNDLES/INDEX.json` — единственный список; UI не листит каталоги.
- Crew: динамический из INDEX; фиксированных «6» нет; неизвестный → `UNASSIGNED`.

## 5. UX M1
- LEFT: группы bundle, статус, задача, текущий шаг, TODO done/total, правила, поиск; `UNASSIGNED` внизу.
- CENTER: зеркало выбранной сессии, текст/история/стриминг; composer OFF в M1; M2 — через PULSE kind:chat; прямой чат — debug.
- RIGHT: plan → current → done, evidence, «ждёт тебя» с одним действием; M1 read-only.
- TOP: CEO закреплён, roadmap фазы→кирпичи→прогресс, начало/конец; пульс только 100% + BRO.test.
- Удалить: «Текст/Визуал», VisualRenderer с главного, Mission Control-карточки, дубли GlobalMap/ProjectHQ, облака чипов, «Вне зон», RoadmapStrip/StatusStrip/PulseNotes с главного.
- 5-секундный тест: кто работает, шаг, что ждёт BRO, где конец.

## 6. M1/M2/M3
- M1 Зеркало: LEFT/CENTER/RIGHT/TOP + delete-list + INDEX + unknown/возраст. Блокеры: PS-03/07/16/20.
- M2 Дверь: PULSE-инструмент+worker, journal/inbox/lock, content-idem, состояния, маркер, reconcile, queue depth, permission reject-only, composer kind:chat. Блокеры: M1 + PS-02/04/05/06/08/09/11/14/15/17.
- M3 Процесс: gate 005/009, evidence/verification, claim/WIP, role-refusal, доклад CEO, «ждёт тебя». Блокеры: M2 + PS-01/10/12/13/18/19.
- Порядок: строго M1→M2→M3; M4-чистка растворяется в M1 и приёмке M3.
- Приёмка M1: 3/3 наблюдателя 5-секундный тест; 100% сессий в группе или UNASSIGNED; unknown+возраст; запрещённых DOM-блоков нет; build/typecheck; beLive delta 0.
- Приёмка M2: 100 повторов idem → 1 сессия/1 done; kill PULSE в полёте → resume без дубля; kill :4097 → состояние сходится; auto-allow 0; queue depth виден.
- Приёмка M3: нет 005/009 → нет РЕАЛИЗАЦИИ; evidence sha256; verifiedBy != producer; молчание роли → waiting; отчёт + пульс после BRO.test.

## 7. BRICKS
- Не удалять существующие. Добавить `PULSE2-SPEC-v2`, `PULSE2-M1`, `PULSE2-M2`, `PULSE2-M3`.
- 20 находок не заводить 20 кирпичами; они растворены в приёмке M1/M2/M3.
- Раскладка: PS-03/07/16/20 → M1; PS-02/04/05/06/08/09/11/14/15/17 → M2; PS-01/10/12/13/18/19 → M3.

## 8. ОТБИТО
- «PULSE не SPOF» — отбито: единственный диспетчер by design; durable-очередь убирает потерю, не простой; второй диспетчер = вторая дверь.
- «room pinned agent=room/pulse» — отбито: PULSE не автор контента; pin — MO/CEO bundle.
- «evidence исключает ложь 009» — отбито: схема доказывает существование/авторство, не истину.
- «title = SessionLink» — отбито: title display; identity — первый PULSE_DISPATCH.
- «heartbeat 90с универсален» — отбито: long tool/gates дают ложный stale; порог stage-aware.
- «виртуализация в M1» — отложено: snapshot+tail+cursor; включаем по метрике.
- «M1 composer off кроме PULSE» — решение: M1 off полностью; M2 через PULSE kind:chat; прямой sendChat — debug.

`CHECKPOINT 001-v2`
