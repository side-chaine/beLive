# PHASE 1 ARTIFACTS (document-only snapshot; no new runs)

Ответ на CEO REQUIRED CORRECTION #5 (Phase 1 evidence audit). Все файлы — из ранее выполненных
по OWNER GO прогонов (`PHASE-1-SOURCE05/`, репо). Никаких новых прогонов после ревью не делалось.

## Что внутри

| Файл | Что |
|---|---|
| `praat-full-10ms.csv` | Praat (parselmouth 0.4.7) — вся песня, 16 kHz, step 10 ms; колонки t,f0,midi,voiced,prob |
| `praat-win-210-235.csv` | Praat — окно 210–235 s, шаг 5 ms |
| `crepe-win-210-235.csv` | CREPE (torchcrepe 0.0.24) — окно 210–235 s, hop 10 ms; колонки t,f0,midi,voiced,prob(periodicity) |
| `crepe-intervals-37.csv` | CREPE по 37 контекстным окнам (t0−0.3..t1+0.3) → med midi в окне события |
| `source-matrix-37.csv` | свод p02 / pYIN / Praat / CREPE по 37 интервалам |
| `SYNTH-CALIBRATION.md` | синтетика (known truth): определения сигналов, таблицы pYIN/Praat/CREPE |
| `make_synth.py` | генератор синтетики (13 сегментов, seed 42) |
| `synth_manifest.json` | манифест синтетики (сегменты, t0/t1, truth-массивы) — 3.6 MB |
| `run_pyin_synth.py`, `run_crepe_synth.py` | прогоны pYIN/CREPE по синтетике |
| `run_crepe.py`, `praat_track.py` | прогоны CREPE (окно) и Praat |
| `ENV-PHASE1.txt` | версии окружений (uv, python, librosa, numpy, parselmouth, torch, torchaudio, torchcrepe) |
| `CREPE-ENV.txt` | точная команда uv для CREPE + примечание про argmax |
| `SOURCE05-MATRIX.md` | текстовая матрица и спорные интервалы |
| `PHASE1-STATUS.md` | статус задач Phase 1 |

## Ограничения (честно)

- **CREPE полной песни НЕТ** — только окно 210–235 s + 37 контекстных окон (по времени). Полный
  прогон по 396 s ~18 минут CPU, не выполнялся.
- Синтетические выходы сохранены как агрегаты в `SYNTH-CALIBRATION.md`; по-кадровые CSV pYIN/Praat/CREPE
  на синтетике не сохранялись (пересчитывается `run_*_synth.py` из `make_synth.py`).
- `source-matrix-37.csv` — агрегат медиан; сырые pYIN/Praat/CREPE по окнам есть в CSV выше, но
  для pYIN — полный `pyin-full-10ms.csv` (в `data/`).
- SHA всех файлов — `SHA256SUMS.txt` (корень пакета) и `data/INPUTS-SHA256.txt` (для data/).
