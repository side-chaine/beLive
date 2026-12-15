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
