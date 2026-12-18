# ПРОМТ ДЛЯ 006 · MORNINGDAW-AUX-04R · Amy Winehouse — Back To Black (MIDI ЕСТЬ) · 2026-12-18

**Кому:** 006 · **От:** 702_1 через OWNER/007 · **Режим:** read-only для `src/`; commit/push нет; A/held-out/golden/rev3.4/§4 не трогать; `OWNER_CONFIRMED` не присваивать.
**Смысл:** OWNER добавил MIDI MorningDaw в папку Back To Black. Полный AUX-протокол: intake/SHA, MIDI-разбор, offset, сверка 44 событий, скриншоты. Данные — `aux_view` / `pseudo_reference`: НЕ ground truth, НЕ канон, НЕ `ref_run/ref_kinds`.

## Вход (папка OWNER)

`C:\Users\nikit\Downloads\Amy Winehouse - Back To Black\`:
- `Amy Winehouse - Back To Black_vocals Melody - Amy Winehouse - Back To Black_vocals Melody.mid` (MIDI из MorningDaw, 4203 Б, добавлен 20:20);
- `MorningDaw_*.png` — 4 скриншота контура;
- `Amy Winehouse - Back To Black_vocals.mp3`, `.mp3`, `export.json`, `lyrics.txt`, `cover.jpg`, `stems/`.

## Шаг 1 — intake + SHA

1. Каталог: `team-m/reports/observations/newtracks-2026-12-18/morningdaw/AmyWinehouse-BackToBlack/` (уже есть от AUX-04 без MIDI — **обнови**: добавь MIDI, пересчитай `MANIFEST.json`, статус `midi_status: PRESENT`, версия `AUX-04R`; старые SHA PNG сохрани).
2. Скопируй MIDI, 4 PNG, `export.json`, `lyrics.txt` (mp3/cover/stems не копируй — SHA+путь).
3. `MANIFEST.json`: `path, source_path, type, size, sha256, mtime`; статус `AUX_VIEW_PSEUDO_REFERENCE`; note «MorningDaw export, not ground truth; not for canonical ref metrics»; `midi_status: PRESENT`.
4. Проверь: SHA `Amy Winehouse - Back To Black_vocals.mp3` совпадает с `vocalsSha256` F1-записи Back To Black (`raw/f1-contour-AmyWinehouse-BackToBlack.json`)? Запиши да/нет.

## Шаг 2 — MIDI-разбор (без правок)

5. `vj_metric_v2.smf_notes(path)` → `(s, e, midi, vel)`; отчёт: число нот, min start / max end, длительность MIDI vs аудио 241.3 с, PPQ/темп (`parse_smf`), min/max/median midi, длительности min/med/max, число нот <0.15 с; **отдельно отметь очень короткие ноты** (если min duration <0.02 с — сколько таких, где); UI «Нот: 428» vs MIDI (зафиксируй расхождение).
6. Offset MIDI↔аудио: медиана разности start ближайших нот к contour notes (pitch-matched ±2 пт и без pitch), первая нота vs первое voiced, конец MIDI vs 241.3 с; `offset_ms` и метод, без подгонки.

## Шаг 3 — сверка с нашими 44 событиями (AUX)

Наши события: **читать из файла** `raw/pitchline-bounces-AmyWinehouse-BackToBlack-2026-12-18.json` (SHA `7e15815a…`; 44 события / 20 серий; поля `id, series, tStart, tEnd, durationMs, frames, direction, source, runMed, ctx`).
Ориентир по сериям: S13×7 (114.1–117.9), S18×7 (195.4–200.6), S14×6 (122.0–126.1), S7×3 (54.0–57.0), S20×3 (233.2–233.5), остальные ×1–2.
Для каждого из 44 событий:
- ноты MorningDaw, пересекающие `[tStart−0.1, tEnd+0.1]` (+ ближайшая к середине);
- `midi, delta_to_run, delta_to_ctx, границы, cov_run, cov_ctx`;
- классификация строго AUX: `aux_note_at_run` (нота в пределах ±1 пт от run, cov_run ≥0.15) / `aux_continuous_ctx` (cov_ctx ≥0.8, ноты на высоте run нет) / `aux_gap` (пересекающих нот нет) / `aux_other` (остальное);
- **никаких вердиктов** REAL_SHIFT/ERROR; статус `AUX_OBSERVATION`.
Выход: `morningdaw/AmyWinehouse-BackToBlack/morningdaw-compare-BackToBlack-2026-12-18.json` + сводная таблица (по сериям + список всех 44 событий) в MD.
Отдельно посчитай счётчики классов и разбивку по направлению (up/down) и по сериям — что преобладает.

## Шаг 4 — скриншоты

7. Все 4 PNG — в MANIFEST с SHA; если видишь изображения — коротко опиши каждый (шкала времени, окно, что видно; покрывает ли S13/S14/S18); если нет — `visual_review: 702_1/OWNER`.

## Шаг 5 — отчёт

`team-m/reports/observations/newtracks-2026-12-18/006-MORNINGDAW-AUX-04R-BACKTOBLACK-2026-12-18.{md,json}` + копии в outbox и `beLive-bridge/board/006/`; 007 ≤15 строк.
Статус: `AUX_VIEW / OBSERVATION`; `ref_run/ref_kinds = NOT_AVAILABLE`; `vj_metric_v2.py` / `vj_newtrack_check.py` не менять; STOP после отчёта.
