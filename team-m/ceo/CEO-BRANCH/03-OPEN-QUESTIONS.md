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

## Q13 · [ЗАКРЫТО 16.12 13:56] Phase 3a P0–P3 — ФИНАЛЬНЫЙ ACCEPT CEO; P0 CLOSED
- CEO REPLY 03 (`c274e797…`): Phase 3a P0–P3 **ACCEPT**; P0 CLOSED по совокупности golden #1 + D1-capture `g-d1-20261216-006`; прежний ACCEPT 00:30 подтверждён; P0-BLOCKED снят.
- Границы: не F0 accuracy, не Phase 3b; P4 OPEN; reactCommit/displayDelivery NOT-VERIFIED; stats.det без нового статуса; M4 не запускался; 2/11 drift — отдельно OWNER-confirmed.

## Q14 · CEO/OWNER: финальный ACCEPT Phase 3a P0–P3 после D1-capture + errata rev 3.4
- CEO REPLY 02: P0 BLOCKED → OWNER 12:45 принял D1-capture `g-d1-20261216-006` (REPORT `575cd3f6…`, cdpLog `4b3befb0…`, capture-result `f24cab8c…`; verify 007 `566ca508…`).
- Ждём: финальный ACCEPT P0–P3 от CEO (с учётом D1-capture); статус ранее зафиксированного ACCEPT (00:30) — уточнить; errata rev 3.4 — отдельный документ (CEO готовит/OWNER утверждает).
- QG F1 v0.2 (`55c816a8…`): 702_1 §9 Q1–Q6/V1–V5 — вопросы к CEO/OWNER (CEO сам решает, что с QG).
- Voice fix v3: OWNER GO 12:35 → оператор применяет; отчёт/ runtime-замер — отдельный GO.

## Q15 · QG F1 v0.2 · вопросы 702_1 к OWNER/CEO (Q1–Q6 / V1–V5)
- Файл: `team-m/reports/quality-gate/702_1-QG-F1-v0.2-OWNER-QUESTIONS-2026-12-16.md` (SHA `52f55054a3a62c278113009292bde062e6c67d17728d2000e831aa11123e41e9`, 35 строк).
- Q1 генератор синтетики (A: `team-m/reports/quality-gate/` не в `tools/`; B: `tools/`).
- Q2 пороги SYN §7.1 и margins §6.1 — принять как baseline-черновик (A) / скорректировать (B).
- Q3 held-out: commitment → CEO pick k → прогон → reveal; пол ≥5000 paired voiced frames / ≥3 сегмента ≥1000 / ≥2 трека; PCM-проход отдельно по GO, golden #1 не трогать.
- Q4 корпус: 12 SYN × 3 SNR + A + held-out; порог A для Level 2 ≥20 окон / ≥3 трека / ≥8↑ / ≥5↓ (сейчас A = 6 окон/1 трек → PARTIAL).
- Q5 QG-F1-STAB-01 (stabilizeFrames/ensureF1Source R vs L, Node, отдельный GO) — первым шагом после ACCEPT?
- Q6 QG — независимая ветка-измеритель, не блокирует и не заменяет Phase 3b.
- V1 co-primary P1=M3 R octave-like rate; P2=M4 R sustained n≥3 rate/ΣD_cov; α=0.025; paired block bootstrap 5с/2000/seed 20261216.
- V2 правила исключения R1–R8 (CTRL-01..03 вне primary ±0.25с; REG-01..06 вне aggregate; REG-05=CTRL-01, REG-06=CTRL-03 один раз; CTRL-05 отозван → REG-04).
- V3 канон длительности: строгий run n≥2, sustained n≥3 (D_cov ≥85.33 мс); D_cov=((n−1)h+F)/sr; baseline пересчитать (R 136/64, L 52/40 provisioning).
- V4 pYIN: P-only = максимум PARTIAL (comparator-only); полный QG PASS только S + A + held-out.
- V5 S/A/P не сливать в одну accuracy; на adjudicated окнах A приоритет над P.
- Границы: ответы не дают GO на код/детектор/пороги/golden/rev3.4/Voice/runtime. Нужны к утверждению QG v0.2; **не блокируют D1/Voice**.

## Q16 · [ЗАКРЫТО 16.12 ~14:15] OWNER GO на runtime-замер PROBE-006 (пост-фикс Voice)
- **GO получен** (OWNER ~14:15, «3. Go»; `007-OWNER-DECISIONS` §15, `0a8b7088…`): 006 выполняет runtime PROBE-006 (пост-фикс).
- Критерии CEO §4 (7 проверок): пустая reference; короткая ref + длинный Voice; длинная ref + короткий Voice; singleton/короткие сегменты; временная сетка; нет ложного соединения через gaps; нет доминирования note bricks.
- Статус на 14:22: скриншоты 4 PNG в `team-m/reports/voice-fix/probe-postfix-2026-12-16/` (14:16–14:19); отчёт `PROBE-006-POSTFIX-2026-12-16.md` ещё не появился → далее verify 702_1.
- Voice-патч P0+P1 применён оператором ранее (данные 007 13:35: tsc 0, targeted 51/51, golden 11/11 OK; файл-отчёт оператора в reports не найден — на уточнении).

## Q17 · OWNER: осталось на слово OWNER (после 14:15)
1. ~~**Errata rev 3.4** — approval~~ → **APPROVED OWNER 16.12 ~14:15** (`62b0ae7e…`; в ветке `07-ERRATA/`); rev 3.4/golden не тронуты.
2. ~~**QG F1 v0.2 Q1–Q6**~~ → **RESOLVED OWNER 14:08–14:16: все A** (`8e687be6…`); V1–V5 решены CEO → **v0.2.2** (`6289c591…`); QG остаётся DRAFT/DESIGN INPUT; STAB-01/SYN — отдельными GO.
3. ~~**Voice runtime PROBE-006** — GO OWNER~~ → GO 14:15; Z5 GO 15:35 (§17); **CLOSED: Voice runtime CONFIRMED (702_1 verify-Z5 `002c9f5a…`, 16:04; 006 Z5 `83aef027…`, 15:55)**; оговорки Z1/Z2/Z3 minor; live-mic/seek/perf NOT-VERIFIABLE; F1 accuracy — отдельно.
4. Открыто: 6 решений 007Git (`CLEANUP-FINAL-REPORT`); видео COMPACT+FULL Оптимусу (OWNER §20: «сделаю»); P4, Phase 3b, Phase 1.4, D3–D5, OWNER annotation Source 04 — отдельными GO; held-out — отдельным GO; решения по звуку. *(STAB-01 закрыт; SYN GO получен; вкус OWNER по контуру закрыт OWNER §18 — эталон = линия-контур.)*
5. **Voice runtime закрыт и принят CEO** (verify-Z5 `002c9f5a…` CONFIRMED; CEO REPLY 04 `f6dd2d53…` — принял snapshot `3f6a6733`, stateSha `b9b55aee…`, PENDING 1–4 CLOSED приняты, Phase 3a без изменений, новых требований/GO нет).
6. **Остаётся NOT-VERIFIED (CEO REPLY 04 §2):** live-mic, seek, resize, performance, pixel-alpha — не PASS автоматически; отдельными замерами/GO при необходимости.

## Q18 · QG validation — статус и следующие шаги (обновлено 17.12 14:45)
- **STAB-01 (Q5) — DONE, CONFIRMED 702_1 17:32** (`23ed4ded…`, 93 стр.; 006 report `34803895…`/`691bbe5d…`, 16:52). Находки: F1 runtime ≠ offline med7nc (разные post-processing контуры; median 19.01 ¢, p95 665.32 ¢, octave-like 245 ↑137/↓108, segments 927/notes 408); `stabilizeFrames` не идемпотентна (441/141; в call-graph однократно — не активный дефект); 6 окон OWNER stabilize не чинит. NOT-VERIFIABLE: `ensureF1Source` end-to-end в Node. **Не accuracy, не QG PASS, не P4.**
- **SYN (Q1) — DONE, CONFIRMED 702_1 18:28** (`702_1-SYN-VERIFY-2026-12-16.md`, `5f88e44a…`, 95 стр.; 006 report `6ba3387f…`/`.json` `14fdb240…`, 18:00). **PASS 9 / FAIL 3 / INCONCLUSIVE 0**; независимый пересчёт совпал (Python по `out/SYN-xx/layer-R/L` + truth); WAV 12/12 (float32 tag 3, 48k mono, peak ≤0.25), truth 12/12; golden/код не тронуты. **FAIL-ы валидны, S-findings о детекторе:** SYN-01 (58 Гц 0 % voiced; 1080 Гц −1199.9 ¢ — вне диапазона детектора [65.04, 1066.67] Гц, `tauMax/tauMin` `upcoming-notes.ts:220-223`; 12 тонов ≤0.382 ¢); SYN-07 (субгармоника −6 дБ → октава вниз на всю фразу, 220/311 Гц, 2 sustained n=93; −12 дБ точно +0.24 ¢); SYN-08 (first voiced 26.261 ¢ > 25 ¢ на 5-м повторе + 2 inherited кадра — хвост окна 2048; L 0.0); SYN-06 — 2 одиночных n=1. **Пороги Q2-A задним числом не меняем.** Errata minor: `out/capture-run.json` факт SHA `815a401a…` (в MD/handoff 007 — опечатка `54c2a6ee…`). **SYN = только S (offline-путь); PASS SYN-кейсов ≠ QG PASS; не F1 runtime.**
- **16.12 18:45 — OWNER §21 (`3b2cb587…`) «ок, фиксируй и Go дальше»:** SYN verify CONFIRMED принят; **GO: QG v0.2.3 draft** (702_1; v0.2.2 + «Контуры» addendum `5e73301c…` + SYN results справочно; пороги не менять; открытые для v0.3: boundary probes 58/1080 Гц, inherited def, F1 runtime validation); **F1 runtime known-truth validation — DESIGN ONLY** (`c7ed3074…`, 88 стр.; R0 pure tail Node + R1 Chrome-runner `ensureF1Source`; 8 открытых вопросов §7; запуск — отдельным GO); **приоритет дальше: A-корпус (окна OWNER) → held-out → QG validation**; SYN-находки — кандидаты в детектор-исследования (отдельными GO, не автоматически); Optimus — видео OWNER.
- **16.12 ~18:50 — QG F1 v0.2.3 (DRAFT готов):** `702_1-QUALITY-GATE-F1-v0.2.3-2026-12-16.md` (`a147ba97…`, 402 стр., 66 669 B; сверено 007). Состав: **§2.1 «Контуры»** (addendum `5e73301c…`, 8 условий; «offline golden-метрики ≠ свидетельство точности F1 runtime»); **§7.4 «SYN offline run (S) — baseline v0.2.2»** (PASS 9 / FAIL 3 / INC 0; findings SYN-01/07/08/06/09/11); **§12 «Открытые пункты для v0.3»** (a boundary probes 58/1080 Гц; b inherited def; c F1 runtime design only + 8 вопросов; d A-корпус + held-out). Пороги/канон V3/margins/Q/V не менялись; v0.2.2 — история; **DRAFT/DESIGN INPUT (не gate)**; LP-path и ссылка REPLY-03 (`c274e797…`) исправлены. Ждёт review OWNER/CEO (по желанию; не блокирует).
- **Статус QG validation (19:05):** STAB-01 — done CONFIRMED + ACCEPT CEO; SYN offline — done CONFIRMED (702_1); QG v0.2.3 draft — ready (review по желанию); A — OWNER собирает окна; held-out — позже; F1 runtime validation — design only (8 вопросов).
- **16.12 ~19:10 — CEO REPLY 06 (`6f461d2e…`, 116 стр.; на snapshot `11c7c0be`, stateSha `94ae7fcc…`):**
  - **QG F1 v0.2.3 — ACCEPT как DRAFT / DESIGN INPUT** (не утверждение готового quality gate); **§2.1 «Контуры» — ACCEPT без замечаний** (нормативная граница для последующих версий QG); **§12 — ACCEPT** + уточнения: SYN-01 58/1080 Гц — **report-only** (не gate, показывать в отчёте); **inherited** — кадр, центр которого в предшествующей тишине; **первые 2 кадра после тишины — отдельная категория post-silence transient**; F1 runtime validation — **отдельный контур/вердикт/артефакты**; A и held-out — без изменений (A → held-out commitment → QG validation).
  - **F1 runtime design:** направление правильное; **8 рекомендаций CEO (не решения OWNER):** R1 основной / R0 контроль; пороги §4 пока draft; 58/1080 report-only; −6 dB — KNOWN-S-FINDING, не блокирующий общий PASS, но показывать; inherited def + первые 2 кадра отдельно; SYN-13 пока не добавлять; только Y для основного QG (X — диагностика); независимый измерительный контур, не gate Phase 3b. **3 технических уточнения в след. ред. design (702_1):** (A) изоляция R1 — уникальный `trackId`/чистое состояние/`generation:1`/без повторных `stabilizeFrames`; (B) знаменатели F-M1–F-M7 разделить (paired voiced / coverage от truth-voiced / false voicing от truth-unvoiced / event-level от truth-сегментов); (C) R0/R1 — одинаковый raw input; отдельно SHA исходных и served-модулей.
  - Итог CEO: новых GO нет; PENDING 1–4 остаются CLOSED; детектор/golden #1/rev 3.4/Phase 3b не трогаем; **«три разных вопроса нельзя путать: точность исходного детектора, offline post-processing, F1 runtime — измерять отдельно»**. Замечание по snapshot (HEAD `d7c3f825`, пустой commit у 19:05) — исправлено: HEAD = `11c7c0be`.
- **16.12 ~19:50–20:05 — OWNER §22–23 (`3f346fe2…`) + F1 runtime validation запущен/выполнен (canonical rerun):**
  - **OWNER APPROVED:** F1 runtime design v0.2 (`0727ae15…`, 132 стр.) + рекомендации CEO 1–8; QG v0.2.3 OPEN-ITEMS NOTE (`28849703…`) принята. **OWNER GO: запуск F1 runtime known-truth validation** (по design v0.2; исполнитель 006; verify 702_1). Правило §23: субагенты (цепочка 001→002→001→009, скауты, operator) — только 007; 702_1 — документы/QG/verify.
  - **006 canonical rerun (runId `20261216b`):** `f1rt/006-F1-RUNTIME-REPORT-2026-12-16.md` (`81b5da33…`) / `.json` (`7e42bd93…`). **PASS 11 / FAIL 1** (SYN-08: first voiced 26.26 ¢ > 25 на 5-м повторе + inherited 2/117) → **общий draft FAIL — DRAFT/measurement, НЕ gate и НЕ QG PASS**; −6 дБ KNOWN-S-FINDING не причина FAIL; 58/1080 report-only; SYN-13/X нет; Phase 3b не gate. Провенанс: scriptSha==файл, tree `37f3240`/DIRTY 465/`src/` 82→82, pageUrl/dev, `ms.raw>0` 12/12, `stabilizeHits=1`/`pauseFunctions=["stabilizeFrames"]` 12/12, wavSha==manifest 12/12, rawShaR1==rawShaR0, R1≡R0 12/12, served 3/13=D1-база, source vs served раздельно, определения заморожены.
  - **Цепочка 001→002→001→009:** STAGE1 `9ec3d11d…` CONFIRM; STAGE2 `d905ba4d…` ТРЕБУЕТ ПАТЧА; STAGE3 `7beb4493…` CONFIRM WITH CONDITIONS; STAGE4 `0044d141…` **ОТЛОЖЕНО / PASS С УСЛОВИЯМИ** (условия возврата в 702_1; 009 additions: circular decode raw-before-ensure → cache-hit; F-M5 inherited = M4b numerator 2/117). Rerun закрыл условия 001–003.
  - **Статус:** **702_1 финальный verify (`702_1-F1-RUNTIME-VERIFY-2026-12-16.md`) — ожидается**; **числа provisional до CONFIRMED 702_1**. A-корпус (скриншоты 3 треков) и Optimus-видео — ждём OWNER.
- **16.12 21:13–21:59 — F1 runtime validation: VERIFY + RECHECK → CONFIRMED, provisional снят:**
  - 702_1 verify `d61085c4…` (21:13): CONFIRMED WITH CONDITIONS по провенансу/числам; PARTIAL по «ensureF1Source end-to-end (cold decode)»; 4 условия.
  - 006 v3 + cold addendum: `f1rt/006-F1-RUNTIME-REPORT-2026-12-16.md` (`a5a8cdd3…`, 371 стр.; замена v2 `81b5da33…`)/`.json` (`43150043…`); `006-F1-RUNTIME-COLD-ADDENDUM-2026-12-16.md` (`18c8c183…`, 62 стр.)/`.json` (`60e3002d…`); `cold_addendum.mjs` (`c5dae599…`), `out/cold/cold-run.json` (`4eeda23f…`, runId `20261216c`), `out/validation.json` (`6b425ee4…`), `validate_f1rt.py` (`6df5a29c…`); `r1-run`/`r0-compare`/`r1_capture`/`r0.test` без изменений. TREE `37f3240`/466/82 → `e07b10b`/465/82 (внешний `_h`-снимок 007, `git diff … -- src/` пуст).
  - **702_1 recheck `ee1ece5f…` (21:59, 66 стр.) — CONFIRMED:** все 4 условия verify закрыты; независимый пересчёт — 0 расхождений; пороги §4 не менялись; **11 PASS / 1 FAIL (SYN-08)**, overall draft FAIL (DRAFT, не gate/не QG PASS); **provisional снят**. Косметика (не блокер): в report JSON `notVerifiable` осталась старая строка про `lag*=0 fixed` (md/defs/F-M8 исправлены).
  - **Cold:** fresh context/кейс, без raw pre-call, только `ensureF1Source`; `ms.ensure` 18–2099 мс, `rawShaCold==rawShaWarm` 12/12, frames/contour cold==warm 12/12, `stabilizeHits=1` 12/12; F-M5 inherited = F-M4b (одна находка 2/117); 401 resource 10/12 warm / 9/12 cold (не F1); lag*=0 declared.
  - **Статус QG validation (22:05):** STAB-01 done CONFIRMED; SYN offline done CONFIRMED; QG v0.2.3 DRAFT/DESIGN INPUT (CEO ACCEPT as DRAFT); **F1 runtime known-truth validation — DONE, CONFIRMED 702_1 (draft §4: 11 PASS/1 FAIL SYN-08; overall draft FAIL; не gate Phase 3b; не QG PASS)**; **A-корпус — ждём скриншоты OWNER**; held-out — позже; **новых пунктов для CEO нет**.
- **16.12 ~22:10 — CEO REPLY 07 (`17d4a780…`, 48 стр.; snapshot `206fd012`, stateSha `f98e54ac…`):** **F1 runtime known-truth validation — ACCEPT · CONFIRMED в пределах scope** (SYN-01..12, вариант Y, dev, один warm + один cold по 12; 702_1 recheck, 0 расхождений); **draft verdict остаётся FAIL: 11 PASS / 1 FAIL (SYN-08; inherited 2/117 [140,210]; F-M5 = F-M4b — одна находка, два статуса)** — не QG PASS/не gate; границы: не доказывает реальную музыку/live-mic/другие варианты/A/held-out; не закрывает QG/P4/Phase 3b; пороги задним числом не менять; 401 resource не F1-ошибка; `lag*=0` declared; SYN-08/inherited — кандидаты на отдельное исследование детектора (не разрешение менять); новых GO нет; A → held-out → QG validation. Замечания к snapshot (3) исправлены: HEAD `206fd012` (snapshot поверх), 08-CHANGES, 00-README/04-PENDING (provisional → SUPERSEDED).
- **Статус QG validation (22:20):** STAB-01 done CONFIRMED; SYN offline done CONFIRMED; QG v0.2.3 DRAFT/DESIGN INPUT (CEO ACCEPT as DRAFT); **F1 runtime known-truth validation — DONE CONFIRMED 702_1 + CEO ACCEPT · CONFIRMED (в scope); draft FAIL 11 PASS/1 FAIL SYN-08**; **A-корпус — ждём скриншоты OWNER**; held-out — позже; новых пунктов для CEO нет.
- **17.12 ~10:30 — A-КОРПУС ЗАКРЫТ, CONFIRMED WITH 1 FINDING (702_1 `44cb17c4…`, 126 стр.; проход OWNER+006, 3 трека, FULL Y, dev):**
  - **A-корпус оформлен; порог A (QG v0.2.3 §7.2: ≥20 окон / ≥3 трека / ≥8↑ / ≥5↓) выполнен** по окнам (96/4/31↑/14↓; новые 90/3/26↑/13↓) и по кластерам (FTI C1–C8 + ITE K1–K12 + BTH K1–K10 = 30 / 12↑ / 11↓ / 3; caveat: gap≤8с → 18 <20, ↑10/↓9/3). **Level 2 PASS (S+A+P) 702_1 не объявляет — отдельный вердикт CEO/OWNER**; пороги не менялись; P/S с A не смешиваются; независимость по окнам не заявляется.
  - **Finding F1:** ITE seq 16 (1:14, ADJ-45) — `OWNER_CONFIRMED` без подписи OWNER → в JSON `NEEDS_REVIEW`; нужно подтверждение OWNER или оставить `NEEDS_REVIEW` (на порог не влияет). Статусы: 95 OWNER_CONFIRMED + 1 NEEDS_REVIEW.
  - 006: `acorpus-006-REPORT-FOR-007-2026-12-17.md` (`68c9d79c…`, 110 стр.); `acorpus-006-2026-12-16.md` (`09a69686…`, 173 стр., журнал). Реестр `adjudicated-real/ADJ-REGISTRY.md` (`d5e6dab1…`, 105 стр.); `cases/ADJ-01..96.json` (96: 6 legacy + 90 новых) + `SHA256SUMS` (`a1dcca73…`, 96/96 OK). 90 png — в папках OWNER (`Референсы\<трек>\`), в репо/ветку не дублируются; серия 1 FTI (7 кадров) аннулирована.
  - **Сквозные наблюдения 006 (12, вне A-окон)** — кандидаты в исследования/заметки, НЕ фиксы/пороги/изменения детектора. Один проход (не повторяемость); live-mic/перф/др. sr не измерялись.
  - **Статус QG validation (17.12 10:40):** STAB-01 done CONFIRMED; SYN offline done CONFIRMED; QG v0.2.3 DRAFT/DESIGN INPUT (CEO ACCEPT as DRAFT); F1 runtime known-truth — CONFIRMED 702_1 + CEO ACCEPT · CONFIRMED (в scope; draft FAIL 11 PASS/1 FAIL SYN-08); **A-корпус — DONE CONFIRMED WITH 1 FINDING (порог A выполнен; Level 2 PASS — за CEO/OWNER)**; **held-out — следующий шаг (commitment, отдельный GO) → QG validation**; 2 видео OWNER → Optimus; SYN-08/inherited/наблюдения — кандидаты отдельного детектор-исследования; **новых пунктов для CEO нет**.
- **17.12 ~10:30 — A-КОРПУС (adjudicated real) закрыт проходом OWNER+006 и оформлен 702_1:**
  - verify `702_1-A-CORPUS-VERIFY-2026-12-17.md` (`44cb17c4…`, 126 стр.) — **CONFIRMED WITH 1 FINDING**; 006 REPORT `68c9d79c…` (110 стр.) + JOURNAL `09a69686…` (173 стр.); `ADJ-REGISTRY.md` (`d5e6dab1…`, 105 стр.); `cases/ADJ-01..96.json` (6 legacy + FTI 07–29, ITE 30–73, BTH 74–96) + `cases/SHA256SUMS.txt` (`a1dcca73…`, 96/96 OK). 90 новых png — в папках OWNER (`C:\Users\nikit\Desktop\Референсы\<трек>\`; SHA 90/90, 0 дублей, 1920×869/1020), в ветку не дублируются. Серия 1 FTI (7 кадров) аннулирована (0:41/TrackMap), в счёт не входит.
  - **Счётчики:** 96 окон / 4 трека (новые 90/3); ↑31 (26 новых) / ↓14 (13 новых); 51 не-окт. (двуголосье 2, расщепление 1, наблюдения 48); **95 OWNER_CONFIRMED + 1 NEEDS_REVIEW** (ITE seq 16 / 1:14, ADJ-45).
  - **Порог A (QG v0.2.3 §7.2: ≥20 окон / ≥3 трека / ≥8↑ / ≥5↓) выполнен** по окнам и по кластерам (30/12↑/11↓/3); caveat: gap≤8 с → 18<20; **Level 2 PASS 702_1 не объявляет — за CEO/009**; пороги не менялись; P/S с A не смешаны.
  - **Сквозные наблюдения 006 (12 пунктов, вне A-окон)** — кандидаты в исследования/заметки, НЕ фиксы/пороги/изменения детектора. Один проход (не повторяемость); live-mic/перф/др. sr не измерялись.
  - **Статус (17.12 10:40):** A-корпус — **DONE CONFIRMED WITH 1 FINDING**; дальше: 2 видео OWNER → Optimus; held-out → QG validation (v0.2.3/0.3); SYN-08/inherited + сквозные наблюдения — кандидаты в детектор-исследования отдельными GO. **Новых пунктов для CEO нет** (CEO-ревью A-корпуса — на его усмотрение; вопросов не задаём).
- **17.12 ~11:05 — CEO REPLY 08 (`9bc4772a…`, 55 стр.; на snapshot `fa0b2de`, stateSha `f08c9b66…`):**
  - **A-CORPUS — ACCEPT · CONFIRMED WITH 1 FINDING** (в пределах проверки 702_1); **порог A MET** (даже без legacy и ADJ-45: 89 окон / 3 трека / 26↑ / 13↓; только октавные 39: FTI 20, ITE 6, BTH 13; минимумы §7.2 соблюдены); **ADJ-45 (ITE 1:14) `NEEDS_REVIEW` — корректно**, исключён из подтверждённой выборки, не уменьшает ↑/↓.
  - **Кластеризацию нельзя выдавать за независимую выборку** (gap≤5с — 30, gap≤8с — 18; никаких заявлений о статистической независимости; формальный оконный порог §7.2 не отменяется).
  - **12 сквозных наблюдений 006 — отдельный материал для диагностики, НЕ автоматически доказанные дефекты детектора.**
  - **Замечание к оформлению (ОТКРЫТО):** в JSON-кейсах (ADJ-07, ADJ-30, ADJ-45) отсутствуют `expected_note`/`observed_note` (или MIDI), `time_end_s` = null — несоответствие схеме QG v0.2.3 §7.2; либо заполнить поля, либо отдельной версией схемы зафиксировать, что для octave-case достаточно направления `up/down` + скриншота с тайм-кодом; подписанные артефакты не переписывать. **702_1 делает schema-addendum — в работе** (промт через OWNER).
  - **Level 2 PASS — NOT ACCEPTED:** по §7.1 нужны S + A + P и отсутствие регрессий; сейчас A — порог достигнут, но есть замечание к схеме; S — SYN baseline 3 FAIL; P — comparator не даёт основания; held-out впереди (условие Level 3). Полный PASS не присваивается; A-корпус — большой полезный шаг.
  - **Новых GO нет**; детектор/пороги/golden #1/Phase 3a не трогать; **следующий этап — held-out commitment → QG validation по полной процедуре**. **Новых пунктов для CEO нет.**
- **17.12 ~11:15 — 702_1 выпустил A-корпус schema-addendum v1.1 (`252bdc00…`, 137 стр.): schema-note CEO (REPLY-08) ЗАКРЫТ.** Подписанные артефакты не переписывались (registry `d5e6dab1…`, cases SHA256SUMS `a1dcca73…` 96/96, verify `44cb17c4…`). v1.1 (octave-case, screenshot-adjudicated OWNER): `expected_note`/`observed_note`/per-case MIDI — **N/A** (MIDI на уровне трека — SHA в `_WINDOWS.md`); `time_end_s=null` — **point-in-time** (90/90 новых; legacy 6/6 — числа); `direction: na ≡ none`; `window_class`/`is_octave_window` (октавные 45 — 31↑/14↓; новые 39); `role` + `OBSERVATION` (51 не-октавный: two_voice 2, split 1, observation 48); `label_status` 89 + 1 NEEDS_REVIEW (ADJ-45); совместимость legacy↔новые — 29 ключей у всех 96, несоответствий v1.1 — 0. Следствие: A поддерживает presence/direction/time-of-deviation/порог §7.2; duration/end-time и note-level не заявляются (note-level — v1.2 при необходимости). Позиция 702_1: аддендума **достаточно** для измерительного использования A в scope. Осталось: слово OWNER по ADJ-45 (подтвердить/оставить NEEDS_REVIEW); held-out; Level 2 PASS (не сейчас); v1.2 при необходимости. **Новых пунктов для CEO нет; новых GO нет.**
- **17.12 ~11:25 — CEO REPLY 09 (`d87f33e6…`, 59 стр.; на snapshot `039596ba`, stateSha `b9cf3063…`): аддендум v1.1 — ACCEPT · SUFFICIENT IN SCOPE; schema-note REPLY-08 — CLOSED · ACCEPT v1.1.**
  - Проверено CEO: N/A note-полей обосновано; `time_end_s=null` корректно для point-in-time; `na≡none`/OBSERVATION/SCREENSHOT определены, неоктавные не в ↑/↓; подписанные JSON/registry/verify не переписывались; счётчики 89/3/26↑/13↓, 39 октавных; ADJ-45 остаётся `NEEDS_REVIEW`.
  - **Уточнение (не блокер):** явная фраза в аддендуме: «Для кейсов типа `octave-case (screenshot-adjudicated, OWNER)` схема v1.1 является применимой версией схемы полей и enum для A-корпуса и уточняет соответствующие требования QG v0.2.3 §7.2. Порог §7.2 и разделение ETALON / OBSERVATION / DIAGNOSIS остаются без изменений.» → **702_1 clarification-note в работе**; v1.2 не требовать, подписанные JSON не переписывать.
  - **Док. ошибка:** `08-CHANGES` строки 17.12 11:10 и 11:20 commit → `039596ba` (исправлено).
  - **Итог:** A-корпус ACCEPT · CONFIRMED WITH 1 FINDING; порог A MET; schema-note CLOSED · ACCEPT v1.1; ADJ-45 NEEDS_REVIEW (за OWNER); **Level 2 PASS — NOT ACCEPTED**; следующий этап — **held-out commitment → QG validation** (подготовка возможна, запуск по отдельному GO OWNER); **новых пунктов/GO для CEO нет**.
- **17.12 ~13:45 — 702_1 выпустил CLARIFICATION к схеме v1.1 (`a82f3a20…`, 57 стр.): уточнение CEO REPLY-09 ЗАКРЫТО полностью** (позиция 702_1). Нормативно: для `octave-case (screenshot-adjudicated, OWNER)` схема v1.1 (`252bdc00…`) — применимая версия схемы полей/enum для A-корпуса и уточняет QG v0.2.3 §7.2 (стр. 271–278); при расхождении действует v1.1; **порог §7.2 и разделение ETALON / OBSERVATION / DIAGNOSIS — без изменений**; note-поля N/A; `time_end_s` null = point-in-time; `na≡none`; `role + OBSERVATION`; скриншоты в папках OWNER — path+SHA якорь. Счётчики без изменений: 89/3/26↑/13↓ (39 октавных новых), всего 96/4/31↑/14↓; ADJ-45 NEEDS_REVIEW (за OWNER); Level 2 PASS — NOT ACCEPTED; P/S не смешаны. Подписанные артефакты и аддендум v1.1 не менялись. v1.2 не требуется. Осталось: ADJ-45 (OWNER), held-out commitment → QG validation (отдельный GO OWNER), Level 2 PASS — NOT ACCEPTED; при будущей необходимости note-level/duration — v1.2. **Новых пунктов/GO для CEO нет.**
- **17.12 ~13:55 — 702_1 выпустил HELD-OUT COMMITMENT PLAN (`115f56e1…`, 119 стр.; PLAN ONLY · NOT A RUN · NOT A PASS; измерений не было):** пул 5 неиспользованных треков `C:\Users\nikit\Desktop\Референсы\` — Crawling (209.000 с, mp3 `4d7e63df…`), One Step Closer (155.693 с, `6a3535f8…`), Papercut (185.533 с, `b00bc577…`), Points of Authority (200.267 с, `2a3371bd…`), With You (203.240 с, `484b665d…`) + MIDI SHA; 38 163 024 Б / 953.73 с; пересечений с A/CTRL/REG/baseline нет (guard ±0.25 с). Процедура S1–S7; **commitment SHA/pool manifest — после подтверждения пула (Q1)**; до commitment измерений не начинаем.
- **17.12 ~14:38–14:45 — S1 held-out commitment DONE + research-цепочка завершена:**
  - **S1 DONE (702_1):** `HELD-POOL-2026-12-17.json` (`80579b06…`, 5 117 Б) — **commitment SHA** (фиксируется в CEO-view до прогона); манифест `702_1-HELD-OUT-COMMITMENT-2026-12-17.md` (`a592e8a5…`, 64 стр.). Пул 5 треков (CRA/OSC/PAP/POA/WYU; 953.733333 с; in_A:false; пересечений нет). **PLAN ONLY; S2–S3 PENDING; S4 GO Q5 дан; S5–S7 NOT STARTED.** OWNER Q1/Q5 закрыты. **Ждут CEO:** Q2 (k=3 трека, целые треки), Q3 (MIDI основной + pYIN comparator-only), Q4 (F1 runtime R1+R0 primary + offline R/L отдельно), Q6 (пороги §4 DRAFT не менять) → freeze → прогон 006.
  - **Research 001→002→001→009:** design v2 (`206f49ac…`), **009 PASS С УСЛОВИЯМИ** (`bd1b521c…`), 8 условий закрыты (`9f05478e…`), **E1 выполнен** (`cf734f3e…`, 218 стр.). Design v2: P0 = E1 + E2-SYN (диагностический раннер; 12 SYN; эталон F1RT-baseline; **GO диагностики**) + E7; P1 = E3/E5 после сигнала; P2 = E4/E6. **Pre-reg проект (на подпись CEO):** успех ≥50% снижение целевого класса в ≥3/12 SYN; ухудшение >1 кадра или >10% либо new opposite-octave sustained; матрица ↑↔↓; отрицательный результат = finding. **Ждут:** OWNER GO E2-SYN+E7 и объём A-выборки; **CEO подпись pre-reg + ответы Q2/Q3/Q4/Q6.** Новых GO нет.
- **Очередь (18:45):** QG v0.2.3 draft (702_1) → A-корпус (OWNER окна, 3 трека) → held-out → QG validation → детектор-исследования (отдельные GO); F1 runtime validation — отдельный будущий контур (design only).
- **Adjudicated real (A) — OWNER собирает октавные метки** по 3 трекам (`From the Inside`, `In The End`, `Breaking the Habit`; скриншот + мм:сс + ↑/↓) → 702_1 оформит A; порог Level 2: ≥20 окон / ≥3 трека / ≥8↑ / ≥5↓ (сейчас 6 окон/1 трек → PARTIAL).
- **Held-out — позже** (commitment/процедура Q3, отдельным GO).
- **Очередь:** SYN отчёт → verify 702_1 → A-корпус → held-out → QG validation → N-исследования. QG остаётся **DRAFT/DESIGN INPUT**; детектор/пороги не трогаются; F1 accuracy — отдельный контур.
- **CEO REPLY 05 (~18:05, `b372f05c…`, на snapshot `e6ac5919`, stateSha `14b32153…`):**
  - **STAB-01 — ACCEPT / CONFIRMED в пределах измерительного scope.** Главное: offline `med7nc` и F1 runtime — два разных post-processing контура; **offline golden-метрики нельзя считать свидетельством точности F1 runtime**. В след. редакцию QG-контракта — раздел «Контуры»: таблица Offline QG / F1 runtime QG / Adjudicated real / Held-out (что проверяет / что не доказывает).
  - Условия: `stabilizeFrames` — одноразово (повторное применение к своему результату — запрещённый неявный сценарий до отдельного контракта); неидемпотентность не объявлять текущим дефектом; 245 octave-like = расхождения F1 vs L, не 245 доказанных ошибок F1; `ensureF1Source` end-to-end — остаётся NOT-VERIFIABLE.
  - **SYN:** возражений нет, GO уже есть (OWNER §20); SYN-01..12 выполнять без изменений по спеке. **Спека проверяет offline-путь** (Chrome-runner→`analyzeVocalsFrames`→R→`applyReferenceLine med7nc`→L), не F1 runtime. Q2-A — baseline-черновик; результаты с SHA + truth JSON; PASS отдельных SYN-кейсов ≠ QG PASS; не вывод о F1 runtime accuracy. **После SYN-verify — отдельным документом спроектировать F1 runtime known-truth validation** (не смешивать в одну метрику).
  - Итог: A — ждём разметку OWNER; held-out — отдельный нетронутый срез; F1 runtime validation — отдельный будущий контур; N-03→N-02→N-01 не запускать автоматически (отдельные GO); детектор/пороги/golden #1/rev 3.4 не трогаем; новых GO/решений OWNER не требуется.
- **NOT-VERIFIED (копится): live-mic/seek/resize/perf/pixel-alpha (CEO REPLY 04); `ensureF1Source` end-to-end в Node (STAB-01); F0 accuracy product-wide; P4; Phase 3b.

## Q19 · HELD-OUT COMMITMENT — вопросы к OWNER и CEO (17.12 14:05; от 702_1 `115f56e1…`, PLAN ONLY)
- **Q1 (OWNER):** подтвердить пул 5 треков (Crawling, One Step Closer, Papercut, Points of Authority, With You) и что они **не использовались в baseline/тюнинге**; или выбрать «вне LP» (OWNER предоставляет трек/срез).
- **Q2 (CEO):** k и правило сегментов (≥2 трека, ≥3 непересекающихся сегмента; предложение — целые треки или равные трети по duration-метаданным, без анализа контента). *Рекомендация 007:* ≥3 трека или ≥3 сегмента × ≥1000 paired voiced frames из ≥2 треков.
- **Q3 (CEO/OWNER):** reference для held-out — MIDI / второй трекер / pYIN comparator / OWNER-адъюдикация (вторично). *Рекомендация 007:* MIDI — основной; pYIN — только comparator.
- **Q4 (CEO/OWNER):** pipeline — F1 runtime R1+R0 / offline R+L / оба раздельно. *Рекомендация 007:* F1 runtime R1+R0 — primary; offline R/L — раздельной таблицей.
- **Q5 (OWNER):** отдельный GO на excerpt-проход (PCM вне golden #1) и прогон (после commitment).
- **Q6 (CEO):** подтвердить, что пороги §4 остаются DRAFT и вердикт held-out — PASS/FAIL/INCONCLUSIVE по ним (не gate до review). *Рекомендация 007:* DRAFT — не менять.
- **Статус:** ждём ответов; новых GO у CEO нет (нужны ответы на Q2/Q3/Q4/Q6); commitment/pool manifest — после Q1; до commitment не измеряем. Полный план — `12-HELD-OUT/`, `01-STATE.md`.
