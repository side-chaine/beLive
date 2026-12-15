# CLEANUP EXECUTION LOG — 2026-12-15 (007Git)

- **GO:** OWNER «на все даю GO! пусть идет по твоему порядку! … даю GO на все! там нужно навести полный порядок!» (через 007, ~15:45 MSK) → `OWNER-GO-CLEANUP-2026-12-15.md`.
- **Бэкап:** `/home/nikit/belive-backups/2026-12-15/` · 954 МБ · `SHA256SUMS` проверен (`sha256sum -c` → OK) · bundle 122 МБ, `git bundle verify` → «The bundle records a complete history», 364 refs.
- **Формат:** фаза · что сделано · доказательство · откат.

---

## Phase 0 · Backup-инвентарь ✅
- `bundle.bundle` (--all), `refs.txt` (237 строк), `worktrees.txt` (127 записей), `canon-status.{txt,z}` (458), `canon-dirty.patch` (1.9 МБ) + `canon-dirty.stat.txt`, `canon-untracked.txt`, `worktree-dirty.txt` (90 существующих + 8 missing, полные списки), `worktree-patches/` (90 патчей, 28 МБ), `worktree-untracked/` (11 tgz, проверены `tar -tzf`, 807 МБ — весь не-gitignored untracked контент worktrees, включая канон), `worktree-ignored/` (71 tgz, 43 МБ), `prs-open.json`, `actions-runs.json`, `SHA256SUMS`.
- **Откат:** удалить папку бэкапа; ничего в репо не менялось.
- **Замечания:** на первом проходе подсчёта dirty-worktree был off-by-one (`printf '%s'` без `\n`) — исправлено, все архивы сняты по исправленному проходу; ни один worktree не пострадал от этой ошибки (только счётчик).

## Phase 1 · Инвентаризация ✅
- `CLEANUP-INVENTORY-2026-12-15.md`: канон 458 разложен (178 D / 77 M / 203 ??), 127 worktree классифицированы (A keep-active / B safe-remove / C missing / D detached), ветки с уникальными коммитами перечислены.
- **Не установлено:** у 170 из 178 удалённых docs нет одноимённого файла в `team-m/` → нужен ответ OWNER (намеренная чистка или потеря) — **не трогал**.

## Phase 2 · Monitor-дубль #105 в каноне ✅
- Патч канон-версий: `phase2-monitor-3files.patch` (14 213 байт) в бэкапе; `FROZEN-REQUEST-PHASE2-2026-12-15.md` (ссылка на GO OWNER, точные пути).
- `git restore --worktree --source=origin/main -- <3 файла>` (worktree-only, индекс не тронут: `git diff --cached` пуст).
- **До → после (blob SHA):**
  - `DeviceManager.ts`: `4b9104b6` (== 9615050) → `78f2312d` (== origin/main)
  - `MonitorRouter.ts`: `1479cf02` (уже == main) → `1479cf02`
  - `__tests__/MonitorAwaken.test.ts`: `4631ce32` (== 9615050) → `187c7148` (== origin/main)
- Остальные dirty-записи не изменились: сравнение `status -z` до/после — `diff lines: 0` (458 = 458). `PitchCanvas.tsx` и прочие файлы не тронуты.
- **Откат:** `git apply` сохранённого патча или `git restore --worktree --source=HEAD -- <3 файла>`.

## Phase 3 · Синхронизация refs ✅
- `git fetch origin --prune`; `git branch -f main origin/main`.
- `main`: `1414749` → `2206273caf3a` (= origin/main, проверено `[ "$(git rev-parse main)" = "$(git rev-parse origin/main)" ]`).
- Канон-дерево не тронуто (md5 списка status до/после совпал). Ни один worktree не был на `main`.
- **Откат:** `git branch -f main 1414749`.

## Phase 4 · Dirty worktrees ✅ (сохранение + классификация)
- Все 90 существующих dirty-worktree: tracked-диффы → `worktree-patches/<slug>.patch` (65 пустых = только untracked), untracked (без node_modules/dist/.vite/coverage) → `worktree-untracked/<slug>.tgz` (11 архивов), ignored-контент → `worktree-ignored/<slug>.tgz` (71).
- Классификация keep/remove: см. `CLEANUP-WORKTREES-EXECUTION.md`.
- Ничего не пушилось и не коммитилось (отдельного GO на push нет).

## Phase 5 · Ветки ✅
- **Локальные:** 111 → **36**. Удалено 58 merged-веток (не занятых worktree; `-d`, где возможно). Ещё 17 старых веток с уникальными коммитами: тег `archive/<name>-2026-12-15` → удаление ветки (список: `phase5-archive-tags.txt` в бэкапе). Оставлено: активные + занятые worktree + `pitch-a8-sandbox` (свежая, Dec 5, 29 ahead).
- **Remote:** 110 head-ов → **32** (`git push origin --delete`, 77 merged-веток). Исключены: `main`, `backup/*`, 14 dependabot (открытые PR). Список удалённых: `phase5-deleted-remote-branches.txt`.
- **Теги:** 9 → 26 (17 архивных).
- Оставлены (уникальные коммиты, НЕ удалялись): `pitch-solutions-2026-12-10` (51/62), `pitchline-baseline-2026-12-14` (49/62), `feature/yt-prep` (46/644), `archive/pitch-r3-salvage`, `pitch-a8-sandbox`, `V3-finish*` (в тегах), `backup-working`, `starbase-phase-1`, `s-vibe-code`, `fix/stem-oth-only`, `708/trackmap-loop-drag`, `805/frozen-guard-v3`, `fix/remove-guard-test-comments`, 14 dependabot, `review/pitchline-billy-gpt11-gwen5` и др.
- **Инцидент:** батч с именем `origin` упал (`unable to delete 'origin': remote ref does not exist`) — это артефакт списка (`origin/HEAD`-подобная строка); прочие 77 удалены успешно, повторный батч добил остаток. `git ls-remote --heads origin` = 32.
- **Откат:** `git branch <name> <sha>` (тег/бэкап), `git push origin <sha>:refs/heads/<name>`; полный bundle.

## Phase 6 · Worktree-гигиена ✅
- `git worktree prune` (8 phantom `/tmp`) + 71 удаление: **127 → 48** (детали и список keep в `CLEANUP-WORKTREES-EXECUTION.md`).
- Оставлено 48: канон, активные нити, ветки с уникальными коммитами, dirty-деревья с патчами, `.env`-деревья (2: канон и `beLive-yt`), worktree внутри канона.
- **Откат:** `git worktree add <path> <branch|sha>` + распаковка `worktree-ignored/*.tgz`.

## Phase 7 · PR-гигиена / правила ✅ (частично, остальное — OWNER UI)
- `.git/hooks/pre-push`: текст «007_c» → «007Git» (3 строки); бэкап: `pre-push.hook.bak`; поведение не менялось (только echo/комментарии).
- Правило журнала: pre-push пишет `team-m/decisions.log` в корень **своего** worktree → в playbook добавлено: переносить строку `PUSH ALLOW` в канон-журнал после каждого пуша.
- 14 dependabot PR (2026-05-20) — **рекомендация OWNER: закрыть как stale** (клики в GitHub UI; токена нет). Ветки dependabot не удалялись.
- `pitch-solutions` / `pitchline-baseline`: оставлены активными до слова OWNER.
- **Откат:** `cp pre-push.hook.bak .git/hooks/pre-push`.

---

## Сводка чисел

| Метрика | До | После |
|---|---:|---:|
| Worktree-записей | 127 | 48 |
| Локальных веток | 111 | 36 |
| Remote-веток (origin heads) | 110 | 32 |
| Тегов | 9 | 26 |
| Локальный `main` | 1414749 | 2206273c |
| Канон dirty | 458 | 458 (3 monitor-файла теперь == origin/main) |
| Phantom worktree | 8 | 0 |
