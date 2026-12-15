# PULSE 2.0 · ЧАСТЬ 1 · ЧЕРНОВИК 003 (DeepSeek) · на ревью Astra

## 1. АРХИТЕКТУРА (3 слоя, нового бэкенда нет)
1. **Источник истины — opencode serve :4097**: сессии, сообщения, статусы, permissions. PULSE ничего не придумывает.
2. **Оркестрация — файлы team-m + один диспетчер**: `RUNS/INDEX.json`, `dispatch.jsonl`, `ROADMAP-*.json`, `claims/queue/done`. Диспетчер = 007/CEO, одна дверь.
3. **UI — React-клиент**: LEFT ← сессии opencode; CENTER ← сообщения; RIGHT ← шаги из журнала/сессии; TOP ← roadmap CEO.

## 2. КОМАНДА
- **CEO (001)**: брифинг, roadmap, участники, доклад Боссу. Код не пишет.
- **MO-агент = 007 + зона**: оркестратор; запускает 001–009, скаутов, Оператора; отвечает за свою зону.
- **Bundle**: группа MO под миссию; общий roadmap; параллель только по непересекающимся `paths`; один общий чат-канал bundle.
- **Оператор**: единственный писатель продукта; очередь, idem, apply/commit.
- **006**: диагностика — скриншоты/логи зоны по запросу.
- **005** обязателен в PreCheck; **009** — гейт перед реализацией и независимая верификация.

## 3. ДИСПАТЧ (одна дверь)
- `dispatch(bundle, task, stage, agent, prompt)` → запись `Dispatch` → сессия opencode `BE:<bundle>:<agent>:<task>` → prompt_async → мониторинг статуса.
- Состояния: `queued → running → waiting → done|failed`; терминальные неизменяемы.
- `idem = sha256(bundle:task:stage:agent:promptVersion)`; повтор = no-op.
- Журнал `dispatch.jsonl` append-only; UI читает только его + opencode.
- Нет «иногда сработал»: статус берётся из сессии/журнала, а не из эвристики; stale по heartbeat; retry только идемпотентного; иначе — `waiting-owner`.

## 4. КОНТРАКТЫ (минимум)
- `Dispatch {id, idem, bundleId, taskId, agent, stage, sessionId, status, attempts, lastError, createdAt, updatedAt}`
- `Bundle {id, title, mission, agents[], zones[], roadmapId, stage}`
- `Step {id, taskId, agent, title, status, evidence, startedAt, endedAt}`
- `SessionLink {sessionId, agent, taskId, bundleId, role}`
- события: `dispatch.created|started|waiting|done|failed`, `step.started|done`, `bundle.created`.

## 5. РИСКИ
1. **Два диспетчера/дубль** → одна дверь + idem + терминальные статусы.
2. **UI врёт по чату** → статус только из сессии/журнала; `unknown` при отсутствии.
3. **Коллизии bundle** → zones/paths + claim/lease; параллель только по disjoint paths.

## 6. УДАЛИТЬ ИЗ PULSE
«Текст/Визуал», VisualRenderer с главного, Mission Control-карточки как центр, дубли GlobalMap/ProjectHQ, облака чипов, «Вне зон», лишние экраны. Оставить: чат, сессии, roadmap сверху, шаги справа, диспатч-журнал.

`CHECKPOINT 1`
