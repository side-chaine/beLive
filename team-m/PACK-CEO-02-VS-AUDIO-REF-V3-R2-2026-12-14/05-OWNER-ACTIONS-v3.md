# 05 · ЧТО НУЖНО СДЕЛАТЬ OWNER (v3)

**Дата:** 2026-12-14

## 1. Отправить CEO пакет v3 (в Загрузках)
```
C:\Users\nikit\Downloads\006-CEO-02-VS-AUDIO-REF-V3-PACKAGE-2026-12-14.zip
+ ...-LATEST.txt (размер/sha/состав/что просим)
```
Это revision первого пакета: закрыты все 8 REQUIRED CORRECTIONS, добавлены данные и SHA для повтора.

## 2. Дать 5–10 OWNER annotation (Source 04) — человеческое свидетельство с confidence

Приоритет — **7 спорных интервалов** (кто прав: pYIN vs 02/CREPE/Praat) + 1 AUDIO_SUPPORTED:

| t0–t1 (s) | что слушать/смотреть | источники |
|---|---|---|
| 116.377–117.529 | длинный октавный спор: 02/CREPE ~72.8 (C5/C#5) vs pYIN/Praat ~60.8 (C4/C#4) | 1.17 s |
| 120.953–121.052 | 02/Praat 42.2 vs pYIN/CREPE 61.2 | OTHER |
| 135.797–135.830 | 02/Praat 44.1 vs pYIN/CREPE 56.2 | OCTAVE-DOWN |
| 165.337 | 02/CREPE 48.8 vs pYIN 36.9 (Praat молчит) | OCTAVE-UP |
| 200.614–200.664 | 02/Praat 39.9 vs pYIN/CREPE 59.0 | OTHER |
| 201.734–201.750 | 02/CREPE 81.3 vs pYIN 57.1 | OTHER |
| 209.914–209.996 | 02/Praat 49.3 vs pYIN/CREPE 61.1 | OCTAVE-DOWN |
| 142.266–142.299 | AUDIO_SUPPORTED_EVENT: Praat+CREPE=02 ~82.1 vs pYIN 63.2 | OTHER |

Формат: `owner-labels.template.csv` → `owner-labels.csv`:
`labelId, t0_s, t1_s_or_0, what_owner_sees (octave_down|octave_up|dip|none|unsure), confidence (low|med|high), where, note`
Лучше — «слепой» вариант: сам скажи окно/место, не глядя в наш список.

## 3. Решить по Phase 3 (контур 04)
CEO рекомендует **Path A — offline pitch-core-v2**. Требование: **runner parity proof** (доказать,
что offline runner = Reference-путь 04: адаптер, окно, decision gate, sample rate, параметры, порядок).
Скажи: «GO Phase 3 Path A» (или иное) — начнём с parity proof.

## 4. Решить по Phase 1.4 (sync-probe)
Разрешить/отложить synthetic known-onset probe для калибровки синхронизации (сейчас sync НЕ откалиброван;
короткие события ≤100 ms имеют LOW time-confidence).

## 5. Не делать
- Не менять код/конфиги до baseline.
- Не считать статусы «доказанными» — только PRELIMINARY до OWNER annotation.
