# ПРОМТ ДЛЯ 006 · MORNINGDAW-AUX-01 · Jeff Buckley — Hallelujah · 2026-12-18

**Кому:** 006 · **От:** 702_1 через OWNER/007 · **Режим:** read-only для `src/`; commit/push нет; A/held-out/golden/rev3.4/§4 не трогать; `OWNER_CONFIRMED` не присваивать.
**Смысл:** OWNER выгрузил из MorningDaw MIDI и скриншоты контура для Hallelujah. Разобрать как `aux_view` / `pseudo_reference` — НЕ ground truth, НЕ канон, НЕ `ref_run/ref_kinds`.

## Вход (папка OWNER)

`C:\Users\nikit\Downloads\Jeff Buckley - Hallelujah\`:
- `Jeff Buckley - Hallelujah_vocals Melody - Jeff Buckley - Hallelujah_vocals Melody.mid` (MIDI из MorningDaw);
- `MorningDaw_*.png` — 7 скриншотов контура (шкала времени видна: ~3:04–3:36 и т.д.);
- `Jeff Buckley - Hallelujah_vocals.mp3`, `Jeff Buckley - Hallelujah.mp3`, `export.json`, `lyrics.txt`, `stems/`.

## Шаг 1 — intake + SHA

1. Создай `team-m/reports/observations/newtracks-2026-12-18/morningdaw/JeffBuckley-Hallelujah/`.
2. Скопируй туда: MIDI, 7 PNG, `export.json`, `lyrics.txt` (mp3 не копируй — только SHA и путь исходника; vocals.mp3 16 МБ — хэш и путь).
3. `MANIFEST.json`: для каждого файла — `path, source_path, type(midi/png/json/txt/mp3), size, sha256, mtime`; статус `AUX_VIEW_PSEUDO_REFERENCE`; `note: "MorningDaw export, not ground truth; not for canonical ref metrics"`.
4. Проверь: vocals.mp3 SHA совпадает с `vocalsSha256` F1-записи Hallelujah (`raw/f1-contour-JeffBuckley-Hallelujah.json`)? Запиши факт (да/нет).

## Шаг 2 — MIDI-разбор (без правок)

5. Разбери MIDI парсером `vj_metric_v2.smf_notes(path)` (возвращает список `(s, e, midi, vel)`; можно импортировать из `team-m/reports/quality-gate/octave-jumps-2026-12-18/vj_metric_v2.py`).
6. Отчёт: число нот, диапазон времени (min start, max end), длительность MIDI vs аудио (411.63 с), PPQ/темп (если доступно через `parse_smf`), распределение midi (min/max/медиана), число нот с длительностью <0.15 с.
7. Проверка выравнивания: оцени offset MIDI↔аудио (например, медиана разности start ближайших нот к нашим contour notes / первая нота vs первое voiced; конец MIDI vs 411.63 с). Запиши `offset_ms` и метод; не подгоняй.

## Шаг 3 — сверка с нашими 10 событиями Hallelujah (AUX)

Наши события (канон, `raw/pitchline-bounces-JeffBuckley-Hallelujah-2026-12-18.json`):
E1 `80.363–80.405 ↑` frame; E2 `89.216–89.280 ↓` frame; E3 `93.163–93.248 ↓` segment; E4 `127.147–127.189 ↑` frame; E5 `178.197–178.219 ↑` segment; E6 `180.544–180.587 ↑` frame; E7 `233.152–233.195 ↑` frame; E8 `310.400–310.464 ↓` segment; E9 `312.320–312.363 ↓` frame; E10 `323.861–323.904 ↑` frame.

Для каждого события:
- найди ноту(ы) MorningDaw, пересекающие `[tStart−0.1, tEnd+0.1]` (и ближайшую ноту к середине события);
- запиши: `midi` MorningDaw в этом месте, `delta_to_run` (в полутонах к нашему `runMed`), `delta_to_ctx`, длительность/границы;
- классифицируй строго как AUX-наблюдение: `aux_note_at_run` (есть нота на нашей «провалившейся» высоте), `aux_continuous_ctx` (нота на высоте контекста, провала нет), `aux_gap` (в MIDI пауза), `aux_other`;
- **никаких вердиктов** `REAL_SHIFT`/`ERROR`; статус `AUX_OBSERVATION`.
Выход: `morningdaw-compare-Hallelujah-2026-12-18.json` + таблица в MD.

## Шаг 4 — скриншоты

8. В `MANIFEST` — все 7 PNG с SHA. Если умеешь смотреть изображения — коротко опиши каждый (что видно, есть ли шкала времени, окно); если нет — пометь `visual_review: 702_1/OWNER`, просто перечисли файлы и SHA.

## Шаг 5 — отчёт

`team-m/reports/observations/newtracks-2026-12-18/006-MORNINGDAW-AUX-01-HALLELUJAH-2026-12-18.{md,json}` + копии в outbox и `beLive-bridge/board/006/`; 007 ≤15 строк.
Статус: `AUX_VIEW / OBSERVATION`; `ref_run/ref_kinds` по-прежнему `NOT_AVAILABLE`; канонические метрики не трогать; `vj_metric_v2.py`/`vj_newtrack_check.py` не менять; STOP после отчёта.
