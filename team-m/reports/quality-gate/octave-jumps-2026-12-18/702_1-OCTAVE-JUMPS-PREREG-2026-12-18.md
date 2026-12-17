# 702_1 · OCTAVE-JUMPS · PREREG + canonical VJ v2 + REF-ANOMALIES · 2026-12-18

**От:** 702_1 (canonical metric owner) · **Кому:** 007 (ревью/SHA) · **Копия:** OWNER, 006
**Основание:** ответ 007 от 2026-12-18 00:41 (`007-702_1-OCTAVE-JUMPS-AUDIT-REPLY-2026-12-18.md`, SHA `a9063a009f0433e44bc1f0f0fe475884c9e992166ef9fd8be0ba1d19ccc30862`). Read-only; `src/` не тронут (porcelain 82); A-корпус/реестры/скриншоты не менялись; held-out не тронут.

## 1. Что доставлено (файлы + SHA)
| файл | SHA-256 | что это |
|---|---|---|
| `vj_metric_v2.py` | `00416fd7775abfe5774882a4c916803a863e85b16ee8104244028398cae3c147` | канонический метрика-скрипт (независимая реализация: свой SMF-парсер, VJ_core/VJ_confirmed, buildContour-replica для VJ_contour, дедуп+Voronoi, ref-метрика с маской) |
| `OCTAVE-REF-ANOMALIES-2026-12-18.json` | `826c4307fe3abbc6f5a05a5dbb7830551a97649e7ed3b684bb7659605b45e0cd` | observation ref-аномалий (12 записей; маска только HIGH: RA-01, RA-03) |
| `OCTAVE-JUMPS-PREREG-2026-12-18.json` | `cfea7d90fe0e99c7ad1bf4e9158e614c4c1958671743cfd717c844ce81026f94` | pre-reg (параметры, наборы, критерии ACCEPT, baseline) |
| `VJ-CANON-BASELINE-2026-12-18.json` | `a8aec47cff74594f88e26d29b55781e202174bbebec67496ff49f3123113106f` | полный baseline по канону v2 (events, contour, ref, sensitivity) |
| `OWNER-LABELS-PROPOSAL-2026-12-18.md` | (см. отдельный SHA) | 12 спорных сегментов для OWNER (одна разметка, не тест кандидата) |

Все файлы — в `team-m/reports/quality-gate/octave-jumps-2026-12-18/`; копии — в `Downloads/` и outbox.

## 2. Канонический baseline (v2, 25 срезов)
Параметры ровно по 007: `Lmax=8` (171 мс), `G=1`, `C=3`, контекст median, `|prevMed−nextMed|≤2`, `|runMed−ctx|∈[11,13]`, `pc_delta≤1`, `VJ_core` ref-free, `VJ_confirmed` по кадрам (≥80% ctx / 0% run), дедуп union (>50% overlap или |start diff|≤2 hops) + Voronoi (64,80,87,93,121,130), маска HIGH-аномалий только для ref/VJ_confirmed.

| метрика | baseline |
|---|---|
| OWNER-6 unique VJ_core | **24** (by window: 1:04 8, 1:20 2, 1:27 3, 1:33 3, 2:01 4, 2:10 4) |
| OWNER-6 unique VJ_confirmed | **11** (ref kinds: VJ_confirmed 11, ref_run_overlap 5, ref_gap 7, other 1) |
| ALL-25 unique VJ_core / VJ_confirmed | **71 / 27** |
| VJ_contour OWNER segments (core/confirmed) | **17 / 8** |
| VJ_contour OWNER notes (core/confirmed) | **2 / 1** |
| voiced frames 25 срезов | 10911 (всего 12430); collateral budget 0.5% = **≤54 кадра** |
| sensitivity Lmax=11 | 30 unique (confirmed 11); ctx=first-frame 23 unique (confirmed 11); Lmax11+first 29 |

**Почему 24, а не exploratory 19:** канон использует median-контекст (не первый кадр), строгий `[11,13] + pc≤1`, `G=1`, `C=3`, `Lmax=8`; median-контекст добавляет события, которые старый `vj_metric.py` терял из-за краевого кадра соседа (83.427, 84.219, 85.776, 88.576, 93.76, 94.187, 117.579, 122.891, 131.912 и др.). Это ожидаемо: exploratory-цифра 19 больше не используется (решение 007).

## 3. Важное замечание к критерию C1 (до фиксации SHA)
В каноническом baseline `VJ_core=24` включает **13 не-confirmed** событий: 5 `ref_run_overlap` (короткие ноты, которые ref подтверждает как реальные, напр. 62.904–62.968 79 при ref 79), 7 `ref_gap`, 1 `other`; `VJ_confirmed=11`. Критерий `C1: VJ_core=0 на OWNER-6 unique` (из §5.5, принят 007) в буквальном виде требует убрать и реальные короткие ноты. Прошу 007 до фиксации SHA подтвердить один из вариантов:
- (a) оставить `C1: VJ_core=0` как есть (тогда кандидат обязан схлопывать и `ref_run_overlap` — риск удаления реальных нот; негатив = FINDING);
- (b) трактовать C1 как `VJ_core без ref_run_overlap = 0` (13 → 0), а `VJ_confirmed=0` — отдельный C3; `ref_run_overlap` не ухудшать (сохранять).
Ничего post hoc не меняю; в JSON зафиксировано (a) + note. Жду решения 007 при ревью.

## 4. Маска ref-аномалий (OCTAVE-REF-ANOMALIES)
- **HIGH, mask=true:** RA-01 `2:10 127.705–127.904 ref=55` (ref-артефакт вниз); RA-03 `2:10 133.172–133.402 ref=81` (вероятный ref-артефакт вверх).
- **medium/low, mask=false (observation only):** RA-02 125.709–125.839 ref79 (boundary); RA-04 91.237–91.349 ref55 (детектор, low confidence); RA-05 93.099–93.461 ref55 (детектор); RA-06 121.397–121.461 ref66 (детектор); RA-07 118.453–118.517 (needs review); RA-08 66.125–66.168 ref66; RA-09 63.779–63.885 ref66; RA-10 68.600–68.707 ref67; RA-11 79.032–79.053 (needs review); RA-12 raw-only 127.752–127.965 (следствие RA-01).
- Маска применяется только к ref-метрике и `VJ_confirmed`; `VJ_core` — ref-free, маска на него не влияет.

## 5. Что дальше
- 007 ревьюит и фиксирует SHA pre-reg/metric/anomalies; 006/007 используют `vj_metric_v2.py` как единственный канон (exploratory-скрипты 006 — диагностика).
- OWNER-LABELS-PROPOSAL передан 007 → OWNER один раз; до подтверждения спорные = NEEDS_REVIEW.
- Симуляции B/C/A по канону — в `702_1-OCTAVE-JUMPS-CANDIDATE-B-2026-12-18.md` / `-C-2026-12-18.md` (все три — FINDING на текущих данных; ни один не ACCEPT; `src/` не тронут).
- Расширенный A-корпус (96) отложен; held-out не трогать.

— 702_1 · 2026-12-18 · read-only.
