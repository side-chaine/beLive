# 702_1 · OCTAVE-JUMPS · CANDIDATE B (note-segment confidence/onset) + A comparison · 2026-12-18

**От:** 702_1 (read-only simulation) · **Кому:** 007 / OWNER · **Копия:** 006
**Канон:** `OCTAVE-JUMPS-PREREG-2026-12-18.json` SHA `cfea7d90…`; `vj_metric_v2.py` SHA `00416fd7…`; маска `OCTAVE-REF-ANOMALIES-2026-12-18.json` SHA `826c4307…`. Симуляция — offline, `src/` не тронут; A-корпус/реестры/held-out не тронуты.
**Статус:** **FINDING** — ни B, ни A не проходят критерии ACCEPT; `src/` не менять.

## 1. Спецификация B (как симулировано)
- Вход: stab rows продукта (`out/base/.../stab-rows.json`).
- Сегменты: `buildContour`-replica (`jumpCents=300`, `confirmFrames=2`, `gapBreakMs=1.5 hop`, `minNoteMs=6 hop`), т.е. те же сегменты, что видит контур.
- Для каждого короткого сегмента `n ≤ 11` кадров (0.25 с, существующая `maxLenSec`):
  * соседи до/после существуют, пауза ≤1 кадра, длина соседей ≥3;
  * `|prevMed − nextMed| ≤ 2`, `|segMed − ctx| ∈ [11,13]`, `pc_delta ≤ 1`;
  * confidence-взвешенная доля сегмента `w_seg / (w_prev+w_seg+w_next) < 0.25`, где `w_i = Σ max(0.05, 1−depth)`;
  * onset-гейт: на входе/выходе сегмента нет скачка rms (правило: `rms_after > 1.5·rms_before`, или `before<0.012 & after≥0.012`, или `after−before > 0.05`); без гейта — вариант `B_no_onset`;
  * сдвиг всех кадров сегмента на ±12 (к октаве контекста).
- Параметры B (11 кадров, 0.25, onset 1.5/0.05) — фиксированные, не подбирались по окнам; это первый прогон по канону.

## 2. Результаты по канону v2
| метрика | baseline | **B (onset gate)** | B_no_onset | **A (sticky DP C=3)** |
|---|---|---|---|---|
| OWNER-6 unique VJ_core | 24 | **12** | 9 | **5** |
| OWNER-6 unique VJ_confirmed | 11 | **5** | 4 | **3** |
| OWNER new VJ_core | — | **1** (63.885 n1 79) | 1 | **0** |
| ALL-25 unique VJ_core / confirmed | 71 / 27 | **46 / 14** | 41 / 12 | **13 / 7** |
| ALL-25 new VJ_core | — | **11** | 11 | **1** |
| changed total (inside / outside bounce) | — | **163 (134 / 29)** | 188 (159 / 29) | **564 (188 / 376)** |
| collateral budget ≤54 | — | **PASS (29)** | PASS (29) | **FAIL (376)** |
| ref worsened (slice, mask) | — | **3: BTH-FULL-06, ADJ-11, ADJ-71** | 3: те же | **3: ADJ-11, ADJ-38, ADJ-55** |
| ref fixed | — | 9: 01,02,04,05,07,2M10,ADJ-26,59,93 | 9: те же | 16 |
| VJ_contour OWNER seg core/confirmed | 17 / 8 | **5 / 2** | 1 / 1 | **5 / 2** |
| VJ_contour OWNER notes core/confirmed | 2 / 1 | **1 / 0** | 0 / 0 | **2 / 1** |
| transform time (25 срезов, Python) | — | 29.2 мс | 28.6 мс | 44.3 мс |

**Критерии ACCEPT (pre-reg §accept_criteria):**
- B: C1 FAIL (12≠0), C2 FAIL (new 11), C3 FAIL (confirmed 5), C4 FAIL (ref worsened 3), C5 PASS (29≤54), C6/C7/C8 не применимы (нет src-диффа; perf в норме), C10 не применимо.
- B_no_onset: C1 FAIL (9), C2 FAIL (11), C3 FAIL (4), C4 FAIL (3), C5 PASS.
- A: C1 FAIL (5), C2 FAIL (1), C3 FAIL (3), C4 FAIL (3), C5 FAIL (376).

## 3. Что осталось / почему
- **B (onset gate)** остаток OWNER: `62.84 n3 67↓`, `63.331 n3 67↓`, `63.395 n5 79↑ (ref_run_overlap)`, `63.885 n1 79↑` (новый 1-кадровый артефакт — частичный сдвиг сегмента 63.779–63.885), `83.427 n5 67↑ (ref_gap)`, `84.219 n4 66↑ (ref_gap)`, `90.661 n5 67↑ (VJ_confirmed)`, `93.76 n4 66↑ (ref_gap)`, `94.187 n3 69↑ (ref_gap)`, `117.579 n3 76↑ (ref_gap)`, `125.789 n6 79↑ (ref_run_overlap)`, `126.195 n4 79↑ (VJ_confirmed)`.
- **B** не трогает часть коротких 67-ранов 1:04 (62.84/63.331) — сегментация/onset/доля веса; создаёт 1-кадровый артефакт на границе 63.885; 11 новых событий на 25 срезах; ref worsened на BTH-FULL-06/ADJ-11/ADJ-71 (те же чередования/реальные скачки).
- **A** снимает больше (24→5), но ценой 564 changed (376 вне bounce — бюджет нарушен в 7×) и worsened ADJ-11/38/55; не winner.
- **B_no_onset** сильнее снимает (24→9, contour seg 17→1), но создаёт новый 1-кадровый VJ и worsened те же 3; onset-гейт в текущем виде скорее мешает (не защищает ADJ-11/38/55, т.к. там реальные переходы без rms-скачка).

## 4. Вывод
**FINDING.** B и A по каноническому pre-reg не проходят C1–C4; B укладывается в collateral budget (29≤54) и заметно снижает VJ_core/contour, но остаются 12 VJ_core / 5 confirmed на OWNER-6, 11 новых на 25 срезах и 3 ref-worsened. A — не winner (бюджет 376). Никаких правок `src/`; повторный прогон с новыми параметрами — только новым pre-reg SHA (после OWNER-меток).

## 5. Артефакты
- `VJ-CANDIDATE-AB-2026-12-18.json` SHA `b2a76e0e160fe9842087aba00675caa15fe3d3cc848f6e2916583e393fc94d8e` (полные per-case/remaining/new/criteria).
- Скрипты: `candidate_eval.py` SHA `58dd1aee…`, `candidate_AB.py` SHA `fde95c0d…`; канон `vj_metric_v2.py` SHA `00416fd7…`.
- Read-only: `src/` porcelain 82; A-корпус/реестры/held-out не тронуты.

— 702_1 · 2026-12-18 · FINDING (B/A), read-only.
