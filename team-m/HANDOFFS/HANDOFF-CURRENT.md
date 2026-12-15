# HANDOFF-CURRENT · _h-снимок · 2026-12-15 · 007 / Пич_о

> Снимок: `91c52c2` (ветка `pitch-solutions-2026-12-10`) · предыдущий `_h` `d954067`.
> Рабочее дерево: **DIRTY 455** на 2026-12-15 08:53 MSK.
> Правило: нет доказательства → «не установлено», а не догадка.

## 1. РОЛЬ
**007 / Пич_о** (opencode, WSL/Linux, repo `/home/nikit/projects/beLive`). Координатор: разведка, замеры, упаковка контекста,
MICRO-PACK'и, верификация diff/tsc/тестов, доклады, мост 006↔007, producer golden (Phase 3a). Прод-код пишет субагент
`operator`; цепочка ревизии `001→002→001→009`. Не принимаю архитектурные решения за CEO, не выдаю себе GO.

## 2. КУРС (слово OWNER)
- Главная нить: Pitch (движок 04) → реальные доказательства качества, а не документы.
- P1 F1/Reference detection quality и P2 Performance stability — PRIMARY; P3 Color/geometry — DEFERRED (реализация закрыта:
  blue = Reference, orange = user/mic/rehearsal; one-area default; split только `?pvizSplit`; user-контур от плейхэда вперёд).
- Правила: R2/FROZEN/engine-v3 неприкосновенны; runtime-гейты не закрывать статикой; NOT-VERIFIABLE ≠ PASS;
  commit/push только по OWNER GO; `package.json` не включать в push.
- Различать canonical runtime / published GitHub baseline / Windows copies.

## 3. СОСТОЯНИЕ (2026-12-15 08:53 MSK)
- Ветка `pitch-solutions-2026-12-10`, HEAD `91c52c2` (`_h`-снимок 2026-12-15; предыдущий `d954067`), DIRTY 455.
- Dev `http://localhost:3000/beLive/` HTTP 200 (PID 219357).
- Гейты canonical tree (замер 007, код не менялся): `tsc` exit 0 · `vitest` 69 files / 504 tests.
- **OWNER GO 2026-12-15 ~01:18 MSK** на Phase 3a (producer 007 CDP + runner 006 parity/мутанты). Вне Phase 3a — запрет.
- Phase 3a contract rev 3.3 · SHA `bdd4407fd0738379b00c3417002a5493e724c86fe7cd85011ec607162b33de7c` (785 строк) ·
  007 sign-off `c2258c280880d71f…` · CEO review rev 3.3 — **pending**.
- **Golden снят producer 007** (`team-m/reports/phase3a-golden-2026-12-15/`, zip `4bf4117b…`, SHA256SUMS 9/9 OK):
  F1/F2/F3/boundary PASS; M4 pre-registered NOT-RUN; envelope `0417a74f…`; R `74dbf938…`; C `7558eb6f…`;
  L `dd5e37e9…`; stats `9a575965…`; excerpt PCM `65f4683c…`; META.md + excerptMap.sliceSha256 добавлены;
  SHA256SUMS 9/9 OK; ZIP `4bf4117b…` (12 442 190 B). Golden передан 006 (outbox 0520/0830), runner — ожидается.
- **Runner 006 parity P0–P3 + мутанты + held-out** — ожидается отчёт; **Phase 3a PASS не присвоен**.

## 4. АРХИТЕКТУРА (действующие документы)
| документ | SHA-256 |
|---|---|
| MTA v0.5.4 FINAL CONTRACT | `0b945b2cc58aef1adcb71928e6a9978d4f07733cd88026f8a5e6bc45f2dcb9a7` |
| Roadmap v0.5.6 | `8b35d7510f09e2426153c5ad4ef7e552a2e34aae47da17a62ecb522fae67bad5` |
| CEO Errata | `78598cd4e6acfdf12d7ad42b328d346e2d7f3e1907ebd7cc26868d3cbd5b180f` |
| Phase 5 contract | `6528711ac1663254f9e6e4324b892042aa39d7a65ab16c9cc5bc601de753524f` |
| Phase 3a CONTRACT rev 3.3 | `bdd4407fd0738379b00c3417002a5493e724c86fe7cd85011ec607162b33de7c` |
| PITCHLINE-ARCHITECTURE (published) | `ca62d11498c1f74a6c5e0cc1f869ce6e1393485b487f62b7aa38ad342ef63e56` |
| PITCHLINE-ARCHITECTURE (pending worktree, НЕ published) | `22700d1d498c8fe6f9bdcdfda4d44c9b2541c42ab6c2b3108dfeed9dea9a3a57` |
| SOURCE-INVENTORY REV01 | `21f562d411ae167c…` |

Ключевые решения: три резолвера Reference/Voice/Presentation; Session Viewport API на refs; RAF-классы; Temporal VERIFIED BLOCKED;
identity двухуровневая; TREE-ID обязателен; Phase 3a = фактический offline путь A (`analyzeVocalsFrames→frameStream→detectFrameMidi→toOfflineFrames→applyReferenceLine`),
`pitch-core-v2` = Phase 3b; R/C/L golden; C/L — CDP capture (B0/B1/B2/B3); B3 = preCallSourceObserved; `__pvizStore.ref` ≠ L.

## 5. ЧТО ПОСТРОЕНО
- Phase 1–5 MTA + correction backlog C-01…C-06 (C-03b runtime NOT-RUN).
- Visual fix + playhead cutoff (blind operator MICRO-PACK `56ca0415…`).
- GitHub baseline `pitchline-baseline-2026-12-14` tip `0a5570a7` (CEO View ACCEPT; baseline REJECT D1–D5).
- Controlled Run 01 (`744f3ad4…`; PASS4/PARTIAL3/FAIL0/NOT-REACHABLE2).
- R2 audio package ACCEPT PRELIMINARY (`463fbb21…`); L3 Y-геометрия PRELIMINARY (`344ab5e7…`); L4 8/8.
- Phase 3a contract → rev 3.3; Phase 3a golden captured by 007.

## 6. ПРАВИЛА
- R2 frozen: `hit-signal.ts` 35.8/50 anchor, окно 7, confirm 2, depthMax 0.5, octaveCents 600.
- engine-v3 READ-ONLY; FROZEN-зоны не трогать; `F1_ALGORITHM_VERSION` без GO не менять.
- Каждый диспатч несёт TREE-ID; mismatch = STOP.
- Blind только процедурный (001/002/009 на одной модели — не независимость).
- Не выдавать UI-скриншот за доказательство поведения/плавности; не выдавать стабильность вычислений за качество детектора.
- CEO ACCEPT ≠ OWNER GO.

## 7. РЕЕСТРЫ
`team-m/REGISTRY.md` · `team-m/SHARED-REGISTRY.md` · `team-m/decisions.log` · `team-m/reports/` (stage-0, run-a, dossier,
controlled-run, phase3a-golden, 007-* документы) · `tools/dsh/frozen-paths.mjs` · `.opencode/agent/*.md` ·
`opencode-bridge/` (outbox/inbox/log) · `beLive-bridge/board/006/`.

## 8. ЛЮДИ / ВНЕШНИЕ
OWNER Никита; CEO GPT_11 (через OWNER); 702_1 (SOP/документы/верификация); 006 (Diagnostic Supervisor, runner);
001/002/009 (research; в этом прогоне все — deepseek-v4.1-flash); operator-007 (blind operator).
Модели: 007 = `opencode-go/subq-savant-1.4-free`; 006 = своя (пакет R2); 009 = `opencode-go/deepseek-v4.1-flash` (не astra).

## 9. ОТКРЫТО
1. **Runner 006 parity P0–P3 + мутанты (M4: 5 FAIL + 1 SAME) + held-out** → отчёт; от него зависит Phase 3a PASS.
2. **CEO review rev 3.3** (F4 corrected) — документарный, pending.
3. `reactCommit` / `displayDelivery` — NOT-VERIFIED (B3 = preCallSourceObserved; post-render fiber — PROPOSED/OPEN).
4. **P4** — OPEN / NOT-TESTED (отдельный контракт/корпус/ожидания).
5. **D3–D5 baseline** — OPEN (решение OWNER/CEO); pending D1/D2/D6 только в изолированном worktree, не опубликованы.
6. **OWNER annotation Source 04** (5–10 меток на 7 спорных + 142.266) — ожидается.
7. Phase 3b (`pitch-core-v2`), Phase 1.4 sync-probe, второй трекер (RMVPE), mic/vocals, Browser QA, T3.3, GO-1, A/B, Astra — отдельные GO; не запускались.
8. Публикация/коммиты — только по OWNER GO (golden пока untracked).
9. Дрейф `.opencode/agent/007.md` (`0684511a…` → `2f860bf0…`) — не расследован.

## 10. ДЕНЬГИ
Astra: один вызов `$0.8231532`; резерв **$1.96** не тронут. Qwen: подписка OpenCode Go (точные суммы не установлены).

## 11. СЛЕДУЮЩИЙ ШАГ
1. Получить отчёт runner 006 по Phase 3a (parity/мутанты/held-out) → проверить доказательства (не только итоговый PASS).
2. При PASS и решении CEO/OWNER — закрыть Phase 3a; при FAIL/BLOCKED — STOP с причиной.
3. Дальше по отдельным GO: P4 / Phase 3b / OWNER annotation / D3–D5.

## 12. САМОПРОВЕРКА
- HEAD/ветка/DIRTY/дата прочитаны живьём 08:53 MSK (`91c52c2`, DIRTY 455).
- Гейты 69/504 и контракт SHA `bdd4407f…` (785 строк) — из последних прогонов/файла; golden SHA — `sha256sum -c` 9/9 OK.
- Runner отчёт отсутствует; Phase 3a PASS не присвоен; CDP runtime-статусы не закрыты документами.
- Runtime/mic/Astra/T3.3: NOT-RUN / NOT-VERIFIABLE.
