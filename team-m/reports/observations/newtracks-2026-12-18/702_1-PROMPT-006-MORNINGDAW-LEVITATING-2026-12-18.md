# ПРОМТ ДЛЯ 006 · MORNINGDAW-AUX-05 · Dua Lipa — Levitating · 2026-12-18

**Кому:** 006 · **От:** 702_1 через OWNER/007 · **Режим:** read-only для `src/`; commit/push нет; A/held-out/golden/rev3.4/§4 не трогать; `OWNER_CONFIRMED` не присваивать.
**Смысл:** OWNER выгрузил из MorningDaw скриншоты контура для Levitating. Разобрать как `aux_view` / `pseudo_reference` — НЕ ground truth, НЕ канон, НЕ `ref_run/ref_kinds`.

## ВАЖНО: в папке нет MIDI

`C:\Users\nikit\Downloads\Dua Lipa feat. DaBaby - Levitating\` сейчас содержит: `MorningDaw_*.png` (7 шт.), `Dua Lipa feat. DaBaby - Levitating_vocals.mp3`, `.mp3`, `export.json`, `lyrics.txt`, `cover.jpg`, `stems/`. **Файла `.mid` нет.**
- Если MIDI не появится до запуска: `midi_status = NOT_AVAILABLE`, intake/SHA + просмотр 7 PNG, без offset и сравнения; отчёт с явным `MIDI NOT_AVAILABLE`; STOP.
- Если OWNER добавит `*_vocals Melody*.mid` — выполни полный протокол ниже.

## Шаг 1 — intake + SHA

1. Создай `team-m/reports/observations/newtracks-2026-12-18/morningdaw/DuaLipa-Levitating/`.
2. Скопируй туда: MIDI (если есть), 7 PNG, `export.json`, `lyrics.txt` (mp3/cover/stems не копируй — SHA+путь).
3. `MANIFEST.json`: `path, source_path, type, size, sha256, mtime`; статус `AUX_VIEW_PSEUDO_REFERENCE`; note «MorningDaw export, not ground truth; not for canonical ref metrics»; `midi_status: PRESENT|NOT_AVAILABLE`.
4. Проверь: SHA `Dua Lipa feat. DaBaby - Levitating_vocals.mp3` совпадает с `vocalsSha256` F1-записи Levitating (`raw/f1-contour-DuaLipa-Levitating.json`)? Запиши да/нет.

## Шаг 2 — MIDI (только если PRESENT)

5. `vj_metric_v2.smf_notes(path)` → `(s, e, midi, vel)`; отчёт: число нот, min start/max end, длительность MIDI vs аудио 203.1 с, PPQ/темп, min/max/median midi, длительности min/med/max, число нот <0.15 с; UI «Нот: N» vs MIDI (если видно на скринах).
6. Offset MIDI↔аудио: медиана разности start ближайших нот к contour notes (pitch-matched ±2 пт и без pitch), первая нота vs первое voiced, конец MIDI vs 203.1 с; `offset_ms` и метод, без подгонки.

## Шаг 3 — сверка с нашими 13 событиями (только если MIDI PRESENT)

Наши события (`raw/pitchline-bounces-DuaLipa-Levitating-2026-12-18.json`, SHA `42ebb51a…`; 13 событий / 7 серий):
E1 `15.040–15.061 ↓` frame (run 47, ctx [59,59]) S1;
E2 `16.256–16.341 ↓` frame (run 50, ctx [62,62]) S1;
E3 `17.835–17.920 ↓` frame (run 54, ctx [66,66]) S1;
E4 `50.240–50.304 ↑` seg (run 76.842, ctx [64.039,64.048]) S2;
E5 `112.384–112.427 ↓` frame (run 50, ctx [62,62]) S3;
E6 `114.133–114.133 ↑` frame (run 76, ctx [64,64]) S3;
E7 `115.499–115.563 ↑` seg (run 76.458, ctx [64.123,64.069]) S3;
E8 `153.920–153.941 ↑` seg (run 82.871, ctx [69.968,70.795]) S4;
E9 `154.283–154.283 ↑` frame (run 83, ctx [71,71]) S4;
E10 `154.709–154.752 ↓` frame (run 71, ctx [83,83]) S4;
E11 `160.320–160.341 ↑` frame (run 59, ctx [47,47]) S5;
E12 `175.723–175.808 ↑` seg (run 70.688, ctx [58.974,57.775]) S6;
E13 `186.240–186.261 ↑` seg (run 75.271, ctx [62.021,63.963]) S7.
Серии: S1×3 (15.0–17.9), S2×1, S3×3 (112.4–115.6), S4×3 (153.9–154.8), S5×1, S6×1, S7×1.

Для каждого события:
- ноты MorningDaw, пересекающие `[tStart−0.1, tEnd+0.1]` (+ ближайшая к середине);
- `midi, delta_to_run, delta_to_ctx, границы, cov_run, cov_ctx`;
- классификация строго AUX: `aux_note_at_run` / `aux_continuous_ctx` / `aux_gap` / `aux_other` (cov_ctx <0.8);
- **никаких вердиктов** REAL_SHIFT/ERROR; статус `AUX_OBSERVATION`.
Выход: `morningdaw/DuaLipa-Levitating/morningdaw-compare-Levitating-2026-12-18.json` + таблица в MD.

## Шаг 4 — скриншоты (всегда)

7. Все 7 PNG — в MANIFEST с SHA; если видишь изображения — коротко опиши каждый (шкала времени, окно, что видно; покрывает ли S1 15–18 с, S3 112–115.6 с, S4 153.9–154.8 с); если нет — `visual_review: 702_1/OWNER`.

## Шаг 5 — отчёт

`team-m/reports/observations/newtracks-2026-12-18/006-MORNINGDAW-AUX-05-LEVITATING-2026-12-18.{md,json}` + копии в outbox и `beLive-bridge/board/006/`; 007 ≤15 строк.
Статус: `AUX_VIEW / OBSERVATION`; `ref_run/ref_kinds = NOT_AVAILABLE`; `vj_metric_v2.py` / `vj_newtrack_check.py` не менять; STOP после отчёта.
