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

---

## Приложение A · `ceo-view` — зеркало для CEO (2026-12-16)

- **Назначение:** одна каноническая ветка `ceo-view` для доступа CEO к актуальному коду. Seed: `pitchline-baseline-2026-12-14` (`0a5570a`), первый снапшот `f36e13df…` (2026-12-16 01:14 MSK).
- **Роли:** CEO-MIRROR — read-only: находит обновление и даёт сигнал списком. 007Git — собирает снапшот, коммитит и пушит по этому playbook. OWNER дал standing GO на обновления, пока работаем с CEO; первый push был по слову.
- **Никогда:** merge `ceo-view` → `main`, push в `main`, force-push.
- **Сборка снапшота (канон не трогаем):**
  ```bash
  cd /home/nikit/projects/beLive
  export GIT_INDEX_FILE=/tmp/ceo-view-index   # реальный индекс не трогается
  rm -f "$GIT_INDEX_FILE"; git read-tree ceo-view
  git add -u                                  # tracked M/D из рабочего дерева канона
  tr '\n' '\0' < /tmp/ut-sel.txt > /tmp/ut-sel.nul
  git add --pathspec-from-file=/tmp/ut-sel.nul --pathspec-file-nul -f   # untracked код/доки/скрипты/тулзы/team-m
  # обновить docs/ceo-view/CEO-VIEW.md + MANIFEST.md (TREE-ID, stateSha, пакет, дельта, дата)
  tree=$(git write-tree); commit=$(git commit-tree "$tree" -p ceo-view -m "ceo-view snapshot YYYY-MM-DD HH:MM MSK")
  git update-ref refs/heads/ceo-view "$commit"
  ```
- **Состав:** tracked-изменения + untracked из `src docs scripts tools public/Json team-m`. **Исключено:** `node_modules/`, `.tmp-*`, медиа/stems (mp3/mp4/wav/flac/pcm/raw/png…), zip/бэкапы, `.playwright-mcp/`, файлы >2 МБ, `*.jsonl/ndjson/log`.
- **Pregate:** чистый worktree от `ceo-view`; node-скрипты запускать напрямую (npm run в этом окружении уходит в Windows CMD). Красный pregate на WIP-зеркале — фиксируется в отчёте, но не блокирует push в `ceo-view` (это не PR в `main`); push в `main` по-прежнему требует зелёного PR Gate.
- **Push:** маркер `/tmp/belive-push-ok/<sha>` (`task=ceo-view-…`), `git push -u origin ceo-view`, затем строка `PUSH ALLOW` из worktree-журнала переносится в канон `team-m/decisions.log`.

## Приложение B · Бэкапы — write-once (2026-12-16)

- Каждый прогон бэкапа пишет в **новую** папку `/home/nikit/belive-backups/<YYYY-MM-DD-HHMM>/`; существующие бэкапы не перезаписываются.
- Если файл бэкапа изменился после SHA256SUMS — не «чинить молча»: сохранить старый SHA-файл как `SHA256SUMS.<дата-время>`, перегенерировать с audit-строкой, записать в отчёт.

### Приложение A · обновление 2026-12-16 13:12 MSK

- **Канал CEO = ветка `ceo-view`.** `docs/ceo-view/` на этой ветке — **CEO-фронт** (каталог из `team-m/ceo/CEO-BRANCH/`: 00-README, 01-STATE, 02-DECISIONS, 03-OPEN-QUESTIONS, 04-PENDING-APPROVAL, 05-QG-F1-v0.2/, 06-VOICE-FIX/, 07-D1-CAPTURE/, 08-CHANGES, 09-OWNER-DECISIONS, 10-README-LEGACY, SHA256SUMS.txt).
- **Zip-пакет CEO-MIRROR-TO-CEO-PACKAGE-*zip — фолбэк** (напр. если CEO не может читать ветку). Канон целей: `team-m/ceo/` в репо; витрина ветки: `docs/ceo-view/`.
- Старый CEO-фронт (CEO-VIEW.md/MANIFEST.md/screenshots 2026-12-14) хранится в `docs/ceo-view/archive-2026-12-14/`.
- Снапшот: temp index как в Приложении A; commit message `ceo-view snapshot YYYY-MM-DD HH:MM MSK — <что>`; push только `ceo-view`, `main` не трогать (`git ls-remote origin refs/heads/ceo-view refs/heads/main`).
- Исключение из лимита 2 МБ: тестовые фикстуры, без которых краснеет tsc (напр. `public/Json/*pitchviz-v1.json` 2.2–2.3 МБ) — включаются.
- Pregate на 2026-12-16: `tsc --noEmit` 0 ошибок, `verify:typecheck` ✓, `vite build` ✓; baseline-тесты фиксируются, push в `ceo-view` не блокируют.
- Репо стало private (2026-12-16): GitHub API без auth → 404; SSH (`git ls-remote`, push) работает как раньше.
