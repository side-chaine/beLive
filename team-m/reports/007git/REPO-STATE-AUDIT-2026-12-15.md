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
