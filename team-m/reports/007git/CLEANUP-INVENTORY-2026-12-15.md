# CLEANUP INVENTORY — 2026-12-15 (007Git, Phase 1)

- **Метод:** read-only. Использованы `git status --porcelain`, `git worktree list --porcelain`, сравнение blob'ов, `git rev-list --left-right --count`, GitHub API.
- **Опора:** `REPO-STATE-AUDIT-2026-12-15.md` (живой срез 15:25 MSK), бэкап Phase 0: `/home/nikit/belive-backups/2026-12-15/` (954 МБ, SHA256SUMS OK, bundle «complete history»).
- **Поправка к аудиту:** при первом подсчёте dirty-worktree я допустил off-by-one (`printf '%s'` без перевода строки) и недоучёл worktree ровно с одной dirty-записью. Точное число после исправления: **90 существующих dirty + 8 отсутствующих (prunable)** из 127 записей. Патчи и untracked-архивы сняты уже по исправленному проходу.

---

## 1. Канон-дерево `/home/nikit/projects/beLive` (458 dirty: 203 ?? / 178 D / 77 M)

### 1.1 Удалённые tracked-доки (178 D) — NEEDS-OWNER
- `docs/modernization` 61, `docs/operations` 63 (+19 в путях с пробелами), `docs/screenshots` 12, `docs/auto-lyrics` 5, `docs/audit` 5, `docs/governance` 4, `docs/roadmap` 3, плюс ~38 корневых `docs/*.md` и мелочь (`docs/domain`, `docs/team-m-sync-proposal.md/`, `docs/phone-connect.html`…).
- Проверка «перенос или потеря»: из 178 лишь у 8 файлов есть одноимённый файл в `team-m/` (напр. `docs/modernization/REGISTRY.md` → `team-m/REGISTRY.md`, `docs/modernization/00-ROADMAP.md` → `team-m/ARCHIVE-2026-12-11/00-ROADMAP.md`). **170 удалений не имеют очевидного нового места** — это или осознанная чистка, или потенциальная потеря.
- **Вывод:** не восстанавливать и не коммитить без слова OWNER. Бэкап tracked-diff канона содержит эти удаления (`canon-dirty.patch`), восстановимы.

### 1.2 Изменённые tracked (77 M) — ACTIVE-нити + защищённые
- `src/**` 40+ файлов: `components` 12 (Header, RehearsalLyrics/Rail, StylesDeck, UploadPanel, pitchviz/*, LoadingSplash), `sandbox702` 8, `stores` 4, `services` 4 (idb, track.loader, upload.service), `features/ai-coach` 3, `audio` 3 (monitor: DeviceManager, MonitorRouter, MonitorAwaken.test), `sync` 2, `hooks` 2, `foundation` 1, `triggers` 1, `types` 1, `billy` 1, `boot` 1, `hints` 1 + корневые `App.tsx`, `main.tsx`.
- `.opencode/agent/*.md` 26 — правки промптов агентов.
- `package.json` 1 — **удалён `prebuild` из scripts** (protected-блок).
- `index.html` 1, `docs/architecture` 2.
- **Шитьё:** pitchviz/F1, sandbox702, ai-coach, services/stores, monitor(#105-дубль), агент-промпты. Ничего не сбрасывается.

### 1.3 Untracked (203 записи / 2026 файлов, ~950 МБ без gitignored)
- Тесты и код pitchviz/F1: `src/components/pitchviz/**` (18 записей, включая `session-viewport.ts` + ~16 новых тестов), `src/sandbox702/__tests__/…`, `src/services/lrclib-word-alignment.service.ts` + тесты, `camelot-map.test.ts`.
- Ассеты и пробы: `public/start-*.mp4/jpg` (10 файлов), `public/Json/`, `public/pitch-viz/`, `public/batch-probe.sh`, `src/a8-probe.tsx`, `src/oct-probe.ts`, `sandbox-702*.html`, `shots/`, `stems/`, `Metallica/`, `tools/*`.
- Временные данные: `.tmp-m4/*.parquet` (411M+60M), `.tmp-cr-stereo.raw` 36M, `.tmp-cr.raw` 18M, `.tmp-bth.raw` 17M, `.tmp-mockup/` 727 файлов, `.tmp-v/` 543, `.tmp-osc/` 20.
- Скрипты: `scripts/pregate.sh`, `scripts/install-hooks.sh`, `scripts/chance-baseline.{mjs,d.mts}`, `scripts/r1-live-clock-dump.ts`.
- Служебное: `inbox/`, `CENTER-PACK-USERROOM/`, `PACK-CENTER12-*`, `.codebuddy/` (вложенный worktree), `.opencode/agent` untracked?…
- **Вывод:** всё сохранено в `worktree-untracked/home__nikit__projects__beLive.untracked.tgz` (807 МБ, целостность проверена `tar -tzf`).

### 1.4 DUPLICATE (идентифицировано точно)
- `src/audio/engine-v3/monitor/DeviceManager.ts` и `__tests__/MonitorAwaken.test.ts` побайтово == `9615050`; `MonitorRouter.ts` == `f1ff28e`. Уникального контента нет → Phase 2 (патч уже в бэкапе: `worktree-patches/home__nikit__projects__beLive.patch`).

---

## 2. Worktrees (127 записей: 90 dirty + 8 missing + 29 чистых)

### 2.1 Классификация (предложение; итоговое решение по удалению — OWNER)

**A. KEEP-ACTIVE (не трогать):**
- `/home/nikit/projects/beLive` (канон, `pitch-solutions`, 458) — рабочая среда нитей.
- `/home/nikit/projects/pitchline-baseline-2026-12-14` (`pitchline-baseline`, 4 dirty, 49 ahead) — опубликованный baseline-снимок.
- `/home/nikit/projects/beLive-yt` (`feature/yt-prep`, 6 dirty, 46 ahead/644 behind) — активная нить.
- `/home/nikit/projects/gate-pitch-salvage` (`archive/pitch-r3-salvage`, 8 dirty, 28 ahead) — salvage-архив с уникальными правками.
- `/home/nikit/wt700-ai-coach` (`700/ai-coach`, 21 dirty, patch 61 КБ; ветка merged) — незакоммиченная работа AI-coach.
- `/home/nikit/projects/beLive-806v22` (12 dirty, patch 92 КБ; merged) — незакоммиченная работа 806/FirstPath.
- `/home/nikit/wt-806-a2` (11 dirty, 45 КБ), `/home/nikit/wt-806-n8` (10 dirty, 17 КБ), `/home/nikit/wt-gate-a1b` (8 dirty, 33 КБ), `/home/nikit/wt-806-a2b` (7 dirty, 8.7 КБ), `/home/nikit/wt-806-t52` (5 dirty, 12 КБ), `/home/nikit/wt-806-c36debug` (5 dirty, 7.4 КБ), `/home/nikit/wt-806-a26` (3 dirty, 20 КБ), `/home/nikit/wt-806-a25` (4 dirty, 9.5 КБ), `/home/nikit/wt-806-ntc` (4 dirty, 9.5 КБ), `/home/nikit/wt-806-w0` (3 dirty, 18 КБ), `/home/nikit/wt-gate-f0` (3 dirty, 9.4 КБ), `/home/nikit/wt-n4` (3 dirty, 17 КБ), `/home/nikit/wt-n5-check` (2 dirty, 11 КБ), `/home/nikit/wt-n8-check` (9 dirty, 17 КБ), `/home/nikit/wt-806-n6` (9 dirty, 27 КБ), `/home/nikit/wt-t55` (4 dirty, 3.8 КБ), `/home/nikit/wt-t52-g2` (2 dirty), `/home/nikit/wt-pr2-push` (1 dirty, 17 КБ), `/home/nikit/mp01-work` (15 dirty, 25 КБ), `/home/nikit/projects/wt702-mobile` (2 dirty, 12 КБ)…
- **Причина:** есть tracked-патч и/или untracked-контент; патчи сохранены, но живое дерево может быть нужным. Все они в отчёте с SHA.

**B. SAFE-REMOVE-кандидаты (dirty только `?? node_modules` или пустые, ветка merged/достижима, patch=0, untracked=0):**
- Примеры: `wt707-challenge` (707/challenge merged), `wt-tests`, `wt-t75`, `wt-pr3`, `wt-pr2`, `wt-fix-ci`, `wt-a6-untrack`, `wt-806-mapfix`, `wt-806-lrclib-autoapply`, `wt-806-inbox`, `wt-806-inbox-403`, `wt-806-f0`, `wt-806-canon-c0e1f88`, `wt-805-*`, `gate-camelot-r3`, `beLive-mic-latency-prod`, `bg-9b78a4fa`, `wt-806-t72`, `wt-806-n10v12b`, … (~55–60 записей; точный список — в `CLEANUP-WORKTREES-EXECUTION.md` после проверки ignored-файлов на секреты).
- **Перед удалением:** проверка ignored-файлов (кроме node_modules/dist/.vite/coverage) на `.env*`/ключи/базы; при находке — KEEP и вопрос OWNER (STOP-риск «секреты»).

**C. MISSING (prunable, 8):** `/tmp/r43-verify-2026-11-23`, `/tmp/r43-fixv3-draft-verify-2026-11-24`, `/tmp/r43-fix-v2-verify-2026-11-24`, `/tmp/r43-baseline-2026-11-23`, `/tmp/r41-check`, `/tmp/r4-check`, `/tmp/p0-baseline-2026-11-22`, `/tmp/gwen-alt-r42` → `git worktree prune` (Phase 6).

**D. Detached (50):** разбор по достижимости SHA из refs; недостижимые — KEEP (уникальные коммиты), достижимые + только node_modules → SAFE-REMOVE.

### 2.2 Ветки, которые нельзя терять (уникальные коммиты вне origin/main)
- `pitch-solutions-2026-12-10` (51/62), `pitchline-baseline-2026-12-14` (49/62), `feature/yt-prep` (46/644), `V3-finish_2` (369/1314), `V3-finish` (343/1314), `archive/pitch-r3-salvage` (28/62), `pitch-a8-sandbox` (29/62), `sandbox` (23/62), `sandbox-fixes` (14/62), `gwen-alt-r42`/`p0-baseline`/`r4-check`/`r41-check` (25/62), `806/syncword-lrclib-word` (6/9), `806/n9-lyrics-early`, `806/n8-auto-lyrics-v2`, `806/a1c-lyrics-genius`, `806/a1b-auth-retry` (3/62), `906/lrc-name-split` (2/33), `702/mobile-perf` (2/175), `gate/711-wave1` (2/151), `709/user-room` (2/151), `705/n1c2`… и др. → Phase 5 архивирует их тегом `archive/<branch>-2026-12-15` **до** любых удалений.

---

## 3. Категории (сводно)

| Категория | Канон | Worktrees | Ветки |
|---|---|---|---|
| **ACTIVE** | 40+ src M, 203 untracked | A-список (~25) | `pitch-solutions`, `pitchline-baseline`, `feature/yt-prep`, активные PR-ветки |
| **PR-READY** | нет | нет | нет готовых feature-PR; 14 dependabot — решение OWNER |
| **MERGED** | monitor-дубль (#105) | ~60 SAFE-REMOVE | 71 local / 79 remote merged |
| **STALE-ARCHIVE** | 178 docs D (если чистка) | 8 missing | `V3-finish*`, `backup*`, `s-vibe-code`, `starbase*`, `805/*`, `fix/*` старые |
| **DUPLICATE** | 3 monitor-файла | — | `806/fix-lrc-picker` vs `-rebased` (один SHA `f543bef`) |
| **BROKEN/NOISE** | `.tmp-*` данные, prunable-метаданные | 8 missing | локальный `main` отстаёт |
| **NEEDS-OWNER** | 170 docs D без нового места; package.json prebuild; 3 monitor; 26 agent md | A-список: какие деревья ещё нужны | 14 dependabot; судьба `pitch-solutions`/`pitchline-baseline`; правка текста хука |

---

## 4. Что можно чистить безопасно / что требует решения OWNER

**Безопасно (по плану, с бэкапом):**
1. `git worktree prune` 8 отсутствующих (их каталогов нет; метаданные фантомные).
2. Удаление worktree из B-списка после проверки ignored-файлов (ветки merged, уникального контента нет, node_modules пересобираемы).
3. Теги `archive/<branch>-2026-12-15` для всех веток с уникальными коммитами (перед любым удалением).
4. Удаление merged-веток (71 local / 79 remote) после архивации — **только по утверждённому списку**.

**Требует решения OWNER:**
1. 170 удалённых docs в каноне (намеренно/потеря; восстанавливать из HEAD или оставить).
2. `package.json` prebuild-удаление в каноне (защищённый блок) — вернуть как в origin/main?
3. A-список worktree с уникальными незакоммиченными правками (сохранены патчами): какие деревья ещё нужны живьём.
4. 14 dependabot PR: закрыть/обновить.
5. Статус `pitch-solutions`/`pitchline-baseline`: active или archive.
6. Удаление remote-веток (это push-удаление; нужно явное «да» и бэкап-теги в origin).
