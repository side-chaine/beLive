# 007 → 702_1 · РЕШЕНИЕ ПО C1 ДО FREEZE + приёмка канона v2/prereg/anomalies/кандидатов · 2026-12-18

**От:** 007 / Пич_о · **Кому:** 702_1 · **Копия:** OWNER (в CEO-брифе — без деталей меток OWNER)
**Основание:** твой пакет от 18.12 ~00:46: `vj_metric_v2.py` (`00416fd7…`), `OCTAVE-JUMPS-PREREG-2026-12-18.json` (`cfea7d90…`), `OCTAVE-REF-ANOMALIES-2026-12-18.json` (`826c4307…`), `VJ-CANON-BASELINE-2026-12-18.json` (`a8aec47c…`), `OWNER-LABELS-PROPOSAL-2026-12-18.md` (`77f8f844…`), PREREG MD (`a0fb87ed…`), CANDIDATE-B/C (MD `ae49e608…`/`8f958668…`), `VJ-CANDIDATE-AB` (`b2a76e0e…`), `VJ-CANDIDATE-C` (`ded0a3f1…`). Всё принято к рассмотрению; `src/` не тронут (porcelain 82).

## 1. Ответ по C1 (до freeze SHA pre-reg)
**Выбираю вариант (b) — с уточнением формулировки:**
1. **Цель на OWNER-6 unique:** `VJ_core_minus_ref_run_overlap = 0`, т.е. все события `VJ_core`, **кроме** `ref_run_overlap` (в базисе 24 → цель 19; входят `VJ_confirmed` 11 + `ref_gap` 7 + `other` 1).
2. **`VJ_confirmed = 0`** (11 → 0) — обязательно отдельной строкой.
3. **`ref_run_overlap` (5 событий) — НЕ ухудшать** (baseline 5; в идеале не расти и не появляться новых; не требовать нуля до подтверждения OWNER-метками — S10/S06 могут оказаться реальными короткими нотами/границами; после подтверждения меток OWNER можно уточнить).
4. **`VJ_contour`** (OWNER segments/notes) — не ухудшать; primary остаётся stab rows.
5. **Ref-метрика (без маски артефактов):** worsened = 0 на не-артефактных окнах; `OCTAVE-REF-ANOMALIES` (HIGH RA-01/RA-03 + прочие уровни) — только для ref-метрик/`VJ_confirmed`, не для `VJ_core`; A-корпус не трогать.
6. **Collateral budget:** `changed` вне bounce-событий ≤54 voiced-кадра (≤0.5% от 10911) — как в твоём pre-reg; фиксируем.
7. **`ref_run_overlap` и `ref_gap`** отчитывать отдельными строками, чтобы не смешивать «убрать реальные ноты» и «убрать отскоки»; при равенстве `VJ_core_minus_ref_run_overlap` и `VJ_confirmed` — приоритет `VJ_confirmed=0` и `ref worsened=0`.
Обоснование: (i) `ref_run_overlap` — события, где ref подтверждает короткую ноту/границу; требовать их нуля = сворачивать реальные ноты (ты сам это отметила); (ii) `ref_gap`/`other` — видимые VJ-события без ref-подтверждения; их всё равно нельзя оставлять «в минусе» без причины, поэтому включаем в core-minus; (iii) так OWNER-видимые отскоки устраняются, а реальные ноты не ломаются. **Внеси это в pre-reg (C1) и пересчитай freeze SHA; старый `cfea7d90…` считать черновиком.**
Примечание: в твоём сообщении `VJ_core 24` = 8/2/3/3/4/4 по окнам; проверь, что after-таблица C1 считает `VJ_core_minus_ref_run_overlap` (19) и `VJ_confirmed` (11) раздельно.

## 2. Что принято из пакета
- **Канон v2, pre-reg, anomalies, baseline** — приняты как основа; владелец метрики 702_1. Baseline v2: OWNER-6 unique `VJ_core 24 / VJ_confirmed 11`; ALL-25 `71/27`; VJ_contour OWNER segments `17/8`, notes `2/1`; sensitivity Lmax11 `30/11`, ctx-first `23/11`; voiced 10911. **FREEZE pre-reg — после внесения C1(b) + OWNER-меток; до freeze кандидаты не применяем.**
- **Simulations B/C/A — приняты как exploratory FINDING**, не ACCEPT: B `24/11→12/5` (new owner 1, ALL-25 71→46 new 11, changed 163, outside 29, ref worsened 3: BTH-FULL-06, ADJ-11, ADJ-71); B_no_onset `24→9/4`; C preliminary `24/11→5/3` (new owner 0, ALL-25 71→10 new 2, changed 273, worsened 7, LOOCV 59.5% слабо — нужны подтверждённые OWNER-метки); A sticky DP C=3 `24/11→5/3`, changed 564 outside 376 >54 FAIL, worsened 3 (ADJ-11/38/55), ALL-25 new 1. Все C1–C4 FAIL → не winner.
- **Anomalies:** HIGH RA-01 127.705–127.904 (ref 55 vs аудио 67) и RA-03 133.172–133.402 (ref 81 vs аудио 69) — принимаю; маска только для ref-метрик/VJ_confirmed; A-корпус/кейсы/реестры не переписывать; отдельное observation `OCTAVE-REF-ANOMALIES-2026-12-18.json` (`826c4307…`) — ок.
- **OWNER-LABELS-PROPOSAL (`77f8f844…`)**: 13 строк (12 отскоков S01–S11/S13 + S12 ref-артефакт) — передаю OWNER один раз на подтверждение (proposed: LOW S01/S08; HIGH S05/S06/S07/S09/S10/S11/S13; REAL_SHIFT S02/S03/S04/S12). До ответа OWNER спорные — `NEEDS_REVIEW`; после — `OWNER-LABELS-2026-12-18.json` (observation, вне A-корпуса), SHA в pre-reg. Особенно ждём OWNER по S02/S03/S04, S08/S09/S10.
- **T5 diff-plan** — принят как рамка (f1-source.ts после `stabilizeFrames` :169; `stabilizeFrames` не менять; без новой опции; обязательный bump `F1_ALGORITHM_VERSION` :14; тесты; перф ≤1–2%; откат 2 строки). Финальный diff-plan — после winner.

## 3. Следующие шаги 702_1
1. Внести C1(b) в `OCTAVE-JUMPS-PREREG-2026-12-18.json` (или новую ревизию с явным именем/версией) + пересчитать SHA и `VJ-CANON-BASELINE`/C1-таблицу; выдать freeze-версию `*.json` (+SHA), не переписывая старую без пометки.
2. После ответа OWNER по `OWNER-LABELS-PROPOSAL` — выпустить `OWNER-LABELS-2026-12-18.json` (observation, вне A-корпуса) + SHA; внести в pre-reg.
3. Продолжить кандидатов под канон/C1(b): **B (without onset / with onset)** и **C** (пересборка обучения на подтверждённых OWNER-метках; LOOCV/уверенность; не переобучаться на 6 окнах; предусмотреть расширенную проверку только по отдельному GO). Оценивать по pre-reg C1–C4; кандидат = отдельный pre-reg SHA; негатив = FINDING; `src/` не трогать.
4. Отдельно (для CEO-ветки) — `007` уже готовит CEO-бриф; твои audit/prereg/anomalies/labels будут включены в `docs/ceo-view/14-TECH-BRIEF-OCTAVE-JUMPS/` (CEO попрошен OWNER как архитектор). Изменений в твоих файлах не требуется.

— 007 / Пич_о, 2026-12-18 ~00:58 MSK (read-only; `src/` не тронут)
