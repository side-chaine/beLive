# CEO-MIRROR → CEO GPT-11 · ЧАТ-ПАКЕТ · 03-SOURCES · часть 2/5
# stateSha=54bf4e4128387bb6885e463b3c43564bf8d348d68aa75373136f38753e5d7300 · as_of=2026-12-16T11:00+03:00
# Первоисточники (как есть), разделители ===== FILE: <path> | sha256=… | chars=… =====.
# Продолжение: 03-SOURCES-03.md


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/007git-CLEANUP-FINAL-REPORT-2026-12-15.md  | sha256=061876b993d13a0535f4aee9f11482825e1e30acc77bd0786309c2faff57b428 | chars=4012 =====

# CLEANUP FINAL REPORT — 2026-12-15 (007Git, Phase 8)

- **GO:** OWNER «на все даю GO! … навести полный порядок» (через 007, ~15:45 MSK).
- **Бэкап:** `/home/nikit/belive-backups/2026-12-15/` · 954 МБ · SHA256SUMS OK · bundle «complete history».
- **Подробности:** `CLEANUP-EXECUTION-LOG-2026-12-15.md`, `CLEANUP-WORKTREES-EXECUTION.md`, `CLEANUP-INVENTORY-2026-12-15.md`, `REPO-STATE-AUDIT-2026-12-15.md`.

## До / после

| Метрика | До | После |
|---|---:|---:|
| Worktree-записей | 127 | **48** |
| Phantom/prunable worktree | 8 | **0** |
| Локальных веток | 111 | **36** |
| Remote-веток (origin heads) | 110 | **32** |
| Тегов | 9 | **26** (17 архивных) |
| Локальный `main` | `1414749` | **`2206273c`** (= origin/main) |
| Канон dirty | 458 | 458 — но 3 monitor-файла теперь побайтово == `origin/main` (был промежуточный снимок #105) |
| Dirty worktree (было 90) | 90 | 46 сохранены (патчи в бэкапе) |

- **`origin/main` не менялся:** `2206273caf3a` до и после. Прод `https://app.mybelive.com/` — HTTP 200 (Cloudflare), не трогал.

## Что сделано

- **Phase 0:** полный бэкап-инвентарь (bundle, refs, worktrees, canon-dirty patch+untracked, 90 worktree-патчей, 11 untracked-tgz, 71 ignored-tgz, PR/Actions JSON, SHA256SUMS).
- **Phase 1:** инвентаризация 458 канон-записей и 127 worktree; `CLEANUP-INVENTORY`.
- **Phase 2:** 3 monitor-файла канона → `origin/main` (blob SHA совпали), патч сохранён, индекс не тронут, остальные 455 записей без изменений.
- **Phase 3:** `main` синхронизирован на `origin/main`.
- **Phase 4:** все dirty-worktree сохранены патчами/архивами; классификация keep/remove.
- **Phase 5:** удалено 58 merged локальных веток; 17 старых веток с уникальными коммитами → `archive/*-2026-12-15` теги → удалены ветки; 77 merged remote-веток удалены (`git push origin --delete`); dependabot/backup/main/уникальные не тронуты.
- **Phase 6:** 71 безопасный worktree удалён, 8 phantom pruned, 48 оставлены с причинами.
- **Phase 7:** текст pre-push хука «007_c» → «007Git» (бэкап хука снят); правило журнала пуша добавлено в playbook.

## Что осталось активным (KEEP)

- Канон `/home/nikit/projects/beLive` (`pitch-solutions-2026-12-10`, 458 dirty) — среда нитей; `PitchCanvas.tsx` и прочие активные файлы не тронуты.
- `pitchline-baseline-2026-12-14`, `feature/yt-prep`, `archive/pitch-r3-salvage`, `pitch-a8-sandbox`, 48 worktree, 36 локальных веток, 32 remote-ветки, 14 dependabot PR.
- Уникальные коммиты remote-веток: `pitchline-baseline` (49), `pitch-solutions` (46), `review/pitchline-billy-gpt11-gwen5` (8), `backup-working` (1), `fix/stem-oth-only` (3), `708/trackmap-loop-drag` (2), `s-vibe-code` (2), `starbase-phase-1` (1), `806/fix-*` (по 1), `805/frozen-guard-v3` (1), `fix/remove-guard-test-comments` (1).

## Что на OWNER

1. **178 удалений tracked-доков в каноне** (170 без нового места): намеренная чистка или потеря? Не коммитил/не восстанавливал.
2. **`package.json` в каноне**: удалён `prebuild` из scripts (protected-блок) — вернуть как в `origin/main`?
3. **46 dirty worktree** с уникальным незакоммиченным (патчи в бэкапе): какие деревья нужны живьём, какие архив/удалить.
4. **14 dependabot PR** (2026-05-20): рекомендация — закрыть как stale (клики в UI).
5. **Статус `pitch-solutions` / `pitchline-baseline`**: active или archive.
6. **Дальнейшие пуши** веток с уникальными коммитами (если нужны PR) — только через пуш-гейт 007Git по отдельному GO.

## Проверки целостности

- `golden #1`, `contract rev 3.4`, артефакты Phase 3a и 11 модулей Phase 3a — **не трогались** (никаких операций в этих путях).
- `origin/main` = `2206273caf3a` (до/после), прод отвечает 200.
- Все destructive-шаги предварены бэкапом; каждый шаг имеет откат (см. execution log).
- `git fsck --no-dangling` — exit 0, без ошибок (репозиторий цел).

## Дальнейший режим

Все пуши/PR/прод-выходы — только через **007Git** по `PUSH-GATE-PLAYBOOK-2026-12-15.md` (GO OWNER дословно → clean worktree → pregate → FROZEN → маркер → English PR → CI watch → OWNER merge → deploy/prod verify → журнал).


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/007git-OWNER-GO-CLEANUP-2026-12-15.md  | sha256=09373d1ac59fbfc8eb8fbfdf51abb179e68904254e6db7797be8ce8d7e5a496c | chars=5939 =====

# OWNER GO · CLEANUP / FULL ORDER · 007Git · 2026-12-15

**OWNER (Никита) — дословно (через 007, 2026-12-15 ~15:45 MSK):**
> «сначала по Git. на все даю GO ! пусть идет по твоему порядку! пропиши ему дорожну. карту и пусть выполняет!
> даю GO на все! там нужно навести полный порядок!»

**Кому:** 007Гит (007Git) · **От:** OWNER через 007
**Статус:** **GO на все фазы плана** (`CLEANUP-ROADMAP-2026-12-15.md`, `REPO-STATE-AUDIT-2026-12-15.md`, `PUSH-GATE-PLAYBOOK-2026-12-15.md`).
**Режим:** выполнять последовательно, с бэкапом и отчётом после каждой фазы; при риске/неясности — STOP и вопрос OWNER.

## Инварианты (не отменяются GO)
1. **Сначала бэкап** (Phase 0) — до любых destructive-действий; бэкап вне репо `/home/nikit/belive-backups/2026-12-15/`.
2. Никаких `--no-verify`, force-push, rewrite history, `git clean`/`reset --hard` без бэкапа; никаких прямых push в `main`.
3. Не трогать: golden #1, contract rev 3.4, Phase 3a-артефакты, 11 модулей Phase 3a; чужие незакоммиченные работы — до сохранения/подтверждения.
4. Защищённые пути (в т.ч. `src/audio/engine-v3/monitor/*`, `package.json` scripts) — по FROZEN-процедуре; в PR — English Title/Body + `## frozen-ok reason` (русские поля) и запрос OWNER на метку `frozen-ok`.
5. Секреты не читать/не печатать; PR-тексты/коммиты — English; факты — команда/путь/SHA; «не установлено» вместо догадки.
6. Канон-дерево `/home/nikit/projects/beLive` — осторожно: не сбрасывать активные dirty-правки нитей; **Phase 2 (3 monitor-файла) — единственное исключение**, и то после сохранения патча в бэкап. Не трогать `PitchCanvas.tsx` и другие активные файлы.
7. GitHub UI (create PR/merge/close PR/метки) — OWNER (токена/gh нет; публичный API — только чтение). Ты готовишь ветки/коммиты/пуши по GO, PR-тексты и списки; OWNER делает клики merge/close/label.
8. После каждой фазы — короткий отчёт OWNER/007 (что сделано, числа до/после, доказательства/SHA, остаток, риски).

## Дорожная карта исполнения (GO на все)

| Фаза | Действие | Критерий выхода / отчёт |
|---|---|---|
| **0 · Backup-инвентарь** | `/home/nikit/belive-backups/2026-12-15/`: `bundle.bundle` (`git bundle create --all`), `refs.txt` (`for-each-ref`), `worktrees.txt` (`worktree list --porcelain`), `canon-status.txt` (`status --porcelain -z`), `canon-dirty.patch` (`git diff` tracked) + список untracked, `worktree-dirty.txt` (98 dirty: пути/ветки/SHA/счётчики/короткие списки), `prs.json`, `actions.json`; проверить размер/место и SHA файлов бэкапа. | Бэкап создан и проверен; отчёт. **Только после него — остальные фазы.** |
| **1 · Инвентаризация** | Классифицировать 458 dirty канона и 98 dirty-worktree: active / PR-ready / merged / stale-archive / duplicate / broken / needs-OWNER; для канона — группы (docs-D 178, src M, untracked 203 и т.п.); владельцы нитей по путям/именам; топ-риски. | `CLEANUP-INVENTORY-2026-12-15.md`; список «что можно чистить безопасно / что требует решения». |
| **2 · Monitor-дубль #105 в каноне** | Сохранить patch канон-версий 3 monitor-файлов в бэкап; привести в каноне `src/audio/engine-v3/monitor/DeviceManager.ts`, `MonitorRouter.ts`, `__tests__/MonitorAwaken.test.ts` к `origin/main` (FROZEN-процедура; только эти 3 файла; не коммитить); сверить SHA с `origin/main`; убедиться, что другие dirty-правки не задеты. | 3 файла == origin/main; остальное dirty без изменений; отчёт (SHA/до-после). |
| **3 · Синхронизация refs** | `git fetch origin --prune`; локальный `main` (`1414749`) → `origin/main` (`2206273`) через `git branch -f main origin/main` (откат — старый SHA в бэкапе); DETACHED/prunable — только inventory (prune в Phase 6). | `git rev-parse main == origin/main`; рабочее дерево не тронуто; отчёт. |
| **4 · Dirty worktrees (98)** | Для каждого: сохранить уникальные изменения (patch/бандл в backup + при необходимости ветка/PR через пуш-гейт — отдельный GO на push); помечать owner/нить; **не удалять** worktree с несохранённым/неясным; составить keep/archive/remove; удалять/архивировать по списку, батчами, с отчётом. | Все 98 разобраны; уникальное сохранено; `CLEANUP-WORKTREES-EXECUTION.md` с keep/remove и SHA. |
| **5 · Ветки (221)** | Составить список merged/stale/archived (SHA); archived — тег `archive/<branch>-2026-12-15` или бэкап-ветка до удаления; merged-ветки (71 local / 79 remote) — кандидаты на удаление; удаление remote-веток — только после бэкап-тега/подтверждения в отчёте; активные (`pitch-solutions-2026-12-10`, `pitchline-baseline-2026-12-14`, active PR/owner branches) не удалять; 14 dependabot — список решений OWNER (закрыть/обновить; закрытие кликом OWNER). | Список удалённых/архивных/оставленных; SHA/теги; отчёт. |
| **6 · Worktree-гигиена** | `git worktree prune` для 8 phantom `/tmp` (после Phase 0); удалить только пустые/архивированные worktrees (`git worktree remove` по одному, предварительно `status` пуст или backup); detached-50 — по списку keep/remove; активные worktrees не трогать. | 8 prunable убраны; remove — только безопасные; отчёт до/после. |
| **7 · PR-гигиена / правила** | Подготовить список по 14 dependabot PR (все 2026-05-20): рекомендация — закрыть как stale (клики OWNER в UI); статус `pitch-solutions`/`pitchline-baseline` — зафиксировать как active/archive по слову OWNER. Обновить локальный `.git/hooks/pre-push` текст «007_c» → «007Git» (копию хука в backup; поведение не менять) и правило журнала: запись push-событий дублировать/переносить в канон `team-m/decisions.log`. | Списки/рекомендации; hook обновлён (с бэкапом); правило в playbook; отчёт. |
| **8 · Финал** | Собрать `CLEANUP-FINAL-REPORT-2026-12-15.md`: до/после (ветки, worktrees, dirty, refs), что осталось активным/архивным/на OWNER, обновить `PUSH-GATE-PLAYBOOK` при необходимости; зафиксировать, что дальше все пуши — только через 007Git. | Итоговый отчёт OWNER/007; канон не сломан; golden/Phase3a целы. |

**Сообщать 007/OWNER после фаз 0, 2, 3, 4, 5, 6 и финала; при STOP-условии — немедленно.**
— записано 007 по слову OWNER, 2026-12-15


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/007git-PUSH-GATE-PLAYBOOK-2026-12-15.md  | sha256=9f8708a9320ab954190850931bee60051dae7f1c1bf9d43b852e807bca3528d7 | chars=8752 =====

# PUSH-GATE PLAYBOOK — 2026-12-15 (007Git)

Памятка-протокол для команды: **каждый push / PR / прод-выход идёт через 007Git**. Ничего не пушится из канона, ничего не пушится без прямого слова OWNER.

- **Роль 007Git:** единственные ворота наружу (код/PR/прод). Rear-архитектор перед прод.
- **GO OWNER:** дословная цитата/дата/scope/база («пушим X» ≠ «продолжаем»). CEO/007/702_1/релей — не GO.
- **OWNER может изменить правило** — тогда фиксируем в отчёте дату и новую роль.
- Все PR-тексты (Title/Body/коммиты) — **English** (кроме обязательной секции `## frozen-ok reason` — она русская по требованию гейта).

---

## Чек-лист (0 → 9)

### 0. GO OWNER (зафиксировать)
- Кто: OWNER (Никита/BRO). Что: scope (файлы/коммиты/ветка/база/срок). Куда: `origin` feature-ветка → PR в `main`.
- Без дословного GO — **STOP**. Не пушить «на всякий случай».

### 1. Сверка (read-only)
```bash
cd /home/nikit/projects/beLive
git fetch origin --prune
git ls-remote origin refs/heads/main          # живой SHA main
git log --oneline -1 origin/main
```
- Проверить, нет ли уже этого изменения в `origin/main` (дубль), совпадает ли база, не задеты ли чужие worktree/канон.
- Канон-дерево `/home/nikit/projects/beLive` **не использовать для пуша** (там DIRTY 458 и protected-пути).

### 2. Чистый worktree от базы
```bash
git worktree add -b <type>/<scope>-<YYYY-MM-DD> /home/nikit/wt-push-<scope>-<date> origin/main
cd /home/nikit/wt-push-<scope>-<date>
```
- Перенести только заявленное (patch / `git cherry-pick` / apply). Без ручного копирования «всего дерева».
- Контроль diff: `git status --porcelain=v1` и `git diff --stat` = ровно ожидаемые файлы.
- Проверить, что `golden #1` / `contract rev 3.4` / артефакты Phase 3a не затронуты (если это не их PR).

### 3. Pregate (локально, как в PR Gate)
```bash
npm ci --ignore-scripts
node scripts/check-secrets.mjs
node scripts/check-manifest.mjs
npm run verify:typecheck
npm run verify:lint-baseline
npm run verify:asany
npm test -- --run
npm run verify:ci
npm run build
```
- Авторитет — CI GitHub; но красное локально = **STOP** (не «пронесём»).
- Если `npm run verify-*` подхватывает не тот cwd (Windows-наследие) — запускать `node scripts/verify-*.mjs` напрямую; CI всё равно главный.
- Зафиксировать числа/вывод в отчёте.

### 4. Frozen-check
Защищённые пути (regex из `.github/workflows/frozen-guard.yml`):
`src/audio/engine-v3/**`, `src/Rehearsal/bridge/**`, `src/audio/compat/patchV1.ts`, `src/bridges/**`, `src/services/track.orchestrator.ts`, `vendor/**`, `.github/**`, `scripts/check-*.mjs|sh`, `scripts/verify-*.mjs`, `scripts/lint-baseline.json`, `scripts/ts-allowlist.json`, `scripts/reach-holdlist.json`, `inert-allowlist.json`, `bridge-manifest.json`, `eslint.config.*`, `vitest.config.*`, `tsconfig*.json`, `package.json` (блок `scripts`).
- Проверить: `git diff --name-only origin/main...HEAD | grep -E '<protected-regex>'`.
- Если защищённый путь задет:
  1. **OWNER OVERRIDE** (явный, дословный) — иначе STOP.
  2. Подготовить `FROZEN-REQUEST` (файл с одобренным запросом OWNER), в нём **точные пути файлов токенами** (каждый путь дословно; директория не покрывает вложенный файл).
  3. Коммит: `FROZEN_REQUEST=<abs путь> git commit -m "<type>(scope): ..."`.
  4. В PR — секция `## frozen-ok reason` (см. ниже) + просьба OWNER поставить метку **`frozen-ok`**.
- Никаких `--no-verify` (обход хуков запрещён; блокировку устраняем законным путём).

### 5. Commit / push
- Коммит: conventional English (`fix(monitor): ...`, `docs(ci): ...`), один смысловой scope.
- При protected: `FROZEN_REQUEST=<abs> git commit ...` → pre-commit проверит `check-secrets --staged` + покрытие путей запросом; пишет `FROZEN ALLOW` в `team-m/decisions.log` (в этом worktree).
- Маркер pre-push (один на SHA):
```bash
SHA=$(git rev-parse HEAD)
printf 'task=%s frozen-request=%s\n' "<id>" "<abs путь к FROZEN-request или пусто>" > "/tmp/belive-push-ok/$SHA"
git push -u origin <branch>        # ТОЛЬКО feature-ветка, НИКОГДА не main
```
- `pre-push` требует `/tmp/belive-push-ok/<local_sha>`; без него — DENY (хук пишет в `team-m/decisions.log`).
- **Никогда не push в `main`.** `main` защищён; merge — только OWNER в GitHub UI.
- Не делать force-push / rewrite history / удаление веток без отдельного GO и бэкапа.

### 6. PR (готовые блоки OWNER'у)
`gh` CLI нет — OWNER создаёт PR в GitHub UI (или даёт явное полномочие/токен). 007Git отдаёт **готовые English Title + Body** и ссылку:

**Title (English):**
```
<type>(<scope>): <short English summary>
```
**Body (English):**
```markdown
## What
- <что изменено, 2–4 пункта>

## Why
<зачем, опора на факт/проверку OWNER, ссылка на отчёт>

## Files
- `path/one.ts`
- `path/two.test.ts`

## Checks
- PR Gate / Frozen Guard / Roadmap: см. Actions
- Local pregate: secrets / manifest / typecheck / lint-baseline / as-any / test / verify:ci / build — OK
- Prod check (после merge): <не проверялось / проверено>

## Authority
GO OWNER: «<дословная цитата>» (<дата/время>)

## frozen-ok reason
- Зона: <какая защищённая зона>
- Что изменено: <коротко>
- Почему безопасно: <почему не ломает гейты/зоны>
- Ссылка: <ссылка на FROZEN-request / отчёт>
```
> Секцию `## frozen-ok reason` добавлять **только** при protected-путях; поля — русские, как требует гейт. `frozen-ok` метку ставит OWNER.

### 7. Надзор за CI (после создания PR)
- Смотреть `PR Gate` (check-secrets → check-manifest → verify:typecheck → verify:lint-baseline → verify:asany → test → verify:ci → build), `Frozen Guard` (при protected — метка + секция), `Roadmap graph freshness`.
- Красный хоть один — **PR не мержится**; разбор причины, фикс отдельным коммитом (снова с pregate), либо `Re-run all jobs` по решению OWNER.
- Merged PR #105 как эталон: 3 файла monitor + тесты, финальные `f1ff28e`/PR Gate success, label `frozen-ok`, merge `2206273c`.

### 8. Merge → Deploy → Prod verify
- Merge делает **OWNER** (GitHub UI) или по его явному указанию; 007Git сам не мержит и в `main` не пушит без отдельного полномочия.
- После merge:
  1. `git fetch origin --prune` и проверить `origin/main` SHA = merge commit.
  2. Actions: `Deploy PWA` (push main) — success; при `seo/**` — `Deploy SEO`; `Roadmap graph freshness`.
  3. Прод живьём: `curl -sI https://app.mybelive.com/` (HTTP 200, server cloudflare) + визуальная проверка OWNER'ом по фиче; точный SHA сборки на проде, если маркера нет, — «не установлено».
- Красный deploy — разбор, не «готово». Не отчитываться «задеплоено» без run URL + статуса + проверки прода.

### 9. Журнал
- Отчёт в `team-m/reports/007git/<дата>-<scope>.md`: repo / PR / коммиты / SHA / файлы / gates (PR Gate, Frozen Guard, Roadmap) / Actions run URL / deploy / прод / остатки / что не проверено.
- **Правило журнала:** pre-push пишет `team-m/decisions.log` в корень **своего** worktree (не канона). После каждого пуша перенести/продублировать строку `PUSH ALLOW …` в канон-журнал `/home/nikit/projects/beLive/team-m/decisions.log`, иначе аудит-след теряется.
- Хук pre-push подписан «007Git» (обновлено 2026-12-15; бэкап старого текста — в бэкапе Phase 0).
- Короткий доклад OWNER/007. В буфер (clipboard) — только если это одно сообщение наружу и по правилам; внутренние отчёты — не в буфер.
- `team-m/HANDOFFS/HANDOFF-CURRENT.md` / `team-m/decisions.log` — обновлять по правилам.

---

## Быстрые запреты (красные линии)

- ❌ push из канон-дерева (`/home/nikit/projects/beLive`, DIRTY 458, protected в dirty) — никогда.
- ❌ force-push / rewrite history / `reset --hard` / `git clean` / удаление веток/тегов/worktree без прямого GO + бэкап.
- ❌ `--no-verify`, обход check-secrets, публикация/чтение секретов (только имена переменных).
- ❌ push в `main`; merge без OWNER; «проталкивание» при красном CI.
- ❌ трогать `golden #1`, `contract rev 3.4`, артефакты Phase 3a без отдельного решения.
- ❌ править прод-код самому 007Git'ом (только согласованный контент от команды/оператора; отчёты — в `team-m/reports/007git/`).
- ❌ заявлять «запушено/задеплоено/зелёно» без SHA/run URL/HTTP-подтверждения; нет доказательства → «не установлено».

---

## Шпаргалка «frozen-процедура» (пример #105)

- Запрос: `team-m/reports/mic-latency/FROZEN-REQUEST-MIC-LATENCY-2026-12-15.md` (существует, 1458 байт).
- Маркеры: `/tmp/belive-push-ok/9615050c...`, `5cd0604c...`, `f1ff28ee...` — `task=mic-latency-prod-2026-12-15 frozen-request=...`.
- PR #105: label `frozen-ok`, 3 файла (`DeviceManager.ts`, `MonitorRouter.ts`, `__tests__/MonitorAwaken.test.ts`), финальный head `f1ff28e`, merge `2206273c`, Deploy PWA `49536491248` success, прод проверен OWNER.

> Примечание: локальный `.git/hooks/pre-push` всё ещё пишет в сообщении «push только через 007_c» — это устаревший текст; текущие ворота — 007Git по решению OWNER. Правка текста хука — отдельным решением OWNER (хук локальный, не в репо).


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/007git-REPO-STATE-AUDIT-2026-12-15.md  | sha256=a59071ae09266124f8bd12e640ce781e283c22dc001b74862f9c4e62e4d4f9e1 | chars=22049 =====

# REPO-STATE AUDIT — 2026-12-15 (007Git, первый заход)

- **Роль:** 007Git — ворота пуша и релиз-архитектор beLive (OpenCode).
- **Метод:** read-only. Ничего не удалялось, не коммитилось, не пушилось, не сбрасывалось.
- **Снимок:** 2026-12-15 ~15:20–15:25 MSK (`date` → `2026-12-15 15:25:33 MSK`).
- **Репо:** `/home/nikit/projects/beLive`, remote `origin git@github.com:side-chaine/beLive.git`.
- **Сделано read-only команд:** `git ls-remote origin refs/heads/main`, `git fetch origin --prune`, `git status --porcelain=v1` (+`-z`), `git worktree list --porcelain`, `git for-each-ref`, `git rev-list --left-right --count`, `git show/diff` по origin/main и #105, GitHub public API (PRs, Actions runs/jobs), `curl -sI https://app.mybelive.com/`, чтение `.git/hooks/{pre-commit,pre-push}`, `team-m/decisions.log`, `/tmp/belive-push-ok/`.

---

## 1. Живой срез (факты — команда/число/SHA)

| Показатель | Значение | Чем подтверждено |
|---|---|---|
| `origin/main` (live) | `2206273caf3aea8e10beb864e008b6c29aecf48f` | `git ls-remote origin refs/heads/main` |
| Канон-ветка / HEAD | `pitch-solutions-2026-12-10` / `e0476d6bd2ea10a3fa47ed276543b593f01b807a` | `git rev-parse HEAD`, `--abbrev-ref HEAD` |
| Локальный `main` | `1414749` (устарел, не равен origin/main) | `git log -1 main` |
| `git fetch origin --prune` | выполнен, exit 0 | вывод команды |
| DIRTY канон-дерева | **458** (203 `??` + 178 `D` + 77 `M`, staged = 0) | `git status --porcelain=v1` |
| `pitch-solutions-2026-12-10` vs `origin/main` | **51 ahead / 62 behind** | `git rev-list --left-right --count` |
| Локальных веток / remote-веток / тегов | 111 / 110 (109 без `origin/HEAD`) / 9 | `git branch`, `git branch -r`, `git tag` |
| Worktree-записей | **127** (8 из них `prunable`, пути в `/tmp` отсутствуют) | `git worktree list --porcelain` |
| Worktree с незакоммиченным | **98** из 127 (включая канон), 50 — detached HEAD | цикл `git -C <wt> status --porcelain` |
| Открытых PR в GitHub | **14** — все dependabot от 2026-05-20 | GitHub public API `/pulls?state=open` |
| PR #105 | merged 2026-12-15T12:08:33Z, merge `2206273c...`, label `frozen-ok` | GitHub API `/pulls/105` |
| Последние Actions | PR Gate `49536047468` success (f1ff28e); Frozen Guard `49536440661` success; Deploy PWA `49536491248` success (2206273c); Roadmap `49536491300` success — все 2026-12-15 12:06–12:08 UTC | GitHub API `/actions/runs` |
| Прод `https://app.mybelive.com/` | HTTP/2 **200**, `server: cloudflare`, `cf-cache-status: DYNAMIC`, `content-type: text/html; charset=utf-8`; дата ответа `Tue, 15 Dec 2026 12:21:58 GMT` | `curl -sI` |

> Локальный `main` (`1414749`) отстаёт от `origin/main` (`2206273`): `fetch` обновляет только remote-tracking ref. Сам локальный ref не трогал (read-only).

---

## 2. Ветки и refs

### 2.1 Самое важное — расхождения с `origin/main`

| Ветка | ahead | behind | Последний коммит |
|---|---:|---:|---|
| `origin/pitchline-baseline-2026-12-14` | 49 | 62 | `0a5570a` 2026-12-14 `ceo-view(pitchline): replace stale screenshots...` |
| `origin/pitch-solutions-2026-12-10` | 46 | 62 | `d4b3ade` 2026-12-12 `pitch: publish current engine snapshot for CEO review` |
| локальная `pitchline-baseline-2026-12-14` | 49 | 62 | `0a5570a` |
| локальная `pitch-solutions-2026-12-10` | 51 | 62 | `e0476d6` |
| `origin/review/pitchline-billy-gpt11-gwen5` | 8 | 4 | `02bef8d` 2026-12-06 |
| локальная `V3-finish_2` | 369 | 1314 | — |
| локальная `V3-finish` | 343 | 1314 | — |
| локальная `feature/yt-prep` | 46 | 644 | `002eade` |
| `origin/fix/stem-oth-only` | 3 | 1048 | `a8d094b` 2026-06-26 |
| `origin/708/trackmap-loop-drag` | 2 | 182 | `c328445` 2026-11-08 WIP backup |
| `origin/s-vibe-code` | 2 | 1050 | `2c2893a` 2026-06-26 |
| `origin/starbase-phase-1-2026-07-16` | 1 | 980 | `276edc8` 2026-07-16 |
| `origin/806/fix-mixer-solo` | 1 | 62 | `e2679de` 2026-11-12 |
| `origin/806/fix-inbox-poll` | 1 | 62 | `a51f0aa` 2026-11-12 |
| `origin/007/a2-roadmap-firstpath` | 1 | 62 | `4c60434` 2026-11-12 |
| `origin/806/fix-lrc-picker(-rebased)` | 1 | 58 | `f543bef` 2026-11-12 |
| `origin/fix/j8-stem-load-y` | 1 | 205 | `fc26543` 2026-11-03 |
| `origin/805/frozen-guard-v3` | 1 | 121 | `fe9b932` 2026-11-10 |
| `origin/fix/remove-guard-test-comments` | 1 | 119 | `e82e865` 2026-11-10 |
| `origin/backup-working` | 1 | 1320 | `c167359` 2025-12-02 |
| 14 dependabot-веток | 1 | 121–1289 | 2026-05-20…06-04 |

**Уже влито в `origin/main`:** 71 локальная ветка и 79 remote-веток (`git branch --merged origin/main`, `git branch -r --merged origin/main`) → кандидаты на архив (только по GO).

**Локальные ветки без своего «впереди»:** много старых `806/*`, `805/*`, `711/*`, `702/*`, `sandbox*`, `r4-check`, `p041-check` и т.п. с датами 2026-11…12 (см. полный список `git for-each-ref --sort=-committerdate`).

---

## 3. Worktrees (127 записей)

- География: 102 в `/home/nikit/`, 15 в `/home/nikit/projects/`, 8 в `/tmp/`, 1 в `/home/nikit/projects/beLive/tmp/wt-906-lrc`, 1 в `beLive/.codebuddy/worktrees/bg-9b78a4fa`.
- **50 detached HEAD**, **8 `prunable`** (все в `/tmp`: `r43-verify-*`, `r43-fixv3*`, `r41-check`, `r4-check`, `p0-baseline-2026-11-22`, `gwen-alt-r42`, `r43-baseline-2026-11-23`) — метаданные ссылаются на несуществующие каталоги.
- **98 worktree имеют незакоммиченное** (включая канон). Топ по объёму:

| N dirty | Ветка / HEAD | SHA | Путь |
|---:|---|---|---|
| 458 | `pitch-solutions-2026-12-10` | e0476d6 | `/home/nikit/projects/beLive` (канон) |
| 21 | `700/ai-coach` | 9c7c37b | `/home/nikit/wt700-ai-coach` |
| 15 | detached | 49b5146 | `/home/nikit/mp01-work` |
| 12 | `806/first-path-v2.2` | 9c7c37b | `/home/nikit/projects/beLive-806v22` |
| 11 | `806/a2-port` | c27dd6e | `/home/nikit/wt-806-a2` |
| 10 | `806/n8-auto-lyrics` | ae7d83f | `/home/nikit/wt-806-n8` |
| 9 | detached | ae7d83f | `/home/nikit/wt-n8-check` |
| 9 | detached | 3f2fac4 | `/home/nikit/wt-806-n6` |
| 8 | `archive/pitch-r3-salvage-2026-12-03` | ea858cd | `/home/nikit/projects/gate-pitch-salvage` |
| 8 | detached | ec48ea1 | `/home/nikit/wt-gate-a1b` |
| 7 | detached | 2c89fdc | `/home/nikit/wt-806-a2b` |
| 6 | `feature/yt-prep` | 002eade | `/home/nikit/projects/beLive-yt` |
| 5 | `806/t52-mvsep-hotfix` | c479336 | `/home/nikit/wt-806-t52` |
| 5 | `806/c36debug` | a04006c | `/home/nikit/wt-806-c36debug` |
| 4 | `pitchline-baseline-2026-12-14` | 0a5570a | `/home/nikit/projects/pitchline-baseline-2026-12-14` |
| 4 | detached | 886dabb | `/home/nikit/wt-t55` |
| 4 | `806/notice-ready` | 48d714f | `/home/nikit/wt-806-ntc` |
| 4 | `806/a25-notice` | 8a2a10c | `/home/nikit/wt-806-a25` |
| 3–1 | …ещё ~78 worktree | — | (полный список: `git worktree list` + `git -C <wt> status`) |

> Содержимое чужих незакоммиченных работ **не читал и не трогал**. Нельзя терять: по GO сначала инвентарь/бэкап, потом действия.

---

## 4. Канон-дерево DIRTY 458 (сводка по группам)

- Статусы: `??` 203, ` D` 178, ` M` 77. В индексе пусто (`git diff --cached --stat` — пусто).
- Расширения: md 150 (+19 в кавычках из-за пробелов в путях), mjs 76, ts 63, json 31, tsx 24, png 19, py 7, html 7, jpg 5, sh 4, mp4 4, raw 3, css 3, txt 2.
- Топ-каталоги: `docs/operations` 63, `docs/modernization` 61, `src/components` 30, `.opencode/agent` 26, `docs/screenshots` 12, `src/sandbox702` 9, `src/stores` 8, `src/services` 7, `docs/auto-lyrics` 5, `docs/audit` 5, `docs/governance` 4, `src/features` 3, `src/audio` 3, `docs/roadmap` 3, `src/triggers` 2, `src/sync` 2, `src/hooks` 2, `docs/architecture` 2, `Metallica/` 2, плюс единичные `tools/*`, `stems/`, `public/`, `scripts/*`, `src/oct-probe.ts`, `src/a8-probe.tsx`, `src/App.tsx`, `src/main.tsx`, `src/billy`, `src/boot`, `src/foundation`, `src/hints`, `src/types`, `src/audio`.

### 4.1 Удаления (`D`, 178) — tracked-файлы отсутствуют в рабочем дереве
- `docs/operations` — 63 D (в т.ч. `packs/era-08-20/*`, `archive/HANDOFF-FOR-NEW-SONNET.md`, `context/013-HANDOFF-NEW-ARCHITECT.md`, `packs/INDEX.md`).
- `docs/modernization` — 61 D (`00-ALERT.md`, `00-BASE-DIAGNOSIS.md`, `00-INDEX.md`, `00-ROADMAP.md`, `handoff/**` — в т.ч. вложенные `scripts/check-*.mjs`, `src/audio/engine-v3/**` внутри docs, они НЕ попадают под frozen-regex, т.к. это `docs/...`).
- `docs/screenshots` — 12 D (png устаревших скринов).
- `docs/roadmap` — 3 D (`roadmap-data.json`, `ROADMAP.md`, `ROADMAP-GRAPH.html`).
- единичные: `docs/telegram/bot-catalog-integration.md`, `docs/team-m-sync-proposal.md/`, `docs/team-m-setup-prompt.md/`, `docs/sessions/2026-06-14-evening.md` и др.

> 178 удалений — это след какой-то расчистки/переезда в канон-дереве (не коммичено). **Не восстанавливать и не коммитить** без разбора с OWNER/нитями: возможно, это намеренный перенос docs в `team-m/` или потеря нужных документов.

### 4.2 Изменённые tracked-файлы, важные для пуша
- `src/**` затронуты 40+ файлов: `App.tsx`, `main.tsx`, `components/*` (Header, RehearsalLyrics, RehearsalRail, StylesDeck, UploadPanel, pitchviz/*, welcome/LoadingSplash), `features/ai-coach/*`, `foundation/event-bus/wrappers/lyrics-events.ts`, `hints/hints.css`, `hooks/*`, `sandbox702/*`, `services/*` (idb, track.loader, upload.service), `stores/*` (pitchViz, plate, user-profile, wordSync), `sync/*`, `triggers/*`, `types/user.types.ts`, `billy`, `boot`.
- **Защищённые пути в dirty (frozen-regex, см. `.github/workflows/frozen-guard.yml:147`):**
  - `package.json` (`M`) — **удалена строка `prebuild` из блока `scripts`** (`"prebuild": "mkdir -p public/team-m && cp -f team-m/INBOX.md public/team-m/INBOX.md"`). Это protected-блок scripts → без `frozen-ok` не пройдёт.
  - `src/audio/engine-v3/monitor/DeviceManager.ts` (`M`)
  - `src/audio/engine-v3/monitor/MonitorRouter.ts` (`M`)
  - `src/audio/engine-v3/monitor/__tests__/MonitorAwaken.test.ts` (`M`)
  - **плюс untracked `.tmp-a8-vitest.config.ts`** — подпадает под `vitest\.config\.[^/]+$` (если попадёт в коммит).
- `.opencode/agent/*.md` — 26 изменённых (внутренние промпты агентов).
- `scripts/pregate.sh`, `scripts/install-hooks.sh`, `scripts/chance-baseline.{mjs,d.mts}`, `scripts/r1-live-clock-dump.ts` — untracked.

### 4.3 Новые (untracked, 203)
- `src/components/pitchviz/**` — десятки новых тестов + `session-viewport.ts` (F1/pitchviz поток).
- `src/components/start/`, `src/sandbox702/__tests__/pitch-viz-bridge-wiring.test.tsx`, `src/services/lrclib-word-alignment.service.ts` + тесты, `src/services/__tests__/camelot-map.test.ts`.
- `public/start-*.mp4/jpg` (видео/постеры), `public/Json/`, `public/pitch-viz/`, `public/batch-probe.sh`, `src/a8-probe.tsx`, `src/oct-probe.ts`, `shots/`, `sandbox-702*.html`, `tools/*`, `scripts/*`, `docs/**`, `team-m/**`.

---

## 5. Дубль/конфликт: monitor-файлы PR #105 vs dirty-копия в каноне

**Факт (доказано сравнением blob'ов):**

| Файл | Канон worktree (dirty) | == `9615050` (core commit #105) | == `f1ff28e` (head #105 = origin/main) | Чем отличается от origin/main |
|---|---|---|---|---|
| `DeviceManager.ts` | dirty `M` | **SAME** (побайтово) | DIFF | 7 строк: в каноне старые `catch (e) { console.warn(...) }` и `if (...) { ... }`, в main — `catch {}` и однострочники (lint-фикс `5cd0604`) |
| `MonitorRouter.ts` | dirty `M` | **SAME** | **SAME** | 0 |
| `MonitorAwaken.test.ts` | dirty `M` | **SAME** | DIFF | 17 строк: в каноне `(router as any)`, в main — типизированный `ri` (as-any фикс `f1ff28e`) |

**Вывод:**
1. В канон-дереве лежит **промежуточный снимок PR #105** (до lint/as-any правок). **Уникального контента там нет** — все три файла побайтово совпадают с коммитами, уже влитыми в `origin/main`.
2. Истина — `origin/main` (`2206273`). Если канон-файлы закоммитить/запушить, это откатит lint- и as-any-фиксы → PR Gate покраснеет (и as-any ratchet уже ловил такое на `5cd0604`, run `49534891883`: шаг `As-any ratchet` failure).
3. Рекомендация (только по отдельному GO OWNER): сохранить diff в бэкап → восстановить файлы из `origin/main` в канон-дереве (или выбросить их из dirty), пометив как «дубль #105». **Сейчас не сделано.**
4. Важно: эти 3 файла лежат в защищённой зоне `src/audio/engine-v3/` — любые операции с ними проходят только с процедурой FROZEN.

---

## 6. Открытые PR (GitHub public API, 14)

| # | Ветка → база | Автор | Создан | Суть |
|---:|---|---|---|---|
| 14 | dependabot/github_actions/actions/deploy-pages-5 → main | dependabot | 2026-05-20 | bump deploy-pages 4→5 |
| 13 | dependabot/npm_and_yarn/vite-tsconfig-paths-6.1.1 | dependabot | 2026-05-20 | 5.1.4→6.1.1 |
| 12 | …/import-fresh-4.0.0 | dependabot | 2026-05-20 | 3.3.1→4.0.0 |
| 11 | …/fast-levenshtein-3.0.0 | dependabot | 2026-05-20 | 2.0.6→3.0.0 |
| 10 | …/concat-map-0.0.2 | dependabot | 2026-05-20 | 0.0.1→0.0.2 |
| 9 | …/multi-e2615a3a50 | dependabot | 2026-05-20 | react + @types/react |
| 8 | …/typescript-6.0.3 | dependabot | 2026-05-20 | 5.9.3→6.0.3 |
| 7 | gateway/wrangler-4.93.0 | dependabot | 2026-05-20 | 3.114.15→4.93.0 |
| 6 | gateway/typescript-6.0.3 | dependabot | 2026-05-20 | 5.9.3→6.0.3 |
| 5 | gateway/cloudflare/workers-types-4.20260520.1 | dependabot | 2026-05-20 | bump |
| 4 | actions/upload-pages-artifact-5 | dependabot | 2026-05-20 | 3→5 |
| 3 | actions/setup-node-6 | dependabot | 2026-05-20 | 4→6 |
| 2 | actions/checkout-6 | dependabot | 2026-05-20 | 4→6 |
| 1 | actions/configure-pages-6 | dependabot | 2026-05-20 | 4→6 |

- **Ни одного живого feature-PR.** Все 14 — старые dependabot-бампы (полгода), не связаны с текущими нитями. Решение по ним — OWNER (закрыть / обновить / мержить по одному; мержить без прогона PR Gate нельзя).
- PR #105: `closed`, merged_by владелец, `merged_at 2026-12-15T12:08:33Z`, merge SHA `2206273c...`, labels `['frozen-ok']`, 3 файла monitor + тесты.

---

## 7. Actions (GitHub API, последние прогоны)

| Run ID | Workflow | Event / ветка | SHA | Статус | Время (UTC) |
|---:|---|---|---|---|---|
| 49536491300 | Roadmap graph freshness | push / main | 2206273c | success | 2026-12-15 12:08 |
| 49536491248 | Deploy PWA | push / main | 2206273c | success | 2026-12-15 12:08 |
| 49536440661 | Frozen Guard | workflow_run / main | a1072dc0 | success | 2026-12-15 12:08 |
| 49536047468 | PR Gate | pull_request / fix/mic-latency-prod-2026-12-15 | f1ff28ee | success | 2026-12-15 12:06 |
| 49536047457 | Roadmap graph freshness | pull_request / та же | f1ff28ee | success | 2026-12-15 12:06 |
| 49535127165 | Frozen Guard | workflow_run / main | a1072dc0 | **failure** (шаг `Check protected paths`) | 2026-12-15 12:00 |
| 49534892027 | Roadmap | pull_request | 5cd0604c | success | 2026-12-15 11:59 |
| 49534891883 | PR Gate | pull_request | 5cd0604c | **failure** (шаг `As-any ratchet`) | 2026-12-15 11:59 |
| 49534225214 | Frozen Guard | workflow_run / main | a1072dc0 | **failure** | 2026-12-15 11:55 |
| 49534007467 | Roadmap | pull_request | 9615050c | success | 2026-12-15 11:54 |
| 49534007447 | PR Gate | pull_request | 9615050c | **failure** (шаг `Lint (ratchet, baseline)`) | 2026-12-15 11:54 |
| 47110685406 | Deploy PWA | push / main | a1072dc0 | success | 2026-12-03 12:57 |
| 47110685298 | Roadmap | push / main | a1072dc0 | success | 2026-12-03 12:57 |
| 47110490235 | Frozen Guard | workflow_run / main | e2c5777e | success | 2026-12-03 12:55 |
| 47110189039 | PR Gate | pull_request / feature/camelot-minor-fix-2026-12-03 | d987d03c | success | 2026-12-03 12:54 |

- **Итог на сейчас: последние прогоны всех workflow зелёные**; красные 11:54–12:00 — промежуточные итерации PR #105 (lint/as-any), закрыты финальными коммитами и мержем.
- `git ls-tree origin/main .github/workflows/`: `deploy.yml`, `deploy-seo.yml`, `deploy-rehearsal.yml`, `frozen-guard.yml`, `pr-gate.yml`, `roadmap.yml`.
- `deploy.yml` (Deploy PWA) триггер — `push` в `main`; шаги = те же гейты, что в PR Gate (secrets, manifest, typecheck, lint-baseline, as-any, test, verify:ci, build) + `npm ci --ignore-scripts`. `deploy-seo.yml` — отдельный (для `seo/**`).

---

## 8. Прод

- `curl -sI https://app.mybelive.com/` → **HTTP/2 200** (`Tue, 15 Dec 2026 12:21:58 GMT`), `server: cloudflare`, `cf-cache-status: DYNAMIC`, `content-type: text/html; charset=utf-8`, `referrer-policy: strict-origin-when-cross-origin`.
- HTML отдаётся (`<!DOCTYPE html>… <title>beLive — вокальная студия в браузере…`), `lang="ru"`, в head есть комментарий `<!-- FINAL2: manifest file does not exist -->` и закомментированная ссылка на manifest — как есть, не оцениваю.
- **Точный SHA сборки на проде не установлен**: явного build-маркера в HTML я не нашёл. Косвенно: `Deploy PWA` run `49536491248` (SHA `2206273c`) завершился `success` в 12:08 UTC = 15:08 MSK, сразу после merge PR #105 в 12:08:33Z; OWNER проверял прод вручную — «работает».

---

## 9. Хуки, маркеры, журнал (как устроено сейчас)

- `.git/hooks/pre-commit`: `node scripts/check-secrets.mjs --staged`; при protected-пути в индексе требует `FROZEN_REQUEST=<abs путь>`; проверяет, что **каждый** путь из индекса дословно (токеном) назван в файле запроса; пишет `team-m/decisions.log` (`FROZEN ALLOW/DENY`).
- `.git/hooks/pre-push`: требует `/tmp/belive-push-ok/<local_sha>` (один маркер на SHA), содержимое `task=<id> [frozen-request=<путь>]`; пишет в `team-m/decisions.log` строки `PUSH ALLOW/DENY`.
- Текст хука всё ещё говорит «push только через 007_c» — **устаревшая подпись**; по решению OWNER ворота сейчас 007Git (кандидат на правку текста позже, но `.git/hooks/*` — локальные файлы, не в репо; и это не FROZEN-зона репо).
- Маркеры сейчас: `9615050c…`, `5cd0604c…`, `f1ff28ee…` (`task=mic-latency-prod-2026-12-15 frozen-request=/home/nikit/projects/beLive/team-m/reports/mic-latency/FROZEN-REQUEST-MIC-LATENCY-2026-12-15.md`). Файл FROZEN-REQUEST существует (1458 байт, 14:49).
- Хвост `team-m/decisions.log`: последняя запись 2026-12-12 (публикация `pitch-solutions`), записей по #105 нет — потому что пуши шли из worktree `/home/nikit/projects/beLive-mic-latency-prod`, а pre-push пишет `team-m/decisions.log` в корень **своего** worktree (`ROOT=$(git rev-parse --show-toplevel)`), т.е. запись осталась в другом checkout, не в каноне. **Учесть в playbook: журнал из worktree нужно переносить в канон.**
- В канон-дереве существуют untracked `scripts/pregate.sh`, `scripts/install-hooks.sh` — в `origin/main` их нет (проверка: untracked). Перед использованием сверять, что там лежит.

---

## 10. Топ-риски (ранжировано)

| # | Риск | Доказательство | Последствие |
|---|---|---|---|
| R1 | **Канон DIRTY 458, включая protected-пути** (`package.json` scripts, `src/audio/engine-v3/monitor/*`, `.tmp-a8-vitest.config.ts`) | `git status`, `git diff package.json` | Случайный `git commit -a`/push из канона: красный PR Gate / Frozen Guard, реверт lint-фиксов #105, утечка мусора в main. Правило: **никогда не пушить из канона** |
| R2 | **178 удалённых tracked-документов в каноне** (docs/operations 63, docs/modernization 61, docs/screenshots 12, docs/roadmap 3) | `git status` | Если это не осознанный перенос (напр., в team-m/) — потеря документации; если осознанный — не должно всплыть в случайном коммите |
| R3 | **98 dirty worktrees, 50 detached, 8 prunable** — незакоммиченные работы в wt700-ai-coach (21), mp01-work (15), beLive-806v22 (12), wt-806-a2 (11), wt-806-n8 (10) и др. | `git worktree list`, цикл `git -C … status` | Потеря работы при `git worktree prune`/удалении/reboot `/tmp`; расчистка без инвентаря опасна |
| R4 | **Дубль monitor #105 в каноне** (промежуточный снимок) | сравнение blob'ов: DeviceManager/test == `9615050`, Router == `f1ff28e` | Push канон-версии откатит lint/as-any фиксы → PR Gate красный |
| R5 | **Раздвоение публикаций и веток**: `pitch-solutions` (51/62), `pitchline-baseline` (49/62), `V3-finish*` (343–369 ahead/1314 behind), `feature/yt-prep` (46/644), 14 dependabot PR, 71+79 merged-веток | `git rev-list --left-right --count`, API | Непонятно, что «актуально», что архив; риск push не той ветки/дубля PR; шум в GitHub |
| R6 | **Журнал пуша не в каноне** (pre-push пишет в worktree) + устаревший текст хука «007_c» | `tail team-m/decisions.log`, хук | Аудит-след пуша теряется/расходится; несоответствие роли |
| R7 | Промежуточные красные Frozen Guard 11:55/12:00 (a1072dc0) — причина не разобрана | Actions jobs | Если повторится — разбирать по логу; сейчас закрыто success 12:08 |

---

## 11. Что требует решения OWNER (без действий с моей стороны)

1. **GO на бэкап-инвентарь** (без изменений репо): экспорт patch'ей/untracked в `/home/nikit/belive-backups/2026-12-15/` — основа для любой расчистки.
2. **Судьба 178 удалений docs** в каноне: намеренный перенос/чистка или потеря? Кто автор?
3. **GO на разбор monitor-дубля** (сохранить бэкап → привести 3 файла к `origin/main`; т.к. это `src/audio/engine-v3/`, нужна процедура FROZEN/поручение оператору).
4. **GO на синхронизацию локального `main`** к `origin/main` (`2206273`) — read-only-безопасно, но трогает локальный ref.
5. **Политика по 14 dependabot PR** (закрыть/обновить/мержить по одному после PR Gate).
6. **GO на архивацию merged-веток** (71 локальная / 79 remote) и **prune 8 missing worktree** — только после inventory.
7. **Политика по старым нитям** (`V3-finish*`, `feature/yt-prep`, `pitch-solutions`/`pitchline-baseline`): что активно, что архив, что публикация.
8. **Порядок ролей/журнала**: подтвердить, что журнал пуша должен жить в каноне `team-m/decisions.log`, и разрешить обновление устаревшего текста в локальных хуках (или вынести в отдельную задачу).

---

## 12. Не установлено / не проверялось (честно)

- Точный SHA сборки на `https://app.mybelive.com/` (build-маркера в HTML нет).
- Причина падения PR Gate на `9615050` — `Lint (ratchet, baseline)` (run 49534007447); на `5cd0604` — `As-any ratchet` (run 49534891883).
- Детальная причина промежуточных красных Frozen Guard (a1072dc0, 11:55/12:00).
- Настройки branch protection / ruleset в GitHub (по канону main защищён; через API не проверял — токена/приватных прав нет).
- Содержимое незакоммиченных работ в чужих worktree (только счётчики `git status`; файлы не читал).
- Является ли `pitchline-baseline-2026-12-14` «опубликованным снимком» — по словам из вводной, живого подтверждения не искал.
- Полный список локальных веток — см. `git for-each-ref`; в отчёт включены группы/топ.


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/702_1-OWNER-MIC-RUN-REPORT-2026-12-15.md  | sha256=87c588c342f53a18256025eb861352694f56d23ce7c7429046dfb98ebb29a66e | chars=12557 =====

# 702_1 · OWNER MIC RUN · FULL REPORT FOR 007 · 2026-12-15

**От:** 702_1 · **Кому:** 007, 006, OWNER (Никита)
**Режим:** READ-ONLY. Код/конфиг/Git не менялись (HEAD `e0476d6`, DIRTY 455). Всё — разбор логов/скриншотов OWNER + чтение кода.
**Объект:** живой прогон OWNER в браузере, 3 сессии 2026-12-15 (10:19, 10:34, 10:44 UTC) на `http://localhost:3000/beLive/` + проверка на `https://app.mybelive.com/`; Hall-страница и трек `Metallica - The Unforgiven II` (396.5 s).

---

## 0. Итог одной таблицей

| # | Наблюдение OWNER | Вердикт | Причина (установлено / гипотеза) |
|---|---|---|---|
| 1 | **Оранжевой линии user-контура нет** при пении (скриншот 1:18 — только синяя Reference) | **CONFIRMED** (код + скриншот) | **УСТАНОВЛЕНО:** `fromNow` (`PitchCanvas.tsx:831-832`, `tContent/sr >= now`) применён к voice (`:1454`); mic-кадры всегда позади playhead на `deltaMs` (191.5–231.5 мс) + анализ + publish 60 мс → фильтр отрезает все voice-кадры. Регрессия MICRO-PACK «от плейхэда вперёд» |
| 2 | **Задержка по звуку ~100 мс** (свой голос в наушниках; Hall-страница; localhost И `app.mybelive.com`; проводные наушники) | **CONFIRMED + причина доказана экспериментом OWNER** | **УСТАНОВЛЕНО:** `DeviceManager` создаёт `<audio>` (`monitorStream→_monitorEl`, `monitor audio PLAYING`) → `MonitorEngine.ts:66` гасит `_localTap` → звук идёт через медиа-элемент; + G14 `_micDelay = outputLatency` (+52 мс, `MonitorRouter.ts:167-174`). После отключения элемента и `setLocalTapEnabled(true)` OWNER: «задержка не чувствуется» |
| 3 | Штамп голоса растёт на паузе | **CONFIRMED** (F-06) | `S2LOG t+60s` продолжает идти каждую секунду, `micCtx` растёт при остановленном транспорте |
| 4 | После `seek(37.68)` контур/эталон не там | **CONFIRMED** (F-05-класс) | `tContentMs` первого кадра после seek = 46.56 с (run 2) и 370.6 с (run 3) при транспорте 37.68 → якорь не пересчитался; `refAgeMs` до −4.5 с |
| 5 | `deltaMs` в логах | факт | 191.5 → 209.5 → 231.5 = commit 149.33 + outputLatency + inputLatency (output менялся 21→52→72 мс) |
| 6 | `[s702:v2]` 5 Гц в консоли | факт, не баг | штатный диагностический лог `PitchEngineV2Adapter.ts:454` (каждый 4-й кадр) |
| 7 | Микрофонный тракт жив | факт | кадры идут, f0/midi/conf, `source` blind/ref/none, `S2LOG micCtx=mainCtx deltaMs=0` |

---

## 1. Сессии и артефакты

| Сессия | Время (UTC) | Что делал OWNER | Ключевое из лога |
|---|---|---|---|
| R1 | 10:19:13–10:20:16 | трек, 🎤 ON, поёт, пауза (Space) | `deltaMs=191.5`; `S2LOG mic-init → first-publish → t+1s → t+2s → pause`; после паузы `t+60s` каждую сек, `micCtx` 200.95→211.94; `refAgeMs ≈ −4.5 с`; `[pviz] bridge both · эталон подключён` |
| R2 | 10:34:30–10:35:34 | Hall + трек, seek 37.68, пауза | `deltaMs=209.5`; `[MON-PROBE] monitorGain=1`; `seek(time=37.68)` при perf 49970 → кадры `tContentMs=46562` (+8.9 с); `pause` → `t+60s` растёт |
| R3 | 10:44:51–10:46:17 | Hall 🎤 + трек, seek 37.68, пауза; затем консольные шаги 1–2 | `deltaMs=231.5`; readout `{localTap:0, micDelay:0.052, monitorEl:true, monitorLive:true, base:0.01, out:0.072}`; после шага 2 — «задержка не чувствуется» |

**Скриншоты:**
- нет оранжевой линии (1:18/6:36, только синяя): `clipboard-images/clipboard-2026-12-15T10-22-18-484Z-d9b351b8.jpg` — `7f7f382720a0ceb6…` (1920×869).
- Hall-страница (микрофон на старте): `clipboard-2026-12-15T10-40-40-378Z-766697e4.jpg` — `d28fa396d74c44b8…`.

---

## 2. Issue 1 — оранжевая линия не рисуется (главный вопрос OWNER)

### Факт
В R1 OWNER поёт, в консоли идут mic-кадры (`source: blind/ref/none`, `tContentMs` растёт, ~23.4 кадра/с, `frame` 1→397), `[pviz] bridge both · эталон подключён`, но на полотне видна только синяя Reference (скриншот 1:18).

### Код (точная цепочка)
- `PitchCanvas.tsx:828`: `const vf = inWin(layerVoice)` — voice-кадры в окне вьюпорта.
- `PitchCanvas.tsx:831-832`:
  ```ts
  const fromNow = <T extends { tContent: number }>(fr: T[]): T[] =>
    splitMode ? fr : fr.filter((f) => f.tContent / sr >= now)
  ```
- `PitchCanvas.tsx:1454-1455`: `const voiced = fromNow(vf); const wide = fromNow(wideVoice)` — применяется к voice в `paintVoiceLayer` (вызов `:1561`).
- `PitchCanvas.tsx:1471`: `showVoice = mode === 'shared' || ...` — режим не блокирует (см. ниже).

### Почему кадры всегда `< now`
Mic-кадр штампуется `tContent = transport(now) − latency`:
- `PitchEngineV2Adapter.ts:311` `delta = this._ref.deltaSec` (= `machineTotal = commit + output + input`), `tContentMs` в логе = 191.5 / 209.5 / 231.5 мс;
- `PitchVizBridge.tsx:338-342` `tMs = (m.timestamp ?? ...) * 1000` → `toFrame(..., liveMap, 'blind')` → `ctxTimeToTransportSec = transportAnchor + (ctx − ctxAnchor) − latencySec` (`pitchviz.ts:116-118`);
- плюс `publish()` каждые 60 мс (`PitchVizBridge.tsx:35,449`).

То есть в момент отрисовки любой voice-кадр имеет `tContent/sr ≤ now − 0.19…0.23 с` → условие `>= now` ложно → **фильтр отрезает 100% voice-кадров** в `shared`. Синяя (F1) `fromNow` не проходит (рисуется отдельным пропом) → видна только она.

### Откуда регрессия
Требование «user-контур начинается у плейхэда и идёт вперёд» (OWNER, 14.12) реализовано в MICRO-PACK operator-007 (`56ca0415…`) как строгое `>= now`. Юнит проверял кадры **после** `now`; в реальности кадров после `now` не бывает — они всегда сзади на задержку.

### Что проверить (вторичная гипотеза, не снята)
Если `store.voice.length === 0` (публикация отклонена, напр. `isMonotonic` — R2-03), режим стал бы `reference-only` и оранжевой не было бы даже без `fromNow`. В логах ошибок стора не видно (не печатаются), поэтому нужен readout `?s702=1`:
```js
const s=__pvizStore.getState(); ({errors:s.errors, voice:s.voice.length, ref:s.ref.length, sr:s.meta&&s.meta.sr, probe:__pvizFeed&&__pvizFeed.probe()})
```
В R1–R3 OWNER его не снимал. **До этого readout нельзя исключать и вторую причину.**

### Предлагаемый фикс (MICRO-PACK #1, не FROZEN)
Заменить строгое `>= now` на окно с хвостом: `f.tContent / sr >= now − VOICE_TAIL_SEC`, `VOICE_TAIL_SEC = 0.35…0.5` (покрывает `deltaMs` до 0.23 + publish 0.06 + запас). Тест: кадр `now − 0.2` рисуется; кадр `now − 2.0` — нет; в `split` поведение не меняется.

---

## 3. Issue 2 — задержка по звуку (монитор, Hall-страница)

### Симптом
Hall-страница (без трека), 🎤 ON → свой голос в проводных наушниках с задержкой ~100 мс. Воспроизводится и на `app.mybelive.com`, и на `localhost:3000`. Не PitchLine, не трек, не сеть.

### Readout OWNER (Hall, 🎤 ON)
```js
{ localTap: 0, micDelay: 0.052, monitorEl: true, monitorLive: true, base: 0.01, out: 0.072 }
```

### Код
1. `ControlDeck.tsx:467-477`: `acquire()` → `ctx.createMediaStreamSource(stream)` → `node.connect(router.micInput)`; `router.setMicMonitor(true, vol)`; `deviceManager.ensureMonitorPlaying()`.
2. `MonitorRouter.ts:145-153`: `micInput → _micDelay → _monitorGain → _vmixMicGate → _monitorMaster → monitorStream` (MediaStreamDestination); и `_monitorMaster → _localTap → ctx.destination`.
3. `MonitorRouter.ts:167-174`: `setMicMonitor(true)` → `_micDelay.delayTime = outputLatency` (G14) → +52 мс.
4. `DeviceManager.ts:69-83`: `ensureMonitorPlaying()` создаёт `<audio>` с `srcObject = monitorStream` → `[DeviceManager] monitor audio PLAYING`.
5. `MonitorEngine.ts:66`: `deviceManager.onLocalRouteChange = (live) => router.setLocalTapEnabled(!live)` → при живом `_monitorEl` `_localTap` = 0 → звук идёт через `<audio>`-элемент (буферизация медиа-элемента).

### Эксперимент OWNER (доказательство)
| Шаг | Команда | Результат |
|---|---|---|
| 1 | `__belive.monitorRouter._micDelay.delayTime.value = 0` | «чуть-чуть лучше» (−52 мс G14) |
| 2 | `dm._monitorEl.pause(); dm._monitorEl.srcObject = null; __belive.monitorRouter.setLocalTapEnabled(true)` | **«сейчас даже хорошо! и как было настроенно! задержка не чувствуется!»** |

### Предлагаемый фикс (MICRO-PACK #2, **engine-v3 = FROZEN → OVERRIDE OWNER**)
- **A:** для локального вывода не создавать/не использовать `_monitorEl` (держать `_localTap` в `ctx.destination`); `_monitorEl` — только для sink/BT (`setSinkId`).
- **B:** `_micDelay` (G14) = 0 вне playback-выравнивания (Hall); либо не добавлять `outputLatency`, а вычитать.
- **C:** проверка — Hall 🎤 ON без задержки; в репетиции с треком выравнивание голоса с музыкой не сломано.
Файлы: `src/audio/engine-v3/monitor/{MonitorRouter.ts,MonitorEngine.ts,DeviceManager.ts}`.

---

## 4. Issue 3 — F-06: штамп голоса растёт на паузе (CONFIRMED)

R1: `pause` в 10:20:05.465 (`micCtx=200.952`), затем `S2LOG event=t+60s` в 10:20:13.436 (`micCtx=208.920`), 10:20:14.433 (`209.920`), 10:20:15.349 (`210.840`), 10:20:16.440 (`211.941`) — при остановленном транспорте `micCtx` растёт ~1 с/с. R2: `pause` 10:34:55.527 (`52.771`) → `t+60s` 10:35:30–10:35:34 `87.661→91.632`. Подтверждает F-06 (CLM-15/R2-15/RC-08) в живом runtime.

---

## 5. Issue 4 — после seek контур/эталон не на месте (CONFIRMED)

- R2: `seek(time=37.68)` (perf 49970) → первый mic-кадр `tContentMs=46562.7` (46.56 с) → **+8.9 с** к транспорту.
- R3: `seek(time=37.68)` (perf 371631) → `tContentMs=370613.3` (370.6 с) → контур на старой шкале (~370 с, позиция до seek).
- `refAgeMs` в R1: −4493…−4458 мс (эталон на ~4.5 с «впереди» mic-кадров); в R3 после паузы `refState=silent`, `refAgeMs` до +47 000 мс.
- Код: `PitchVizBridge.tsx:452-459` `reanchor(t)` и подписка `:461-477` (seek по порогу `|ΔcurrentTime| > 0.35`, reanchor на `s.currentTime`); в логе `event=seek` → `event=resume gen=3` (generation меняется), но штампы кадров остаются в старой шкале.
- **Гипотеза (не установлено):** `reanchor` срабатывает до того, как `useAudioStore.currentTime` обновился на новое значение (или `transportAnchor` берётся из устаревшего `s.currentTime`), поэтому `liveMap.transportAnchor` = старое время; после этого новых `>0.35` изменений в сторе нет → второго reanchor нет. Проверять: `liveMap` якоря в момент seek (нужен `?s702=1`/логи) + порядок `RECON-SEEK`/`event=seek`/`resume`.

---

## 6. Issue 5–6 — факты

- `deltaMs`: 191.5 (R1) → 209.5 (R2) → 231.5 (R3) = `commit 149.33 + outputLatency + inputLatency`; readout R3: `out=0.072, base=0.01` → `149.33+72+~10 ≈ 231.5` ✓. Рост между сессиями — из-за outputLatency (21→52→72 мс; устройство/режим вывода).
- `[s702:v2]` 5 Гц — `PitchEngineV2Adapter.ts:454` (`if (this._ref.frame++ % 4 === 0) console.log(...)`); штатный, шумный.
- `[s702:v2] vocal first voiced f0=...` — `:290`.
- `[f1corridor] {"clampedFrames":339,"clampedNotes":46,...}` — один раз после seek.

---

## 7. Что НЕ проверено / следующие шаги

1. **`?s702=1` readout** (errors / voice.length / ref.length / `__pvizFeed.probe()`) — снять в следующем прогоне; закрыть вопрос, не режет ли `isMonotonic` (R2-03) публикацию voice.
2. После MICRO-PACK #1 — проверить, что оранжевая линия появилась, и только потом оценивать её октавные ошибки (user-контур).
3. После MICRO-PACK #2 (OVERRIDE) — проверить Hall 🎤 ON и репетицию с треком.
4. Issue 4 (seek-якорь) — отдельный разбор с логом `liveMap` до/после seek.
5. `QG-F1-STAB-01`/quality-гейт — без изменений, ждёт ACCEPT Phase 3a.

---

## 8. Предложения 007

| # | Объект | Что | Граница |
|---|---|---|---|
| 1 | `PitchCanvas.tsx:831-832` (`fromNow`) | хвост `now − VOICE_TAIL_SEC` (0.35–0.5 с) | не FROZEN; MICRO-PACK #1; тест на `now−0.2` / `now−2.0` |
| 2 | `engine-v3/monitor/*` | localTap вместо `_monitorEl` для локального вывода; G14 `_micDelay` только под playback | **FROZEN → OVERRIDE OWNER**; MICRO-PACK #2 |
| 3 | `PitchVizBridge.tsx:452-477` | разобрать порядок reanchor/seek; возможно, переякорь по факту смены транспорта (событие) | не FROZEN; отдельный разбор, не смешивать с #1 |
| 4 | `PitchEngineV2Adapter.ts:454` | `[s702:v2]` лог 5 Гц — можно оставить; в отчётах не путать с ошибками | косметика |

---

## 9. SHA артефактов

```text
этот файл: Downloads/702_1-OWNER-MIC-RUN-REPORT-2026-12-15.md
копия:     team-m/reports/quality-gate/702_1-OWNER-MIC-RUN-REPORT-2026-12-15.md (gitignored)
смежное:   Downloads/702_1-MONITOR-LATENCY-CONFIRMED-2026-12-15.md (070b215f…, 55 строк)
           Downloads/702_1-RUNTIME-PASSIVE-PROTOCOL-2026-12-15.md (98d0967c…)
скриншоты: clipboard-images/clipboard-2026-12-15T10-22-18-484Z-d9b351b8.jpg (7f7f382720a0ceb6…)
           clipboard-images/clipboard-2026-12-15T10-40-40-378Z-766697e4.jpg (d28fa396d74c44b8…)
код:       PitchCanvas.tsx:828,831-832,1454-1455,1471,1561; PitchVizBridge.tsx:35,338-342,449,452-477;
           PitchEngineV2Adapter.ts:311,454; MonitorRouter.ts:145-153,167-174; MonitorEngine.ts:66;
           DeviceManager.ts:69-83; ControlDeck.tsx:467-477; pitchviz.ts:116-118
```

**Статус:** отчёт для 007; ничего не запускалось; DIRTY 455 не тронут.


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/702_1-QUALITY-GATE-F1-DRAFT-2026-12-15.md  | sha256=4031f3e74ce1da264430d59c99a247751076584b17b751985a995b49e5d6f4f9 | chars=13666 =====

# 702_1 · QUALITY GATE F1 · DRAFT v0.1 · 2026-12-15

**От:** 702_1 · **Кому:** 007, 006, OWNER (Никита), CEO (GPT_11) через OWNER
**Статус:** **DRAFT · DOCUMENTATION ONLY.** Ничего не запускалось, код/конфиг/Git не менялись (HEAD `e0476d6`, DIRTY 455).
**Основание:** ответ 007 `007-702_1-REPLY-04VS03-2026-12-15.md` (`91763b7c…`), T1.
**Не входит:** Phase 3a (parity R/C/L — отдельный контур, не трогаем); Phase 3b (`pitch-core-v2`); правки детектора; runtime/браузер/микрофон.

---

## 0. Зачем этот гейт

Phase 3a доказала: офлайн-путь 04 **детерминирован и воспроизводим** (parity ε=0, golden #1 = capture #2). Но она не отвечает на вопрос «врёт ли детектор»: P4 (качество высоты) — OPEN/NOT-TESTED. Первый числовой профиль 04 vs pYIN (отчёт `702_1-04-VS-SOURCE03-2026-12-15`, `053f32f9…`) показал: медиана |Δ| 0.060 st, но **8.69% кадров raw и 4.90% финального контура расходятся на октаву**, и 3 ошибки подтверждены спектром.

Этот гейт — набор **заранее зарегистрированных** проверок, по которым можно сказать: «фикс X улучшил/ухудшил/не изменил качество F1», не споря о вкусах. Ожидания фиксируются ДО прогона; после прогона их менять нельзя.

---

## 1. Объект тестирования и слои

| Слой | Что | Файл (golden #1) | Метрики |
|---|---|---|---|
| **R** | сырой выход детектора: `f0Cents` → `midiF` (float) | `layer-R.ndjson` (`74dbf938…`) | **основные метрики гейта** (это то, что должен дать фикс) |
| **C** | вход `applyReferenceLine` (квантован 100 ¢) | `layer-C.ndjson` (`7558eb6f…`) | контроль: не должен меняться от фиксов детектора |
| **L** | финальный контур после `med7nc` (то, что рисуется в offline-ветке) | `layer-L.ndjson` (`dd5e37e9…`) | вторичные метрики: что видит пользователь |

**Почему метрики по `R.midiF`, а не по `L`:** `med7nc` маскирует октавные ошибки (800→450 кадров) и сглаживает переходы; если мерить по `L`, фикс детектора будет невидим. `L` меряем отдельно как «видимый результат».

**Проверка канона (не менять):** `F1_ALGORITHM_VERSION = 'f1-v2-2026-12-11-ab'` (`f1-source.ts:14`), `midiF = 69 + 12*log2(f0/440)`, `med7nc` (окно 7, `jumpCents=600`), пороги `R2`, `DEFAULT_PARAMS`/`buildContour.ts`, `confFloor` — заморожены до отдельного решения OWNER/CEO.

---

## 2. Метрики (определения, чтобы их считали одинаково)

Все метрики считаются по спаренным voiced-кадрам: 04 voiced (`f0Cents !== null`) **и** reference voiced. Ошибка кадра `e_i = midiF_i − refMidi_i` (в полутонах; в отчётах — центы, 1 st = 100 ¢). Время: 04 кадр `i` ↔ `timeSec = (i+1)·1024/48000`; reference — своя сетка (pYIN 10 мс / синтетика sample-exact); перед сравнением — поиск lag в ±100 мс по минимуму MAE, найденный lag фиксируется в отчёте.

| ID | Метрика | Формула / правило | Зачем |
|---|---|---|---|
| M1 | **MAE** | `mean(|e_i|)` в центах | базовая точность |
| M2 | **median / p95 \|e\|** | квантили `|e_i|` в центах | устойчивость к выбросам |
| M3 | **octave-error rate** | доля кадров с `9.5 ≤ |e_i| ≤ 14.5` st; отдельно `down` (`e_i < 0`) и `up` (`e_i > 0`) | главная цель («меньше октавных ошибок») |
| M4 | **octave events** | серия ≥2 подряд кадров 04 с M3 (≥42.7 мс); отдельно **sustained** ≥64 мс; число событий, суммарная мс, max длительность | октавный «глитч» vs устойчивая ошибка |
| M5 | **gross non-octave** | доля кадров `2.0 < |e_i| < 9.5` st | прочие крупные ошибки |
| M6 | **coverage / voicing** | `voiced04 / voicedRef`; согласие voicing: (both voiced, 04 only, ref only) по общим кадрам | пропуски/лишние voiced |
| M7 | **boundary** | для каждого gap в reference: первый voiced-кадр 04 после gap не должен «прилипать» к прошлому сегменту (проверка по правилу gap `>0.2 s` → первая точка null, `reference-line-feed.ts`); ошибка на первых 2 кадрах после атаки/гэпа | N-03/N-06, швы |
| M8 | **false notes** | на нотах reference (сегменты known-truth / аннотированные): precision/recall нот, ошибка ±1 полутон, октавные ноты | «ложные ноты» |
| M9 | **jump rate** | число скачков `|ΔmidiF| ≥ 600 ¢` между соседними voiced-кадрами на 1000 кадров (R) и то же для L | стабильность контура |
| M10 | **latency/offset** | лучший lag (мс) и систематический сдвиг медианы `e_i` (центы) | смещение времени/высоты |

**Правило вердикта теста:** `PASS` — критерий продемонстрирован прямо; `FAIL` — критерий нарушен; `PARTIAL` — часть; `INCONCLUSIVE` — данных мало/противоречивы; `NOT-REACHABLE` — сценарий невыполним. Отсутствие ошибки ≠ PASS. Один прогон = один JSON по схеме 006 (`006-PITCHLINE-EVIDENCE-SCHEMA-v0.1.md`) + SHA.

---

## 3. Корпус

### 3.1 Синтетика known-truth (детерминированная, 48 kHz mono float32, seeds фиксированы)

Генератор — отдельный скрипт (писать НЕ сейчас; см. §8 решение). Каждый кейс — WAV/float32 + JSON с истинными `(t, midi)`.

| ID | Кейс | Параметры | Что проверяет |
|---|---|---|---|
| SYN-01 | чистые тоны | сетка 58, 65.4, 82.4, 110, 146.8, 196, 261.6, 329.6, 440, 523.25, 659.3, 880, 1046.5, 1080 Гц; 2 с; атака/спад 20 мс | базовая точность, края диапазона |
| SYN-02 | вибрато | 220/440 Гц, ±25 и ±50 ¢, 5.5 Гц | точность при модуляции |
| SYN-03 | глиссандо | 200→400 Гц за 1 с, и 400→200 | переходы, M9 |
| SYN-04 | missing fundamental | f0=110 и 220; гармоники 2..8 равной амплитуды | не уходит ли вверх на октаву |
| SYN-05 | слабый фундамент | f0=110/220; фундамент −12 / −20 dB относительно 2-й гармоники | класс ошибки 230.3 (вверх) |
| SYN-06 | сильная 2-я гармоника | то же, +6/+12 dB | класс 230.3 |
| SYN-07 | субгармоника | f0=220/311; добавлен f0/2 на −6 / −12 dB | класс 212.2 / 223.66 (вниз) |
| SYN-08 | silence→attack | 0.5 с тишины → тон 220 Гц (атака 30/80/150 мс); повтор 5 раз | N-02 (история медианы через тишину) |
| SYN-09 | шум | тон 220 Гц + white/pink шум SNR 20 / 10 / 0 dB | устойчивость |
| SYN-10 | только тишина | 2 с нулей | ложные voiced |
| SYN-11 | короткие ноты | 40 / 60 / 80 / 120 мс, паузы 80 мс | мин. длина ноты, M4 |
| SYN-12 | ступеньки | полутоновые шаги и реальные октавные прыжки (220→110→220) | следует ли за реальной октавой |

**Ожидания (pre-registered, до прогона):**
- SYN-01: `|e| ≤ 10 ¢` на всех тонах; 0 octave errors; voiced ≥ 95% (кроме краёв 50 мс).
- SYN-02: p95 `|e| ≤ 35 ¢` (вибрато ±50 ¢ — эталон по мгновенной частоте).
- SYN-03: gross non-octave ≤ 5% кадров; 0 sustained octave events.
- SYN-04/05/06: **0 sustained octave-up events** (это главный тест класса 230.3); допустимы короткие ≤ 1 кадр.
- SYN-07: **0 sustained octave-down events** (класс 212.2/223.66); `|e| ≤ 25 ¢` на стабильной части.
- SYN-08: первая нота после тишины: `|e| ≤ 25 ¢` с первого voiced-кадра; 0 кадров, где высота взята из прошлой фразы (M7).
- SYN-09: при SNR 20 — p95 ≤ 50 ¢; при 10 — ≤ 100 ¢; при 0 — `INCONCLUSIVE` (критерий не задаётся).
- SYN-10: ложных voiced ≤ 1% кадров.
- SYN-11: нота 80 мс и длиннее — detected ≥ 90%; 40 мс — `INCONCLUSIVE`.
- SYN-12: реальный октавный прыжок распознан в пределах 2 кадров (≤ 43 мс).

### 3.2 Held-out (реальный фрагмент)

- **HELD-01:** второе окно golden `5568512..5663744` (i0 5438, nLocal 92) — в контейнер не упаковано; требуется отдельный excerpt PCM + reference (pYIN/аннотация). Ожидание: **не использовалось при настройке**; метрики считаются один раз, после фиксации параметров.
- **HELD-02 (опционально):** фрагмент, выбранный CEO по процедуре commitment (как H6 в Phase 3a): пул из N окон → SHA-256 обязательства → CEO выбирает k → только потом прогон.

### 3.3 Контрольные окна (известные ответы, из профиля 04 vs pYIN)

| ID | Окно | Ожидание гейта | Зачем |
|---|---|---|---|
| CTRL-01 | 212.20–212.37 (вниз, L 170 мс) | гейт **должен** пометить octave-down (FAIL-кейс для детектора) | контроль чувствительности: если гейт это не видит — гейт слеп |
| CTRL-02 | 223.66–223.70 (вниз, R 64 мс) | пометить octave-down (R) | контроль на коротких |
| CTRL-03 | 230.30–230.40 (вверх, L 106 мс) | пометить octave-up | контроль вверх |
| CTRL-04 | 222.26 / 225.93 (04 прав, 02 глитчит) | **не** помечать ошибкой | контроль ложных срабатываний |
| CTRL-05 | 117.08 (04 прав, pYIN вниз) | **не** помечать ошибкой 04 | контроль против ошибочного reference |

CTRL — не acceptance детектора; это проверка самого гейта (mutation-style: гейт обязан ловить известные ошибки и не ловить известные «не ошибки»).

---

## 4. Реестр тестов гейта

| ID | Что проверяет | Вход | Ожидание / критерий | Статус |
|---|---|---|---|---|
| **QG-F1-SYN-01..12** | синтетика §3.1 | generator WAV+JSON | §3.1 pre-registered | PLAN (не запускать) |
| **QG-F1-HELD-01/02** | held-out реальный | PCM excerpt + reference | без настройки на нём; метрики §2 | PLAN |
| **QG-F1-CTRL-01..05** | чувствительность гейта | golden excerpt + pYIN | CTRL-01..03 ловятся; CTRL-04/05 не ловятся | PLAN |
| **QG-F1-PROFILE-01** | baseline 04 vs pYIN на полной песне | golden layer-R/L + pyin-full-10ms | зафиксировать числа как baseline «до»: R 8.69% oct / L 4.90%; 310/85 событий; 70/35 ≥64 мс; 22/13 confident | **BASELINE (измерено 2026-12-15)** |
| **QG-F1-MED-01** | N-01: timestamp медианы YIN ↔ высота | unit на `yin-processor`/`median` + фикстура «5 разных высот» | доказать/опровергнуть, что высота принадлежит прошлому окну; величина сдвига | PLAN |
| **QG-F1-MED-02** | N-02: история медианы через тишину | фикстура SYN-08 | после тишины первая нота не наследует прошлую | PLAN |
| **QG-F1-MED-03** | N-03: `blockStartFrame` через разрыв | фикстура «вход пропал → вернулся» | блок не собирается из разорванных участков | PLAN |
| **QG-F1-STAB-01** | разрыв offline↔F1 | unit-прогон `stabilizeFrames` / `ensureF1Source` на `layer-R` vs `layer-L` | измерить, что именно меняет F1-путь (сглаживание/октавы); закрывает NOT-VERIFIABLE границу | PLAN (запуск — после GO) |
| **QG-F1-GOLDEN-2** | F1-путь в golden | следующий producer capture (если будет #3) | слои F1-пути (`ensureF1Source`→`buildF1Source`) рядом с R/C/L | PLAN (нужен GO/окно) |

---

## 5. Baseline «до» (зафиксировано 2026-12-15, `053f32f9…`)

Полная песня, стем `875b9275…`, 18 583 кадра 04 vs 39 647 pYIN, lag 0 мс:

| Метрика | R raw F1 | L final med7nc |
|---|---:|---:|
| median \|e\|, st | 0.060 | 0.20 (квантование) |
| p90 \|e\|, st | 11.86 | 3.20 |
| p95 \|e\|, st | 12.05 | 11.80 |
| clean < 0.5 st | 81.1% | 76.3% |
| octave-like (9.5–14.5 st) | **8.69%** (460↓ / 340↑) | **4.90%** (281↓ / 169↑) |
| gross > 2 st | 12.7% | 11.1% |
| octave events (≥2 кадров) | 310 | 85 |
| events ≥64 мс | 70 | 35 |
| events ≥64 мс + pYIN prob≥0.5 | 22 | 13 |
| voicing agreement | 82.8% | 82.9% |

**Спектрально подтверждённые ошибки 04 (3):** 212.20–212.37 вниз; 223.66–223.70 вниз; 230.30–230.40 вверх.
**Пересечение с 02:** 04 raw падает на октаву в 5 из 7 `02-GLITCH` (133.48, 187.66, 202.71, 202.85, 210.00), L — в 4; все 5 реальных скачков проходит.
**Кандидаты в `pYIN-GLITCH`:** 117.08 (04 прав по 02-MIDI, pYIN вниз) — не утверждено.

**Правило сравнения после фикса:** метрики считаются тем же скриптом на тех же входах (тот же стем, тот же pYIN, lag-поиск); «улучшение» = снижение octave-like rate и числа sustained-событий **без** роста gross non-octave и без падения coverage; цель — не «0 ошибок» (pYIN не истина), а измеримое снижение с проверкой на CTRL.

---

## 6. Процедура (как гейт будет запускаться — не сейчас)

1. OWNER/CEO утверждают §3–§4 и пороги; фиксация SHA этого документа.
2. Генератор синтетики пишется отдельным движением (007→operator, по GO), SHA фиксируется.
3. Прогон: Chrome-runner (как Phase 3a, HeadlessChrome/160) или Node для чистых функций (`QG-F1-MED-*`, `QG-F1-STAB-01`); артефакты — JSON на кейс по схеме 006 + SHA.
4. Валидатор гейта: отдельный скрипт считает §2 по JSON; сам проходит CTRL-01..05 (иначе гейт не считается рабочим).
5. Вердикт по каждому ID: PASS / PARTIAL / FAIL / INCONCLUSIVE / NOT-REACHABLE.
6. Только после этого — обсуждение фиксов детектора (отдельный GO, отдельный контракт, parity golden обновляется осознанно).

---

## 7. Чего НЕ трогать (границы)

- Пороги/`R2`/`QUANT_PORT`/`confFloor`/`med7nc`/`jumpCents=600` — не менять.
- `midiF`-математику (`69 + 12*log2(f0/440)`) — не менять.
- `F1_ALGORITHM_VERSION` и ключ persistent-кэша — не менять.
- Golden #1 и contract rev 3.4 (`d4876082…`) — не менять.
- Phase 3a parity R/C/L — не смешивать с quality-гейтом.
- Код/браузер/микрофон/runtime — не запускать без OWNER GO.

---

## 8. Открытые решения (нужны OWNER/CEO)

1. **Кто пишет генератор синтетики** и где он живёт (`team-m/reports/quality-gate/` gitignored или `tools/` в репо — второе меняет DIRTY и требует GO).
2. **Пороги** §3.1: принять как есть или ужесточить/ослабить (особенно SYN-07/05: «0 sustained» — строго; допустимо ли 1 событие ≤64 мс?).
3. **Held-out:** кто выбирает окно (CEO commitment как H6) и когда (нужен excerpt PCM вне golden #1).
4. **Размер корпуса:** 12 синтетических кейсов × 3 SNR + 2 held-out — достаточно для первого контура? (предлагаю да, расширять после первых данных).
5. **QG-F1-STAB-01:** разрешить unit-прогон `stabilizeFrames/ensureF1Source` на `layer-R` как первый шаг гейта (дешёвый, без браузера, закрывает разрыв offline↔F1).
6. **Связь с Phase 3b:** гейт — предпосылка к `pitch-core-v2` или параллельная ветка?

---

## 9. Артефакты

```text
этот файл: Downloads/702_1-QUALITY-GATE-F1-DRAFT-2026-12-15.md
копия:     team-m/reports/quality-gate/702_1-QUALITY-GATE-F1-DRAFT-2026-12-15.md (gitignored)
baseline:  Downloads/702_1-04-VS-SOURCE03-2026-12-15/ (REPORT 053f32f9…, summary f9923662…,
           04-octave-events.csv 63645908…, 02-events-vs-04.csv 1eb8c5f9…, spectral-adjudication.json 6aa1ab34…)
входы:     golden #1 layer-R/C/L (74dbf938… / 7558eb6f… / dd5e37e9…), golden excerpt PCM 65f4683c…,
           pyin-full-10ms.csv, 02-vs-audio-events.csv
```

**Статус:** DRAFT. Ничего не запускалось; ждёт ревью 007/CEO/OWNER.


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/702_1-REVIEW-OPTIMUS-O01-O03-SWODNY-2026-12-15.md  | sha256=c6b49d3a2f4554d42546608087ed1e306ea68c1712e5b814c6679ed483f5df47 | chars=5817 =====

# 702_1 · REVIEW: OPTIMUS O-01..O-03 + SWODNY Phase 3a · 2026-12-15

**От:** 702_1 · **Кому:** 007, OWNER, CEO через OWNER
**Режим:** READ-ONLY, только чтение артефактов. Ничего не запускалось.
**Объекты:** `optimus/OPTIMUS-01..03` (2026-12-15), `phase3a-runner-2026-12-15/SWODNY-REPORT-2026-12-15.md` (`5151ae35…`).

---

## 1. SWODNY Phase 3a — что проверил лично

| Проверка | Результат |
|---|---|
| golden #1 layer-R/C/L SHA vs SHA256SUMS | совпали (`74dbf938…` / `7558eb6f…` / `dd5e37e9…`), stats `9a575965…`, excerpt PCM `65f4683c…`, envelope `0417a74f…` |
| golden #2 layers = golden #1 | совпали (SAME) |
| contract rev 3.4 SHA | `d4876082…`, 804 строки, совпадает с заявленным |
| golden META stem SHA | `875b9275…` = `vocals.mp3` 006 |
| runner-артефакты | **перехешировал, совпали:** chrome-runner-result `54560663…`, h6-result `d4695574…`, heldout-pool-REVEALED `ef56c77e…` (= commitment), HELDOUT-COMMITMENT `4877b125…`, RUNNER-REPORT `c8940351…`, runner-result `f7158a65…` |

**Вердикт 702_1:** доказательная база Phase 3a (P0–P3) выглядит цельной: golden #1 = capture #2 байт-в-байт, Chrome-runner exact ε=0, мутанты M1–M4 и held-out H6 killed, S1 закрыт rev 3.4. Финальный ACCEPT — слово CEO; я его не подменяю.
**Границы, которые нельзя терять:** P4 (качество высоты) OPEN — и именно его закрывает quality-гейт F1 (мой draft); `stats.det` полного стема из excerpt NOT-VERIFIABLE; `reactCommit`/`displayDelivery` NOT-VERIFIED; 2-е окно `5568512..5663744` — geometry only, не упаковано (это `QG-F1-HELD-01`); M4 — децимация, не реальный 16 kHz decode.

---

## 2. OPTIMUS-01 (карта Full) — сильное место

- Три поверхности разведены честно: `wholeSong` (вся партия в одну ширину), `practiceFullscreen` (окно следует за курсором, подпись «вся партия» врёт), dev-песочница. Это снимает главную двусмысленность «Full глючит».
- Найдено: `Sandbox702Layer` пишет `dataset.s702='on'` безусловно → **`clean=true` в обычной репетиции** (`PitchCanvas.tsx:748`), т.е. Reference может быть скрыт не только в песочнице. Это согласуется с T07 CR-01 (`reference-only`, Reference скрыт clean-режимом).
- Поток данных: F1 приоритетен, feed-offline подменяет только `data.ref`, `pull()` пересчитывает `applyReferenceLine` на каждую публикацию (60 мс). Согласуется с F-02/CLM-07 и моим профилем 04 (F1 = offline-путь).
- **Замечание по именам:** OPTIMUS использует `F-01/F-02/F-03` для поверхностей, а Chain A/B — `F-01..F-24` для находок (и `F-01` = perf-эпоха, `F-02` = feed). Это коллизия ID; в отчётах легко перепутать. Предлагаю в ссылках писать `O-F-01` (поверхность) / `AB-F-01` (находка) или явно `OPTIMUS F-01`.

---

## 3. OPTIMUS-02 (гипотезы) — план рабочий, есть нюансы

- H-01..H-10 сформулированы проверяемо (механизм → предсказание → метрика/порог → риск). Пороги (dirtyRatio>0.95, drawMs.p95>8 ms, fps<50, rafIntervalMs.p95>20 ms, longTaskMaxMs≥50 ms, line.elapsedMs≥2–5 ms) — разумные ориентиры, не измерение.
- Правильные поправки: `retargets`/`animRestarts` не наполняются при `viewport` (не читать их нули как факт); `perfDraw` — только `draw()`; `?s702=1` меняет отрисовку (clean) → отдельные прогоны.
- H-05 (`pull()` med7nc по всему стему каждые 60 мс) и H-06 (нет in-flight дедупликации `analyzeVocalsFrames`, два потребителя) — по коду подтверждаются (`useLivePitchFeed.ts:334-336`; `upcoming-notes.ts:888-891` — кэш проверяется/пишется в разных местах). Это же объясняет, почему в Phase 3a golden снят именно offline-путь.
- **Чего не хватает в O-02:** (а) явного сценария для **mini/compact** (OWNER говорит: mini работает лучше — сравнение compact vs whole/practice даст главный контраст, но compact не описан как отдельный S-сценарий с ожиданиями); (б) проверки, что `whole` рисует F1 (а не fallback) в момент замера — иначе H-03/H-04 смешиваются; (в) учёта, что `?perf` тег читается на импорте → смена тега = перезагрузка (это уже отмечено, хорошо).
- Связь с моим профилем: F1-контур в `whole` — это `L` (med7nc), и мои 3 спектральные ошибки (212.2, 223.66, 230.3) видны именно в `whole` как «октавные провалы». Это не performance, но при просмотре видео OWNER'а их легко принять за «глюк Full» — в отчёте OPTIMUS-04 их надо отделять: **V-эпизод детектора vs P-эпизод рендера**.

---

## 4. OPTIMUS-03 (видео-протокол) — хорошо, одно уточнение

- Требования (60 fps, весь экран, один файл = один сценарий, аннотация 5 строк) правильные; классификация P/V/D/C полезна.
- **Уточнение:** OWNER пишет «мини-Пич работает лучше, глючит Full» — значит нужны **две** записи в одинаковых условиях (COMPACT и FULL), иначе не с чем сравнить; в O-03 это опционально («если записи две»), а по сути — обязательно для контраста. Плюс в аннотации просить: какой именно Full (подпись в футере / кнопки W-L-B) — это закрывает Q-01.
- Технически: если OWNER записывает экран с 60 fps — ок; иначе лучше OBS/встроенная запись с 60 fps, иначе дрожь 30 fps маскирует V-эпизоды.

---

## 5. Что это даёт вместе

- **SWODNY** закрывает «правильно ли считается» (parity/детерминизм) → мой **quality-гейт** закрывает «правильно ли детектор» (P4) → **OPTIMUS** закрывает «почему тормозит/дёргается» (рендер/поток).
- Три контура не пересекаются по объекту и не должны смешиваться: parity ≠ quality ≠ performance.
- Мой следующий шаг по T1/T2 уже готов: `702_1-QUALITY-GATE-F1-DRAFT-2026-12-15.md`, `702_1-RUNTIME-PASSIVE-PROTOCOL-2026-12-15.md`.

---

## 6. SHA

```text
OPTIMUS-01-FULL-MAP-2026-12-15.md                 (optimus/)
OPTIMUS-02-HYPOTHESES-AND-MEASUREMENT-2026-12-15.md
OPTIMUS-03-VIDEO-PROTOCOL-2026-12-15.md
SWODNY-REPORT-2026-12-15.md                       5151ae35…
contract rev 3.4                                  d4876082… (804 строки)
golden #1 layers                                  74dbf938… / 7558eb6f… / dd5e37e9…
```

**Статус:** READ-ONLY review. Ничего не запускалось, код не менялся.


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/702_1-RUNTIME-PASSIVE-PROTOCOL-2026-12-15.md  | sha256=98d0967cad50dec7dbfae337e309c118aeb62b1f3b12a4e030c1bf08e8eb04ce | chars=9720 =====

# 702_1 · RUNTIME PASSIVE PROTOCOL · R2-03 / F-01 / F-05..F-07 · 2026-12-15

**От:** 702_1 · **Кому:** 007, 006 (исполнитель), OWNER (GO/окно)
**Статус:** **DRAFT · DOCUMENTATION ONLY.** Ничего не запускалось; код/конфиг/Git не менялись (HEAD `e0476d6`, DIRTY 455).
**Условие запуска:** после финального ACCEPT Phase 3a + отдельный OWNER GO на окно. До этого — протокол лежит, 006 на HOLD.
**Без T3.3 и без правок кода:** только существующие пассивные диагностики (`__pvizStore`, `__pvizFeed`, `__pvizBridgeRaw`, `__s702S2Log`).

---

## 0. Что проверяем (4 гипотезы, 6 сценариев)

| ID | Гипотеза (источник) | Что должно быть видно пассивно | Что НЕ видно пассивно (честно) |
|---|---|---|---|
| **R2-03** | `no_pitch`/`silence` без timestamp → чередование клоков → инверсия `tContent` → `isMonotonic(voice)` ложен → **отказ всей публикации** (`pitchviz.ts:63-66,127-135`; `PitchEngineV2Adapter.ts:302,304,413`) | `__pvizStore.getState().errors` непустой; `publishedAt` растёт, а `ref/voice` не обновляются; в `windowedVoice()` tContent идёт назад; в `__pvizBridgeRaw` растут счётчики отказов | точный момент `no_pitch` (виден только по последствиям в сторе) |
| **F-01** | DEV V2 эталон штампует `performance.now`, голос — ctx; бридж трактует всё как ctx (`PitchEngineV2Adapter.ts:279,299`; `PitchVizBridge.tsx:338`) | `__s702S2Log` `micCtx`/`mainCtx`/`deltaMs` (эпохи/контексты); `meta.clockMap` якоря; смещение ref-контура относительно транспорта | **величину epoch-сдвига пассивно не измерить** без эталонного времени: нужен либо T3.3, либо сравнение с known-time источником (F1/offline) |
| **F-05** | seek угадывается порогом 0.35 с, событие `seek-position-changed` не используется (`PitchVizBridge.tsx:462`; `PitchCanvas.tsx:347`) | после seek ≤0.35 с: `shownTime`/`time` не прыгают или прыгают частично; курсор и контур расходятся; после seek >0.35 с — reanchor | точная граница 0.35 с — только серией seek разной величины |
| **F-06** | пауза не замораживает штамп голоса; ctx растёт, кадры уходят правее курсора (`PitchVizBridge.tsx:472-476`) | на паузе: `windowedVoice()` max `tContent`/`timeSec` продолжает расти при неизменном `currentTime` транспорта | «правильный» штамп паузы — эталон вне пассивного наблюдения |
| **F-07** | rate-асимметрия: курсор компенсирует `playbackRate`, маппер кадров — нет (`PitchCanvas.tsx:355-356` vs `pitchviz.ts:116-118`) | при rate 0.8/1.2: наклон контура vs Δтранспорта (Δконтура/Δтранспорта ≠ rate) | фактический `playbackRate` из UI может быть не выставлен — фиксировать, если сценарий доступен |

---

## 1. Предусловия (фиксируются в отчёте)

- canonical tree `/home/nikit/projects/beLive`, HEAD/DIRTY и TREE-ID (как в CR-01: `PitchCanvas.tsx`, `RehearsalRail.tsx`, `pitchviz.ts`, `config.ts`, agent-файлы) — START = END.
- dev `http://localhost:3000/beLive/`, браузер HeadlessChrome (как Phase 3a) или Chrome OWNER; один трек (`trackId` + длительность), F1 готов (плашка исчезла).
- **Два режима (не смешивать):**
  - **A. Чистый** (без `?s702=1`): `__pvizBridgeRaw` и `__s702S2Log` доступны всегда; `__pvizStore`/`__pvizFeed` — **нет** (они под `?s702=1`, `useLivePitchFeed.ts:399`).
  - **B. Диагностический** (`?s702=1`): доступны `__pvizStore`/`__pvizFeed.probe()`; **помнить: `?s702=1` включает clean-режим отрисовки** (`PitchCanvas.tsx:748-756`) — на данные стора это не влияет, на картинку влияет; визуальные выводы из B не делать.
- `?perf=` не нужен (это другой контур — OPTIMUS); не включать одновременно.
- Микрофон: `getUserMedia` в headless — `NotAllowedError`; сценарии с mic — `NOT-REACHABLE` (не обходить).

---

## 2. Сэмплер (вставить в консоль; пассивно, только чтение)

```js
// 702_1 passive sampler v1 — READ-ONLY, no code changes, no hooks into app
window.__qg = { t0: performance.now(), rows: [] }
window.__qgTimer = setInterval(() => {
  const st = (window.__pvizStore && window.__pvizStore.getState) ? window.__pvizStore.getState() : null
  const raw = window.__pvizBridgeRaw
  const feed = window.__pvizFeed
  const tr = (window.__belive && window.__belive.transport) ? window.__belive.transport.currentTime : null
  const row = {
    t: +(performance.now() / 1000).toFixed(3),
    tr: tr === null ? null : +Number(tr).toFixed(3),
    store: st ? {
      errors: st.errors ? st.errors.slice(0, 4) : null,
      publishedAt: st.publishedAt,
      writer: st.meta ? st.meta.writer : null,
      sr: st.meta ? st.meta.sr : null,
      refLen: st.ref ? st.ref.length : 0,
      voiceLen: st.voice ? st.voice.length : 0,
      refLast: st.ref && st.ref.length ? st.ref[st.ref.length - 1].tContent : null,
      voiceLast: st.voice && st.voice.length ? st.voice[st.voice.length - 1].tContent : null,
      bridge: st.bridge || null,
    } : null,
    raw: raw ? { ref: raw.ref(), voice: raw.voice(), wRef: raw.windowedRef(), wVoice: raw.windowedVoice() } : null,
    feed: feed ? (() => { try { const p = feed.probe(); return { owner: p.owner, storeRef: p.storeRef, shownRef: p.shownRef, offline: p.offline, time: p.time, shownTime: p.shownTime, voice: p.voice, line: p.line } } catch (e) { return String(e) } })() : null,
    s2: window.__s702S2Log ? window.__s702S2Log.lines().slice(-3) : null,
  }
  window.__qg.rows.push(row)
}, 100)
// stop: clearInterval(window.__qgTimer); copy(JSON.stringify(window.__qg))
```

Примечания:
- Сэмплер только читает существующие геттеры; ничего не вызывает, кроме `probe()`/`ref()`/`voice()` (read-only).
- 100 мс — компромисс: publish идёт каждые 60 мс (`PitchVizBridge.tsx:35`), так что часть событий между сэмплами теряется; для R2-03 этого достаточно (эффект — залипание/ошибки, а не 1 кадр). Если нужен каждый publish — 30 мс (объём растёт).
- Экспорт: `copy(JSON.stringify(window.__qg))` → файл `Sx.json`, SHA-256, в отчёт.

---

## 3. Сценарии (6)

| ID | Сценарий | Длительность | Что пишем | Признак / критерий |
|---|---|---|---|---|
| **P1** | Полное воспроизведение (Play с 0 или с 10 с), `?s702=1` | 60 с | sampler 100 мс | baseline: `errors` пусто; `publishedAt` растёт; `voiceLast` растёт монотонно; `offline.frames` > 0 |
| **P2** | Пауза → resume (Play 10 с → Pause 10 с → Play 10 с) | 30 с | sampler | F-06: на паузе `voiceLast`/`voice` max растёт при `tr` = const; после resume — скачок/сдвиг |
| **P3** | Seek +: 3 перехода вперёд (малый ≤0.35 с, средний ~1 с, большой ~10 с) | 30 с | sampler + `tr` до/после | F-05: после малого seek `shownTime`/`time` не следуют за `tr`; после большого — reanchor; фиксируем порог, где поведение меняется |
| **P4** | Seek −: 3 перехода назад (0.3 с / 1 с / 10 с) | 30 с | sampler | F-05 + F-13 (trim): рост буфера/длина `windowedVoice` после backward-seek (косвенно — `voiceLen` не уменьшается) |
| **P5** | Тишина / `no_pitch` в стеме: участок без вокала (найти по F1-контуру: gap ≥ 1 с), Play через него | 20–30 с | sampler | **R2-03:** после серии `no_pitch` — `errors` непустой (текст про монотонность) и/или `publishedAt` растёт при неизменных `refLen/voiceLen`; `voiceLast` уменьшается |
| **P6** | Rate ≠ 1: если UI доступен — 0.8 и 1.2 на 15 с; если нет — `NOT-REACHABLE` | 15 с × 2 | sampler | F-07: наклон `voice`/`shownTime` vs `tr`: Δконтура/Δтранспорта ≠ rate; зафиксировать фактический rate из UI |
| **P7** | Смена трека (если доступно) | 30 с | sampler | F-04/RC-05: после смены `writer`/`errors`/`publishedAt` — не остаётся ли старый payload (stale) |

> P1–P5 обязательны; P6/P7 — если UI позволяет, иначе `NOT-REACHABLE` с причиной.

---

## 4. Как читать (правила вердикта)

1. **R2-03 = CONFIRMED**, если хотя бы в одном сэмпле после серии `no_pitch`:
   `errors.length > 0` **и** текст ошибки про монотонность (`isMonotonic`/`voice`), **или** `voiceLast` уменьшился без seek, **или** `publishedAt` растёт ≥3 сэмпла подряд при неизменных `refLen`/`voiceLen`.
   `INCONCLUSIVE`, если `errors` пусто, но `voiceLast` немонотонен (могло не дойти до валидации).
   `FAIL` (гипотеза не подтвердилась на этом треке), если за P1+P5 ни одного признака.
2. **F-05 = CONFIRMED**, если после seek ≤0.35 с `shownTime.maxSec`/`time.maxSec` отстаёт от `tr` более чем на 0.5 с и не догоняет за 2 с; порог фиксируется по серии P3.
3. **F-06 = CONFIRMED**, если на паузе `voiceLast`/`voice.maxSec` растёт ≥0.5 с за 5 с при `tr` const.
4. **F-07 = CONFIRMED**, если при rate 0.8/1.2 наклон контура отличается от rate более чем на 10% на окне 5 с без reanchor.
5. **F-01** пассивно: `__s702S2Log` `deltaMs`/`micCtx`/`mainCtx` — фиксируем факты (контексты/эпохи); величина сдвига — **NOT-VERIFIABLE этим протоколом**, отмечать явно.
6. Отсутствие `errors` **не** доказывает отсутствие R2-03 (валидатор мог не сработать из-за клампа/отбрасывания не-pitch кадров) — писать `FAIL` только с этой оговоркой.
7. Один сценарий = один JSON по схеме 006 + SHA; `verdict`, `limitations`, `consoleErrors`/`networkErrors` — отдельно.

---

## 5. Что НЕ делает этот протокол

- Не инструментирует код, не ставит хуки, не меняет `?perf=` API.
- Не даёт per-frame трассу 12 полей (это T3.3, отдельный GO).
- Не измеряет epoch-offset F-01 (нужен T3.3 или known-time источник).
- Не проверяет визуал (это CR-01/006 visual; clean-режим в B искажает картинку).
- Не запускается до ACCEPT Phase 3a + OWNER GO; исполнитель — 006, 702_1 — автор протокола и верификация JSON.

---

## 6. Артефакты

```text
этот файл: Downloads/702_1-RUNTIME-PASSIVE-PROTOCOL-2026-12-15.md
копия:     team-m/reports/quality-gate/702_1-RUNTIME-PASSIVE-PROTOCOL-2026-12-15.md (gitignored)
связанные: 007-702_1-REPLY-04VS03-2026-12-15.md (91763b7c…); 006-PITCHLINE-EVIDENCE-SCHEMA-v0.1.md;
           CONTROLLED-RUN-01-REPORT (744f3ad4…); OPTIMUS-01/02 (диагностические глобалы, clean-режим)
```

**Статус:** DRAFT. Ждёт согласования с 006 (поля/сценарии) и окна OWNER после ACCEPT Phase 3a.


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/CAPTURE-2-REPORT.md  | sha256=9f87496e210df1df109bb90226e9c357d76530fd33fd64ede3257c6c124ade1d | chars=4958 =====

# PHASE 3a · PRODUCER CAPTURE #2 (§4 D) · 2026-12-15 · producer 007

**Цель:** §4 D contract rev 3.3 — ≥2 producer captures в одном коде/браузере/runtime → SHA слоёв identical
(repeatability; не независимость). Golden #1 не изменялся.
**Время:** 2026-12-15 ~10:47–10:48 MSK.
**Канон:** `/home/nikit/projects/beLive` · branch `pitch-solutions-2026-12-10` · HEAD `e0476d6` · **DIRTY 455** ·
modules 11/11 = golden META; dev `http://localhost:3000/beLive/`; browser **HeadlessChrome/160.0.0.0** (Playwright MCP),
viewport 1280×720 DPR 1.
**Вход:** тот же стем `Metallica - The Unforgiven II_vocals.mp3` SHA-256 `875b9275…` (zip-пакет
`.playwright-mcp/uploads/Metallica - The Unforgiven II.zip` → guest DEV IDB `TextAppDB_DEV.tracks`, track id `1797320042798`);
dev helper `?rehearseTrack=1797320042798`; Play нажат для запуска bridge (V3/audio ctx); mic permission выдано
(кадры микрофона в слои не входят).
**Golden #1:** не изменялся (`team-m/reports/phase3a-golden-2026-12-15/`).

## Метод (CDP breakpoints, фактический вызов, не literal-port)
Отдельная новая страница Playwright MCP (та же сборка Chrome 160), CDP Debugger; те же точки/условия, что в capture #1:
- **B0** `frameStream` (`upcoming-notes.ts` served 397 / CDP 396; cond `opts.chunkSec===0.25`) → `opts`, `sampleRate`, `pcm.length`;
  caller `analyzeVocalsFrames` → `dec.pcm.length`, `dec.sampleRate`, byteOffset/byteLength.
- **B1** `toOfflineFrames` (`useLivePitchFeed.ts` served 26 / CDP 25) → `rows` (R actual).
- **B2** `applyReferenceLine` return (`reference-line-feed.ts` served 100 / CDP 99; cond `sr===1000 && frames.length>10000`) → `out`, `stats`.
- **B3** `pull` → `setData` (`useLivePitchFeed.ts` served 369 / CDP 368; cond `baseSr===1000 && base.length>10000`) → `base` (C), `line.frames` (L), `line.stats`.

Артефакт захвата: `capture.js` (Playwright run-code; пишет raw-дампы через локальный приёмник), `canon.mjs`
(канонизация raw → layer NDJSON, правилась по формату golden #1 и сошлась с ним байт-в-байт).

## Факты захвата #2
| Пункт | Значение |
|---|---|
| B0 opts / sampleRate / pcmLen | `{chunkSec:0.25}` / `48000` / `19 030 150` |
| B0 caller dec | decSr `48000`, byteOffset `0`, byteLength `76 120 600` |
| B1 rows | `18 583`; first `0.021333333333333333`; last `396.43733333333336` |
| B2 out / stats | `18 583` frames; stats: framesIn 18583, voicedIn 11355, voicedOut 11315, gaps 40, jumpsBefore 1943, jumpsAfter 186, rejected 0, source med7nc |
| B3 baseLen / lineLen / baseSr / isOffline | `18583` / `18583` / `1000` / `true` |
| B2 out vs B3 line.frames | byte-identical (`lEq=true`) |
| stats B2 vs B3 | равны (без недетерминированных `elapsedMs`/`appliedAt`) |

## Сравнение capture #1 ↔ capture #2 (SHA-256)
| Артефакт | capture #1 (golden) | capture #2 | Вердикт |
|---|---|---|---|
| raw R (rows JSON) | `9fcb9f569bc845ce…` | `9fcb9f569bc845ce…` | **SAME** |
| raw C (base frames JSON) | `d76bc470337e9727…` | `d76bc470337e9727…` | **SAME** |
| raw L (line.frames JSON) | `b6a71ed02e64b333…` | `b6a71ed02e64b333…` | **SAME** |
| **layer-R.ndjson** | `74dbf93827502f8b…` | `74dbf93827502f8b…` | **SAME** |
| **layer-C.ndjson** | `7558eb6fe188f421…` | `7558eb6fe188f421…` | **SAME** |
| **layer-L.ndjson** | `dd5e37e933a38024…` | `dd5e37e933a38024…` | **SAME** |
| **layer-L-stats.det.json** | `9a5759654b916420…` | `9a5759654b916420…` | **SAME** |
| B2 out vs L (#2) | — | `b6a71ed02e64b333…` = L | SAME |

Полные SHA — в `SHA256SUMS.txt` и `capture2-result.json`.

## Вердикт (§4 D repeatability)
**PASS.** Два захвата producer в одном фиксированном runtime дали **байт-идентичные канонические слои R/C/L**
(SHA совпали), идентичные raw-массивы и идентичный `stats.det` (без недетерминированных полей). `golden #1`
не изменялся.

## Границы / честные оговорки
- `pcm.sha256` в capture #2 не пересчитывался (полный 76 MB PCM не дампился; B0 подтвердил `pcmLen`, `decSr`,
  `opts`, byte range; raw `rows` (R) и все слои совпали байт-в-байт → вход идентичен по выходам).
- Недетерминированные поля `stats.elapsedMs`/`appliedAt` различаются — по контракту исключены из `stats.det` и хешей.
- `offlineKey` содержит session-specific blob URL (`none|blob:…`) — не входит в слои/хеши.
- Mic permission выдавался; mic-кадры в слои не входят. `reactCommit`/`displayDelivery` — NOT-VERIFIED (без изменений).
- `src/`, конфиги, Git не менялись; DIRTY 455; отчёты — в `team-m/reports/phase3a-golden2-2026-12-15/` (gitignored).
- В браузерном контексте появилась guest-запись трека в `TextAppDB_DEV` (DEV IDB, не репо/golden #1) — на TREE-ID не влияет.

## Артефакты (`team-m/reports/phase3a-golden2-2026-12-15/`)
- `layer-R.ndjson`, `layer-C.ndjson`, `layer-L.ndjson`, `layer-L-stats.det.json`
- `raw/R.json`, `raw/C.json`, `raw/L.json`, `raw/B2-out.json`, `raw/B2-stats.json`, `raw/B0-meta.json`,
  `raw/B0-caller.json`, `raw/B1-meta.json`, `raw/B3-meta.json`
- `capture.js`, `canon.mjs`, `capture2-result.json`, `SHA256SUMS.txt`, этот отчёт.

— 007 / Пич_о, 2026-12-15
