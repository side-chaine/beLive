# RUNS · контракты прогонов · 003 · 2026-10-18

> Источник: `zones/001/drafts/ARCH-AGENT-TEAM-v2.md` §7, §3 (инварианты I2/I6/I8/I9/I10), §5–6;
> находки `STRESS-AGENT-TEAM-2026-10-18.md` ST-04/06/07/11/15/19/21;
> фиксы `ARCH-ADDENDUM-v2.1-009.md` (атомарная публикация, namespace ключей).
> Схема кирпича — `../ROADMAP-SCHEMA-v2.md`.
> Исполнение M1 — `../tools/team.mjs` (CLI) и `../tools/lib.mjs`; памятка агенту — `../TOOLS-M1.md`.
>
> **M1 — боевая фаза.** `claim`/`queue`/`done`/`operator.inflight` появились физически
> (§11); `operator.lock` и месячная ротация журнала — **P2**. Фикстуры M0 (§9) помечены
> `fixture: true` — потребитель обязан их игнорировать.

## 0. ДЕРЕВО

```
team-m/RUNS/
  README.md                     ← этот файл
  _template/{run.json,events.jsonl}
  <runId>/                      ← один прогон = один каталог, <runId> = канон из run.json
    run.json                    ← метаданные прогона (пишет владелец ОДИН раз)
    events.jsonl                ← append-only журнал зоны (один писатель — I6)
    claim.json                  ← M0: фикстура claim. M1: claims/<agent>:<taskId>/owner.json
    packs/<stepId>/…            ← M1: meta.json + change.patch + accept.md
    done/result.json            ← M0: фикстура done. M1: done/<idem>/result.json
  claims/<agent>:<taskId>/owner.json     ← M1
  queue/<idem>/request.json               ← M1
  done/<idem>/result.json                 ← M1
  operator.inflight/<idem>.json           ← M1
  operator.lock/phase.json                ← M1
  operator-YYYY-MM.jsonl                  ← M1, месячная ротация (ST-21)
```

**`operator.jsonl` — отдельный файл, не events.jsonl.** Один писатель — зона; один писатель — Оператор (I6).
Карточка читает `done/<idem>/result.json` **по ключу** и никогда не делает `readdir done/`.

## 1. `run.json`

```jsonc
{ "v": 2, "runId": "2026-10-18-001", "taskId": "AGT-04", "agent": "003", "zone": "harness",
  "sid": "ses_…", "baseCommit": "8fec57a", "planRev": 1,
  "startedAt": "2026-10-18T18:04:00+03:00", "chain": ["005","001","002","001","009","operator"] }
```

| Поле | Правило |
|---|---|
| `v` | `2`. |
| `runId` | слаг `^[a-zA-Z0-9._-]{1,64}$`; **равен имени каталога** `<runId>/`. |
| `taskId` | id кирпича; уникален только внутри карты ⇒ глобальный ключ = `<agent>:<taskId>`. |
| `agent` | владелец прогона (тот, кто завёл run). `chain[]` — участники по ролям. |
| `zone` | зона владельца (`harness`, `001`, …). |
| `sid` | сессия opencode владельца. В M0-фикстуре опускается: боевой sid живёт в `claim`. |
| `baseCommit` | база пакета. Валидность base — **path-scoped**: `git diff --quiet <base>..HEAD -- <paths>` (ST-08). |
| `planRev` | ревизия плана, по которой считается журнал (см. `ROADMAP-SCHEMA-v2.md` §4). |
| `chain` | порядок ролей: кто заявляет → кто архитектит → кто атакует → кто проверяет → кто применяет. |

## 2. `events.jsonl` — журнал зоны

Одна строка = одно событие. **Комментариев в JSONL нет.** Одна битая строка не роняет файл:
читатель считает её пропущенной и показывает счётчик (`skipped`), а не «событий нет».

```jsonc
{ "v":2, "seq":1, "ts":"2026-10-18T18:04:00+03:00", "type":"run.started",
  "runId":"2026-10-18-001", "taskId":"AGT-04", "planRev":1, "agent":"003" }
{ "v":2, "seq":2, "ts":"2026-10-18T18:06:11+03:00", "type":"step.started",
  "runId":"…", "taskId":"AGT-04", "planRev":1, "stepId":"research", "agent":"005" }
{ "v":2, "seq":3, "ts":"2026-10-18T18:31:40+03:00", "type":"step.done",
  "runId":"…", "taskId":"AGT-04", "planRev":1, "stepId":"research", "agent":"005",
  "evidence":"HARNESS-BOOST-2026-10-18.md" }
```

| Поле | Правило |
|---|---|
| `seq` | **монотонен и единственен в пределах прогона.** Порядок fold — по `seq`, НЕ по `ts`: часы врут (clock skew), порядок — нет. |
| `ts` | ISO-8601 с смещением (`+03:00`). Только для показа. В сортировке не участвует. |
| `type` | `run.started` · `step.started` · `step.done` · `step.failed` · `step.waiting` · `run.finished` (+ `operator.*` из §8 для Оператора). |
| `planRev` | обязателен на `step.*`: событие старой ревизии = orphan (ST-16). |
| `stepId` | обязателен на `step.*`, не указывать на `run.*`. |
| `evidence` | на `step.done`: файл/ссылка/коммит — **приёмка**, а не «агент ответил». |
| `reason` | свободная строка у зон; у Оператора — **enum** (см. §8). |

Правила fold: `step.done` → `done` · `step.failed` → `failed` · `step.waiting` → `waiting` ·
`step.started` без закрытия → `active`. Считаются **только** события текущего `planRev`;
остальные — `orphans: N` (I13, ST-16).

## 3. `claim` — аренда задачи (M1)

`RUNS/claims/<agent>:<taskId>/owner.json`

```jsonc
{ "taskId":"AGT-04", "runId":"2026-10-18-001", "agent":"003", "sid":"ses_…",
  "token":"…", "claimedAt":"…", "heartbeat":"…", "leaseUntil":"…",
  "paths":["src/lib/**"], "baseCommit":"8fec57a" }
```

* Ключ — **`<agent>:<taskId>`**, не голый `taskId` (фикс 009-01: id уникален только внутри файла).
* `sid` — сессия владельца; для активной задачи **приоритетнее** контактов (`claim.sid` > `contactPick`) (ST-12, I12).
* lease = `mtime` файла `renew.<n>`; takeover — только `--takeover` с событием в журнале;
  после resume (WSL) первое действие — `renew`; исчезновение token-каталога ⇒ hard fail (ST-20, fail-closed).
* Имена `agent/taskId/stepId/runId` санитизируются: `^[a-zA-Z0-9._-]{1,64}$`, иначе reject **до** записи.
* Пересечение `paths` с чужим claim — **warn**, не отказ (ST-03).

## 4. `pack` — пакет зоны (M1)

`RUNS/zones/<zone>/packs/<taskId>-<stepId>/` → `meta.json` + `change.patch` + `accept.md`, скретч `work/<product-path>`.

```jsonc
// meta.json
{ "taskId":"AGT-04", "stepId":"journal", "runId":"2026-10-18-001", "agent":"003",
  "author":"001",            // shared-файлы (types.ts, package.json, ROADMAP) авторит 001 (ST-10)
  "baseCommit":"8fec57a", "paths":["src/lib/runJournal.ts"],
  "idem":"…", "createdAt":"2026-10-18T19:10:00+03:00" }
```

* `idem = sha256(taskId:stepId:sha(patch):baseCommit)` — повторный `pack` после reject даёт **тот же** idem.
* Патч проверяет **сам себя**: `git apply --numstat` (бинарный — reject: в MVP дробить шаг, фикс 009-03).
* Зона **не пишет в `src`** физически: скретч живёт в её зоне, продукт пишет только Оператор (I1).

## 5. `queue` — вход Оператора (M1)

`RUNS/queue/<idem>/request.json`

```jsonc
{ "idem":"…", "taskId":"AGT-04", "stepId":"journal", "runId":"2026-10-18-001",
  "agent":"003", "pack":"zones/003/packs/AGT-04-journal", "baseCommit":"8fec57a",
  "paths":["src/lib/runJournal.ts"], "requestedAt":"2026-10-18T19:12:00+03:00" }
```

* **Порядок очереди — `mtime` каталога `queue/<idem>`**, tie-break по `idem`. `requestedAt` — только для показа (ST-19).
* `mkdir` атомарен: 20 параллельных enqueue одного idem ⇒ 1 каталог, 19 × exit 0.
* Очередь — **inbox, а не состояние**: любой терминальный исход уводит idem из `queue/` в `done/` (I10, ST-07).
  `waiting-owner` — состояние claim/журнала, в очереди оно не живёт.

## 6. `verify` — что именно проверяется (M1)

Единственный парсер поверхности патча — `git apply --summary --numstat`. Отвергнуты: `+++ b/…` (ST-02),
пересечение glob на claim (ST-03), `HEAD == baseCommit` (ST-08), `git apply` без `--index` (ST-09).

Действует: все пути из `diff --git`, `rename/copy from|to`, `delete`, `create` ∈ `claim∪zone`;
mode только `100644|100755` (ST-17); deny `.git/**`, абсолютных путей, `..`, `120000`, `160000` (ST-18);
база — path-scoped `git diff --quiet <base>..HEAD -- <paths>`; грязный index ловится `--check --index`.

## 7. `done` — терминальный исход (M1)

`RUNS/done/<idem>/result.json`

```jsonc
{ "idem":"…", "status":"applied", "commit":"a1b2c3d", "gates":{ "tsc":"pass","vitest":"pass" },
  "paths":["src/lib/runJournal.ts"], "at":"2026-10-18T19:20:00+03:00", "reconciled":false }
```

* `status: 'applied' | 'rejected'`. **`applied` — единственный источник слова «применено»** (I14, ST-13).
* `rejected` — тоже терминальный исход (уходит из очереди), но «применённым» **не является**.
* Публикуется атомарно: запись во временный каталог → один `rename` в `done/<idem>` (фикс 009-02).

## 8. `inflight` + `lock` + журнал Оператора (M1)

* `RUNS/operator.inflight/<idem>.json` — `{idem,runId,taskId,stepId,agent,baseCommit,paths[],phase:'apply'|'gate'|'commit',ts}`.
  Пишется **до** apply (tmp+rename, фикс 009-02). На старте Оператор **обязан** проверить inflight (ST-04).
* `RUNS/operator.lock/` (каталог) + `phase.json {phase,ts,idem}` через rename. Каталог существует ⇒ лейн занят (ST-06).
  Наличие lock **не** значит «Оператор жив»: карточка обязана показывать возраст `phase.ts` («молчит N мин»).
* `RUNS/operator-YYYY-MM.jsonl` — ротация по месяцам (ST-21):
  `{seq,ts,type,idem,worker,phase?,paths[],commit?,gates?,reason?}`; типы `claimed|applied|rejected`;
  `reason ∈ {base,gate,conflict,dirty,crash}` — **enum, не свободная строка** (ST-15).

## 9. M0 · ЧТО ФИЗИЧЕСКИ ЕСТЬ

| Файл | Что это |
|---|---|
| `_template/run.json`, `_template/events.jsonl` | каркас для новых прогонов |
| `2026-10-18-001/run.json`, `events.jsonl` | **seed-прогон реального круга**: 005 → 001 → 002 → 009 |
| `2026-10-18-001/claim.json` | **фикстура** claim: agent `009`, sid `fixture-sid`, paths `["team-m/zones/009/**"]`, `fixture: true` |
| `2026-10-18-001/done/result.json` | **фикстура** done: idem `fixture-idem`, status `applied`, commit `fixture-commit`, `fixture: true` |

Фикстуры существуют, чтобы карточка M0 была проверяема, не создавая боевых claim/done в read-only-фазе
(`ARCH-ADDENDUM-v2.1-009.md`, фикс 4). Боевые `claim.sid` и цепочка `done > journal > live`
включаются в M1 на настоящих каталогах. Любой потребитель обязан игнорировать `fixture: true` при переходе на M1.

## 10. M1 · ДЕРЕВО (боевое)

```
team-m/RUNS/
  claims/<agent>:<taskId>/<token>/owner.json   ← активный claim
  claims/<agent>:<taskId>/<token>/renew.<n>    ← lease = mtime последнего renew.<n>
  claims/<agent>:<taskId>/released/<token>/    ← release
  claims/<agent>:<taskId>/archive/<token>/     ← takeover
  claims/<agent>:<taskId>.stale-<uuid>/        ← отброшенный висящий каталог (восстановление после падения)
  queue/<idem>/request.json                    ← вход Оператора, порядок = mtime каталога
  done/<idem>/{request.json,result.json}       ← терминальный исход
  operator.inflight/                           ← каталог создан; записи — P2 (apply)
  .tmp/<uuid>/                                 ← сцена публикации, живёт миллисекунды

team-m/zones/<zone>/packs/<task>-<step>/       ← {meta.json, change.patch, accept.md}
team-m/zones/<zone>/packs/<task>-<step>.replaced-<uuid>/  ← прежняя версия пакета с другим idem
```

`<agent>:<taskId>` — namespace-ключ (фикс 009-1.2): `taskId` уникален только внутри `ROADMAP-<agent>.json`.
`agent`/`taskId`/`stepId`/`runId`/`idem`/`token` проходят `sanitizeId` (`^[A-Za-z0-9._-]{1,64}$`, `.`/`..` отклоняются),
пути — `sanitizeRelPath` (никаких абсолютных, `..`, `.git`, пустых сегментов).
`TEAM_RUNS_DIR` может переопределить корень; путь под `/mnt/c` отвергается (только ext4).

## 11. M1 · CLI (`team-m/tools/team.mjs`)

```bash
node team-m/tools/team.mjs --help
```

| Команда | Что делает | Куда пишет |
|---|---|---|
| `claim --agent A --task T --run R --sid S --paths a,b [--lease-min 30] [--base SHA]` | аренда задачи с токеном | `claims/<A>:<T>/<token>/{owner.json,renew.1}` |
| `renew --agent A --task T [--token TOK]` | продление lease (`renew.<n>`) | `+renew.<n>` |
| `release --agent A --task T [--token TOK]` | освобождение задачи | `claims/<A>:<T>/released/<token>/` |
| `takeover --agent A --task T [--lease-min 30]` | забор только при истёкшем lease + событие | `archive/<token>/`, `RUNS/<run>/events.jsonl` (`claim.takenover`) |
| `enqueue --agent A --task T --step S [--pack DIR] [--paths a,b] [--base SHA]` | заявка Оператору | `queue/<idem>/request.json` |
| `pack --agent A [--zone Z] --task T --step S --path P --content-file F [--base SHA]` | unified diff против `git show <base>:<path>` | `team-m/zones/<Z>/packs/<T>-<S>/{meta.json,change.patch,accept.md}` |
| `verify --idem IDEM` | поверхность патча + path-scoped base | только читает |
| `resolve --idem IDEM --status applied\|rejected [--commit SHA] [--reason …]` | терминальный исход | `done/<idem>/result.json`, `queue/<idem>` удаляется |
| `status --agent A --task T` | owner + lease + очередь | только читает |
| `apply`, `reconcile` | **P2**, не реализовано | exit 2 |

Ответ — JSON на stdout. `idem = sha256(taskId:stepId:sha(patch):baseCommit)`: повторный `pack` даёт тот же idem,
`enqueue` того же idem — `duplicate: true`, exit 0.

**Обязательные флаги.** `--agent --task --sid --paths` (claim), `--step` (enqueue/pack), `--path --content-file` (pack),
`--idem` (verify), `--status` (resolve). Всё остальное имеет рабочие значения по умолчанию: `--run` = `--task`,
`--zone` = `--agent`, `--pack` = `zones/<agent>/packs/<task>-<step>`, `--base` = `HEAD` в pack / `meta.baseCommit`
в enqueue, `--token` = единственный активный токен ключа (это расширения M1 для custom tool, документированные
формы работают без изменений).

### 11.1 · Exit-коды

| Код | Смысл |
|---|---|
| 0 | успех; у `enqueue` — в том числе `duplicate:true` |
| 1 | отказ: невалидный ввод, sanitize, `verify` reject, `resolve` с не-enum `reason` |
| 2 | `apply`/`reconcile` — P2 |
| 3 | claim занят: в ответе лежит `owner` (claim) либо `reason:"lease-live"` (takeover) |
| 4 | каталог токена исчез — fail-closed, hard-stop |
| 12 | base-drift: `git diff --quiet <base>..HEAD -- <paths>` не пуст |

**Base-drift.** Процесс завершается **exit 12**; HTTP-класс отдаётся в теле ответа:
`{"exit":12,"http":412,"reason":"base-drift",…}`. Читать надо `http: 412`, а не статус процесса.

### 11.2 · Что именно проверяет `verify`

1. `git apply --summary --numstat <pack>/change.patch` — если патч не разбирается ⇒ reject.
2. Поверхность патча собирается из **сырого** патча и вывода git: `diff --git`, `---`/`+++`,
   `rename/copy from|to`, `new|deleted file mode`, `old|new mode`, строки summary и numstat.
   Одного `+++ b/…` недостаточно — так удаление чужого файла проходит мимо глаз (ST-02).
3. Reject: путь вне `claim ∪ zone`; `absolute-path`, `dot-segment`, `git-path`; `mode-not-allowed`
   (только `100644|100755`); `binary` (`GIT binary patch` или `-` в numstat).
4. База — **path-scoped**: `git diff --quiet <base>..HEAD -- <request.paths>`; чужой коммит пакет не инвалидирует (ST-08).
5. `git apply --check --index` — грязный индекс по пути пакета ⇒ reject (ST-09).
6. Зона = `team-m/zones/<agent>/**`; claim берётся у `<request.agent>:<request.taskId>`.

### 11.3 · Проверка M1

```bash
node --test team-m/tools/team.test.mjs   # 18 тестов, гонки/lease/base/очередь/idempotency/лейн P2
```

## 12. P2 · ЛЕЙН ОПЕРАТОРА (dry-run)

```
team-m/RUNS/
  operator.lock/phase.json              ← лейн занят, пока каталог существует (ST-06)
  operator.inflight/<idem>.json         ← пишется ДО проверок; наличие ⇒ waiting-owner (ST-04)
  operator.history/<ts>-<idem>/         ← снятый lock + phase.json (+ operator.breaklock.json)
  dryruns/<idem>.json                   ← результат сухого прогона
  dryruns/<idem>.inflight.json          ← инфлайт-улика после снятия
  <runId>/operator.jsonl                ← журнал Оператора; писатель один, НЕ events.jsonl (I6)
```

| Артефакт | Контракт |
|---|---|
| `operator.lock/phase.json` | `{phase:'lock'\|'check'\|'done', ts, idem}`; пишется через tmp+rename. Захват лейна — `mkdir` (атомарно); занятый ⇒ `apply` → exit 3 с содержимым `phase.json` |
| `operator.inflight/<idem>.json` | `{idem,taskId,stepId,agent,baseCommit,paths[],phase:'check',ts,worker,mode}`; пишется **до** проверок. `reconcile --check` при наличии ⇒ `{waitingOwner:true,idem,phase,ageMin}`, **exit 5**, ничего не удаляя |
| `operator.history/<ts>-<idem>/` | куда уезжает lock при завершении (`phase.json` внутри) и при `break-lock` (`operator.breaklock.json`) |
| `dryruns/<idem>.json` | `{idem,status:'checked'\|'rejected',exit,reason?,operatorReason?,paths[],at,mode:'dry-run',runId,worker}` |
| `<runId>/operator.jsonl` | `{seq,ts,type:'operator.dryrun'\|'operator.breaklock',idem,worker,phase,paths[],exit,status,reason?}`; `reason` — enum `base\|gate\|conflict\|dirty\|crash` (ST-15) |

**Снятие lock разрешено** только без inflight и при возрасте ≥ 10 мин, с флагом `--break-lock --force`
(иначе exit 3). `phase.ts` — источник возраста; карточка показывает «Оператор молчит N мин».

**Dry-run не пишет в продукт.** `apply` без `--apply`: `git apply --check --index` и только.
`--apply` без `--confirm` → **exit 2 `confirm-required`**, запись не начинается.

### 12.1 · Реальный apply (`--apply --confirm`) — два коммита

Порядок: lock → inflight → verify → **`git apply --index`** → гейты → коммит → `operator.applied`
→ `resolve --status applied --commit <sha>` → `release` claim → аудит-коммит → lock в history.

| Шаг | Что происходит | Правило |
|---|---|---|
| Гейты | `tsc ≤181` · `parity PASS` · `docvis УТЕЧЕК=0` · `junction violations ≤3` · `vitest 0 failed` (таймаут 180 с ⇒ `skipped`) | вердикт даёт **baseline-парсер**, а не код процесса: `npm run typecheck` выходит с ошибками уже на канонических 181 |
| Красный гейт | `operator.rejected` + `reason: gate`, коммита нет, apply остаётся в индексе, inflight — улика, lock снят, **exit 1** | откат запрещён: `git checkout -- <paths>` уничтожил бы чужой WIP (ARCH §10.10) |
| Коммит продукта | `git commit -m "<subject>\n\nIdem: <idem>" -- <paths пакета> + team-m/zones/<zone>/packs/<task>-<step> + team-m/RUNS/<runId>` | **только pathspec**, ни `-a`, ни `--all`: чужой WIP не едет (ST-04) |
| Журнал | `operator.applied {seq,ts,idem,worker,phase:'commit',paths,commit,gates[]}` | писатель один, файл свой (I6) |
| Resolve | `resolveInto` → `done/<idem>/result.json {status:'applied',commit,gates}`, `queue/<idem>` удаляется | `applied` — единственный источник слова «применено» (I14) |
| Release | token-каталог → `claims/<A>:<T>/released/<token>/` | задача освобождена |
| Аудит-коммит | `git commit -- team-m/RUNS/done team-m/RUNS/claims team-m/RUNS/queue team-m/RUNS/<runId>/operator.jsonl` с тем же трейлером | если RUNS уже вошёл в первый коммит — не дублировать |
| Итог | lock → `operator.history/`, inflight → `dryruns/<idem>.inflight.json`, exit 0 `{mode:'apply',commit,commitAudit?,gates,resolved:true}` | — |

**Обрыв между apply и commit лечится самим apply:** `git apply --reverse --check` + поиск трейлера
`Idem:` ⇒ `alreadyApplied`, продуктовый коммит не повторяется, доводится хвост
(журнал → resolve → release → аудит). Reverse-check прошёл, а трейлера нет ⇒ `waiting-owner`,
`reason: crash`, автопродолжения нет (ST-04).

**Проведённые прогоны:** `a10da17` — продукт (`team-m/M1-P2-ACCEPTANCE.md` 20 строк + пакет + `RUNS/2026-10-18-003`);
`01c9a03` — аудит (`RUNS/done`, `claims/…/released`, `queue/.gitkeep`, `operator.jsonl`). Чужой WIP в оба не попал.

**`status --agent --task`** дополнен блоком `operator: {lock, inflight[], dryrun}`.

## 13. RUNS/INDEX.json — снимок для PULSE

`opencode /file/content` **не отдаёт листинг каталога** (500), поэтому PULSE читает один файл.

```bash
node team-m/tools/team.mjs index     # пересобрать снимок
```

* Генерируется **только** `team.mjs`: команда `index` + авто-refresh после
  `claim|renew|release|takeover|enqueue|resolve|apply`. **Руками не правится** — правка перезаписывается.
* Публикация атомарная: tmp + один `rename` (фикс 009-2).
* Схема (§9 спеки MISSION-CONTROL-v1): `{v,updatedAt,generatedBy,claims[],queue[],done[],operator:{lock,phase,inflight[],history[]},runs[]}`.
  `claims[]` — только активные token-каталоги (`released`/`archive` и `fixture:true` исключены);
  `queue[]` — по mtime; `done[]` — из `result.json`; `runs[]` — из `run.json` (без `_template`).
* Отсутствие INDEX.json у PULSE = `errorKind: missing`, а **не** «задач нет» (I7).

— 003 · 2026-10-18