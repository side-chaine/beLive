# ARCH-AGENT-TEAM · v1 · 001 · 2026-10-18

> Вход: `zones/005/drafts/HARNESS-BOOST-2026-10-18.md`. Выход: архитектура команды агентов для PULSE/beLive. Без кода.
> Канон-снапшот: beLive `8fec57a` · tsc=181 · vitest 831/69 · PARITY PASS · docvis 0 · junction 3; PULSE `3f9b940`.
> ⚠️ 001 работал без инструментов записи — файл сохранён координатором 003 без правок содержания.

**Переформулировка (одна строка):** каждый зонный агент сам заявляет задачу и пакет; Оператор — единственный писатель продукта, одна полоса; Никита видит план, журнал и «сейчас» в карточке.
**Сверка с диспатчем:** расхождения нет; «сам диспатчит Оператора» уточняется до «сам ставит в очередь, будит один диспетчер» — иначе N писателей в одном дереве (это и есть смысл требования Никиты, а не его нарушение).

---

## 1. РЕШЕНИЯ по 5 вопросам 005 (§8)

| № | Вопрос | Решение 001 | Почему именно так | Цена |
|---|---|---|---|---|
| 1 | Один Оператор-лейн — жёсткий инвариант? | **ДА.** Один писатель продукта, одна полоса, один `operator.lock`. | Продукт — одно дерево. Per-zone lock + merge = второй писатель, конфликты и потерянные обновления; при нашем масштабе (1–2 применения в час) сериализация бесплатна. | Применения ждут в очереди; параллель только между зонами с непересекающимися `paths`. |
| 2 | Кто автор шагов? | **001 в envelope** (`ROADMAP-<agent>.json`, `steps[]`), зона исполняет и заполняет evidence. 007 автором содержания не является. | Приёмку нельзя писать после факта — это самооценка. 007 координирует процесс, а не содержание; 001 уже владеет дизайном. | Зона не может добавить шаг без ревизии 001 (одна правка карты, не гонка). |
| 3 | Зоны пишут прод-код или только пакеты? | **Только пакеты** (meta + patch + accept). Прод пишет Оператор через `git apply`. Worktrees — M3 и только по слову Босса (HB-09 → AGT-17). | `edit`-glob не песочница: `bash` пишет мимо (`sed -i`, `tee`). Единственная реальная гарантия — отсутствие второго писателя. | Зона не может прогнать тесты на своём изменении; гейты даёт Оператор, результат читается из `operator.jsonl`. |
| 4 | Журнал в git или bridge-state? | **Git: `team-m/RUNS/`**; bridge — только зеркало, секреты редактируются. | 009 нужен replay и diff; артефакты `team-m` уже в git. Журнал в bridge = недоступен офлайн и не версионируется. | Шум в git; лечится: один файл на run, snapshot на `run.done`, без событий на каждый tool-call. |
| 5 | Провал гейтов: auto-reject или `waiting-owner`? | **`waiting-owner`**, без авто-ретрая apply. | Apply неидемпотентен; авто-ретрай = двойное применение. Красный гейт — решение (часто baseline-дрейф: tsc=181), а не сбой. | Применение стоит до слова Никиты/001; очередь не «самолечится». |

**Жёсткая техническая поправка (моя, не 005):** claim/queue/lock-файлы живут **только на ext4** (`/home/nikit/projects/beLive`). На DrvFs (`/mnt/c/...`) атомарность `mkdir`/`rename` не гарантирована — блокировки там запрещены. Bridge — read-only зеркало.

---

## 2. ИНВАРИАНТЫ

1. **I1 · Один писатель.** Продукт меняет только Оператор. Зона пишет только в свою зону: доки, пакеты, свой журнал.
2. **I2 · Claim + lease.** На задачу — один активный run и один claim с токеном; `leaseUntil` + heartbeat; просроченный claim забирается только явным `--takeover` с событием.
3. **I3 · WIP=1.** У агента одна активная задача; у Оператора одно применение. Второе — в очередь, не параллельно.
4. **I4 · Цепь внутри задачи последовательна; параллель — только между зонами с непересекающимися `paths[]`.** Пересечение проверяется дважды: при claim и перед apply. Общие файлы (`types.ts`, `package.json`, `index.css`, `ROADMAP.json`, `SHARED-REGISTRY.md`, `PULSE-CONTACTS.json`) — всегда Оператор.
5. **I5 · Шаг = поставка с приёмкой, не tool-call.** Tool-call — только живая подстрока «сейчас».
6. **I6 · Один писатель на файл.** `events.jsonl` — зонный агент; `operator.jsonl` — Оператор. Общего append нет, lock не нужен.
7. **I7 · Unknown — это значение.** Нет данных → «не размечено»/`—` с причиной. `done` из отсутствия данных не выводится никогда.
8. **I8 · Идемпотентность.** Ключ очереди = `idem`; доказательство применения = `done/<idem>/result.json` + трейлер коммита `Idem: <hash>`. Повтор = no-op.

---

## 3. КОНТРАКТЫ (минимальные, additive)

- **task (ROADMAP v2):** brick += `paths[]`, `steps[{id,title,accept}]`, `runId`, `rev`. v1-loader не ломается (лишние поля игнорируются). `version: 2`.
- **run.json:** `{v,runId,taskId,agent,zone,sid,baseCommit,startedAt,chain[]}` — `chain` фиксирует последовательность ролей задачи (доказательство I4).
- **events.jsonl** (писатель — зона): `{v,seq,ts,type,runId,taskId,stepId?,agent,evidence?,reason?}`; `seq` монотонен — порядок не зависит от часов; `ts` ISO-8601 `+03:00`. Типы: `run.started|claim.taken|step.started|step.done|step.failed|step.waiting|operator.requested|decision.requested|decision.made|run.blocked|run.done|claim.released`.
- **claim** `RUNS/claims/<taskId>/owner.json`: `{taskId,runId,agent,sid,token,claimedAt,heartbeat,leaseUntil,paths[]}`; `token` обязателен для renew/release; ключ = имя каталога.
- **pack** `zones/<zone>/packs/<taskId>-<stepId>/`: `meta.json {taskId,stepId,runId,agent,baseCommit,paths[],idem,createdAt}` + `change.patch` + `accept.md`; `idem = sha256(taskId:stepId:sha(patch):baseCommit)`.
- **queue** `RUNS/queue/<idem>/request.json`: `{idem,taskId,stepId,runId,agent,pack,baseCommit,paths[],requestedAt}`; `mkdir` = атомарный enqueue, `EEXIST` = duplicate no-op.
- **operator.jsonl** (писатель — Оператор): `{seq,ts,type,idem,worker,commit?,gates?{tsc,vitest,parity,docvis,junction},reason?}`; типы `operator.claimed|operator.applied|operator.rejected`.
- **done** `RUNS/done/<idem>/result.json`: `{idem,status:applied|rejected,commit?,gates,at}`. Каталог — единственный источник «применено».

---

## 4. M0 — план + журнал + карточка (read-only, нового сервиса НЕТ)

**Принцип:** PULSE уже читает файлы через `api.file`; RUNS — это файлы; карточка — клиентский селектор. Ни процесса, ни порта, ни эндпоинта.

| Файл | Репо | Действие |
|---|---|---|
| `team-m/ROADMAP-SCHEMA-v2.md` | beLive | новый: поля v2 + правило additive |
| `team-m/RUNS/README.md` + `RUNS/_template/{run.json,events.jsonl}` | beLive | новый каркас |
| `team-m/RUNS/2026-10-18-001/{run.json,events.jsonl}` | beLive | seed: реальный run этого круга (карточка показывает не макет) |
| `src/lib/runJournal.ts` | PULSE | новый: загрузка run + fold журнала → состояние шагов; нет файла → `unknown`, не ошибка |
| `src/lib/stepCard.ts` | PULSE | новый: чистый селектор `plan + journal + obrazOf` → модель карточки с `truth`/`unknown` |
| `src/panels/StepCard.tsx` | PULSE | новый: верхний правый угол, свёрнутая пилюля → раскрытие |
| `src/panels/GlobalMap.tsx` | PULSE | новый: матрица из общего `team-m/ROADMAP.json` (один запрос) |
| `src/panels/RoadmapStrip.tsx` | PULSE | правка: опциональные чипы `steps` |
| `src/App.tsx` | PULSE | правка: монтирование StepCard (один узел) |

**Критерии приёмки M0**
1. `loadRoadmap` читает v1 и v2 без регресса; `bricks: []` и битый JSON ведут себя как раньше; COLLISION-плашка жива.
2. Seed-run даёт карточку с тремя подписанными осями; `unknown[]` пуст.
3. Run без журнала → `truth.journal=missing`, прогресс «шаги не размечены» (не «0/0 done»).
4. Нет нового процесса/порта/эндпоинта: диф = `team-m/*.md|jsonl` + 5 файлов PULSE.
5. `probe:visual` + `verify:visual` зелёные; beLive-гейты не сдвинуты (tsc=181, vitest 831/69, PARITY PASS).
6. Глобальная карта — ровно 1 запрос, без N+1 по агентам.

---

## 5. M1 — claim/lease + очередь + idem + verify

| Файл | Репо | Действие |
|---|---|---|
| `team-m/tools/team.mjs` | beLive | новый: ОДНА точка входа, подкоманды `claim|renew|release|enqueue|apply|verify` |
| `team-m/tools/lib.mjs` | beLive | новый: fs-lock (mkdir), idem, paths, append-only журнал |
| `team-m/RUNS/{claims,queue,done}/` | beLive | каталоги (ext4 only) |
| `team-m/TRIGGERS/operator.md` | beLive | строка «ТВОЙ ШАГ» — существующий механизм пробуждения, не новый сервис |
| конфиг прав агентов (beLive `opencode.json`/глобальный) | beLive | зонам: `bash: deny` + allow `team.mjs claim|enqueue|verify`; `team.mjs apply` — только Оператор |

**Критерии приёмки M1**
1. Два claim на один `taskId` → ровно один победитель (`mkdir EEXIST`); проигравший получает owner/sid/lease, не «тихую ошибку».
2. Повторный enqueue с тем же `idem` → один каталог, второй вызов exit 0/no-op.
3. Просроченный lease (>2× без renew) → takeover только с `--takeover` и событием; старый токен не может renew/release.
4. Патч вне `claim.paths ∪ zone.paths` → `verify` exit 1, до `git apply` дело не доходит.
5. `HEAD ≠ baseCommit` → reject (412-аналог), пакет требует rebase; молчаливого применения нет.
6. Красный гейт → `operator.rejected` + задача `waiting-owner`, ретрая нет.
7. `kill -9` между apply и commit → lock остаётся, следующий запуск видит грязное дерево → `waiting-owner`; двойного применения нет.
8. Replay: `fold(events)` = состоянию карточки; 009 diff=0.

---

## 6. Как зонный агент сам инициирует Оператора

1. Берёт задачу из своего ROADMAP (`planned`, WIP=1, чужого claim нет).
2. `claim` → `token` + `leaseUntil`; `EEXIST` = занято → стоп, не «подожду и попробую».
3. Собирает пакет у себя в зоне: `meta + change.patch` от текущего `baseCommit + accept.md`; считает `idem`.
4. `enqueue` → атомарный `mkdir RUNS/queue/<idem>`; `EEXIST` = дубль, тот же `idem` (идемпотентность на входе).
5. Пишет `operator.requested` в свой `events.jsonl` (единственный писатель файла).
6. Оператора будит **существующий** триггер `TRIGGERS/operator.md` (M1); непустая очередь → wake (M2/AGT-16). Бюджет и `isBusy` — из dispatch v0.3, второй не строим.
7. Оператор: `operator.lock` → старейший `requestedAt` → `verify` (ownership, idem, base) → `git apply --check` → apply → гейты → commit с `Idem:` → `operator.jsonl` → `queue/<idem>` → `done/<idem>/result.json` → release.
8. Агент читает `operator.jsonl`, пишет `step.done|step.failed + evidence`, освобождает claim (или держит до следующего шага).

**Что видит Никита по шагам:** карточка `заявка в очереди · 2` → `Оператор применяет` → `применено <commit> · гейты ✓` либо `отклонено · ждёт тебя` (красная строка, без «done»).

---

## 7. Карточка (правый верхний угол) и глобальная карта

| Поле | Источник | Нет данных |
|---|---|---|
| Агент · зона · сессия | `PULSE-CONTACTS.json` + `resolveSid` | «сессия не найдена · offline» |
| Задача · план-статус | `ROADMAP-<agent>.json` (+claim → `taskId`) | «нет активной задачи» |
| Прогресс `done/total` | `step.done` / `steps[]` | «шаги не размечены» |
| Шаги + статусы | план + последнее событие на шаг | только live-строка, без выдуманных шагов |
| Текущий шаг | `step.started` без `step.done`; подстрока — `obrazOf` | «по ленте: <tool> · <sec>» с меткой источника |
| Оператор | `operator.jsonl` + `done/<idem>` | «заявок нет» |
| «Ждёт тебя» | `/permission` + `waiting-owner` | «никто не ждёт» |
| Честность | `truth{plan,journal,live}` + `unknown[]` | всегда видно, чего не хватает |

**Три оси, не смешаны:** `plan` (замысел, синий) · `journal` (факт намерения, фиолетовый) · `live` (SSE «сейчас», лайм). Одного слова статуса на все три нет.
**Unknown:** `—` + причина-чип; `finish`/idle не равны `step.done`; при `link=down` карточка показывает «связи нет», а не последний известный статус.
**Глобальная карта:** матрица `agent × active task` из общего `team-m/ROADMAP.json` (один запрос) + счётчики `planned/active/waiting-owner/done`; клик → таб агента (его `RoadmapStrip` по `ROADMAP-<agent>.json`). Пустая клетка = «нет задачи», не «planned».

---

## 8. План внедрения P0 → P1 → P2

| Фаза | Что | Риск | Оператор (файлы) | 002 (атака) | 009 (приёмка) |
|---|---|---|---|---|---|
| **P0** | M0: schema v2, RUNS, `runJournal`, `stepCard`, `StepCard`, `GlobalMap` | **низкий** — только чтение, beLive не тронут | 3 md + 2 jsonl в `team-m`; 5 файлов PULSE | ложный «done» из idle; отсутствие журнала; 30-с кэш карты; COLLISION id | beLive-диф = 0; гейты PULSE; truth-флаги; replay seed-run |
| **P1** | M1: claim/lease, enqueue/idem, verify:claims/ownership, права агентов | **средний** — файловые гонки, но продукт не тронут | `tools/team.mjs`, `tools/lib.mjs`, `RUNS/{claims,queue,done}`, `TRIGGERS/operator.md`, конфиг прав | двойной claim; дубль enqueue; протухший lease; path traversal в патче; symlink в патче | 8 критериев M1; takeover-событие; отказ до apply |
| **P2** | Один лейн Оператора: lock, apply, гейты, commit, `waiting-owner`, stale-takeover | **высокий** — первое касание продукта | `team.mjs apply`, `RUNS/done`, commit-трейлер | kill -9 между apply и commit; чужой base; красный гейт как «норма»; повтор после рестарта | replay, трейлер `Idem:`, beLive-гейты, drift=0 |

**Правило P2:** сначала неделя `--check`-прогонов (без записи), затем один крошечный реальный пакет. Авто-ретрая нет ни на одном шаге.

---

## 9. Общая приёмка (для 009)

- Сценарий параллели: две зоны с непересекающимися `paths` → оба пакета применены последовательно, lost update = 0; при пересечении — второй отклонён **до** apply.
- Сценарий видимости: SSE off → «связи нет»; нет журнала → «не размечено»; есть `step.done` → прогресс растёт.
- Сценарий самодиспатча: агент без человека ставит пакет в очередь, карточка проходит `в очереди → применяет → применено/отклонено`.
- Инвариант «один писатель» доказуем: `git log` продукта содержит только коммиты Оператора за период.
- beLive: tsc=181, vitest 831/69, PARITY PASS, docvis 0, junction 3; PULSE: `probe:visual`/`verify:visual` зелёные.

---

## 10. Открытые вопросы к 002

1. **Crash между `git apply` и commit.** Мой выбор: не авто-rollback, а `waiting-owner` + `git status` как улика. Атакуй: чем это хуже `git checkout -- <paths>` при одном писателе?
2. **Общий файл в двух claim-ах** (`types.ts`): запрещать claim при пересечении или разрешать с `rev` CAS на apply? Мой выбор: запрещать — общие файлы идут отдельным пакетом Оператора.
3. **Доказательство применения:** достаточно `done/<idem>` или обязателен трейлер коммита для replay после клона/переезда? Мой выбор: оба, `done` — кэш, трейлер — истина.
4. **Lease без доверия к часам:** heartbeat = явный `renew` (mtime как факт), а не wall-clock агента. Где ломается на приостановленной WSL-сессии?
5. **Бинарные/крупные патчи:** лимит шага (текст, ≤400 строк) или разрешить binary-diff? Мой выбор: запретить binary в MVP, дробить шаг.

— 001 · 2026-10-18
