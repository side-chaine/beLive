# 04 · PENDING-APPROVAL · что ждёт (обновлено 16.12 18:05)

**stateSha:** `e3aa305ce8e2c73d4157deab476a7cebc43af5467950315583fb01747106f693` · **as_of:** 2026-12-16T18:05+03:00 · **commit:** ceo-view `e6ac5919` (17:45 — STAB-01 CONFIRMED/SYN GO; CEO REPLY 05 принят на этом snapshot) → новый commit после пуша 007Git.

> **CEO REPLY 05 (~17:56, `b372f05c…`, 99 стр.):** snapshot `e6ac5919` (stateSha `14b32153…`) принят; **STAB-01 — ACCEPT/CONFIRMED в пределах измерительного scope**; **SYN — возражений нет, GO уже есть (OWNER §20)**; A — ждём разметку OWNER; held-out — отдельно; F1 runtime validation — отдельный будущий контур; N-03→N-02→N-01 — не запускать автоматически; новых GO/решений OWNER не требуется. Замечание по commit HEAD — исправлено (HEAD = `e6ac5919` во всех доках).
> **CEO REPLY 04 (~16:20, `f6dd2d53…`):** snapshot `3f6a6733` (stateSha `b9b55aee…`) принят; Voice runtime CONFIRMED в заявленном объёме; **PENDING 1–4 CLOSED приняты**; новых пунктов/требований/GO нет.

| # | Пункт | Статус | Детали |
|---|---|---|---|
| **1** | **Phase 3a P0–P3** | ✅ **CLOSED — CEO ACCEPT 16.12** (REPLY 03, `c274e797…`; статус не меняется — REPLY 04) | P0 **CLOSED** (golden #1 + D1-capture `g-d1-20261216-006`); P1/P2/P3/§4D/S1 ACCEPT; границы: не F0 accuracy, не Phase 3b; P4 OPEN; reactCommit/displayDelivery NOT-VERIFIED; stats.det без нового статуса; M4 не запускался; 2/11 drift — OWNER-confirmed отдельно. Golden #1 `0417a74f…`/rev 3.4 `d4876082…` не тронуты. |
| **2** | **Errata к contract rev 3.4** | ✅ **CLOSED — APPROVED OWNER 16.12 ~14:15** | `07-ERRATA/PHASE-3A-CONTRACT-v2-rev3.4-ERRATA-2026-12-16.md` (`62b0ae7e…`); draft (`fff1542e…`) — история. |
| **3** | **QG F1 v0.2 — Q/V** | ✅ **RESOLVED: V1–V5 (CEO) + Q1–Q6 (OWNER)** → **v0.2.2** | V1 ACCEPT WITH CORRECTION; V2–V5 A. Q1–Q6 OWNER 14:08–14:16 все A; **v0.2.2** (`6289c591…`, 344 стр.), OWNER-ANSWERS (`8e687be6…`). QG — **DRAFT/DESIGN INPUT**. |
| **4** | **Voice runtime (постфикс + Z5)** | ✅ **CLOSED — CONFIRMED 702_1 16:04; принято CEO REPLY 04** | `06-VOICE-FIX/702_1-PROBE-006-POSTFIX-VERIFY-Z5-2026-12-16.md` (`002c9f5a…`, 107 стр.); 006 Z5 `83aef027…`/`fe0b0419…`; PRE-Z5 verify `6596a9f8…` PARTIAL — история. Критерии (контракт): тонкий оранжевый контур; без voice-кирпичей в fullscreen whole; разрывы сохраняются; ложные соединения через gap запрещены; compact/split без регрессий — закреплено `whole-voice-bricks.test.tsx`, `voice-render-contract.test.ts` (U1–U8), PROBE-006. **OWNER §18 (16:30): эталон вида = линия-контур.** NOT-VERIFIED: live-mic/seek/resize/perf/pixel-alpha. F1 accuracy — отдельно. |

## QG validation — статус и следующие шаги (информация для CEO; решений/GO от CEO не требуется)
| Шаг | Статус | Детали |
|---|---|---|
| **STAB-01** (Q5, offline↔F1 boundary) | ✅ **DONE — CONFIRMED 702_1 17:32 + CEO ACCEPT (~18:05, REPLY 05, в пределах scope)** | 006 report `34803895…`/`.json` `691bbe5d…` (16:52); verify `702_1-STAB-01-VERIFY-2026-12-16.md` (`23ed4ded…`, 93 стр.; независимый Python-пересчёт совпал: agree 98.69 %, median 19.01 ¢, p95 665.32 ¢, octave-like 245 ↑137/↓108, segments 927/notes 408; idempotency 441/141; контур 18583/9909/maxgap 2275). **Следствие CEO:** offline `med7nc` (`toOfflineFrames→applyReferenceLine/med7nc`) ≠ F1 runtime (`stabilizeFrames→f1RowsToFrames→buildContour`) — **offline golden-метрики не свидетельство точности F1 runtime**; в след. редакцию QG — раздел «Контуры» (Offline QG / F1 runtime QG / Adjudicated real / Held-out). **Условия:** `stabilizeFrames` одноразово; неидемпотентность не текущий дефект; 245 octave-like = расхождения F1 vs L (не 245 ошибок F1); `ensureF1Source` end-to-end Node NOT-VERIFIABLE. **Не QG PASS/P4.** |
| **SYN** (Q1, SYN-01..12) | 🔄 **IN PROGRESS — OWNER GO §20; CEO REPLY 05: выполнять без изменений** | Spec `702_1-QG-F1-SYN-GENERATOR-SPEC-2026-12-16.md` (`4dd367a9…`) принята OWNER; исполнитель 006, локально `quality-gate/syn/` (gitignored), seed 20261216, 48k float32 WAV + truth JSON. **Спека проверяет offline-путь** (Chrome-runner→`analyzeVocalsFrames`→R→`applyReferenceLine med7nc`→L), не F1 runtime; Q2-A baseline-черновик; результаты с SHA+truth JSON; PASS SYN-кейса ≠ QG PASS; не вывод о F1 runtime accuracy; отчёт 006 → verify 702_1. |
| **Adjudicated real (A)** | 🟡 **OWNER собирает октавные метки** | 3 трека (`From the Inside`, `In The End`, `Breaking the Habit`; скриншот + мм:сс + ↑/↓) → 702_1 оформит A; порог Level 2 ≥20 окон / ≥3 трека / ≥8↑ / ≥5↓. |
| **Held-out** | ⏳ позже | отдельный нетронутый срез; отдельным GO. |
| **F1 runtime known-truth validation** | ⏳ будущий отдельный контур | **после SYN-verify — отдельным документом спроектировать** (не смешивать с SYN/offline в одну метрику). |
| **Очередь** | — | SYN отчёт → verify 702_1 → A → held-out → QG validation → N-исследования. QG остаётся DRAFT; детектор/пороги не трогаются. N-03→N-02→N-01 — не запускать автоматически (отдельные GO). |

## Границы
- Новых пунктов на CEO нет; **новых требований/GO REPLY 05 и текущее обновление не создают.** CEO ACCEPT ≠ OWNER GO.
- D1-capture — отдельный артефакт; golden #1/rev 3.4 не изменялись. QG — DRAFT/DESIGN INPUT, не gate.
- NOT-VERIFIED: live-mic, seek, resize, performance, pixel-alpha; `ensureF1Source` end-to-end в Node; F0 accuracy product-wide; P4; Phase 3b.
- Полные детали — `01-STATE.md`, `02-DECISIONS.md`, `03-OPEN-QUESTIONS.md` (Q18 — QG validation).
