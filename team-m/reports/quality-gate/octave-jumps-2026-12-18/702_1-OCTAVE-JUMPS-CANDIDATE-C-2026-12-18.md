# 702_1 · OCTAVE-JUMPS · CANDIDATE C (multi-candidate CMND + harmonic/ACF classifier) — PRELIMINARY · 2026-12-18

**От:** 702_1 (read-only simulation) · **Кому:** 007 / OWNER · **Копия:** 006
**Канон:** `OCTAVE-JUMPS-PREREG-2026-12-18.json` SHA `cfea7d90…`; `vj_metric_v2.py` SHA `00416fd7…`; маска `OCTAVE-REF-ANOMALIES-2026-12-18.json` SHA `826c4307…`. `src/` не тронут; A-корпус/реестры/held-out не тронуты.
**Статус:** **FINDING (PRELIMINARY)** — классификатор обучен на **provisional** метках OWNER (OWNER-LABELS-PROPOSAL, ещё не подтверждены OWNER) + A-15 ref; LOOCV слабый; критерии ACCEPT не пройдены. Не ACCEPT; не применять.

## 1. Спецификация C (как симулировано)
- Применяется только к подозрительным кадрам: событиям `VJ_core` (24 OWNER unique / 88 событий на 25 срезах), центральный кадр события.
- Признаки (5, стандартизованы): `e_lower_ratio = E(f/2)/E(f)`, `odd_even_lower = (E(f/2)+E(3f/2)+E(5f/2))/(E(f)+E(2f)+E(3f))`, `acf_ratio_2tau = ACF(2τ)/ACF(τ)`, `cmnd_ratio_2tau = cmnd[2τ]/cmnd[τ]`, `cmnd_ratio_half = cmnd[τ/2]/cmnd[τ]`.
- CMND: своя реализация YIN (D-17-B, `FLOOR_0=1e-4`, `tauMax=min(sr/65, N-2)=738`, `tauMin=max(2,sr/1050)=45`), частичный расчёт до `max(2τ+6)` (эквивалентно полному для этих τ); FFT 2048 Hann 48k; ACF нормированная.
- Классификатор: логистическая регрессия (L2=0.05, lr=0.2, 1500 итераций), порог 0.5 → сдвиг всего run на ±12 к контексту.
- Обучение (37 событий, 25 positives): 15 provisional-меток OWNER (S01–S13 из `OWNER-LABELS-PROPOSAL-2026-12-18.md`; S01 lower→shift, S01 upper 79→keep, S02/S03/S04→keep, S05/S06/S08/S09/S10/S11/S13→shift) + 22 события A-15 (`VJ_confirmed`→shift, `ref_run_overlap`→keep; `ref_gap/other` исключены; артефактов в A-15 нет). Дубликат 125.789/125.792 (два среза) вошёл дважды — отмечено.
- **Это не финальная C:** после подтверждения OWNER меток обучение будет пересобрано на `OWNER-LABELS-2026-12-18.json`; текущий прогон — только проверка масштаба/направления.

## 2. Обучение
- Веса (стандартизованные): `e_lower_ratio −0.110`, `odd_even_lower +0.169`, `acf_ratio_2tau −0.919`, `cmnd_ratio_2tau −0.561`, `cmnd_ratio_half −0.334`, `bias +0.876`.
- Train accuracy: **24/37 (64.9%)**; **LOOCV 22/37 (59.5%)** — слабо, классификатор не устойчив на 37 событиях.
- Время признаков: 37 событий = 1.56 с Python (42 мс/событие); 88 событий 25 срезов = 2.06 с (23 мс/событие). Это Python-прототип; JS-реализация ожидаемо в 10–20× быстрее (~0.1–0.2 с/трек), но перф-бюджет 1–2% нужно мерить в JS/harness до любого GO.

## 3. Результаты по канону v2
| метрика | baseline | **C (preliminary)** |
|---|---|---|
| OWNER-6 unique VJ_core | 24 | **5** |
| OWNER-6 unique VJ_confirmed | 11 | **3** |
| OWNER new VJ_core | — | **0** |
| ALL-25 unique VJ_core / confirmed | 71 / 27 | **10 / 5** |
| ALL-25 new VJ_core | — | **2** |
| changed total (inside / outside bounce) | — | **273 (273 / 0)** |
| collateral budget ≤54 | — | **PASS (0)** |
| ref worsened (slice, mask) | — | **7: BTH-FULL-01, BTH-FULL-05, BTH-FULL-06, BTH-FULL-08, ADJ-11, ADJ-38, ADJ-92** |
| ref fixed | — | 11: 02,03,04,07,2M10,ADJ-26,27,28,55,59,80 |
| VJ_contour OWNER seg core/confirmed | 17 / 8 | **3 / 3** |
| VJ_contour OWNER notes core/confirmed | 2 / 1 | **1 / 1** |
| transform time (25 срезов, Python) | — | 2056.6 мс (88 событий) |

**Критерии ACCEPT:** C1 FAIL (5≠0), C2 FAIL (new 2), C3 FAIL (confirmed 3), C4 FAIL (ref worsened 7), C5 PASS (0≤54); C6–C10 не применимы/не проверялись (нет src-диффа; C — preliminary). Итог: **FINDING**.

**Остаток OWNER:** `62.904 67↓` (ошибочно сдвинут 79→67: p=0.65 при label keep=0 — ложное срабатывание), `63.779 79↑ (VJ_confirmed)`, `83.427 67↑ (ref_gap)`, `84.219 66↑ (ref_gap)`, `121.397 79↑ (VJ_confirmed)` (p=0.45 <0.5 — не сдвинут).
**Новые события (2, all25):** в `VJ-CANDIDATE-C-2026-12-18.json` (поля `new_events`).

## 4. Вывод
**FINDING (PRELIMINARY).** C снижает OWNER VJ_core 24→5 без изменений вне bounce (0 collateral) и без новых событий на OWNER, но: (1) 2 новых события на 25 срезах; (2) 7 ref-worsened (больше, чем у B); (3) ложный сдвиг 62.904 (real 79) из-за слабого классификатора; (4) LOOCV 59.5% на 37 событиях; (5) метки OWNER provisional. C требует: подтверждённых OWNER-меток, пересборки обучения, больше признаков/регуляризации и проверки перф-бюджета в JS; повторный прогон — только с новым pre-reg SHA. Никаких правок `src/`.

## 5. Артефакты
- `VJ-CANDIDATE-C-2026-12-18.json` SHA `ded0a3f186561853a0fd3f9de9c9d54e86abec95176cc0a7875f219def9ed42f` (per-case, training, remaining/new, criteria).
- Скрипт `candidate_C.py` SHA `6c8c6a6022bf57aad1ba4bcba8d7f8ad7e4f2e130cf000e0cbfefb84a14ade69`; `candidate_eval.py` SHA `58dd1aee…`; канон `vj_metric_v2.py` SHA `00416fd7…`.
- Read-only: `src/` porcelain 82; A-корпус/реестры/held-out не тронуты.

— 702_1 · 2026-12-18 · FINDING (C preliminary), read-only.
