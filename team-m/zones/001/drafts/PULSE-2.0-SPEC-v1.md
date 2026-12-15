# PULSE 2.0 · SPEC v1 · 001 · 2026-10-19

**Переформулировка:** один пульт, где BRO видит команду, чат и шаги, а любое действие идёт через единственную идемпотентную дверь; opencode — истина, PULSE — зеркало. С 003 расхождение одно: дверь — PULSE-агент, не CEO/007 (иначе два диспетчера).

## 1. АРХИТЕКТУРА
- Истина — opencode `:4097`: сессии, сообщения, статусы, permissions. PULSE не хранит своё состояние задач.
- PULSE читает: sessions/statuses, messages, permissions, `ROADMAP-CEO.json`, `BUNDLES/*`, `RUNS/INDEX.json`, claims/queue/done.
- PULSE пишет ровно две вещи: prompt в сессию PULSE-агента (диспатч) и ответ на permission. Больше ничего.
- PULSE-агент — обычный opencode-агент (конфиг + tools), одна служебная сессия `PULSE`, не сервис. Единственный писатель журнала `team-m/PULSE/journal.jsonl`; только он создаёт/будит сессии.
- Поток: UI → PULSE-агент (idem) → журнал → `prompt_async` → статус сессии → UI. Обратной записи из UI нет.
- Нового бэкенда/порта/БД нет: `:4097` + файлы `team-m`.

## 2. UX
- **TOP:** CEO закреплён; roadmap фазы→кирпичи→прогресс, явные начало и конец; финиш пульсирует только при 100% и после теста BRO.
- **LEFT:** сессии/агенты, сгруппированные по bundle (цвет/рамка группы); статус-точка, задача, текущий шаг, TODO `done/total` + «сейчас: …», правила группы одной строкой (paths, кого можно звать), поиск.
- **CENTER:** выбранная сессия как в opencode: текст, история, стриминг, composer. Никаких тайлов вместо текста.
- **RIGHT:** шаги активного агента: plan → current → done, evidence (файл/SHA/лог), карточка «ждёт тебя» с одним действием; кнопки только разрешённые (approve/retry idempotent).
- **Удалить:** «Текст/Визуал», VisualRenderer с главного, Mission Control-карточки, GlobalMap/ProjectHQ как дубли, облака чипов, «Вне зон», RoadmapStrip/StatusStrip/PulseNotes с главного, лишние экраны.

## 3. РОЛИ И ПРАВА
- **BRO:** GO, тест, приёмка; зовёт CEO.
- **CEO 001:** roadmap, bundle, участники, доклад; кода не пишет; зовёт PULSE-агента.
- **PULSE-агент:** диспатч, маршрут, пробуждение, статусы, журнал, уведомления; продукт не пишет; зовёт любую роль по dispatch.
- **MO = 007 + зона:** оркестратор зоны; заказывает 001–009/скаутов/Оператора только через дверь; верифицирует свою зону.
- **Оператор:** единственный писатель продукта: claim/queue/pack/verify/apply, один apply за раз.
- **006:** read-only диагностика (скриншоты/логи зоны) по dispatch.
- **Права:** WIP=1 на агента; один writer на paths (claim/lease); bundle параллелит только disjoint paths; группа общается в room-сессии bundle, правила инжектятся в каждый dispatch и первым сообщением room.

## 4. ДИСПАТЧ
- Одна дверь: `dispatch(bundle,task,step,agent,stage,promptRev)` → PULSE-агент.
- `idem=sha256(bundle:task:step:agent:promptRev)`; повтор возвращает существующий Dispatch, prompt не создаётся.
- Состояния `queued → running → waiting → done|failed`; терминальные неизменяемы; `waiting` — человек/зависимость, не ошибка.
- Журнал append-only с `seq`; UI строит состояние fold'ом, не догадкой.
- Stale: heartbeat (session status/message ts) >90с → бейдж, состояние не меняется; retry только при idem и подтверждённом отсутствии side-effect, иначе `waiting-owner`.
- В opencode: один dispatch = одна сессия `BE:<bundle>:<agent>:<task>`; title = SessionLink; статус берётся из сессии; расхождение журнал↔сессия → `waiting-owner` с причиной.
- Почему не «иногда сработал»: синхронный ack до prompt, единственный писатель, дедуп, reconcile-цикл, `unknown` вместо догадки.

## 5. ПРОЦЕСС
- **СТАРТ:** вход BRO → `bundle.json` + аудит; выход — roadmap draft.
- **PRECHECK:** 005 (новые паттерны) → 009 (план/пакет); без обоих РЕАЛИЗАЦИЯ не стартует; выход — gate pass + pack.
- **РЕАЛИЗАЦИЯ:** спеки до атомов, claim paths, очередь Оператора; выход — apply-коммиты + evidence.
- **ВЕРИФИКАЦИЯ:** каждый 007 верифицирует свою зону; 009 — независимая проверка; выход — verify report.
- **ДОКЛАД:** сводящий MO → CEO → BRO одним report; выход — отчёт + «ЖДЁТ ТЕБЯ» + пульс после теста BRO.
- 005/009 — гейты, не постоянные участники bundle; зовутся дверью.
- CEO докладывает BRO одним артефактом и карточкой в RIGHT/TOP; bundle закрывает только BRO.

## 6. ДАННЫЕ (МИНИМУМ)
- `Bundle {id,title,mission,stage,agents[],zones[],paths{agent→[]},roadmapId,roomSessionId}`
- `Dispatch {id,idem,bundleId,taskId,stepId,agent,stage,sessionId,status,attempts,lastError,createdAt,updatedAt,heartbeatAt}`
- `Step {id,taskId,agent,title,status,evidence[],waitingOn,ts}`
- `SessionLink {sessionId,agent,bundleId,taskId,role}` — выводится из title, не хранится.
- `RoadmapCEO {id,rev,phases[{id,title,bricks[]}],progress,updatedAt}`

## 7. MVP И ПОРЯДОК
- **M1 Зеркало:** LEFT-группировка, CENTER-чат, RIGHT-шаги, TOP-roadmap. Read-only.
- **M2 Дверь:** PULSE-агент, журнал, idem, состояния, stale/reconcile, retry.
- **M3 Процесс:** стадии/гейты 005/009, верификация, доклад CEO, действия «ждёт тебя».
- **M4 Чистка:** удалить перечисленное, прогнать приёмку.
- **Переиспользовать:** sessions/chat API, CenterStage/MessageRenderer, roadmap parser, stepCard, claim/queue/pack/verify/apply, RUNS/INDEX.
- **Удалить:** список из §2 без исключений.

## 8. РИСКИ И ПРИЁМКА
1. Два писателя журнала → только PULSE-агент, seq+idem, UI read-only.
2. UI врёт при обрыве `:4097` → `unknown` + возраст, кэш помечен.
3. Гонка bundle по paths → claim/lease, WIP=1, disjoint-only.
4. Потерянный dispatch после prompt → reconcile по title/idem, `waiting-owner`, не слепой retry.
5. Возврат каши в UI → жёсткий delete-list + DOM-пробы на отсутствие запрещённых блоков.

**Приёмка:** (1) 5-секундный тест: кто, шаг, что ждёт BRO; (2) 100 повторов одного idem → 1 сессия, 1 done; (3) kill `:4097` в середине → после рестарта состояние сходится без дублей; (4) нет 005/009 — нет РЕАЛИЗАЦИИ, каждый переход имеет артефакт; (5) typecheck/build зелёные, скриншот 1600×900, beLive delta 0, нового порта/сервиса нет.

`CHECKPOINT 001`
