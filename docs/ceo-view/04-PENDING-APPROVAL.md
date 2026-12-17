# 04 · PENDING-APPROVAL · что ждёт (обновлено 17.12 18:45)

**stateSha:** `b5f799c3e1b01237fa9d27d59f59a694c17c9157f0e336f447bed26453770823` · **as_of:** 2026-12-17T18:45+03:00 · **commit:** snapshot поверх `b2d62ba2d05b3baaaed33914c712e26f562df8de` (17.12 18:20, последний запушенный); этот snapshot — новый commit, см. ветку ceo-view.

> **17.12 ~18:36–18:45 — E8/E9 DONE (006, runId `20261217b`; pre-reg `b4997781…`/`0ed1e247…`, OWNER GO `5bfc64ba…`): FINDINGS; verify 702_1 PENDING.** **E8 FINDING:** parity+probe PASS (7005/0), но ≥9/15 однозначных не выполнен — **7/15=46.67%**. **E9 FINDING:** **SIGNAL NO** — triggers 10, fixed_down 24, **worsened_same 31>0** (disappeared/new_opposite/new_other 0); floor 0/5/10/15 → false; harm0 хуже части кадров. Диагностика, не внедрение; причинность — только ветка кода; пределы (tolerance не мерется → FINDING; You×3 вне ±0.5; ADJ-38/55 вне primary; negative=FINDING). **Следующий шаг — решение OWNER/CEO о направлении** (продуктовый трек контура, E4, новый research-цикл; held-out — после research). **Новых пунктов для CEO нет.**
> **17.12 ~18:00–18:20 — chain v3 (design v3) ЗАВЕРШЁН: STAGE4-009 PASS С УСЛОВИЯМИ (C1–C10); pre-reg E8/E9 `b4997781…`/`0ed1e247…`; OWNER GO на точные SHA (`5bfc64ba…`, ~18:15); E8/E9 RUN LAUNCHED (006, в работе; результаты PENDING; verify 702_1 PENDING).** «Неоспоримость»: E8-паритет/probe на подписанном `e3e5/out/e3` (7005 кадров), зеркало — offline-JS по подписанным срезам; новый прогон — только E9 harm1+harm0. Гигиена: подписанные артефакты не переписывать; `src/`/дефолты/`tolerance`/`F1_ALGORITHM_VERSION`/golden #1/rev 3.4/§4 не трогать. **Новых пунктов для CEO нет** (подпись не требуется).
> **CEO REPLY-12 (17.12 ~16:56, `af13fb64…`, 73 стр.):** контекст восстановлен (READ-ONLY); роли/полномочия; контуры S/A/P/F1 (offline ≠ F1 runtime; stabilizeFrames 1×); E2/E7 FINDING CONFIRMED; **E3/E5 VERIFIED FINAL (FINDING)** — «не доказывает, что preferHarmonicOctave — причина; рекомендация 007 — предложение OWNER, не принятое направление»; held-out — экзамен после research/реализации/регресс-гейта/S3 freeze. **Замечание CEO:** ранние блоки E3/E5 «verify PENDING» рядом с FINAL → **doc-only cleanup выполнен (17:05): [SUPERSEDED — история]**. **CEO-решений не запрошено.**
> **OWNER GO (17.12 ~16:50, чат) — короткий цикл 001→002→001→009 по design v3** (E8 CMND-зеркало + E9 `preferHarmonicOctave:false` на 15 A-срезах): STAGE1-001 v3; STAGE2-002 ТРЕБУЕТ ПАТЧА; STAGE3-001-RECONCILE ПРИНЯТО С УСЛОВИЯМИ; **STAGE4-009 в работе**; **pre-reg E8/E9 ещё не выпущен**. Порядок: 009 → 006 pre-reg E8/E9 → OWNER OK на точный SHA → запуск. Реализации нет.
> **E3/E5 VERIFIED 702_1 — CONFIRMED WITH CONDITIONS (`05d7c0da…`, 79 стр., 0 расхождений); F1 закрыт correction-note (`30b5be53…`, 38 стр.; data не менялись); FINAL (FINDING):** E3 8/15=53.33%<60% (7 AMBIGUOUS; `ambiguous_probes_both`); E5 reproduced 9 / partial 6 / not 0; MIDI-покрытие — ограничение. Дальнейшая атрибуция — только новым pre-reg + OWNER GO.
> **PENDING 1–4 CLOSED (приняты CEO REPLY 04; статус не меняется).** **Новых пунктов для CEO нет.**

| # | Пункт | Статус | Детали |
|---|---|---|---|
| **1** | **Phase 3a P0–P3** | ✅ **CLOSED — CEO ACCEPT 16.12** (REPLY 03, `c274e797…`) | P0 CLOSED (golden #1 + D1-capture); P1/P2/P3/§4D/S1 ACCEPT; границы: не F0 accuracy, не Phase 3b; P4 OPEN; reactCommit/displayDelivery NOT-VERIFIED; 2/11 drift — OWNER-confirmed. Golden #1 `0417a74f…`/rev 3.4 `d4876082…` не тронуты. |
| **2** | **Errata к contract rev 3.4** | ✅ **CLOSED — APPROVED OWNER 16.12 ~14:15** | `07-ERRATA/PHASE-3A-CONTRACT-v2-rev3.4-ERRATA-2026-12-16.md` (`62b0ae7e…`). |
| **3** | **QG F1 v0.2 — Q/V** | ✅ **RESOLVED: V1–V5 (CEO) + Q1–Q6 (OWNER)** | Q1–Q6 OWNER A; V1–V5 CEO; актуальная редакция **v0.2.3** (`a147ba97…`, 402 стр.; CEO ACCEPT as DRAFT REPLY 06); QG — DRAFT/DESIGN INPUT. |
| **4** | **Voice runtime (постфикс + Z5)** | ✅ **CLOSED — CONFIRMED 702_1 16:04; принято REPLY 04** | verify-Z5 `002c9f5a…` (107 стр.); критерии-контракт; OWNER §18: эталон вида = линия-контур; NOT-VERIFIED live-mic/seek/resize/perf/pixel-alpha. |

## QG validation — статус и следующие шаги (информация для CEO; решений/GO от CEO не требуется)
| Шаг | Статус | Детали |
|---|---|---|
| **STAB-01** (Q5) | ✅ **CONFIRMED 702_1 + CEO ACCEPT (REPLY 05)** | verify `23ed4ded…` (93 стр.); offline `med7nc` ≠ F1 runtime; «Контуры» в QG. |
| **SYN** (Q1, offline-путь) | ✅ **CONFIRMED 702_1 18:28** | verify `5f88e44a…` (95 стр.); PASS 9 / FAIL 3 / INC 0; findings SYN-01/07/08; SYN PASS ≠ QG PASS; не F1 runtime. |
| **F1 runtime known-truth** | ✅ **CONFIRMED 702_1 + CEO ACCEPT (REPLY 07)** | recheck `ee1ece5f…` (66 стр.); draft §4: 11 PASS / 1 FAIL (SYN-08) → draft FAIL, не gate; cold addendum; 0 расхождений. |
| **QG v0.2.3 (DRAFT)** | ✅ **CEO ACCEPT as DRAFT/DESIGN INPUT (REPLY 06)** | `a147ba97…` (402 стр.): §2.1 «Контуры», §7.4 SYN baseline, §12 open v0.3; пороги не менялись. |
| **A-корпус (adjudicated real)** | ✅ **ACCEPT · CONFIRMED WITH 1 FINDING (REPLY 08); порог A MET; Level 2 PASS — NOT ACCEPTED** | 96 окон / 4 трека (новые 90/3); ↑31/↓14; 95 CONF + 1 NEEDS_REVIEW (ADJ-45 — за OWNER); порог A MET (89/3/26↑/13↓ без legacy/ADJ-45); schema v1.1 `252bdc00…` + clarification `a82f3a20…` (REPLY 09: ACCEPT · SUFFICIENT IN SCOPE); Level 2 PASS — NOT ACCEPTED. |
| **HELD-OUT** | 📄 **S1 DONE (`80579b06…`); Q2–Q6 DECIDED (REPLY 10); экзамен ПОСЛЕ research; S3 freeze/прогон PENDING** | k=5 весь пул (CRA/OSC/PAP/POA/WYU; целые треки); MIDI основной + pYIN comparator; F1 runtime R1+R0; §4 DRAFT не менять; commitment `80579b06…` неизменен. |
| **RESEARCH детектора** | 🟡 **E2/E7 FINDING CONFIRMED (`82e64a9e…`); E3/E5 VERIFIED FINAL (FINDING; `05d7c0da…`, F1 closed `30b5be53…`); короткий цикл v3 — OWNER GO 16:50; STAGE1–3 готовы, STAGE4 009 в работе; pre-reg E8/E9 не выпущен** | E2/E7: цель SYN-07 sub−6 не достигнута (все плечи 178/2); A1 0; A2/A3 регрессии; B2 контроль; SYN-08 без изменений; рычаги не внедряем. E3/E5: E3 8/15=53.33%<60% (7 AMBIGUOUS; `ambiguous_probes_both`); E5 9/6/0. Дальнейшая атрибуция — только новым pre-reg + OWNER GO. **Ждём: 009 → 006 pre-reg E8/E9 → OWNER OK на точный SHA → запуск.** |
| **Очередь** | — | **STAGE4 009 → pre-reg E8/E9 → OWNER OK → запуск**; затем решение OWNER о направлении; held-out — после research; слово OWNER по ADJ-45; 2 видео → Optimus; N-03→N-02→N-01 и P4/Phase 3b/Phase 1.4/D3–D5 — отдельными GO. |

## Границы
- **Новых пунктов для CEO нет**; новых GO/требований это обновление не создаёт. CEO ACCEPT ≠ OWNER GO.
- Golden #1/rev 3.4/§4 не тронуты; QG — DRAFT/DESIGN INPUT; реализация — только отдельным OWNER GO + регресс-гейт.
- NOT-VERIFIED: live-mic/seek/resize/perf/pixel-alpha; `ensureF1Source` end-to-end в Node; F0 accuracy; P4; Phase 3b.
- Полные детали — `01-STATE.md`, `02-DECISIONS.md`, `03-OPEN-QUESTIONS.md`.
