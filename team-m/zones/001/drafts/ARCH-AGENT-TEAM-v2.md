# ARCH-AGENT-TEAM · v2 · 001 · 2026-10-18

> Вход: `STRESS-AGENT-TEAM-2026-10-18.md` (002, 22 находки), `ARCH-AGENT-TEAM-v1.md`, `HARNESS-BOOST`, `BRIEF`.
> Выход: архитектура, пригодная к реализации. Без кода.
> Канон-снапшот: beLive `8fec57a` · tsc=181 · vitest 831/69 · PARITY PASS · docvis 0 · junction 3; PULSE `3f9b940`.
> ⚠️ 001 без инструментов записи — файл сохранён координатором 003 без правок содержания.

**Переформулировка:** каждый зонный агент сам заявляет задачу и пакет; Оператор — единственный писатель продукта, одна полоса; Никита видит план, журнал и «сейчас» в карточке.
**Сверка с диспатчем:** расхождения нет. Уточнение v1 («сам ставит в очередь, будит один диспетчер») сохранено.

## 0. ВЕРДИКТ

Каркас v1 подтверждён. **22/22 находки приняты**, 10 формулировок отбиты. Четыре P0 закрыты в v2: `pack`, `verify --summary --numstat`, claim-warn/verify-concrete, inflight+pathspec+`--index`+reconcile. M0/M1/P2 исполнимы; один писатель, одна полоса, ноль новых сервисов.

## 1. РЕШЕНИЯ ПО 5 ВОПРОСАМ 005 — ПОДТВЕРЖДЕНЫ

| № | Решение | Что уточнено в v2 |
|---|---|---|
| 1 | Один Оператор-лейн — жёсткий инвариант | lock = каталог с `phase.json`; liveness виден карточке |
| 2 | Автор шагов — 001 в envelope | shared-пакет тоже авторит 001 (ST-10) |
| 3 | Зоны пишут только пакеты | появился производитель пакета — `pack` (ST-01); зонам custom tool вместо bash (ST-05) |
| 4 | Журнал в git `team-m/RUNS/` | commit pathspec включает RUNS и на провале (ST-11); ротация (ST-21) |
| 5 | Провал гейтов → `waiting-owner` | терминальный исход всегда уводит idem из очереди (ST-07); reason enum (ST-15) |

## 2. РЕШЕНИЯ ПО 22 НАХОДКАМ

| id | Sev | Решение | Правка v2 |
|---|---|---|---|
| ST-01 | P0 | **ПРИНЯТО** | M1 `pack`: скретч `zones/<zone>/packs/<task>-<step>/work/<product-path>`; diff против блоба `baseCommit`; заголовки `a/… b/…`; самопроверка `git apply --numstat`; `meta+idem`; повтор после reject тем же `pack` |
| ST-02 | P0 | **ПРИНЯТО** | `verify` парсит только `git apply --summary --numstat`: все пути `diff --git`, `rename/copy from|to`, `delete`, `create` ∈ claim∪zone. `+++ b/…` больше не источник |
| ST-03 | P0 | **ПРИНЯТО** (уточнение) | На claim — только warn; отказ — на verify по конкретным путям патча. Критерий AGT-09 «пересечение paths → отказ» снят. Проза в `paths[]` игнорируется с warn |
| ST-04 | P0 | **ПРИНЯТО** | `inflight/<idem>.json` до apply; старт с inflight ⇒ `waiting-owner`; commit только `-- <paths>`; `apply --index`; `git apply --reverse --check` = «уже применено»; reconcile при старте |
| ST-05 | P1 | **ПРИНЯТО** | Зонам `bash: deny` **без allowlist**; один custom tool `team` (action enum, in-process, структурные аргументы); `apply` — только CLI Оператора |
| ST-06 | P1 | **ПРИНЯТО** | `operator.lock/` — каталог + `phase.json {phase,ts,idem}` через rename; карточка «Оператор молчит N мин»; `--break-lock` только при отсутствии inflight и path-scoped clean |
| ST-07 | P1 | **ПРИНЯТО** | Любой терминальный исход: `queue/<idem>` → `done/<idem>`. `waiting-owner` — состояние claim/журнала, никогда не очередь |
| ST-08 | P1 | **ПРИНЯТО** | `git diff --quiet <base>..HEAD -- <paths>`; 412 только если paths тронуты; HEAD equality снято |
| ST-09 | P1 | **ПРИНЯТО** | `git apply --check --index` → `apply --index`; чужой грязный worktree по этим paths не проезжает |
| ST-10 | P1 | **ПРИНЯТО** | Автор shared-пакета (`types.ts`, `package.json`, `ROADMAP.json`) — 001; применяет Оператор; `meta.author` |
| ST-11 | P1 | **ПРИНЯТО** | Commit pathspec = paths пакета + `RUNS/<runId>` + `done/<idem>` на любом исходе; недельный snapshot `team-m`; контракт M1, исполнение P2 |
| ST-12 | P1 | **ПРИНЯТО** | При активной задаче live-ось берёт `claim.sid`; `sid_src`; расхождение = «сессия сменилась», не «offline» |
| ST-13 | P1 | **ПРИНЯТО** | Для «применено»: `done/<idem>` > журнал > live. `idle` + открытый шаг = «молчит, шаг не закрыт». `idle` никогда не даёт `done` |
| ST-14 | P1 | **ПРИНЯТО** | GlobalMap: 30 параллельных чтений `ROADMAP-<agent>.json` + claims, кэш 30с (≈1 rps); `errorKind: missing|parse|http|network`; пустая матрица только при `missing`. Критерий «1 запрос» снят |
| ST-15 | P1 | **ПРИНЯТО** | Base-reject пишет `waiting-owner`; `reason` enum `{base,gate,conflict,dirty,crash}`; карточка ветвит по причине |
| ST-16 | P1 | **ПРИНЯТО** | `planRev` в `step.*`; счёт только по текущему rev; чип `orphans: N`; orphan-события не исчезают молча |
| ST-17 | P2 | **ПРИНЯТО** | Mode allowlist `100644|100755` по `--summary`; `120000` (symlink) и `160000` (submodule) reject |
| ST-18 | P2 | **ПРИНЯТО** | Явный deny `.git/**` и абсолютных путей; `--index` (`git verify_path`); на bare `git apply` не полагаться |
| ST-19 | P2 | **ПРИНЯТО** | Порядок очереди = mtime каталога `queue/<idem>` (один ext4-клок), tie-break `idem`; ISO — только в UI |
| ST-20 | P2 | **ПРИНЯТО** | WSL resume: `renew` — первое действие; token-каталог ENOENT ⇒ hard fail (fail-closed), не takeover |
| ST-21 | P2 | **ПРИНЯТО** | Месячная ротация `operator-YYYY-MM.jsonl`; карточка читает `done/<idem>/result.json` по ключу, без readdir `done/` |
| ST-22 | P2 | **ПРИНЯТО** | Каждая ось подписана возрастом («план · 24с», «live · 3с»); оси не смешиваются в один статус; stale явен |

## 3. ИНВАРИАНТЫ v2

1. **I1 · Один писатель.** Продукт меняет только Оператор. Зона пишет только в свою зону: доки, пакеты, свой журнал.
2. **I2 · Claim + lease.** Один активный run и один claim с токеном; `claim.sid` — сессия владельца; просроченный claim забирается только `--takeover` с событием.
3. **I3 · WIP=1.** У агента одна активная задача; у Оператора одно применение.
4. **I4 · Цепь последовательна; параллель — между зонами.** Пересечение glob на claim — warn; жёсткая проверка — по конкретным путям патча до apply. Shared-файлы — автор 001, применяет Оператор.
5. **I5 · Шаг = поставка с приёмкой**, не tool-call. Tool-call — только живая подстрока «сейчас».
6. **I6 · Один писатель на файл.** `events.jsonl` — зона; `operator.jsonl` — Оператор.
7. **I7 · Unknown — значение.** Нет данных → `—` с причиной; `done` из отсутствия данных не выводится.
8. **I8 · Идемпотентность.** `idem` — ключ очереди; доказательство применения = `done/<idem>/result.json` + трейлер `Idem:`; повтор = no-op.
9. **I9 · Inflight до apply.** Нет apply без `inflight/<idem>.json`; любой inflight на старте ⇒ `waiting-owner`, без авто-продолжения.
10. **I10 · Terminal queue.** Очередь — inbox, не состояние. Любой терминальный исход уводит idem в `done/`; `waiting-owner` живёт в claim/журнале.
11. **I11 · Path-scoped base.** Валидность base проверяется по путям пакета; чужой коммит не инвалидирует пакет.
12. **I12 · claim.sid.** Live-ось активной задачи берётся из claim; `sid_src` виден; смена сессии ≠ offline.
13. **I13 · planRev.** `step.*` несут `planRev`; счётчики — только текущий rev; orphan-события видны числом.
14. **I14 · done > journal > live.** Для «применено» приоритет `done` > журнал > live; `idle` не даёт `done`; открытый шаг запрещает слово «закончил».
15. **I15 · Поверхность патча.** Единственный парсер — `git apply --summary --numstat`; все его пути ∈ claim∪zone; modes `100644|100755`; `.git/**`, абсолютные пути, symlink/submodule — deny; `--index` везде.

## 4. M0 — ПЛАН + ЖУРНАЛ + КАРТОЧКА (read-only, нового сервиса НЕТ)

| Файл | Репо | Действие |
|---|---|---|
| `team-m/ROADMAP-SCHEMA-v2.md` | beLive | новый: `paths[]`, `steps[]`, `planRev`, правило additive |
| `team-m/RUNS/README.md` + `RUNS/_template/{run.json,events.jsonl}` | beLive | новый каркас |
| `team-m/RUNS/2026-10-18-001/{run.json,events.jsonl}` | beLive | seed: реальный run круга |
| `src/lib/roadmap.ts` | PULSE | правка: `errorKind` additive; v1/v2 без регресса |
| `src/lib/globalMap.ts` | PULSE | новый: 30 параллельных чтений + claims, кэш 30с |
| `src/lib/runJournal.ts` | PULSE | новый: fold журнала, `planRev`, `orphans`, `unknown` |
| `src/lib/stepCard.ts` | PULSE | новый: селектор `plan+journal+done+live`; `claim.sid`; precedence |
| `src/panels/StepCard.tsx` | PULSE | новый: правый верхний угол, свёрнутая пилюля |
| `src/panels/GlobalMap.tsx` | PULSE | новый: матрица `agent × active task` |
| `src/panels/RoadmapStrip.tsx` | PULSE | правка: опциональные чипы `steps` |
| `src/App.tsx` | PULSE | правка: монтирование StepCard |

**Правила M0.** Карточка не выводит `done` из `idle`; пустая матрица — только при `missing`; битый JSON/HTTP/network — плашка ошибки и `unknown`, не «задач нет»; `claim.sid` приоритетен; `planRev` фильтрует события; критерий «ровно 1 запрос» отсутствует.

## 5. M1 — CLAIM/LEASE + PACK + QUEUE + VERIFY

| Файл | Репо | Действие |
|---|---|---|
| `team-m/tools/lib.mjs` | beLive | новый: fs-lock (mkdir), idem, paths, append-only журнал |
| `team-m/tools/team.mjs` | beLive | новый CLI: `claim|renew|release|enqueue|pack|verify`; `apply/reconcile` — P2 |
| `.opencode/tool/team.ts` | beLive | новый: **один** custom tool зоны; action enum, структурные аргументы, без shell |
| конфиг прав агентов | beLive | зонам `bash: deny` без allowlist; `edit` только `team-m/zones/<zone>/packs/**` + доки; `apply` недоступен; Оператор — CLI |
| `team-m/RUNS/{claims,queue,done}/` | beLive | каталоги (ext4 only) |
| `team-m/TRIGGERS/operator.md` | beLive | строка «ТВОЙ ШАГ» — существующий механизм |
| `team-m/RUNS/README.md` | beLive | контракты claim/pack/queue/done/inflight |

**Поток M1.** claim (sid в owner.json) → pack (скретч, блоб base, `--numstat`, idem) → enqueue (`mkdir`, EEXIST=no-op) → verify (`--summary --numstat`, все пути, mode/.git deny, path-scoped base, `--check --index`) → терминальный исход уводит idem в `done/` → reason enum. Shared-пакет авторит 001. Commit pathspec с RUNS зафиксирован контрактом; исполнение — P2.

## 6. P2 — ОДИН ЛЕЙН ОПЕРАТОРА

| Что | Правка |
|---|---|
| Старт | reconcile: читать inflight; `reverse --check` + поиск трейлера `Idem:`; применено+commit ⇒ `done`; иначе `waiting-owner` (reason `crash`/`dirty`), без авто-продолжения |
| Apply | `inflight/<idem>.json` (tmp+rename) **до** apply → `git apply --index` → гейты → commit `-- <paths> RUNS/<runId> done/<idem>` + трейлер `Idem:` |
| Lock | `RUNS/operator.lock/` + `phase.json` через rename; карточка «Оператор молчит N мин»; `--break-lock` только без inflight и при path-scoped clean |
| Очередь | порядок mtime `queue/<idem>`, tie-break `idem`; терминальный исход — `done/`; waiting-owner — claim/журнал |
| Гейты | красный гейт → `rejected` + `waiting-owner` (`reason=gate`); авто-ретрая нет |
| Патч | mode `100644|100755`; `.git/**`, абсолютные пути, symlink/submodule — deny; `--index` |
| WSL | после resume первым действием `renew`; token-каталог ENOENT ⇒ hard fail |
| Рост | месячная ротация `operator-YYYY-MM.jsonl`; `done/<idem>/result.json` по ключу; недельный snapshot `team-m` |
| Оси | каждая ось с возрастом; никогда не один смешанный статус |
| Ввод | неделя `--check`-прогонов без записи; затем один крошечный реальный пакет |

## 7. КОНТРАКТЫ v2 (additive)

- **task** (`ROADMAP-<agent>.json`): brick += `paths[]` (glob-only; проза — warn), `steps[{id,title,accept}]`, `planRev:int`, `runId`; `version:2`; v1-loader не ломается. `planRev` растёт при любом изменении шагов; id стабильны внутри rev.
- **run.json:** `{v:2,runId,taskId,agent,zone,sid,baseCommit,planRev,startedAt,chain[]}`.
- **events.jsonl:** `{v:2,seq,ts,type,runId,taskId,planRev,stepId?,agent,evidence?,reason?}`; типы v1 + `step.waiting`; `seq` монотонен; `reason` зоны — свободный, Оператора — enum.
- **claim** `RUNS/claims/<taskId>/owner.json`: `{taskId,runId,agent,sid,token,claimedAt,heartbeat,leaseUntil,paths[],baseCommit}`; lease = mtime `renew.<n>`; takeover = rename token-каталога в archive.
- **pack:** `meta.json {taskId,stepId,runId,agent,author,baseCommit,paths[],idem,createdAt}` + `change.patch` + `accept.md`; скретч `work/<product-path>`; `idem = sha256(taskId:stepId:sha(patch):baseCommit)`.
- **queue** `RUNS/queue/<idem>/request.json`: `{idem,taskId,stepId,runId,agent,pack,baseCommit,paths[],requestedAt}`; порядок — mtime каталога, не ISO.
- **operator.jsonl:** `{seq,ts,type,idem,worker,phase?,paths[],commit?,gates?{tsc,vitest,parity,docvis,junction},reason?}`; типы `claimed|applied|rejected`; `reason ∈ {base,gate,conflict,dirty,crash}`.
- **done** `RUNS/done/<idem>/result.json`: `{idem,status:applied|rejected,commit?,gates,reason?,paths[],at,reconciled?}`.
- **inflight** `RUNS/operator.inflight/<idem>.json`: `{idem,runId,taskId,stepId,agent,baseCommit,paths[],phase:apply|gate|commit,ts}`; пишется до apply.
- **lock** `RUNS/operator.lock/` + `phase.json {phase,ts,idem}` через tmp+rename; наличие каталога = занято.
- **map error:** `Roadmap {bricks,collision,error:string|null,errorKind:'missing'|'parse'|'http'|'network'|null}` — additive, старый UI не ломается.

## 8. КАРТОЧКА v2

| Поле | Источник | Нет данных |
|---|---|---|
| Агент · зона · сессия | `claim.sid` > `contactPick`; `sid_src` | «сессия не найдена»; при расхождении — «сессия сменилась» |
| Задача · план | claim → `ROADMAP-<agent>.json`; `planRev` | «нет активной задачи» |
| Прогресс | `step.done` только текущего `planRev` / `steps[]` | «шаги не размечены»; чип `orphans: N` |
| Шаги | план + последнее событие шага в текущем rev | только live-строка |
| Текущий шаг | `step.started` без `step.done`; подстрока — `obrazOf` | при idle и открытом шаге — «молчит, шаг не закрыт» |
| Применено | `done/<idem>` > журнал > live | «не применено»; `idle` не даёт «закончил» |
| Оператор | queue (mtime) + inflight + `operator.jsonl` + done | «заявок нет» |
| «Ждёт тебя» | `/permission` + `waiting-owner` + `reason` | «никто не ждёт» |
| Честность | `truth{plan,journal,live}` + `unknown[]` | всегда видно, чего не хватает |
| Возраст осей | P2: «план · 24с», «live · 3с» | ось помечена stale, не смешана |

**Три оси не смешаны:** plan (замысел) · journal (факт намерения) · live (SSE «сейчас»).
**Глобальная карта:** 30 параллельных чтений `ROADMAP-<agent>.json` + claims, кэш 30с; ошибка типизирована; пустая матрица только при `missing`; клик → таб агента.

## 9. ПРИЁМКА 009 — 3 + 3 КРИТЕРИЯ

### M0 готов
1. **Типизированные ошибки на фикстурах.** Набор: valid v1, valid v2, missing, broken JSON, HTTP 500, network down. Для каждого — точный `errorKind` и точная подпись карточки/карты; ни в одном случае нет «задач нет» или «done» из отсутствия данных. Проверяется автотестом, не глазами.
2. **Приоритеты и идентичность.** Фикстуры: (а) `done` applied + открытый шаг + live idle ⇒ «применено <commit>»; (б) без `done` + открытый шаг + idle ⇒ «молчит, шаг не закрыт», слова «закончил» нет; (в) `claim.sid ≠ contact.sid` ⇒ «сессия сменилась», не «offline»; (г) события rev1 + план rev2 ⇒ счёт только rev2 + `orphans:N`. Точные строки/поля в assert.
3. **Диф и replay.** beLive-диф продукта = 0; PULSE-диф = только заявленные файлы; `probe:visual`/`verify:visual` зелёные; beLive tsc=181, vitest 831/69, PARITY PASS; fold seed-run из чистого клона deep-equal состоянию карточки.

### M1 готов
1. **Корпус патчей.** `pack` из скретча даёт патч, принятый `git apply --numstat`; `verify` даёт exit 0 на своём пути и exit 1 на: чужом пути, `rename from` чужой зоны, `delete` чужого файла, `create` чужого файла, mode `120000/160000`, `.git/hooks/*`, абсолютном пути, `..`; повторный `pack` после reject даёт тот же idem. Таблица exit-кодов.
2. **Гонки и base.** 20 параллельных claim одной задачи ⇒ ровно 1 победитель, 19 получают owner/sid/lease, не тишину; 20 параллельных enqueue одного idem ⇒ 1 каталог, 19 exit 0; rejected уходит в `done/`, следующий элемент не стоит; порядок очереди стабилен при разных ISO-смещениях; несвязанный коммит не инвалидирует пакет, тронутый путь даёт 412; грязный index по пути ловится `--check --index`; после терминального исхода очередь пуста.
3. **Контракты и replay.** Fold событий содержит `planRev` и `orphans`; claim содержит `sid`; `reason` — только enum; тесты `done>journal>live`; `pack` не пишет в `src` (продуктовый диф = 0); beLive-гейты не сдвинуты; replay из чистого клона даёт те же `done`/журнал.

## 10. ЧТО ОТБИТО

1. `+++ b/…` как единственный парсер патча — отбито (ST-02).
2. Пересечение glob на claim как жёсткий отказ — отбито (ST-03; карта зон не разбиение).
3. `HEAD = baseCommit` как условие apply — отбито (ST-08; path-scoped base).
4. Критерий «ровно 1 запрос» у GlobalMap — отбито (ST-14; 30 чтений + кэш).
5. `git status` как улика crash — отбито (ST-04; inflight + reverse-check).
6. bash-allowlist для зон — отбито (ST-05; custom tool без shell).
7. `live idle = закончил/применено` — отбито (ST-13; done > journal > live).
8. Хранение rejected в очереди — отбито (ST-07; terminal queue).
9. ISO `requestedAt` как порядок очереди — отбито (ST-19; mtime каталога).
10. Авто-rollback `git checkout -- <paths>` — отбито: при штатно грязном дереве это уничтожает чужой WIP; вместо него — inflight + reconcile.

## 11. КИРПИЧИ

**AGT (ROADMAP-001):** AGT-01 desc → «v1 как вход для атаки»; AGT-02 `planRev`; AGT-03 inflight-контракт; AGT-04 planRev/orphans/precedence; AGT-05 claim.sid/«шаг не закрыт»/reason; AGT-06 30 чтений+кэш+errorKind (без «1 запрос»); AGT-07 claim.sid; AGT-08 pack; AGT-09 `--summary --numstat` + warn/verify; AGT-10 custom tool; AGT-11 inflight/--index/pathspec/reconcile; AGT-12 terminal queue/reason/mode/.git/mtime/WSL/ротация; AGT-13 status → done; AGT-14 3+3 критерия; AGT-16 mtime-wake. **Добавить:** AGT-18 «ARCH v2» (done).

**ST (ROADMAP-002):** ST-01…06 — обновить desc (ST-03 owner 001); **добавить** ST-07…22. Существующие не удаляются.

— 001 · 2026-10-18
