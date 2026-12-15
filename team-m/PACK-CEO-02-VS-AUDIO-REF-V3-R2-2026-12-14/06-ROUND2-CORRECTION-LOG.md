# 06 · ROUND 2 CORRECTION LOG (ответ на V3 REVIEW · CORRECTION ROUND 2)

**Дата:** 2026-12-14 · **Режим:** document-only · **Новых прогонов после ревью не было.**

| # | Требование CEO (ROUND 2) | Что сделано | Доказательство |
|---|---|---|---|
| 1 | Заменить packaged `compare_02_curve_vs_audio.py` самодостаточным воспроизводимым V3-скриптом: без `/home/...`, без `/tmp/...`, читать из `data/`, V3-схема с `observed_span_ms`, documented output SHA | Скрипт переписан полностью: читает только `../data/` (`png/*.png`, `pyin-full-10ms.csv`, `02-windows-map.csv`, `source-matrix-37.csv`, `spectral-v3-37.csv`); PNG декодирует ffmpeg'ом в памяти; пишет `data/02-vs-audio-mismatch-v3.csv` по V3-схеме (16 колонок). Прогон: `cd data && python3 scripts/compare_02_curve_vs_audio.py` → 37 событий, 29/1/7/0, LOW 18/MED 13/HIGH 6 | `data/scripts/compare_02_curve_vs_audio.py`; **output SHA-256 `cc9bccaac7dd9c13ecb68a887b2ae93c69d67100631b04c1bc885303e0074ac5`**; двойной прогон → одинаковый SHA; значения 1:1 с прежней таблицей (отличие только имя колонки) |
| 2 | Исправить расхождение 25 vs 24 записей в INPUTS-SHA256 | Везде исправлено на **24 записи** (00-README, 01-CORRECTION-LOG, 02-METHODOLOGY). Фактически `INPUTS-SHA256.txt` = 24 записи | `data/INPUTS-SHA256.txt` (24) |
| 3 | `duration_confidence` → `duration_support_class` (это категория объёма наблюдений, не вероятность точности) | Переименовано в колонке, скрипте, документах; в методике явно определено как **sampling-support class, не статистически откалиброванная confidence** | `data/02-vs-audio-mismatch-v3.csv`; `02-METHODOLOGY-AUDIT-v3.md` §4 |
| 4 | Исправить терминологию Source 05: Praat — автокорреляционный, CREPE — нейросетевой; не называть оба нейросетевыми | Исправлено в `03-SOURCES-SYSTEM-v3.md` (и в §7 методики): 05a Praat/parselmouth — autocorrelation; 05b CREPE — neural network; «их ошибки могут коррелировать (общий аудиовход), но не потому что оба нейросетевые» | `03-SOURCES-SYSTEM-v3.md` §1–2 |
| 5 | Документальный Phase 1 artifact package: Praat time-series+params, CREPE time-series+probabilities, synthetic definitions+outputs, env/versions, SHA manifest | Добавлена папка **`PHASE-1-ARTIFACTS/`**: `praat-full-10ms.csv`, `praat-win-210-235.csv`, `crepe-win-210-235.csv` (с prob), `crepe-intervals-37.csv`, `source-matrix-37.csv`, `SYNTH-CALIBRATION.md`, `synth-summary.csv`, `make_synth.py`, `synth_manifest.json`, run-скрипты, `ENV-PHASE1.txt` (uv, python 3.12.15, librosa 1.0.1, numpy 2.5.5, parselmouth 0.4.7, torch/torchaudio 2.6.0+cpu, torchcrepe 0.0.24), `CREPE-ENV.txt`, `README.md` с ограничениями | `PHASE-1-ARTIFACTS/` (SHA — в общем SHA256SUMS.txt) |
| 6 | Держать 1/2 и 2/2 раздельно, не объединять | Во всех сводках добавлено разделение: `LIKELY_SOURCE01_GLITCH` 29 = **21 (PYIN 2/2) + 8 (PYIN 1/2)**; октавные 15 = **14 (2/2) + 1 (1/2)**; OTHER 14 = **7 (2/2) + 7 (1/2)**. В таблице колонка `support` сохранена; в тексте не смешиваем | `02-METHODOLOGY-AUDIT-v3.md` §6 (обновлено), `data/02-vs-audio-mismatch-v3.csv` |

## Disclosure по п.5 (ограничения Phase 1 artifacts)

- **CREPE полной песни НЕТ** — только окно 210–235 s + 37 контекстных окон (~0.6 s каждое).
  Полный прогон по 396 s не выполнялся (≈18 мин CPU).
- Синтетические **по-кадровые** CSV не сохранялись; есть агрегаты (`SYNTH-CALIBRATION.md`,
  `synth-summary.csv`), определения (`make_synth.py`) и манифест (`synth_manifest.json`).
- pYIN: полный `pyin-full-10ms.csv` — в `data/` (полная песня, hop 10 ms, 39 647 кадров);
  окна 32/64 ms — в `data/`.
- Praat: `praat-full-10ms.csv` (полная песня, 39 637 кадров, 18 642 voiced), шаг 10 ms.

## Что НЕ делалось

- Никаких новых запусков трекеров/браузера/синтетики после ревью. Пересчёт `02-vs-audio-mismatch-v3.csv`
  и `spectral-v3-37.csv` — document correction из уже имеющихся данных.
- Phase 1.4 sync-probe — НЕ запускался (не авторизован).
- Phase 4–5 — не трогали.
