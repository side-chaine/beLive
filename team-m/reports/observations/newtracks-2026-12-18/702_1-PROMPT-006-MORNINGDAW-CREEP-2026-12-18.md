# ПРОМТ ДЛЯ 006 · MORNINGDAW-AUX-03 · Radiohead — Creep · 2026-12-18

**Кому:** 006 · **От:** 702_1 через OWNER/007 · **Режим:** read-only для `src/`; commit/push нет; A/held-out/golden/rev3.4/§4 не трогать; `OWNER_CONFIRMED` не присваивать.
**Смысл:** OWNER выгрузил из MorningDaw MIDI и скриншоты контура для Creep. Разобрать как `aux_view` / `pseudo_reference` — НЕ ground truth, НЕ канон, НЕ `ref_run/ref_kinds`.

## Вход (папка OWNER)

`C:\Users\nikit\Downloads\Radiohead-Creep\`:
- `Radiohead-Creep_vocals Melody - Radiohead-Creep_vocals Melody.mid` (MIDI из MorningDaw);
- `MorningDaw_*.png` — 4 скриншота контура;
- `Radiohead-Creep_vocals.mp3`, `Radiohead-Creep.mp3`, `export.json`, `lyrics.txt`, `cover.jpg`, `stems/`.

## Шаг 1 — intake + SHA

1. Создай `team-m/reports/observations/newtracks-2026-12-18/morningdaw/Radiohead-Creep/`.
2. Скопируй туда: MIDI, 4 PNG, `export.json`, `lyrics.txt` (mp3/cover/stems не копируй — только SHA и путь исходника).
3. `MANIFEST.json`: для каждого файла — `path, source_path, type(midi/png/json/txt/mp3), size, sha256, mtime`; статус `AUX_VIEW_PSEUDO_REFERENCE`; `note: "MorningDaw export, not ground truth; not for canonical ref metrics"`.
4. Проверь: SHA `Radiohead-Creep_vocals.mp3` совпадает с `vocalsSha256` F1-записи Creep (`raw/f1-contour-Radiohead-Creep.json`)? Запиши да/нет.

## Шаг 2 — MIDI-разбор (без правок)

5. Разбери MIDI парсером `vj_metric_v2.smf_notes(path)` (список `(s, e, midi, vel)`; импорт из `team-m/reports/quality-gate/octave-jumps-2026-12-18/vj_metric_v2.py`).
6. Отчёт: число нот, min start / max end, длительность MIDI vs аудио 238.6 с, PPQ/темп (`parse_smf`), min/max/median midi, длительности min/med/max, число нот <0.15 с; если на скринах есть «Нот: N» — зафиксируй расхождение с MIDI.
7. Оценка offset MIDI↔аудио: медиана разности start ближайших нот к contour notes (pitch-matched ±2 пт и без pitch), первая нота vs первое voiced, конец MIDI vs 238.6 с. Запиши `offset_ms` и метод; не подгоняй.

## Шаг 3 — сверка с нашими 27 событиями Creep (AUX)

Наши события (канон, `raw/pitchline-bounces-Radiohead-Creep-2026-12-18.json`):
E1 `73.131–73.216 ↑` seg (run 70.487, ctx [57.672,59.228]) S1;
E2 `131.755–131.797 ↓` frame (run 39, ctx [52,51]) S2;
E3 `136.000–136.085 ↑` seg (run 69.432, ctx [58.205,58.379]) S3;
E4 `136.107–136.149 ↓` frame (run 58, ctx [69,71]) S3;
E5 `136.171–136.320 ↑` frame (run 71, ctx [58,59]) S3;
E6 `136.469–136.491 ↑` frame (run 71.5, ctx [59,59]) S3;
E7 `136.619–136.683 ↑` frame (run 72, ctx [59,59]) S3;
E8 `136.704–136.768 ↓` frame (run 59, ctx [72,71]) S3;
E9 `145.173–145.237 ↓` frame (run 62, ctx [74,74]) S4;
E10 `145.259–145.387 ↑` frame (run 74, ctx [62,61.5]) S4;
E11 `145.899–145.963 ↑` seg (run 73.215, ctx [60.632,60.579]) S4;
E12 `170.027–170.176 ↓` frame (run 67, ctx [79,79]) S5;
E13 `170.197–170.325 ↑` frame (run 79, ctx [67,67]) S5;
E14 `170.347–170.496 ↓` frame (run 67, ctx [79,79]) S5;
E15 `170.517–170.581 ↑` frame (run 79, ctx [67,67]) S5;
E16 `171.264–171.328 ↑` frame (run 79, ctx [67,67]) S5;
E17 `172.075–172.160 ↓` frame (run 66, ctx [78,78]) S5;
E18 `179.947–179.968 ↑` frame (run 79.5, ctx [69,67]) S6;
E19 `180.075–180.181 ↑` frame (run 80, ctx [67,67]) S6;
E20 `180.203–180.267 ↓` frame (run 67, ctx [80,80]) S6;
E21 `180.288–180.373 ↑` frame (run 80, ctx [67,67]) S6;
E22 `180.651–180.693 ↑` frame (run 79, ctx [67,67]) S6;
E23 `181.525–181.568 ↓` frame (run 66, ctx [79,78]) S6;
E24 `181.589–181.675 ↑` frame (run 78, ctx [66,66]) S6;
E25 `182.123–182.251 ↑` frame (run 79, ctx [66,67]) S6;
E26 `187.733–187.776 ↓` frame (run 43, ctx [55,55]) S7;
E27 `215.147–215.189 ↓` frame (run 40, ctx [51,51]) S8.
Серии: S1×1, S2×1, S3×6 (136.0–136.8), S4×3 (145.2–146.0), S5×6 (170.0–172.2), S6×8 (179.9–182.3), S7×1, S8×1.

Для каждого события:
- найди ноты MorningDaw, пересекающие `[tStart−0.1, tEnd+0.1]` (+ ближайшую к середине);
- запиши `midi`, `delta_to_run`, `delta_to_ctx`, границы, покрытие окна;
- классифицируй строго AUX: `aux_note_at_run` / `aux_continuous_ctx` / `aux_gap` / `aux_other` (cov <0.8);
- **никаких вердиктов** `REAL_SHIFT`/`ERROR`; статус `AUX_OBSERVATION`.
Выход: `morningdaw/Radiohead-Creep/morningdaw-compare-Creep-2026-12-18.json` + таблица в MD.

## Шаг 4 — скриншоты

8. Все 4 PNG — в MANIFEST с SHA; если умеешь смотреть изображения — коротко опиши каждый (шкала времени, окно, что видно); если нет — `visual_review: 702_1/OWNER`.

## Шаг 5 — отчёт

`team-m/reports/observations/newtracks-2026-12-18/006-MORNINGDAW-AUX-03-CREEP-2026-12-18.{md,json}` + копии в outbox и `beLive-bridge/board/006/`; 007 ≤15 строк.
Статус: `AUX_VIEW / OBSERVATION`; `ref_run/ref_kinds = NOT_AVAILABLE`; `vj_metric_v2.py` / `vj_newtrack_check.py` не менять; STOP после отчёта.
