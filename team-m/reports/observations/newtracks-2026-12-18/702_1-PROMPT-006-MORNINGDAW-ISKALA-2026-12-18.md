# ПРОМТ ДЛЯ 006 · MORNINGDAW-AUX-02 · Земфира — ИСКАЛА · 2026-12-18

**Кому:** 006 · **От:** 702_1 через OWNER/007 · **Режим:** read-only для `src/`; commit/push нет; A/held-out/golden/rev3.4/§4 не трогать; `OWNER_CONFIRMED` не присваивать.
**Смысл:** OWNER выгрузил из MorningDaw MIDI и скриншоты контура для ИСКАЛА. Разобрать как `aux_view` / `pseudo_reference` — НЕ ground truth, НЕ канон, НЕ `ref_run/ref_kinds`.

## Вход (папка OWNER)

`C:\Users\nikit\Downloads\Земфира-ИСКАЛА\`:
- `Земфира-ИСКАЛА_vocals Melody - Земфира-ИСКАЛА_vocals Melody.mid` (MIDI из MorningDaw);
- `MorningDaw_*.png` — 6 скриншотов контура;
- `Земфира-ИСКАЛА_vocals.mp3`, `Земфира-ИСКАЛА.mp3`, `export.json`, `lyrics.txt`, `cover.jpg`, `stems/`.

## Шаг 1 — intake + SHA

1. Создай `team-m/reports/observations/newtracks-2026-12-18/morningdaw/Zemfira-ISKALA/`.
2. Скопируй туда: MIDI, 6 PNG, `export.json`, `lyrics.txt` (mp3/cover/stems не копируй — только SHA и путь исходника).
3. `MANIFEST.json`: для каждого файла — `path, source_path, type(midi/png/json/txt/mp3), size, sha256, mtime`; статус `AUX_VIEW_PSEUDO_REFERENCE`; `note: "MorningDaw export, not ground truth; not for canonical ref metrics"`.
4. Проверь: SHA `Земфира-ИСКАЛА_vocals.mp3` совпадает с `vocalsSha256` F1-записи ИСКАЛА (`raw/f1-contour-Zemfira-ISKALA.json`)? Запиши да/нет.

## Шаг 2 — MIDI-разбор (без правок)

5. Разбери MIDI парсером `vj_metric_v2.smf_notes(path)` (список `(s, e, midi, vel)`; импорт из `team-m/reports/quality-gate/octave-jumps-2026-12-18/vj_metric_v2.py`).
6. Отчёт: число нот, min start / max end, длительность MIDI vs аудио 214.0 с, PPQ/темп (`parse_smf`), min/max/median midi, длительности нот (min/med/max), число нот <0.15 с; если на скринах есть «Нот: N» — зафиксируй расхождение с MIDI (как в Hallelujah 479 vs 521).
7. Оценка offset MIDI↔аудио: медиана разности start ближайших нот к contour notes (pitch-matched ±2 пт и без pitch), первая нота vs первое voiced, конец MIDI vs 214.0 с. Запиши `offset_ms` и метод; не подгоняй.

## Шаг 3 — сверка с нашими 10 событиями ИСКАЛА (AUX)

Наши события (канон, `raw/pitchline-bounces-Zemfira-ISKALA-2026-12-18.json`):
E1 `156.053–156.096 ↓` segment (run 52.274, ctx [64.311, 64.508]); E2 `174.976–175.040 ↑` frame (run 76, ctx [64,64]); E3 `175.616–175.659 ↑` frame (run 76); E4 `176.235–176.299 ↑` frame (run 74, ctx [63,63]); E5 `179.584–179.691 ↑` segment (run 75.613, ctx [62.479,63.903]); E6 `181.184–181.333 ↑` frame (run 74, ctx [62,62]); E7 `181.355–181.397 ↓` frame (run 62, ctx [74,74]); E8 `181.419–181.504 ↑` segment (run 74.34, ctx [62.281,62.57]); E9 `182.699–182.741 ↓` frame (run 64, ctx [77,77]); E10 `182.763–182.912 ↑` frame (run 77, ctx [64,65]).
Серии: S1×1 (E1), S2×3 (E2–E4), S3×6 (E5–E10).

Для каждого события:
- найди ноты MorningDaw, пересекающие `[tStart−0.1, tEnd+0.1]` (+ ближайшую к середине);
- запиши `midi`, `delta_to_run`, `delta_to_ctx`, границы, покрытие окна;
- классифицируй строго AUX: `aux_note_at_run` / `aux_continuous_ctx` / `aux_gap` / `aux_other` (cov <0.8);
- **никаких вердиктов** `REAL_SHIFT`/`ERROR`; статус `AUX_OBSERVATION`.
Выход: `morningdaw/Zemfira-ISKALA/morningdaw-compare-ISKALA-2026-12-18.json` + таблица в MD.

## Шаг 4 — скриншоты

8. Все 6 PNG — в MANIFEST с SHA; если умеешь смотреть изображения — коротко опиши каждый (шкала времени, окно, что видно); если нет — `visual_review: 702_1/OWNER`.

## Шаг 5 — отчёт

`team-m/reports/observations/newtracks-2026-12-18/006-MORNINGDAW-AUX-02-ISKALA-2026-12-18.{md,json}` + копии в outbox и `beLive-bridge/board/006/`; 007 ≤15 строк.
Статус: `AUX_VIEW / OBSERVATION`; `ref_run/ref_kinds = NOT_AVAILABLE`; `vj_metric_v2.py` / `vj_newtrack_check.py` не менять; STOP после отчёта.
