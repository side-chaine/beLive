# HARNESS-BOOST · 005 · 2026-10-18

> Вход для 001. Research + разгон, без кода. PULSE/beLive не правлены.
> Канон-снапшот: beLive HEAD `8fec57a` · tsc=181 · vitest 831/69 · PARITY PASS · docvis 0 · junction 3; PULSE HEAD `3f9b940`.
> ⚠️ 005 работал без инструментов записи — файлы сохранены координатором 003 без правок содержания.

**Мини-словарь:** `task` = кирпич в ROADMAP агента; `run` = одна попытка исполнения task; `step` = поставка с приёмкой; `claim` = аренда task одним агентом; `pack` = патч + meta + accept; `idem` = ключ идемпотентности; `lease` = срок аренды.

---

## 0. Вердикт

**Задумка жизнеспособна — при смене одной формулировки.**

Не «каждый агент сам диспатчит Оператора», а:

> **каждый агент сам заявляет задачу и пакет; Оператор — единственный писатель продукта, одна полоса.**

Это сохраняет смысл требования Никиты (агент не ждёт человека, чтобы запустить применение) и убирает главную гонку: N агентов не могут одновременно применять правки в одно дерево.

**Три инварианта:**

1. **Один писатель продукта** — Оператор. Зонные агенты пишут только в свою зону: доки, патчи, журнал.
2. **Один активный run на задачу + один claim.** Параллель — между задачами/зонами, не внутри одной задачи.
3. **Шаг — поставка с приёмкой, не tool-call.** Tool-call — это «сейчас», шаг — это «сделано и проверено».

**Что уже есть (repo facts):**

| Есть | Где | Почему это важно |
|---|---|---|
| PULSE — чистый клиент к `:4097` | `src/api/client.ts:92-190` | новый бэкенд не нужен |
| `ROADMAP-<agent>.json` уже читается полосой | `lib/roadmap.ts:15-25`, `RoadmapStrip.tsx:8-17` | план на агента уже есть |
| SSE: `step-start`/`step-finish`, `tool.state.status/time.start`, `finish` | `api/types.ts:57-70,77`; `lib/live.ts:45-103` | «текущий шаг» можно вывести без новых данных |
| `obrazOf` — один определитель состояния | `lib/obraz.ts:98-128` | не заводить второй «что делает агент» |
| Permission queue v1/v2 — живой HITL | `state/store.ts:116-155`, `ProjectHQ.tsx:142-169` | approval уже есть, второй не строим |
| Dispatch v0.3: wake/pending/ack/queue/budget/zombie | `SPEC/dispatch/pulse-dispatch.v0.3.js:74-125,155-229` | расширяем, не заменяем |
| `PULSE-ZONES.yaml` — paths/forbidden | `team-m/PULSE-ZONES.yaml` | владение зонами уже описано |
| `PULSE-CONTACTS.json` — 30+ контактов и сессии | `team-m/PULSE-CONTACTS.json` | agent→sid уже разрешается |

**Чего не хватает (5 сущностей):** run-journal, claim/lease, operator queue, step-контракт, карточка шага.

---

## 1. Проверка задумки на прочность

### 1.1. Что верно

- **Зоны уже разведены.** `PULSE-ZONES.yaml` содержит `paths` и `forbidden` по агентам — это готовое зерно ownership.
- **PULSE уже read-only.** Он не пишет в продукт; добавление карточки не требует нового сервера.
- **Permission-glob — движковая фича.** `edit`/`bash` объекты с glob-ами, last-match-wins, `"*"` первым — доказано [S1][S2].
- **Dispatch уже умеет безопасно будить.** `isBusy` fail-safe, `pending/ack`, очередь с бэкоффом, бюджет, зомби-детектор [S12].
- **Поток уже содержит шаги и инструменты.** `step-start/finish`, `tool.state`, `finish` — карточка может быть живой без «агент отчитывается после каждого tool-call» [S12].

### 1.2. Слабые места (8)

| # | Слабое место | Почему ломается | Лечение |
|---|---|---|---|
| 1 | **N агентов → N писателей** | прямой `prompt_async` Оператору — это check-then-act: два агента видят «idle» и оба шлют; очередь/идемпотентности нет → lost update | агент кладёт пакет в очередь; Оператора будит один диспетчер; одна полоса + idem |
| 2 | **Ownership не покрывает общие файлы** | `package.json`, `index.css`, `types.ts`, `ROADMAP.json`, `SHARED-REGISTRY.md`, `PULSE-CONTACTS.json` — у них нет одного хозяина | named owners + patch-only + `rev` CAS |
| 3 | **Permission-glob ≠ sandbox** | `edit`-glob не мешает `bash`: `sed -i`, `python -c`, `tee` пишут мимо | broad `bash: deny`; whitelist read-only/тестов; продукт пишет только Оператор через `git apply`; `verify:ownership` по путям патча |
| 4 | **PULSE не знает task/step** | в opencode есть сессии/сообщения, но нет задачи; без журнала карточка начнёт выводить шаги из tool-call и врать | журнал + envelope; при отсутствии данных — «не размечено», не «done» |
| 5 | **Канон запрещает параллель** | `AGENT-EXEC-MODEL.md:6-8`: 001/002/005/008/009/Operator строго последовательно | параллель **между задачами/зонами**, последовательность **внутри цепи задачи**; явная поправка канона |
| 6 | **Шаг = tool-call → шум** | один ход может иметь десятки tool-call; карточка станет нечитаемой | 3–5 шагов-поставок с приёмкой; tool-call — только живая подстрока «сейчас», не шаг |
| 7 | **Self-dispatch → wake storm** | N агентов + ретраи + free-модели жгут бюджет и будят друг друга | WIP=1 на агента, один Оператор, `maxWakePerHour`, бэкофф, очередь вместо прямого `prompt_async` |
| 8 | **Identity/time drift** | session id ≠ agent id; наивное локальное время ломает порядок событий | contact id + sid, ISO-8601 с `+03:00`, при расхождении сессии — явный warning, не «done» |

---

## 2. ПАТТЕРНЫ (10)

1. **Single-writer + zone ownership** — один писатель продукта (Оператор), зонам — только свои paths; движковый `edit`-glob. Источник: opencode permissions (`"*": deny`, last-match-wins) [S1][S2].
2. **Claim + lease** — атомарный `mkdir`/`rename`, `leaseUntil`, heartbeat, stale-takeover после grace. Источник: proper-lockfile README (mkdir атомарен, mtime-старение, O_EXCL ломается на NFS) [S7].
3. **Optimistic concurrency** — `rev`/content-hash для редких shared-файлов; при несовпадении — 412-аналог (reject, не overwrite). Источник: MDN ETag/If-Match (mid-air collisions, 412) [S8].
4. **Event sourcing / append-only** — JSONL-журнал на run; состояние = fold событий; replay для 009. Источник: Martin Fowler, Event Sourcing [S9].
5. **Queue + idempotency** — taskId как workflow-id, `idem=sha256(task+step+pack+base)`, один attempt для неидемпотентного apply. Источник: Temporal docs (REJECT_DUPLICATE, heartbeat_timeout, idempotency key, max_attempts=1) [S3].
6. **DAG + checkpoint/interrupt** — шаги-узлы, журнал-чекпойнт, `waiting-owner` = interrupt, решение = resume. Источник: LangGraph JS interrupts/checkpointer [S4].
7. **Task lifecycle / Kanban** — `planned/active/waiting-owner/blocked/done`, WIP=1, одна доска на агента. Источник: A2A Life of a Task [S5]; Linear workflowStates/stateId/webhooks [S10].
8. **Handoff / Agent Card** — per-agent card (zone, skills, paths, session/trigger), `contextId/taskId` для преемственности. Источник: A2A AgentCard [S5].
9. **Agent tracing** — `traceId=runId`, `spanId=stepId`, `gen_ai.operation.name=invoke_agent|plan|execute_tool`, `conversation.id`, usage. Источник: OTel GenAI agent spans [S11] (⚠️ OTel-экспортёр в MVP не берём).
10. **HITL approval** — движковый permission-gate до side effect; карточка читает `/permission`; второго approval-слоя нет. Источник: opencode permission queue [S12]; Claude Code/Cursor — ⚠️ конкретику не заявляю.

---

## 3. АРХИТЕКТУРА MVP

**Компоненты:** PULSE (read-only) · opencode serve `:4097` · dispatcher v0.3 · станция «Оператор» · зонные агенты · файлы `team-m/RUNS/*` (новые).

**Поток:**
`агент → claim(task) → pack(meta+patch+accept) → queue/<idem> → dispatcher будит Оператора (только idle) → operator.lock → git apply --check → apply → гейты → commit → operator.jsonl → агент пишет step.done → PULSE: plan+journal+SSE → карточка/карта`.

**Ключевое:** Оператор — не демон, а станция; очередь — его inbox; новый процесс не нужен. Диспетчер видит непустую очередь и будит Оператора с учётом бюджета и `isBusy` (fail-safe). Внутри задачи цепь 001→005→002→001→009 остаётся последовательной; параллель — только между задачами/зонами с непересекающимися paths. WIP: 1 task на агента, 1 apply у Оператора.

**Фазы:** M0 — схема ROADMAP v2 + RUNS + карточка/карта (без нового сервиса). M1 — claim/lease + queue + idem + `verify:claims`/`verify:ownership`. M2 — dispatcher-триггер по очереди + stale-takeover + WIP. M3 — OTel-поля, A2A AgentCard, worktrees только для песочниц.

---

## 4. КОНТРАКТЫ

**task** (`ROADMAP-<agent>.json`, brick): `{id,title,desc,owner,status,due,trigger,paths[],dependsOn[],runId,steps[{id,title,accept}],rev}` — `steps`/`paths`/`rev` опциональны, обратная совместимость с текущим loader.
**claim** (`RUNS/claims/<taskId>/owner.json`): `{taskId,runId,agent,sid,token,claimedAt,heartbeat,leaseUntil,paths[]}` — ключ: `taskId`; token обязателен для release/renew.
**pack** (`zones/<zone>/packs/<taskId>-<stepId>/`): `meta.json {taskId,stepId,runId,agent,baseCommit,paths[],idem,createdAt}` + `change.patch` + `accept.md`; `idem=sha256(taskId:stepId:packSha:baseCommit)`.
**queue item** (`RUNS/queue/<idem>/request.json`): `{idem,taskId,stepId,runId,agent,pack,baseCommit,paths[],requestedAt}` — ключ: `idem`; `mkdir`/`rename` = атомарный enqueue, EEXIST = duplicate no-op.
**run** (`RUNS/<runId>/events.jsonl`, one writer): `{"v":1,"ts":"...+03:00","type":"run.started|step.started|step.done|step.failed|step.waiting|operator.requested|decision.requested|decision.made|run.blocked|run.done","runId","taskId","stepId?","agent","evidence?","reason?","nonce?"}`
**operator** (`RUNS/<runId>/operator.jsonl`): `{"ts","type":"operator.claimed|operator.applied|operator.rejected","idem","worker","commit?","gates?{tsc,vitest,parity,docvis,junction}","reason?"}` — ключ: `idem` + `commit`.

---

## 5. КАРТОЧКА ШАГА (правый верхний угол)

| Поле | Источник | Если данных нет |
|---|---|---|
| Агент, зона, сессия | `PULSE-CONTACTS.json` + `resolveSid` | «сессия не найдена · offline» |
| Задача, план-статус | `ROADMAP-<agent>.json` (claim → taskId) | «нет активной задачи» |
| Прогресс `done/total` | journal: `step.done` / план `steps` | «шаги не размечены» |
| Список шагов + статусы | план + journal (last event per step) | показывать только live-строку, без выдуманных шагов |
| Текущий шаг | `step.started` без `step.done`; live-подстрока — `obrazOf` | «по ленте: <tool> · <sec>» с пометкой источника |
| «Ждёт тебя» | `/permission` + journal `waiting-owner`/`decision.requested` | «никто не ждёт» |
| Оператор | `operator.jsonl`: queued/active/applied/rejected + commit + gates | «заявок нет» |
| Честность | флаг `truth:{plan,runtime,live}` + `unknown[]` | всегда показывать, чего не хватает; никогда не «done» из отсутствия данных |

Карточка = `plan` (замысел) + `journal` (факт намерения) + `SSE` (факт «сейчас»); три оси подписаны, не смешаны. Глобальная карта = матрица `agent × active task` + счётчики `active/waiting/done/planned`; клик открывает таб агента.

---

## 6. РИСКИ (5)

1. **Двойной apply / lost update** — одна полоса, `idem`, `done/`, `git apply --check`, commit SHA; non-idempotent apply не ретраить.
2. **Ложная видимость** — «done» из idle/отсутствия статуса → трёхзначная логика, `truth`/`unknown`, `finish` ≠ step done.
3. **Bash обходит edit-glob** — broad `bash: deny`, whitelist чтения/тестов, продукт только через `git apply` Оператора, `verify:ownership` по `+++ b/...`.
4. **Конфликт с каноном параллели** — `AGENT-EXEC-MODEL.md:6-8` запрещает параллельные 001/002/005/009 → поправка: параллель задач/зон, последовательность цепи внутри задачи; ратификация CEO_1.
5. **Wake/token storm и дрейф журнала** — WIP=1, бюджет, snapshot на `run.done`, ротация, STALE-48Ч.

---

## 7. TOP-7 УСИЛЕНИЙ

1. **Task envelope + run-journal** → видимость, replay, аудит 009; цена — соглашение о файлах, ноль сервисов.
2. **Claim/lease на task** → параллель без двух исполнителей; цена — `mkdir` + lease, ~50 строк.
3. **Очередь Оператора + idem** → нет двойного применения; цена — директория + lock.
4. **Движковые edit/bash-права по зонам** → изоляция не на словах; цена — конфиг агентов.
5. **Карточка из plan+journal+SSE с «unknown»** → честный прогресс; цена — селектор + компонент.
6. **Переиспользовать `step-start/finish` + tool.state** → «сейчас» без отчётов на каждый tool; цена — чтение существующего SSE.
7. **WIP=1 + STALE-48Ч + бюджет пробуждений** → нет трэша и тихой смерти; цена — политика + существующий dispatch.

---

## 8. ВОПРОСЫ К 001

1. Один Оператор-лейн — жёсткий инвариант? (рекомендую да; иначе нужен per-zone lock и merge).
2. Кто автор шагов: зонный агент в своём ROADMAP или 007 в envelope? (рекомендую: 001 утверждает envelope, зона заполняет шаги).
3. Даёт ли Никита зонным агентам право писать прод-код, или только пакеты? (от этого зависят worktrees).
4. Журнал в git (`team-m/RUNS/`) или в bridge-state? (рекомендую git + редакция секретов; bridge — зеркало).
5. Политика провала гейтов: auto-reject или `waiting-owner`? (рекомендую `waiting-owner`, без авто-ретрая apply).

---

## Источники

[S1] opencode permissions (Context7 `/websites/opencode_ai`; opencode.ai/docs/permissions) · [S2] opencode agents (opencode.ai/docs/agents) · [S3] Temporal docs (Context7 `/temporalio/documentation`) · [S4] LangGraph JS (Context7 `/websites/langchain_oss_javascript_langgraph`) · [S5] A2A v1.0.0 spec + Life of a Task (a2a-protocol.org) · [S7] proper-lockfile README · [S8] MDN ETag · [S9] martinfowler.com/eaaDev/EventSourcing.html · [S10] linear.app/developers/graphql · [S11] OTel semantic-conventions-genai · [S12] repo facts: `api/types.ts:57-77`, `lib/live.ts:45-103`, `lib/obraz.ts:98-128`, `lib/roadmap.ts:15-25`, `pulse-dispatch.v0.3.js:74-125,155-229`, `AGENT-EXEC-MODEL.md:6-8`, `PULSE-ZONES.yaml`, `PULSE-CONTACTS.json`.

**⚠️ Не проверено:** Claude Code/Cursor docs — 3 таймаута; A2A §3.3.1 idempotency — тело спеки обрезано; живой re-probe `step-start/finish` сегодня не делал (repo-факт `types.ts:77` + `SHARED-REGISTRY.md:1662`).
