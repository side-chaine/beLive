# OPEN-QUESTIONS · что ждёт CEO/OWNER

> as_of 2026-12-16 ~00:20 MSK · CEO-MIRROR. Пронумеровано; каждая с источником и тем, что разблокирует.
> Решений не принимаю — только держу очередь.

## Q1 · [CLOSED 16.12] ACCEPT Phase 3a (P0–P3) + ACCEPT rev 3.4 (S1) — CEO
- CEO 16.12 (через OWNER): **Phase 3a P0–P3 — ACCEPT** (только для исходного сертифицированного снимка модулей/offline-пути);
  **rev 3.4 §4 S1 — ACCEPT**; golden #1 не менять; rev 3.4 не редактировать задним числом.
- Источник: 007-бриф `007-TO-CEO-NEXT-STEPS-BRIEF-2026-12-16.md` (`c46f1343…`) §1; текст CEO via OWNER (чат).
- ⚠️ 007: отдельный файл-вердикт CEO в `team-m/reports/` пока не создан — формализовать.

## Q2 · [CLOSED 16.12] OWNER CONFIRMED adapter post-3a (`PitchEngineV2Adapter.ts`)
- `7957719a…` → `c997d79d03d229d3481bc80471a151ff0890493776f358088aa88018ac9023e7`; `OWNER-CONFIRMED-VOICE-ADAPTER-POST-3A`;
  golden #1/rev 3.4 не тронуты; новый SHA не получает сертификат Phase 3a задним числом.
- Источник: 007-бриф §1.

## Q3 · OWNER: утвердить errata к rev 3.4 (историческая строка «GO не выдан; запусков нет»)
- Рекомендация CEO: отдельный файл (напр. `PHASE-3A-CONTRACT-v2-rev3.4-ERRATA-2026-12-16.md`), с SHA исходного контракта,
  цитатой исторической строки и пометкой «состояние на момент создания документа», последующими фактами (Phase 3a → ACCEPT).
  Нормативный текст rev 3.4, golden и сертификат не менять. CEO готовит → OWNER утверждает.

## Q4 · [ЗАВЕРШЕНА 16.12 00:33] Цепочка 6 TASK 001→002→001→009 — ждёт CEO-оценку
- TASK-01 WHOLE-VOICE-RENDER-TRACE · TASK-02 VOICE-RENDER-REFERENCE-DESIGN · TASK-03 QG-F1-V0.2-REVIEW ·
  TASK-04 YIN-N01-N02-N03-CAUSAL-REVIEW · TASK-05 PHASE3A-REMAINDER-CLOSURE · TASK-06 SYSTEM-WIDE-ROADMAP-AND-RISK-REVIEW.
- Вся цепочка — DeepSeek V4.1 Flash 1214 (ролевая, не кросс-модельная независимость).
- Статус: STAGE1 00:16 (`15e853d1…`), STAGE2 00:26 (`27ee860f…`), STAGE3 00:30 (`99eaa4f2…`), STAGE4-009 00:33 (`2fa3973d…`).
  Итог 009 (reported, не вердикт): TASK-01 PASS · 02 PASS(усл.) · 03 PARTIAL · 04 PARTIAL · 05 PASS(усл.) · 06 PASS(усл.).
  Файлы в repo `team-m/reports/chain/2026-12-16/`; в zip-пакет (снимок 00:15) они НЕ входили.
- Замечание CEO (16.12): устаревшая строка в `02-CEO-VIEW.md` «6 TASK ждут OWNER GO» — исправлено (см. `CEO-DELTA-2026-12-16-0030.md`).

## Q5 · OWNER: 6 решений 007Git (`007git/CLEANUP-FINAL-REPORT-2026-12-15.md` `061876b9…`)
1. 178 удалений tracked-доков в каноне — чистка или потеря?
2. `package.json` канона без `prebuild` — вернуть как в origin/main?
3. 46 dirty-worktree с уникальным незакоммиченным (патчи в бэкапе) — какие нужны живьём?
4. 14 dependabot PR (2026-05-20) — закрыть как stale?
5. Статус `pitch-solutions` / `pitchline-baseline` — active/archive?
6. Дальнейшие пуши уникальных веток — только через 007Git по отдельному GO.
- CEO 16.12: вторую реформу не устраивать; без массовых операций; сначала сверить 46 dirty worktree с backup-патчами, владелец/назначение; разобрать N-9.

## Q6 · OWNER: видео COMPACT + FULL для Оптимуса
- Протокол O-03 (`9bc1f109…`); CEO 16.12: P2 — read-only perf baseline по 5 сценариям (compact, fullscreen whole, rehearsal rail, seek→pause→resume, длинный трек с Voice), метрики FPS/frame time p50/p95, Canvas paint, React commit, кадры на paint, аллокации/GC, heap, CPU, worklet underrun. Оптимизацию не начинать.

## Q7 · OWNER: GO на патч Voice whole/fullscreen (P0)
- Патч не писать до TASK-01/02 (CEO). Диагноз-кандидат CEO: downsampling при `fpp>1` теряет gap/сегменты; альтернативы: `inWin/fromNow`; разные правила `paint`/`paintVoiceLayer`. Принципы CEO: единая шкала времени, не выдумывать данные, не растягивать Voice на весь трек, gap/silence не соединять.
- **16.12 ~00:50 OWNER:** GO на read-only замер 006 (DEV-зонды) → **выполнен**: `team-m/reports/chain/2026-12-16/PROBE-006-VOICE-2026-12-16.md` (`1533e7ff…`) + json `9f4e03d9…`; GO на (0)–(1-prep): baseline/замер, sha256-инвентарь 11 модулей, контракт/спека Voice-фикса (док); правки кода — после единого CEO-вердикта, только не-golden; golden-модули → отдельный OWNER GO.

## Q8 · OWNER/CEO: Quality Gate F1 v0.2
- v0.1 — DRAFT ACCEPTED AS DESIGN INPUT; R — основная метрика, C контроль, L вторично; pYIN ≠ единственная истина; frame/event раздельно; 6 OWNER-ошибок — regression controls; закрытый held-out (train/dev/held-out). N-01/N-02/N-03 — OPEN/NOT-VERIFIED, отдельные тесты. Правки детектора запрещены. TASK-03 → v0.2 adversarial review → OWNER GO.

## Q9 · Звук: один эпизод 15:27
- Не воспроизведён. CEO 16.12: нужна корреляция (`monitorGain`, `isPlaying`/transport, устройство, `AudioContext.state`, mute/solo, моменты изменения устройства и потери звука); не крутить gain до воспроизводимого дефекта.

## Q10 · Хвосты (без изменений)
- P4 OPEN/NOT-TESTED; Phase 3b не начата (реализация — только по OWNER GO; сначала контракт); reactCommit/displayDelivery NOT-VERIFIED;
  baseline D3–D5 OPEN; OWNER annotation Source 04; Phase 1.4 sync-probe; mic Phase 2 — research only; sync ветки с origin/main
  (на 16.12 00:06: behind 62 / ahead 51 — решение отдельно); HANDOFF-CURRENT устарел (08:53 15.12);
  N-1/N-2 (устаревшие SHA-ссылки) — 007; N-9 (бэкап SHA256SUMS 3 FAILED) — 007Git разберёт.

## Q11 · OWNER/CEO: SHA-база golden и 2-й дрейф PitchVizBridge (из 009)
- 009 (TASK-05) указывает: `META.md:6` (served SHA) vs `META.md:9,18` (модули/дерево SHA) — один файл имеет два SHA; не решено, какой набор считать сертифицированным (OWNER).
- 2-й дрейф после golden: `PitchVizBridge.tsx` `5d242130…` (golden META:16) → `c892a372…` (текущий, Voice-фикс); ранее OWNER CONFIRMED только adapter (`7957719a…`→`c997d79d…`). Нужно «принято» OWNER по этому дрейфу (запись как post-3a).
- 009 рекомендует read-only `sha256sum` 11 модулей + решение OWNER о SHA-базе до любых правок.
- 007 (CHAIN-FINAL-SUMMARY `d73c1c8d…`): served SHA = Vite-трансформированный артефакт (не source); эталон = **source-tree SHA**.
- **[ЗАКРЫТО 16.12 ~00:50–01:00]** `PitchVizBridge.tsx` (`5d242130…`→`c892a372…`) — OWNER CONFIRMED («принято!»); эталон SHA = source tree (решение 007 по делегированию OWNER) — `007-OWNER-DECISIONS` (`f8e857d7…`) §1,4,5; `POST-3A-DRIFT-REGISTRY` (`3458f754…`).

## Q12 · OWNER/007: ветки для CEO (одна каноническая) — инвентарь 007Git готов
- OWNER 16.12 ~01:00: убрать лишние CEO-ветки, оставить одну каноническую; Mirror зеркалит обновления.
- 007Git 01:03: `team-m/reports/007git/BRANCHES-FOR-CEO-INVENTORY-2026-12-16.md` (`735834d7…`): рекомендована **`ceo-view`** (от `pitchline-baseline-2026-12-14` `0a5570a`), механизм: CEO-MIRROR сигнал → 007Git снапшот (temp index) → pregate → push только `ceo-view` → журнал; `main` не трогать.
- Ветки-кандидаты для CEO сейчас: `pitchline-baseline-2026-12-14` (CEO View pack, 0a5570a), `origin/pitch-solutions-2026-12-10` (d4b3ade, 12.12 — прошлая публикация для CEO), `origin/review/pitchline-billy-gpt11-gwen5` (02bef8d, 06.12 — review/handoff GPT11).
- Ждёт OWNER: имя ветки; standing GO на зеркалирование; список на удаление; что включать в снапшот; перегенерировать SHA256SUMS бэкапа (N-9).
