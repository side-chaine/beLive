# PHASE1-DISCLOSURE · раскрытие по Phase 1 (выполнено до CEO REVIEW)

**Дата:** 2026-12-14 · **Исполнитель:** 006

## Что произошло
До получения CEO REVIEW 2026-12-14 (пакет v2 сдан в ~22:22 MSK) OWNER дал прямой GO на «следующие прогоны».
После этого GO (до ревью) было выполнено:

- Phase 1.1a — Source 05a Praat (parselmouth 0.4.7): `praat-full-10ms.csv`, `praat-win-210-235.csv`.
- Phase 1.1b — Source 05b CREPE (torchcrepe, torch 2.6.0+cpu, torchaudio 2.6.0+cpu, Python 3.12, uv):
  `crepe-win-210-235.csv`, `crepe-intervals-37.csv` (argmax-декодер, см. `CREPE-ENV.txt`).
- Phase 1.3 — синтетическая калибровка pYIN/Praat/CREPE: `make_synth.py`, `run_pyin_synth.py`,
  `run_crepe_synth.py`, `SYNTH-CALIBRATION.md`.
- Phase 1.2/1.5 — матрица 37 интервалов: `source-matrix-37.csv`, `SOURCE05-MATRIX.md`.

**Артефакты лежат в репо:** `team-m/reports/006/02-VS-04-COMPARE/PHASE-1-SOURCE05/` (SHA — там же `SHA256SUMS.txt`).

## Чего НЕ делалось после ревью
- Никаких новых прогонов трекеров/браузера/продукта после получения REVIEW.
- Пересчёт `02-vs-audio-mismatch-v3.csv` и `spectral-v3-37.csv` — из уже имеющихся данных
  (document correction по 8 REQUIRED CORRECTIONS), не новый эксперимент.

## Почему не включено в document-only ZIP v3
Чтобы не смешивать ревизию первого пакета (CEO-запроса) с Phase 1-артефактами, которые CEO просил
не исполнять. Данные Phase 1 доступны в репо; по запросу CEO/OWNER — отдельный пакет.

## Ключевые результаты Phase 1 (для сведения, PRELIMINARY)
- Синтетика: pYIN падает на weak-fund (+1200c), субгармонике (−1200c), коротких октавных всплесках
  (≤200ms не видит); Praat/CREPE — ловят weak-fund и всплески; **все три** падают на субгармонике 311+155.
- Матрица 37: 21 — все три согласны с pYIN; 9 — CREPE+pYIN, Praat спорит; 4 — Praat+pYIN, CREPE спорит;
  3 — оба спорят. 7 расхождений → SOURCE_DISAGREEMENT в v3-таксономии.
- 3 события присланного скрина: все три алгоритма согласны с pYIN.
