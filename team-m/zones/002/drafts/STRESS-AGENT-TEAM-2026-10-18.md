# STRESS · АТАКА НА ARCH-AGENT-TEAM v1 · 002 · 2026-10-18

> Вход: ARCH v1, HARNESS-BOOST, `pulse-harness` (roadmap.ts, obraz.ts, live.ts, store.ts, contacts.ts, zones.ts, client.ts), `PULSE-ZONES.yaml`, dispatch v0.3, `HANDOFF-007-TO-007:96`, `PULSE-REGISTRY:51`, `ERA-DOCS-CARCASS:7`.
> ⚠️ 002 работал без инструментов записи — файл сохранён координатором 003 без правок содержания.

## 0. ВЕРДИКТ

**ТРЕБУЕТ ПАТЧА.** Каркас (один Оператор, журнал-файлы, карточка-селектор) — верный. Но M1 в текущей формулировке **неисполним**: у зоны нет механического пути «намерение → `change.patch`» (нет `pack`, bash deny, `edit` вне `src`), а два критерия приёмки M1 либо дедлочат карту зон, либо доказывают не то, что заявлено.
**M0 — можно** после 3 правок карточки. **M1 — нельзя** до ST-01/02/03. **P2 — нельзя** до ST-04/06/07/08.

## 1. СВОДНАЯ ТАБЛИЦА (22 находки: 4 P0 · 12 P1 · 6 P2)

| id | Сценарий | Sev | Лечение (минимальное) |
|---|---|---|---|
| ST-01 | Зона не может изготовить `change.patch`: `edit` вне `src`, `bash: deny`, в `team.mjs` нет `pack` (ARCH:82,86). Повторный pack после reject тоже невозможен | **P0** | +подкоманда `pack`: diff зоны-скретча против блоба `baseCommit`, пути переписываются в `a/… b/…`, валидация `git apply --numstat` |
| ST-02 | `verify` по `+++ b/…` слеп к **старой** стороне: `rename from src/b/core.ts → rename to src/a/core.ts` проходит как «в зоне A» и удаляет файл зоны B | **P0** | проверять `git apply --summary --numstat`: все пути из `diff --git`, `rename/copy from|to`, `delete`, `create` ∈ claim∪zone |
| ST-03 | Пересечение **glob**-paths на claim: `B01-HUB` и `B01-screen` владеют 4 одинаковыми масками (`PULSE-ZONES.yaml:19,53`), `PHONE` — `src/**/*.css` (:44) пересекает всё; в `paths` есть проза (`ControlDeck.tsx (текущий ДОК…)`) | **P0** | на claim — только warn; блокировать на `verify` по **конкретным** путям патча. Критерий «пересечение paths двух claim → отказ» (AGT-09) убрать |
| ST-04 | kill -9 после `apply`: `git status` как улика не работает — дерево штатно грязное (68 незакоммиченных, `REGISTRY:35`; чужой WIP 13 файлов, `PULSE-REGISTRY:51`) → либо вечный blocked, либо чужое едет в коммит и **два idem в одном коммите** | **P0** | `RUNS/operator.inflight/<idem>.json` до apply; на старте inflight ⇒ `waiting-owner`, без авто-продолжения; commit только `-- <paths>`; `apply --index` |
| ST-05 | `bash` allowlist обходится **redirect**-ом: `team-m/tools/team.mjs verify > src/App.tsx` — один ресурс, матчит `team.mjs *` → продукт перезаписан при `bash: deny` | P1 | зонам `bash: "deny"` **без** allowlist; `claim/enqueue/verify/pack` — custom tools `.opencode/tool/team-*.ts` (in-process, структурные аргументы, без shell) |
| ST-06 | kill -9 Оператора: `operator.lock` жив, очередь растёт, карточка показывает «в очереди 3» — «ждёт тебя» нет; self-dispatch умер молча | P1 | lock = каталог с `phase.json {phase,ts,idem}` через rename; карточка «Оператор молчит N мин»; `--break-lock` только при path-scoped clean + нет inflight |
| ST-07 | `operator.rejected` остаётся в `queue/<idem>` → «старейший первым» вечно берёт его; все зоны стоят (head-of-line) | P1 | queue→`done/<idem>` на **любом** исходе; `waiting-owner` — состояние claim/журнала, никогда не очередь |
| ST-08 | `HEAD ≠ baseCommit` отклоняет пакет, чьи paths не менялись: каждый apply (и ручной коммит Босса) инвалидирует все зоны → с ST-01 пересборка невозможна | P1 | base-проверка `git diff --quiet <base>..HEAD -- <paths>` + `apply --index`; 412 только если paths тронуты |
| ST-09 | `git apply` без `--index` применяется поверх грязного worktree: `--check` проходит по грязной версии, коммит забирает чужое | P1 | `--check --index` → `apply --index` (атомарный отказ по чужому состоянию этих paths) |
| ST-10 | Общий файл всегда «Оператор» → автор = исполнитель = приёмщик; самооценка, которую §1.2 сам запрещает | P1 | автором shared-пакета (`types.ts`, `package.json`, `ROADMAP.json`) — **001**, применяет Оператор |
| ST-11 | Журнал в git, но зоны не могут коммитить (bash deny) → `blocked`/`waiting-owner` запуски не попадают в git; replay после клона теряет именно провалы | P1 | коммит Оператора включает `RUNS/<runId>` + `done/<idem>` источника; недельный snapshot `team-m` |
| ST-12 | Карточка берёт sid из `PULSE-CONTACTS.json` (`contactPick:32-46`), а не из claim → live-ось читает чужую/старую сессию, журнал — из run | P1 | `claim.sid` приоритет при активной задаче; `sid_src`; «сессия сменилась», не «offline» |
| ST-13 | `obrazOf` `idle → 'done'` (`obraz:109`) + открытый шаг в журнале = «закончил» рядом со списком шагов (повтор О-6); `done/<idem>` не участвует в выводе «применено» | P1 | таблица приоритета: для «применено» `done/<idem>` > журнал > live; при открытом шаге подпись «молчит, шаг не закрыт» |
| ST-14 | GlobalMap: «ровно 1 запрос» невозможен — active-task живёт в `claims/*/owner.json`/`ROADMAP-<agent>.json`, не в `ROADMAP.json`; `loadRoadmap` catch-all → при link down пустая матрица = «задач нет» | P1 | 30 параллельных чтений + кэш 30с (≈1 rps); тип ошибки `missing\|parse\|http\|network`; пустая матрица только при `missing` |
| ST-15 | base-reject не пишет `waiting-owner` → тихая мёртвая очередь; `reason?` свободная строка, карточка не может ветвить | P1 | `operator.rejected.reason` enum `{base,gate,conflict,dirty}` → «ждёт тебя» + причина |
| ST-16 | Ревизия плана 001 меняет `stepId` → orphan-события: `done > total`, шаги исчезают молча | P1 | `planRev` в `step.*`; счёт только по текущему rev; чип `orphans: N` |
| ST-17 | Патч создаёт symlink/submodule/mode: `100644→120000`, `160000`; запись через symlink наружу | P2 | reject всех mode кроме `100644/100755` по `--summary` |
| ST-18 | `+++ b/.git/hooks/post-commit`, абсолютный путь | P2 | явный deny `.git/**` + `--index` (проходит `verify_path`); на `git apply` без флага **не полагаться** |
| ST-19 | Порядок очереди по ISO-строкам `requestedAt` с разных хостов (`+03:00` vs `Z`) → старейший голодает | P2 | порядок = mtime каталога `queue/<idem>` (один ext4-клок), tie-break `idem`; ISO — только в UI |
| ST-20 | WSL suspend: lease истёк во сне → takeover; владелец просыпается и продолжает | P2 | `renew` — первое действие после resume; при исчезнувшем token-каталоге — hard fail (fail-closed) |
| ST-21 | `operator.jsonl` и `done/` растут вечно; карточка не должна делать readdir `done/` (10k каталогов / 5с) | P2 | месячная ротация `operator-YYYY-MM.jsonl`; читать `done/<idem>/result.json` по ключу |
| ST-22 | 30с кэш плана + 5с live (`store:371-372`): оси спорят до 30с | P2 | подписывать возраст каждой оси («план · 24с»), не смешивать в один статус |

## 2. ДЕТАЛИ P0

### ST-01 · У M1 нет производителя главного артефакта
**Шаги.** 1) Зоне выдан конфиг из ARCH:86 (`bash: deny` + allow `claim|enqueue|verify`; `edit` только своя зона). 2) Зона прочитала `src/components/MixerPanel.tsx`, поняла правку. 3) Ей нужен `change.patch`. `git diff` → deny. `team.mjs pack` → нет такой подкоманды (ARCH:82). Записать файл в `src/` → `edit`-glob запрещает; даже если разрешить — «зона не пишет прод» (I1).
**Ожидание.** «Зона собирает пакет у себя» (§6.3). **Факт.** Сквозного пути нет ни одного: ни diff-движка, ни места, где лежит изменённая версия файла. Пакет можно только написать руками в формате unified diff.
**Лечение.** Одна подкоманда `pack`: принимает `--task --step --path <product-path> --from <scratch>`; читает блоб `git show <base>:<path>`, дифит с `--no-index`, переписывает заголовки в `a/<path> b/<path>`, гоняет `git apply --numstat` на себя, пишет `meta.json` + `idem`. Скретч — `zones/<zone>/packs/<task>/work/`.

### ST-02 · `+++ b/…` не видит удаления и переименования
**Шаги.** 1) Зона A владеет `src/components/MixerPanel*`, зона B — `src/stem/**`. 2) `git mv src/stem/bus.ts src/components/MixerBus.ts`. 3) `git diff` даёт `rename from/to` + заголовок `diff --git a/src/stem/bus.ts b/src/components/MixerBus.ts`. 4) `verify` по `+++ b/…` видит только `src/components/MixerBus.ts` → pass.
**Факт.** Файл зоны B удалён, `verify` зелёный. То же с `deleted file mode`.
**Лечение.** `git apply --summary --numstat <patch>`: все пути из вывода + оба пути rename ∈ claim∪zone. ~10 строк.

### ST-03 · Критерий пересечения glob-paths дедлочит реальную карту зон
**Шаги.** `B01-HUB.paths` и `B01-screen.paths` — 4 идентичные маски; `PHONE.paths = src/**/*.css` пересекает всё; в paths есть проза. **Факт:** либо наивное пересечение строк блокирует легальные зоны навсегда, либо эвристика глобов даёт ложные отказы/пропуски.
**Лечение.** Пересечение — только по конкретным путям патча (verify). На claim — warn. Критерий AGT-09 переписать.

### ST-04 · Улика «грязное дерево» в этом репо не отличает норму от аварии
**Шаги.** apply прошёл, Оператор убит до commit. `git status` показывает штатный WIP (68 файлов; чужой WIP 13). (а) считать грязь аварией → каждый запуск waiting-owner; (б) считать нормой → apply поверх полуприменённого, коммит забирает чужое, два `Idem:` в одном коммите.
**Лечение.** `RUNS/operator.inflight/<idem>.json` до apply; старт с inflight ⇒ waiting-owner; `commit -- <paths>`; `apply --index`; «уже применено» = `git apply --reverse --check`.

## 3. ДЕТАЛИ P1 (сжато)

- **ST-05.** Redirect обходит allowlist (`team.mjs verify > src/App.tsx` — один ресурс). → зонам `bash: deny` без allowlist; custom tools `.opencode/tool/team-*.ts`.
- **ST-06.** kill -9 Оператора: lock жив, очередь растёт молча. → lock-каталог + phase.json; карточка «Оператор молчит N мин».
- **ST-07.** rejected остаётся в очереди → head-of-line. → любой терминальный исход в `done/`; waiting-owner — в claim/журнале.
- **ST-08.** HEAD≠base отклоняет нетронутые paths. → `git diff --quiet base..HEAD -- paths` + `--index`.
- **ST-09.** apply без `--index` поверх грязного worktree. → `--check --index` → `apply --index`.
- **ST-10.** Общий файл всегда Оператор → самооценка. → автор shared-пакета 001.
- **ST-11.** Журнал в git, но зоны не коммитят → провалы не в git. → pathspec коммита включает RUNS; недельный snapshot.
- **ST-12.** Карточка берёт sid из контактов, не из claim. → claim.sid приоритет; `sid_src`.
- **ST-13.** `obrazOf idle→done` + открытый шаг = ложное «закончил». → done > журнал > live; «молчит, шаг не закрыт».
- **ST-14.** GlobalMap «1 запрос» невозможен; catch-all маскирует link down. → 30 чтений + кэш; типизированная ошибка.
- **ST-15.** base-reject не пишет waiting-owner; reason — строка. → enum `{base,gate,conflict,dirty}`.
- **ST-16.** Ревизия плана меняет stepId → orphan-события. → `planRev`; чип `orphans: N`.

## 4. ЧТО ВЫЧЕРКНУЛ (самопроверка)

1. `..`/абсолютные пути — `git apply` отказывает без `--unsafe-paths`.
2. `;`/`&&`/`|` — shell-scan режет на отдельные ресурсы; дыра только redirect.
3. «SSE down → врёт статусом» — `obrazOf` отдаёт broken/deaf выше всех.
4. Clock skew в run — `seq` монотонен, `ts` не участвует в fold; остался порядок очереди.
5. Двойной `git apply` — падает по содержимому; реальная угроза — дубль намерения под новым idem.

## 5. ЧТО ВЫЖИЛО

1. Один писатель продукта — верно и дёшево.
2. `mkdir` enqueue + EEXIST — настоящая атомарность на ext4.
3. `seq` в журнале — снимает класс атак на часы.
4. I7 «Unknown — значение» — единственная политика, которая не врёт.
5. Три оси plan/journal/live — декомпозиция верная, ломается join в одну пилюлю.
6. Журнал = файлы, карточка = селектор — ноль процессов/портов.
7. `git apply --check` до apply + отказ без ретрая — сохранить, дополнить `--index`.
8. Additive v2 для ROADMAP — регресс strip'а исключён.

## 6. УСИЛЕНИЯ (делают систему меньше)

1. **Токен = каталог, lease = mtime `renew.<n>`**; takeover = rename token-каталога в archive.
2. **`git apply --reverse --check` = «уже применено»**.
3. **`git apply --summary --numstat` — единственный парсер патча**.
4. **`--index` везде**.
5. **Path-scoped base вместо HEAD equality**.
6. **Custom tools вместо bash-allowlist**.
7. **Убрать критерий «1 запрос» у GlobalMap**.

## 7. ОТВЕТЫ НА §10 001

1. Crash apply→commit: не rollback и не `git status`; inflight + reverse-check + commit pathspec; waiting-owner — верно, но улика своя.
2. Общий файл: запрет claim по пересечению нельзя (карта не разбиение); rev CAS не нужен; автор shared — 001, применяет Оператор.
3. `done` + трейлер — оба; добавить startup-reconcile; для применённого `done` > журнал.
4. Lease: heartbeat = файл, lease = mtime; WSL suspend закрывается «renew первым действием; ENOENT ⇒ stop»; token-каталог.
5. Бинарные: запрет, но не лимитом строк — `--numstat` сам показывает `-`.

## 8. ROADMAP-002.json (P0-кирпичи)

См. `team-m/ROADMAP-002.json`.

---

**ИТОГО:** 22 находки · 4 P0 · 12 P1 · 6 P2 · 5 ударов вычеркнуто · 8 «выжило» · 7 усилений.

**ВЕРДИКТ:** ТРЕБУЕТ ПАТЧА. M0 — можно после 3 правок карточки. M1 — нельзя до ST-01/02/03. P2 — нельзя до ST-04/06/07/08.
