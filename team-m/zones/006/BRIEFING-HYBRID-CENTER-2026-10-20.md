# BRIEFING · PULSE HARNESS 2.0 · HYBRID CENTER

**Дата:** 2026-10-20  
**Статус:** Этап A–D. Кода не трогаю до согласования модели.  
**Цель:** один state-driven центр: `Chat / Timeline / ReportCard / Waiting / Blocked / Deep`.

---

# A. АУДИТ ФАКТОВ

## A1. Что уже есть

| Компонент / файл | Что реально делает | Ограничение |
|---|---|---|
| `src/panels/CenterStage.tsx` | история сообщений через `api.messages`, SSE live, оптимистичные сообщения, composer через door | **message-driven**, не знает run/assignment/step; центральное состояние отсутствует |
| `src/panels/MessageRenderer.tsx` | `TextMsg`; ReportCard, если `text.length > 500` или есть contract labels | эвристика, не связана с run/done; report может выглядеть готовым без проверки |
| `src/panels/StepsPanel.tsx` | задача, roadmap, run, `foldJournal`, lines/current, state-card, details | это **правая рельса**, не центр; логика не переиспользуется центром |
| `src/panels/StepCard.tsx` | журнал run: шаги, evidence, live | вторичный компонент; не является timeline |
| `src/panels/StatusStrip.tsx` | `obrazOf` → состояние агента: reading/writing/thinking/stuck/cracked | не является mode-машиной; только полоса |
| `src/lib/obraz.ts` | `STUCK_MS = 180_000`; stuck только при `tool.state=running` > 3 мин | «молчит» ≠ «застрял»; это уже правильно |
| `src/state/liveBridge.ts` | `agentState`: busy/retry/waiting/idle; `linkState` | `waiting` = permission pending, не assignment waiting |
| `src/lib/runJournal.ts` | `RunEvent`, `run.json`, `events.jsonl`, `foldJournal` | шаги/current есть; **elapsed шага** нужно считать из `ts` start/done |
| `src/lib/missionData.ts` | `RUNS/INDEX`, `TaskView`, buckets `working/waiting/next`, roadmaps, assignments | данные уже богаче, чем использует центр |
| `team-m/RUNS/INDEX.json` | claims/queue/done/runs | SSOT прогонов |
| `team-m/RUNS/<id>/run.json` + `events.jsonl` | факт выполнения | SSOT событий |
| `team-m/ROADMAP-<agent>.json` | план шагов | план ≠ факт |
| `team-m/PULSE/ASSIGNMENTS.json` | назначения CEO, `agentState` | статусы ограничены active/done; нет явного waiting/blocked |
| `team-m/zones/006/REPORT-CONTRACT.md` | 4 поля отчёта | контракт есть, но ReportCard не связан с run/done |

## A2. Источники истины

```text
Кто/что работает     → sessions + statuses (liveBridge)
Назначение           → ASSIGNMENTS.json + assignmentOfAgent
План шагов           → ROADMAP-<agent>.json
Факт шагов           → RUNS/<runId>/events.jsonl (seq, ts, step.*)
Текущий шаг          → foldJournal.current
Завершение           → done/result.json + run.done/step.done
Связь                → linkState (health/SSE)
Отчёт                → сообщение с contract labels + evidence
Полный лог           → events.jsonl / сообщения
```

## A3. Что уже поддерживается кодом

- реальные шаги и current step (`foldJournal`);
- evidence у шага;
- failed/waiting step;
- план и brick;
- runId из claim/done;
- assignment;
- report contract;
- полный лог;
- abort сессии;
- честный `stuck` по tool >3 мин;
- `prefers-reduced-motion` уже учитывается в CSS.

## A4. Где сейчас ложь / риск (P0)

1. **`Создать назначение` и `Открыть карту` — визуальные кнопки без handlers.**  
   Файл: `StepsPanel.tsx:176-180`. Это ровно то, что бриф запрещает: фиктивное действие.  
   **До реализации:** либо подключить, либо скрыть/пометить disabled с причиной.

2. **`ReportCard` появляется эвристикой.**  
   `MessageRenderer.tsx`: `text.length > 500 || contract` → карточка. Нет связи с `done/result.json`.  
   **Риск:** отчёт выглядит подтверждённым, хотя run не завершён/не applied.

3. **Центр не знает run/assignment.**  
   `CenterStage` показывает сообщения, а шаги/current живут только в `StepsPanel`. Два разных представления одного процесса.

4. **`useAgentLink` вызывается дважды.**  
   `AppShell` + `CenterStage` (наш визуальный шаг). Дублирует опрос `RUNS/INDEX`.  
   **Fix:** передавать `sessionLink` из AppShell или один shared selector.

5. **`waiting_user` не явное состояние.**  
   `agentState.waiting` = permission pending; `TaskView.bucket=waiting` = ждёт Босса; это разные вещи. Нужна сборка.

6. **`stalled` нельзя выводить из тишины.**  
   Сейчас правильно: только tool running >180s. Бриф это подтверждает. Не менять.

## A5. Чего не хватает

- единого `CenterSnapshot` (mode + task + run + steps + current + report + unknown);
- timeline-компонента;
- явных `waiting_user` / `blocked` view;
- связи report с `done/result.json`;
- per-step elapsed (можно вычислить из `ts`, новый контракт не обязателен);
- реальных действий в report/action-card.

---

# B. МОДЕЛЬ СОСТОЯНИЙ

## B1. `CenterMode`

```ts
type CenterMode =
  | 'chat'          // нет активного run/assignment
  | 'working'       // есть открытый run/step, агент работает
  | 'waiting_user'  // нужно решение/право/подтверждение
  | 'blocked'       // step.failed / link down / assignment failed
  | 'report_ready'  // run завершён + contract report + evidence
```

`deep` — не mode, а **overlay/drawer** (логи).

## B2. Приоритет (первое совпадение)

1. `link down` → `blocked` с причиной «связи нет» (не «агент упал»).
2. `step.failed` / `run.failed` / `assignment.agentState.status=failed` → `blocked`.
3. `permission pending` / `TaskView.bucket=waiting` / assignment pending user → `waiting_user`.
4. `report_ready`: contract report **и** (`done.applied` **или** `run.done` **или** assignment.done) → `report_ready`.
5. `runId` + (`current` или `session busy/retry`) → `working`.
6. иначе → `chat`.

## B3. `stalled` — флаг, не mode

```text
working + tool.running + now - tool.start > 180s → stalled=true
```

Показывать:
- «инструмент X работает 4 мин»;
- abort;
- не писать «завис», если нет running tool.

## B4. Truth map

| Поле | Источник | Если нет данных |
|---|---|---|
| mode | derived | `chat` / `blocked` причина |
| task | assignment/index/roadmap | «задача не привязана» |
| steps | roadmap + fold | «шаги не заданы» |
| current | fold.current | «нет открытого шага» |
| elapsed | run.startedAt / step start ts | «—» |
| evidence | event.evidence / report | «НЕ ПРОВЕРЕНО» |
| report | contract message + done | «отчёт не готов» |
| actions | реальные handlers | disabled + причина |

---

# C. МИНИМАЛЬНЫЙ ПЛАН

## C0. Санитария до UI

- Убрать/скрыть фиктивные `Создать назначение`/`Открыть карту` или подключить.
- Убрать duplicate `useAgentLink` из CenterStage; получать link из AppShell.
- Вынести `isContractReport(text)` из MessageRenderer в lib.

## C1. `useCenterSnapshot(link)`

Один hook, без нового store:

```text
assignment + task + runId + roadmap + run + fold + lines + current
+ report message + done/result + linkState + agentState
→ { mode, agent, task, steps, current, elapsed, report, evidence, unknown, stalled }
```

- композиция `useMissionData`, `useAssignments`, `loadRun`, `loadRoadmap`;
- `StepsPanel` и `CenterStage` используют один snapshot;
- не дублировать правду в Zustand.

## C2. `CenterStage` → switch

```text
chat          → текущая лента + composer
working       → TimelineView
waiting_user  → WaitingView
blocked       → BlockedView
report_ready  → ReportView
```

- composer остаётся в `chat`; в `working` — только abort/стоп, не пустой composer.
- `Deep` — кнопка «Показать полный лог» → drawer с `StepCard`/events.

## C3. `TimelineView`

- вертикальный список `lines` (done/active/waiting/failed/pending);
- current step + «идёт N мин»;
- elapsed assignment;
- evidence для done;
- stalled banner только по правилу;
- activity pulse — маленький, не орб;
- prefers-reduced-motion.

## C4. `ReportView`

- переиспользовать `ReportCard`;
- добавить evidence/риски/следующий шаг из contract;
- кнопки только реальные:
  - `Принять результат` — только если есть apply-handler и `done.status !== 'applied'`;
  - `Открыть детали` — drawer;
- иначе disabled + причина.

## C5. `WaitingView` / `BlockedView`

- что именно нужно;
- почему нельзя продолжить;
- варианты;
- последствия;
- никакого «продолжить» без реального действия.

## C6. `Deep`

- existing `StepCard` + raw `events.jsonl`/messages;
- collapsible; не влияет на layout центра.

## C7. Что не делаем

- не добавляем новые постоянные панели;
- не делаем шесть отдельных экранов;
- не вводим новый store;
- не показываем фейковые проценты/CPU/RAM/tokens;
- не анимируем орб как главный контент.

---

# D. КРИТЕРИИ ПРИЁМКИ

## D1. Working

- есть run + `step.started`;
- Timeline показывает done/current/pending;
- current = `fold.current`;
- elapsed считается из события;
- нет процента, если нет `done/total`;
- session busy/retry отражена честно.

## D2. Report

- contract report + `done.applied`/`run.done`;
- ReportCard показывает 4 поля + evidence;
- нет «Принять», если handler отсутствует;
- «Показать полный лог» работает.

## D3. Waiting

- permission pending или task waiting;
- видно, что нужно от Босса;
- нет ложного «работает»;
- варианты не выдуманы.

## D4. Blocked

- step.failed/link down;
- причина и путь продолжения;
- анимация остановлена;
- abort доступен только если есть сессия.

## D5. Idle

- нет run/assignment;
- чат + composer;
- «Свободен»;
- нет фейкового timeline.

## D6. Stalled

- tool running >180s;
- «застрял» + длительность + evidence;
- тишина без running tool **не** даёт stuck.

## D7. Нет данных

- missing roadmap/run → «нет данных»/«не прочитано»;
- никаких выдуманных шагов/процентов.

## D8. Deep

- полный лог открывается и закрывается;
- не ломает layout;
- не становится источником истины.

---

# E. РЕШЕНИЯ, КОТОРЫЕ НУЖНЫ ОТ БОССА

1. `Создать назначение` — подключаем к door или скрываем до реализации?
2. `Принять результат` — какой реальный apply-handler? Если нет, кнопку не показываем.
3. `waiting_user` — считаем permission pending + task waiting одним mode или двумя?
4. Где живёт `deep`: drawer справа или full-screen overlay?
5. Нужен ли mode-switch вручную или только автоматически по состоянию?

---

**Итог:** центр уже имеет все данные, но не имеет единой state-модели. Минимальный путь — не переписывать UI, а собрать `useCenterSnapshot`, переключить центр по mode и переиспользовать существующие ReportCard/StepCard/events. Сначала C0-санитария, потом Timeline, потом Report, потом Waiting/Blocked.
