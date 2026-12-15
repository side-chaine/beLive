# CLEANUP WORKTREES EXECUTION — 2026-12-15 (007Git)

- **GO:** OWNER «на все даю GO! … навести полный порядок» через 007 (`team-m/reports/007git/OWNER-GO-CLEANUP-2026-12-15.md`).
- **Бэкап до действий:** `/home/nikit/belive-backups/2026-12-15/` (bundle.bundle «complete history» + патчи + untracked/ignored архивы + SHA256SUMS OK).
- **Инварианты:** ни один worktree с уникальным незакоммиченным контентом, `.env`/секретами или недостижимыми коммитами не удалён; active-деревья не тронуты.

## До/после

| Метрика | До | После |
|---|---:|---:|
| Записей worktree (`git worktree list`) | **127** | **48** |
| из них phantom/prunable | 8 | 0 |
| dirty worktree | 90 | 46 |

## Удалено: 71 worktree (через `git worktree remove --force`)

**Критерии допуска (все одновременно):**
1. HEAD-коммит достижим: ветка влита в `origin/main` ИЛИ detached-SHA содержится в существующем ref;
2. `git diff HEAD` пуст (нет tracked-правок);
3. нет untracked-файлов вне `node_modules/dist/.vite/coverage`;
4. нет ignored `.env*` (секреты не копирую и не удаляю);
5. ни один файл (кроме node_modules) не изменён позже 2026-12-14 00:00 MSK;
6. не внутри канона и не `beLive-mic-latency-prod` (там файл от 15:05).

**Перед удалением** ignored-содержимое (team-m/, REPO-STATE.md и прочее нестандартное) сохранено в `worktree-ignored/*.ignored.tgz` (71 архив, 43 МБ). `public/vendor/` и `node_modules/` — пересобираемые, не бэкапились.

```
/home/nikit/mp01-baseline
/home/nikit/projects/gate-camelot-r3
/home/nikit/projects/gate-zip-title
/home/nikit/projects/wt-707-roadmap
/home/nikit/projects/wt-708
/home/nikit/projects/wt-808
/home/nikit/wt-007-canon-inbox
/home/nikit/wt-700-phase2
/home/nikit/wt-702-ab
/home/nikit/wt-702-gate
/home/nikit/wt-705-n1c2
/home/nikit/wt-709-phase1
/home/nikit/wt-711-gate
/home/nikit/wt-711-wave1
/home/nikit/wt-805-N1a
/home/nikit/wt-805-N1b
/home/nikit/wt-805-eslint-directives
/home/nikit/wt-805-fg2
/home/nikit/wt-805-roadmap
/home/nikit/wt-806-a1
/home/nikit/wt-806-canon-c0e1f88
/home/nikit/wt-806-deploy
/home/nikit/wt-806-f0
/home/nikit/wt-806-inbox
/home/nikit/wt-806-inbox-403
/home/nikit/wt-806-lrclib-autoapply
/home/nikit/wt-806-mapfix
/home/nikit/wt-806-n10v12b
/home/nikit/wt-806-s7-green
/home/nikit/wt-806-t72
/home/nikit/wt-808-base
/home/nikit/wt-808-gate
/home/nikit/wt-a22-check
/home/nikit/wt-a23-check
/home/nikit/wt-a6-untrack
/home/nikit/wt-base-c27
/home/nikit/wt-base-n7
/home/nikit/wt-clean
/home/nikit/wt-cold-4
/home/nikit/wt-cold-5
/home/nikit/wt-cold-6
/home/nikit/wt-fg3
/home/nikit/wt-fg3-gate
/home/nikit/wt-fix-ci
/home/nikit/wt-guard-test
/home/nikit/wt-lrc-picker-rebase
/home/nikit/wt-main-chk
/home/nikit/wt-mvsep-a21
/home/nikit/wt-mvsep-base
/home/nikit/wt-mvsep-w0
/home/nikit/wt-n1-gate
/home/nikit/wt-n2-gate
/home/nikit/wt-n3-gate
/home/nikit/wt-n4b-gate
/home/nikit/wt-n6-base
/home/nikit/wt-n6-gate
/home/nikit/wt-n8-base
/home/nikit/wt-pr-gate
/home/nikit/wt-pr2
/home/nikit/wt-pr3
/home/nikit/wt-roadmap-v22
/home/nikit/wt-t38
/home/nikit/wt-t41
/home/nikit/wt-t50
/home/nikit/wt-t50-clean
/home/nikit/wt-t50v2
/home/nikit/wt-t53
/home/nikit/wt-t75
/home/nikit/wt-tests
/home/nikit/wt707-challenge
/home/nikit/wt707-pr
```
Все 71 восстановимы: `git worktree add <path> <branch|sha>` (ветки/SHA сохранены в `worktrees.txt` бэкапа; содержимое ignored — в архивах).

## Pruned: 8 phantom-записей (`git worktree prune`)

Каталоги отсутствовали, метаданные ссылались в никуда:
```
/tmp/r43-verify-2026-11-23 · /tmp/r43-fixv3-draft-verify-2026-11-24 · /tmp/r43-fix-v2-verify-2026-11-24
/tmp/r43-baseline-2026-11-23 · /tmp/r41-check · /tmp/r4-check · /tmp/p0-baseline-2026-11-22 · /tmp/gwen-alt-r42
```

## Оставлено: 48 worktree (KEEP)

| dirty | путь | HEAD | причина |
|---:|---|---|---|
| 458 | `/home/nikit/projects/beLive` | e0476d6 `[pitch-solutions]` | канон, рабочая среда нитей |
| 15 | `/home/nikit/mp01-work` | 49b5146 detached | уникальный patch 25 КБ (сохранён) |
| 12 | `/home/nikit/projects/beLive-806v22` | 9c7c37b `[806/first-path-v2.2]` | уникальный patch 92 КБ |
| 1 | `/home/nikit/projects/beLive-mic-latency-prod` | f1ff28e `[fix/mic-latency]` | merged, но файл от 15:05 — свежий |
| 6 | `/home/nikit/projects/beLive-yt` | 002eade `[feature/yt-prep]` | активная нить + `.env.development` (секрет — не трогаю) |
| 1 | `/home/nikit/projects/beLive/.codebuddy/worktrees/bg-9b78a4fa` | 1b63ead | worktree фонового тулинга внутри канона |
| 1 | `/home/nikit/projects/beLive/tmp/wt-906-lrc` | d15aaa2 `[906/lrc-name-split]` | внутри канона, ветка 2 ahead |
| 8 | `/home/nikit/projects/gate-pitch-salvage` | ea858cd `[archive/pitch-r3-salvage]` | 28 ahead, salvage-архив |
| 4 | `/home/nikit/projects/pitchline-baseline-2026-12-14` | 0a5570a | опубликованный baseline |
| 1 | `/home/nikit/projects/wt-702-ziptitle` | 233c8ed | ветка 1 ahead |
| 1 | `/home/nikit/projects/wt-709` | bb099f8 | ветка 2 ahead |
| 0 | `/home/nikit/projects/wt-808-loop-clear` | 848e934 | чисто, но не трогаю без нужды |
| 2 | `/home/nikit/projects/wt702-mobile` | 9c7c37b detached | patch 12 КБ |
| 2 | `/home/nikit/wt-711-wave1-gate` | a7f9c7c | ветка 2 ahead |
| 0 | `/home/nikit/wt-805-frozen-guard` | 881bbca | чисто |
| 1 | `/home/nikit/wt-806-a1b` | b95f135 | ветка 3 ahead |
| 2 | `/home/nikit/wt-806-a1c` | 23e0116 | ветка 3 ahead + untracked |
| 4 | `/home/nikit/wt-806-a25` | 8a2a10c | patch 9.5 КБ |
| 3 | `/home/nikit/wt-806-a26` | 457a7d3 | patch 20 КБ |
| 7 | `/home/nikit/wt-806-a2b` | 2c89fdc detached | patch 8.7 КБ + 4 untracked |
| 11 | `/home/nikit/wt-806-a2` | c27dd6e | patch 45 КБ |
| 5 | `/home/nikit/wt-806-c36debug` | a04006c | patch 7.4 КБ |
| 1 | `/home/nikit/wt-806-mixer` | e2679de | ветка 1 ahead |
| 9 | `/home/nikit/wt-806-n6` | 3f2fac4 detached | patch 27 КБ |
| 1 | `/home/nikit/wt-806-n7` | 9761fb8 detached | SHA недостижим из refs |
| 1 | `/home/nikit/wt-806-n8b` | b738df5 | ветка 3 ahead |
| 10 | `/home/nikit/wt-806-n8` | ae7d83f | patch 17 КБ |
| 1 | `/home/nikit/wt-806-n9` | a7d3040 | ветка 3 ahead |
| 4 | `/home/nikit/wt-806-ntc` | 48d714f | patch 9.5 КБ |
| 1 | `/home/nikit/wt-806-p4-guard` | c5a5315 | ветка 1 ahead |
| 1 | `/home/nikit/wt-806-picker` | f543bef | ветка 1 ahead |
| 1 | `/home/nikit/wt-806-s7-red` | b3996f0 | ветка 1 ahead |
| 1 | `/home/nikit/wt-806-syncword-lrclib` | 3c480dc | ветка 6 ahead |
| 5 | `/home/nikit/wt-806-t52` | c479336 | patch 12 КБ |
| 3 | `/home/nikit/wt-806-w0` | cfb5383 | patch 18 КБ |
| 8 | `/home/nikit/wt-gate-a1b` | ec48ea1 detached | patch 33 КБ |
| 3 | `/home/nikit/wt-gate-f0` | 1b63ead detached | patch 9.4 КБ |
| 1 | `/home/nikit/wt-gate` | ef7f90e detached | SHA недостижим из refs |
| 1 | `/home/nikit/wt-n4-gate` | 50d3a95 detached | SHA недостижим из refs |
| 3 | `/home/nikit/wt-n4` | 875d3aa detached | patch 17 КБ |
| 2 | `/home/nikit/wt-n5-check` | 50d3a95 detached | SHA недостижим из refs |
| 9 | `/home/nikit/wt-n8-check` | ae7d83f detached | patch 17 КБ |
| 1 | `/home/nikit/wt-pr2-push` | fc26543 | patch 17 КБ |
| 1 | `/home/nikit/wt-sandbox` | a6a741b | ветка 14 ahead |
| 2 | `/home/nikit/wt-t52-g2` | 722ba50 detached | untracked |
| 4 | `/home/nikit/wt-t55` | 886dabb detached | patch 3.8 КБ |
| 21 | `/home/nikit/wt700-ai-coach` | 9c7c37b | patch 61 КБ |
| 1 | `/home/nikit/wt702-mobile` | a444eda | ветка 2 ahead |

**Патчи всех этих деревьев уже лежат в бэкапе** (`worktree-patches/*.patch`, `worktree-untracked/*.tgz`), так что работы не потеряются, даже если дерево когда-то удалят.

## Откат

```bash
git worktree add /home/nikit/wt-<name> <branch|sha>   # ветка/SHA из worktrees.txt
tar -C <path> -xzf /home/nikit/belive-backups/2026-12-15/worktree-ignored/<slug>.ignored.tgz
```
