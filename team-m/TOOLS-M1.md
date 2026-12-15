# TOOLS-M1 · как агент делает claim → pack → enqueue · 003 · 2026-10-18

> Контракты и коды: `RUNS/README.md` §10–§11, `tools/team.mjs`, `tools/lib.mjs`.
> Архитектура: `zones/001/drafts/ARCH-AGENT-TEAM-v2.md` §5, `zones/003/drafts/ARCH-ADDENDUM-v2.1-009.md`.

## 0. Два входа, одно ядро

* **Custom tool `team`** (`.opencode/tools/team.ts`) — для агента зоны: `team: allow` у 001/002/005/009.
  `agent` и `sessionID` берутся из сессии, шелл-строк нет вообще.
* **CLI** (`node team-m/tools/team.mjs <команда>`) — для Оператора и отладки; те же команды, полный набор флагов.

`apply` и `reconcile` — **P2**: в tool их нет, CLI отвечает exit 2. Продукт пишет только Оператор (I1).

> ⚠️ Custom tool подхватывается при старте OpenCode. В сессии, где он добавлен, может не появиться —
> тогда используй CLI напрямую. Проверка в этой сессии невозможна.

## 1. Порядок шага (агент)

```
1. claim   → получить token, sid записан в owner.json
2. (работа) правишь ТОЛЬКО скретч/свою зону; в src/ не пишешь
3. pack    → change.patch + meta.json + accept.md в zones/<agent>/packs/<task>-<step>/
4. enqueue → заявка в RUNS/queue/<idem>/request.json
5. verify  → exit 0 = пакет принят к применению
6. ждёшь Оператора; после resume (WSL) — ПЕРВЫМ действием renew
```

## 2. Через custom tool

| Шаг | Вызов | Что важно |
|---|---|---|
| claim | `team(action=claim, task=AGT-04, paths=["src/lib/**"], leaseMin=30)` | exit 0 — твой; exit 3 — claim чужой, в ответе `owner` |
| renew | `team(action=renew, task=AGT-04)` | после resume/suspend — первым; exit 4 = токен исчез, **hard-stop** |
| release | `team(action=release, task=AGT-04)` | задача свободна, можно брать другую |
| pack | `team(action=pack, task=AGT-04, step=journal, path=src/lib/runJournal.ts, content=<полный файл>)` | `content` — **полное** новое содержимое; tool пишет его во временный `team-m/.tmp/` и удаляет |
| enqueue | `team(action=enqueue, task=AGT-04, step=journal, paths=["src/lib/runJournal.ts"])` | повтор того же idem — `duplicate:true`, exit 0 |
| verify | `team(action=verify, idem=<64 hex>)` | 0 — принято; 1 — отказ с `reasons`; 12 — base-drift (тело `http: 412`) |
| status | `team(action=status, task=AGT-04)` | owner, lease и очередь (порядок = mtime) |

## 3. Через CLI (Оператор, отладка)

```bash
node team-m/tools/team.mjs claim --agent 001 --task AGT-04 --run 2026-10-18-001 \
     --sid ses_abc --paths "src/lib/**,team-m/zones/001/**" --lease-min 30 --base 8fec57a

node team-m/tools/team.mjs pack --agent 001 --zone 001 --task AGT-04 --step journal \
     --path src/lib/runJournal.ts --content-file team-m/zones/001/packs/AGT-04/work/runJournal.ts --base 8fec57a

node team-m/tools/team.mjs enqueue --agent 001 --task AGT-04 --step journal --run 2026-10-18-001 \
     --pack team-m/zones/001/packs/AGT-04-journal --paths "src/lib/runJournal.ts" --base 8fec57a

node team-m/tools/team.mjs verify --idem <idem>

node team-m/tools/team.mjs takeover --agent 001 --task AGT-04 --run 2026-10-18-001 \
     --sid ses_new --paths "src/lib/**"          # только при истёкшем lease

node team-m/tools/team.mjs resolve --idem <idem> --status applied --commit <sha>
node team-m/tools/team.mjs resolve --idem <idem> --status rejected --reason gate
```

## 4. Коды ответа (читать глазами)

| Код | Что делать |
|---|---|
| 0 | всё прошло; `enqueue` может вернуть `duplicate:true` — это норма |
| 1 | отказ: sanitize/ввод или `verify` reject; в ответе `reason` и `reasons[]` — читать, а не угадывать |
| 2 | `apply`/`reconcile` — P2, к Оператору |
| 3 | claim занят: `owner` = кому принадлежит задача; ждать `renew` владельца или истечения lease → `takeover` |
| 4 | каталог токена исчез — fail-closed: **стоп**, не начинать новый пакет молча |
| 12 | base-drift: пути пакета тронуты между базой и HEAD ⇒ пересобрать `pack` на новой базе. Тело ответа: `{"http":412,"reason":"base-drift"}` |

## 5. Что agent не может

* писать в `src/`, `js/`, `belive-feed-bot/` — только Оператор (I1);
* `apply`/`reconcile` — их нет в tool и exit 2 в CLI;
* бинарные шаги — `pack` вернёт `binary-patch`, дроби шаг;
* symlink/submodule (`120000`/`160000`) и `.git/**` — `verify` отклонит;
* пути вне `claim ∪ zone` — пересечение глобов на claim даёт лишь warn, отказ делает `verify`.

## 6. P2 · ЛЕЙН ОПЕРАТОРА — DRY-RUN (записи в продукт нет)

Сухой прогон отвечает на один вопрос: **«применится ли этот пакет, если дать GO?»**
Продукт, индекс и очередь он не трогает: только `git apply --check --index` и записи в `RUNS/`.

```bash
node team-m/tools/team.mjs apply                  # старейший idem по mtime, dry-run по умолчанию
node team-m/tools/team.mjs apply --idem <idem>    # конкретная заявка
node team-m/tools/team.mjs reconcile --check      # есть ли inflight → waiting-owner
node team-m/tools/team.mjs lock-status            # lock, phase.json, возраст, inflight, очередь
node team-m/tools/team.mjs break-lock --force     # только без inflight и при возрасте lock ≥ 10 мин
node team-m/tools/team.mjs apply --apply          # exit 2: real apply gated by GO
```

**Порядок внутри `apply`:** выбор старейшего `queue/<idem>` → `mkdir operator.lock` (занят ⇒ exit 3) →
`phase.json` (`lock` → `check` → `done`, tmp+rename) → **`operator.inflight/<idem>.json` ДО проверок** →
повторный `verify` (ownership, path-scoped base) → `git apply --check --index` →
`dryruns/<idem>.json` + `operator.dryrun` в `RUNS/<runId>/operator.jsonl` →
lock в `operator.history/<ts>-<idem>/`, inflight в `dryruns/<idem>.inflight.json`.

| Код | Что значит в лейне |
|---|---|
| 0 | `checked` — пакет прошёл verify и `--check --index`; **записи не было** |
| 1 | `rejected` — verify reject или `--check --index` не прошёл (грязный индекс) |
| 2 | `--apply`: реальная запись закрыта до GO |
| 3 | `operator.lock` занят (в ответе `lock.{phase,idem,ageMin}`) или ломать lock рано/нельзя |
| 5 | `reconcile --check` нашёл `operator.inflight` ⇒ `waitingOwner`, ничего не применено и не удалено |
| 12 | base-drift: тело `{"http":412,"reason":"base-drift"}`; inflight и lock сняты |

**Что dry-run НЕ делает:** не пишет в `src/js/belive-feed-bot`, не трогает индекс и рабочее дерево,
не удаляет заявку из очереди, не пишет `done/` и `resolve`. Терминальный исход остаётся за `resolve`.

### 6.1 · Реальный apply (`--apply --confirm`)

```bash
node team-m/tools/team.mjs apply --idem <idem> --apply --confirm [--message "docs: …"]
```

`--apply` **без** `--confirm` → exit 2 (`confirm-required`), запись не начинается.
С разрешением лейн идёт: lock → inflight → verify → **`git apply --index`** → гейты →
коммит → журнал → resolve → release claim → аудит-коммит.

| Гейт | Baseline | Источник вердикта |
|---|---|---|
| `tsc` | ≤ **181** ошибок | счётчик `error TS` (npm выходит с ненулевым кодом уже на базовых 181 — код процесса **не** вердикт) |
| `verify:parity` | `PARITY PASS` | текст отчёта |
| `verify:docvis` | `УТЕЧЕК=0` | счётчик из отчёта |
| `verify:junction` | `violations ≤ 3` | счётчик из отчёта |
| `vitest run` | `0 failed`; таймаут 180 с ⇒ `skipped: «не гонял»`, docs-only не блокируется | код процесса |

* **Красный гейт** ⇒ `operator.rejected` + `reason: gate`, коммита **нет**, apply остаётся в индексе
  как есть, inflight сохраняется уликой, lock снят, `waiting-owner`, **exit 1**. Откат НЕ делается:
  `git checkout -- <paths>` уничтожил бы чужой WIP.
* **Зелёные гейты** ⇒ коммит **только** по pathspec:
  `<пути пакета>` + `team-m/zones/<zone>/packs/<task>-<step>` + `team-m/RUNS/<runId>`
  (никаких `-a/--all`), сообщение `<subject>` + трейлер `Idem: <idem>`.
* Затем `operator.applied` в `RUNS/<runId>/operator.jsonl` → `resolve --status applied --commit <sha>`
  (очередь пустеет, `done/<idem>/result.json` = applied) → `release` claim владельца →
  **аудит-коммит только `team-m/RUNS`** (`done`, `claims`, `queue`, `operator.jsonl`) с тем же трейлером.
* Lock → `operator.history/`; inflight → `dryruns/<idem>.inflight.json`; exit 0
  `{mode:'apply', commit, commitAudit?, gates, resolved:true}`.
* **Повтор после обрыва** (kill -9 между apply и commit) лечится сам: `git apply --reverse --check` +
  поиск трейлера `Idem:` ⇒ `alreadyApplied`, продуктовый коммит не повторяется, хвост apply
  (журнал → resolve → release → аудит) доводится. Reverse-check без трейлера ⇒ `waiting-owner`,
  `reason: crash`, автопродолжения нет.

Первый реальный apply: продукт `a10da17` (`team-m/M1-P2-ACCEPTANCE.md` 20 строк + пакет + `RUNS/2026-10-18-003`),
аудит `01c9a03` (`RUNS/done`, `claims/released`, `queue/.gitkeep`, `operator.jsonl`). Чужой WIP в оба не попал.

## 7. Тесты

```bash
cd /home/nikit/projects/beLive && node --test team-m/tools/team.test.mjs
```

18 тестов, ноль зависимостей: sanitize · 20 параллельных claim · lease/takeover/renew · 20 параллельных enqueue ·
pack (патч сам себя проверяет, повтор = тот же idem, `src/` не тронут) · 9 отказов verify · path-scoped base (0 / 12 = base-drift / грязный индекс) ·
resolve rejected (очередь пустеет) · порядок очереди по mtime · границы (/mnt/c, exit 4) ·
**лейн P2**: dry-run checked · base-drift 12 (инфлайт и lock сняты) · занятый lock 3 + `lock-status` ·
`break-lock` (без force 3 / stale+force → history с `operator.breaklock`) · `reconcile --check` (5 waitingOwner / 0 clean) ·
`--apply` 2 (продукт цел) · старейший по mtime и очередь не очищается · блок `operator` в `status`.

— 003 · 2026-10-18