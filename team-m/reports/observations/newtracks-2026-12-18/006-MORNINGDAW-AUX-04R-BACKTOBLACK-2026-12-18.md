# 006 · MORNINGDAW-AUX-04R · Amy Winehouse — Back To Black (MIDI ЕСТЬ) · 2026-12-18

**От:** 006 (Диагност, WSL/Linux, read-only) · **Кому:** 007 / 702_1
**Задача:** `MORNINGDAW-AUX-04R` (промт 006 2026-12-18) — доработка AUX-04 после появления MIDI
**Статус:** **AUX_VIEW / OBSERVATION** · **`midi_status = PRESENT`** — данные MorningDaw = **pseudo_reference**, НЕ ground truth, НЕ канон, НЕ `ref_run/ref_kinds`. События — `AUX_OBSERVATION` (никаких вердиктов REAL_SHIFT/ERROR; `OWNER_CONFIRMED` не присваивался). `ref_run/ref_kinds = NOT_AVAILABLE`.
**Границы:** `src/` не менялся (porcelain 88), commit/push нет; A/held-out/golden/rev3.4/§4 не трогались; `vj_metric_v2.py` / `vj_newtrack_check.py` не менялись (использованы как парсер `smf_notes`/`parse_smf`).

---

## 0. Итог (коротко)

- INTAKE (обновлён AUX-04 → AUX-04R): добавлен MIDI (4203 Б, mtime 20:20) в `team-m/reports/observations/newtracks-2026-12-18/morningdaw/AmyWinehouse-BackToBlack/`; `MANIFEST.json` пересчитан: **version AUX-04R, midi_status PRESENT**, SHA 4 PNG сохранены; mp3/cover/stems не копировались (SHA+путь). **vocals.mp3 SHA совпал** с `vocalsSha256` F1-записи Back To Black (`e972182b…`) — **да**.
- MIDI (`vj_metric_v2.smf_notes`): **441 нота**, start 16.239 → end 234.143 с (span 217.904 с), PPQ 480, tempo 120.0 bpm, format 1 / 2 трека; midi 36…74 (медиана 62); длительности 0.001…2.615 с (медиана 0.240); нот <0.15 с — **101**; **очень коротких <0.02 с — 1** (start 33.249, dur 0.001 с, midi 62). UI «Нот: 428» vs 441 в MIDI (−13 — не разбиралось).
- Offset MIDI↔аудио: **−0.2 мс** (метод: медиана pitch-matched ±2 пт, n=295; без pitch −2.9 мс, n=299; первая нота vs первое voiced −17.5 мс); MIDI max end 234.143 vs аудио 241.3 → −7157 мс (хвост); vs последнее voiced −33.3 мс. Подгонки не было.
- Сверка 44 событий (AUX): **aux_note_at_run 18** · **aux_continuous_ctx 20** · **aux_gap 1** (E32) · **aux_other 5** (E25, E26, E29, E33, E42). По направлению: up — 12 / 4 / 0 / 2; down — 6 / 16 / 1 / 3 (порядок: note_at_run / continuous_ctx / gap / other).
- 4 PNG — те же файлы, что в AUX-04 (SHA совпадают); просмотрены ранее (006 видит изображения), описания в §4. S13/S14 → окно 1:12–2:08 (`VIWV6B38fw`), S18 → окно 3:04–3:52 (`lt98nXJIXm`).

---

## 1. INTAKE + SHA (AUX-04R)

Каталог: `team-m/reports/observations/newtracks-2026-12-18/morningdaw/AmyWinehouse-BackToBlack/`
`MANIFEST.json` SHA-256 `0a457028e4ff4a433cad786cc43ea2db7cadd40c0af78115cf25df49f5e1be54` (status `AUX_VIEW_PSEUDO_REFERENCE`, `version: AUX-04R`, `midi_status: PRESENT`; note «not ground truth; not for canonical ref metrics»).

| файл | type | размер | SHA-256 |
|---|---|---|---|
| `Amy Winehouse - Back To Black_vocals Melody - Amy Winehouse - Back To Black_vocals Melody.mid` | midi | 4203 | `51fce2e5584ae75c65b161ef90e6bb69ad74baf56a37cea920932ffdbdabb1dd` |
| `MorningDaw_M6QPs0m1DA.png` | png | 283445 | `454b28f550a3776736282655da02c5b3c5c00feccfa17f503fca92a4c38080e0` |
| `MorningDaw_VIWV6B38fw.png` | png | 300377 | `50fc4e59a79606adb6fc0156478adccd4cbb1818f9e70350732442e1a32fbd1a` |
| `MorningDaw_k51fNoTIA6.png` | png | 290222 | `6933a284d91eb116ecf631b8c8e6983aca3c4fe8840efc2b9b3a4ab5a1263061` |
| `MorningDaw_lt98nXJIXm.png` | png | 285131 | `52a78c304d106f2886f4089f549ae87c9ed3f23beea8cd100e9994ac4ee25b5d` |
| `export.json` | json | 12334 | `adffe984e1f72c1ca1fe3e014e7e76cd7b470f3b93ccde3615177db573c01391` |
| `lyrics.txt` | txt | 959 | `b5e1fe58261ca2d5070e8705ef29fd2f54bbdec9fd763adfee37850f8112ccf1` |

Не копировались (SHA + путь — в `MANIFEST.json` → `not_copied`): `Amy Winehouse - Back To Black.mp3`, `Amy Winehouse - Back To Black_vocals.mp3`, `cover.jpg`, `stems/{bass,drums,guitar,keys,other}.mp3` (8 файлов).

**Проверка vocals:** SHA `Amy Winehouse - Back To Black_vocals.mp3` = `e972182be7c7506752322a08b993823123e6fa4228d11a96acf661d805f12918` совпадает с `vocalsSha256` F1-записи Back To Black (`raw/f1-contour-AmyWinehouse-BackToBlack.json`, trackId `1797609918058`) → **ДА, match**.

---

## 2. MIDI-разбор (`vj_metric_v2.smf_notes` / `parse_smf`)

| параметр | значение |
|---|---|
| нот | **441** |
| min start | 16.239 с |
| max end | 234.143 с |
| span MIDI | 217.904 с; аудио 241.3 с → последняя нота заканчивается на **−7157.3 мс** до конца аудио; первая нота на 16.239 с |
| PPQ (division) | 480 · format 1 · ntrks 2 |
| темп | 120.0 bpm (tempo 500000 µs/qn, один) |
| midi min / max / median | 36 / 74 / 62 |
| длительности min / median / max | 0.001 / 0.240 / 2.615 с |
| нот < 0.15 с | **101** из 441 |
| очень короткие < 0.02 с | **1**: start 33.249 с, dur 0.001 с, midi 62 |
| velocity min / max / median | 9 / 127 / 94 |
| UI «Нот: N» | **428** (на 4 PNG) vs 441 в MIDI → −13 — не разбиралось |

**Оценка offset MIDI↔аудио (без подгонки):**

| метод | n | результат |
|---|---|---|
| медиана (ближайший старт MIDI-ноты с \|Δpitch\|≤2 − старт contour note) | 295 | **−0.2 мс** (p25 −45, p75 +87, p90 +456; \|d\|<250 мс — 201, <500 мс — 230) |
| медиана (ближайший старт MIDI-ноты, без pitch) | 299 | −2.9 мс (mean +1.3; \|d\|<500 мс — 283) |
| первая нота vs первое voiced (F1) | — | 16.239 vs 16.256 → **−17.5 мс** |
| конец: max end 234.143 vs аудио 241.3 | — | **−7157.3 мс**; vs последнее voiced 234.176 → −33.3 мс; vs конец последней contour note 234.197 → −54.6 мс |

**offset_ms = −0.2** (метод: pitch-matched медиана, n=295) → MIDI выровнен по аудио ≈ без сдвига.

---

## 3. Сверка с нашими 44 событиями (AUX_OBSERVATION)

Наши события: `raw/pitchline-bounces-AmyWinehouse-BackToBlack-2026-12-18.json` (SHA `7e15815a…`; 44 события / 20 серий). Окно сверки: `[tStart−0.1, tEnd+0.1]`; `cov_run` — суммарная доля окна нотами MorningDaw на высоте run (\|midi−runMed\|≤1.0); `cov_ctx` — union-покрытие окна нотами на высоте ctx (\|midi−ctx_mean\|≤1.5).
**Правила AUX-классификации (описательные, не вердикт):** `aux_note_at_run` — cov_run≥0.15; `aux_continuous_ctx` — cov_run<0.15 и cov_ctx≥0.8; `aux_gap` — пересекающих нот нет; `aux_other` — остальное. `Δ к run` = midi − runMed; `Δ к ctx` = midi − mean(ctx); при нескольких нотах — списком в порядке таблицы.

### 3.1 Счётчики

| класс | всего | up | down |
|---|---|---|---|
| aux_note_at_run | 18 | 12 | 6 |
| aux_continuous_ctx | 20 | 4 | 16 |
| aux_gap | 1 | 0 | 1 |
| aux_other | 5 | 2 | 3 |
| **ИТОГО** | **44** | **18** | **26** |

### 3.2 Сводка по сериям

| серия | n | tStart–tEnd | классы |
|---|---|---|---|
| S1 | 2 | 27.67–29.14 | continuous_ctx×2 |
| S2 | 1 | 36.67–36.76 | continuous_ctx×1 |
| S3 | 1 | 42.11–42.18 | continuous_ctx×1 |
| S4 | 1 | 44.78–44.82 | continuous_ctx×1 |
| S5 | 2 | 47.47–47.74 | continuous_ctx×2 |
| S6 | 1 | 51.35–51.46 | note_at_run×1 |
| S7 | 3 | 53.97–56.98 | continuous_ctx×1; note_at_run×2 |
| S8 | 2 | 59.63–59.88 | continuous_ctx×1; note_at_run×1 |
| S9 | 1 | 62.76–62.89 | continuous_ctx×1 |
| S10 | 1 | 68.86–68.91 | continuous_ctx×1 |
| S11 | 1 | 76.63–76.67 | continuous_ctx×1 |
| S12 | 1 | 110.02–110.04 | note_at_run×1 |
| S13 | 7 | 114.13–117.89 | note_at_run×5; continuous_ctx×2 |
| S14 | 6 | 122.00–126.12 | other×3; note_at_run×2; continuous_ctx×1 |
| S15 | 1 | 128.41–128.41 | continuous_ctx×1 |
| S16 | 1 | 133.06–133.10 | gap×1 |
| S17 | 1 | 182.19–182.25 | other×1 |
| S18 | 7 | 195.39–200.62 | continuous_ctx×2; note_at_run×5 |
| S19 | 1 | 206.29–206.29 | continuous_ctx×1 |
| S20 | 3 | 233.19–233.54 | other×1; note_at_run×1; continuous_ctx×1 |

### 3.3 Все 44 события

| # | сер. | окно (с) | dir/src | runMed | ctx | ноты MorningDaw ∩ окна (s–e, midi (cov)) | cov_run | cov_ctx | Δ к run | Δ к ctx | класс |
|---|---|---|---|---|---|---|---|---|---|---|---|
| E1 | S1 | 27.67–27.73 | up/segment | 69.676 | [57.104, 57.084] | 26.994–27.782, 57 (0.81); 27.782–27.911, 57 (0.19) | 0.00 | 1.00 | -12.68 / -12.68 | -0.09 / -0.09 | **aux_continuous_ctx** |
| E2 | S1 | 29.10–29.14 | down/segment | 48.45 | [61.044, 61.016] | 28.021–30.117, 61 (1.00) | 0.00 | 1.00 | +12.55 | -0.03 | **aux_continuous_ctx** |
| E3 | S2 | 36.67–36.76 | down/frame | 50 | [62, 62] | 35.744–37.620, 62 (1.00) | 0.00 | 1.00 | +12.00 | +0.00 | **aux_continuous_ctx** |
| E4 | S3 | 42.11–42.18 | down/frame | 50 | [61, 62] | 42.049–42.349, 62 (0.86) | 0.00 | 0.86 | +12.00 | +0.50 | **aux_continuous_ctx** |
| E5 | S4 | 44.78–44.82 | down/frame | 49 | [61, 61] | 43.347–45.841, 61 (1.00) | 0.00 | 1.00 | +12.00 | +0.00 | **aux_continuous_ctx** |
| E6 | S5 | 47.47–47.62 | down/frame | 50 | [62, 62] | 46.679–48.116, 62 (1.00) | 0.00 | 1.00 | +12.00 | +0.00 | **aux_continuous_ctx** |
| E7 | S5 | 47.72–47.74 | down/segment | 49.268 | [62.272, 61.743] | 46.679–48.116, 62 (1.00) | 0.00 | 1.00 | +12.73 | -0.01 | **aux_continuous_ctx** |
| E8 | S6 | 51.35–51.46 | down/frame | 50 | [62, 62] | 51.189–51.587, 50 (1.00) | 1.00 | 0.00 | +0.00 | -12.00 | **aux_note_at_run** |
| E9 | S7 | 53.97–54.04 | up/segment | 73.062 | [60.312, 61.772] | 53.683–53.982, 60 (0.41); 53.982–54.721, 62 (0.59) | 0.00 | 1.00 | -13.06 / -11.06 | -1.04 / +0.96 | **aux_continuous_ctx** |
| E10 | S7 | 55.30–55.38 | up/segment | 61.238 | [49.848, 49.784] | 54.980–55.340, 62 (0.50); 55.340–55.469, 50 (0.45) | 0.50 | 0.45 | +0.76 / -11.24 | +12.18 / +0.18 | **aux_note_at_run** |
| E11 | S7 | 56.96–56.98 | up/frame | 62 | [50, 49] | 56.736–57.005, 62 (0.66) | 0.66 | 0.00 | +0.00 | +12.50 | **aux_note_at_run** |
| E12 | S8 | 59.63–59.78 | up/frame | 61 | [49, 49] | 59.280–60.008, 49 (1.00) | 0.00 | 1.00 | -12.00 | +0.00 | **aux_continuous_ctx** |
| E13 | S8 | 59.80–59.88 | down/frame | 49 | [61, 61] | 59.280–60.008, 49 (1.00) | 1.00 | 0.00 | +0.00 | -12.00 | **aux_note_at_run** |
| E14 | S9 | 62.76–62.89 | down/frame | 50 | [62, 62] | 62.533–62.913, 62 (0.76); 62.913–63.092, 61 (0.24) | 0.00 | 1.00 | +12.00 / +11.00 | +0.00 / -1.00 | **aux_continuous_ctx** |
| E15 | S10 | 68.86–68.91 | down/frame | 49 | [60, 62] | 68.769–68.889, 61 (0.49); 68.889–69.118, 62 (0.49) | 0.00 | 0.98 | +12.00 / +13.00 | +0.00 / +1.00 | **aux_continuous_ctx** |
| E16 | S11 | 76.63–76.67 | down/frame | 48 | [61, 61] | 74.616–76.841, 61 (1.00) | 0.00 | 1.00 | +13.00 | +0.00 | **aux_continuous_ctx** |
| E17 | S12 | 110.02–110.04 | down/frame | 49 | [61, 61] | 109.467–109.945, 61 (0.13); 109.945–110.395, 49 (0.87) | 0.87 | 0.13 | +12.00 / +0.00 | +0.00 / -12.00 | **aux_note_at_run** |
| E18 | S13 | 114.13–114.24 | up/frame | 62 | [50, 50] | 113.207–114.355, 62 (1.00) | 1.00 | 0.00 | +0.00 | +12.00 | **aux_note_at_run** |
| E19 | S13 | 115.61–115.67 | down/segment | 49.879 | [60.498, 61.772] | 115.423–115.702, 61 (0.75); 115.702–117.009, 62 (0.25) | 0.00 | 1.00 | +11.12 / +12.12 | -0.13 / +0.87 | **aux_continuous_ctx** |
| E20 | S13 | 116.25–116.29 | up/frame | 62 | [50, 50] | 115.702–117.009, 62 (1.00) | 1.00 | 0.00 | +0.00 | +12.00 | **aux_note_at_run** |
| E21 | S13 | 116.54–116.59 | up/frame | 62 | [50, 50] | 115.702–117.009, 62 (1.00) | 1.00 | 0.00 | +0.00 | +12.00 | **aux_note_at_run** |
| E22 | S13 | 117.12–117.20 | down/segment | 49.869 | [62.735, 62.245] | 117.009–117.239, 62 (0.77); 117.239–118.186, 62 (0.23) | 0.00 | 1.00 | +12.13 / +12.13 | -0.49 / -0.49 | **aux_continuous_ctx** |
| E23 | S13 | 117.25–117.31 | up/segment | 62.245 | [49.869, 50.063] | 117.009–117.239, 62 (0.34); 117.239–118.186, 62 (0.66) | 1.00 | 0.00 | -0.24 / -0.24 | +12.03 / +12.03 | **aux_note_at_run** |
| E24 | S13 | 117.78–117.89 | up/note | 61.68 | [50.063, 50.267] | 117.239–118.186, 62 (1.00) | 1.00 | 0.00 | +0.32 | +11.83 | **aux_note_at_run** |
| E25 | S14 | 122.00–122.00 | up/frame | 62 | [50, 49] | 121.878–122.008, 50 (0.52) | 0.00 | 0.52 | -12.00 | +0.50 | **aux_other** |
| E26 | S14 | 122.45–122.50 | down/segment | 44.953 | [56.884, 57.438] | 122.477–122.656, 38 (0.49) | 0.00 | 0.00 | -6.95 | -19.16 | **aux_other** |
| E27 | S14 | 124.10–124.20 | up/frame | 62 | [50, 50] | 123.624–124.103, 50 (0.35); 124.103–124.751, 62 (0.65) | 0.65 | 0.35 | -12.00 / +0.00 | +0.00 / +12.00 | **aux_note_at_run** |
| E28 | S14 | 124.22–124.29 | down/frame | 50 | [62, 62] | 124.103–124.751, 62 (1.00) | 0.00 | 1.00 | +12.00 | +0.00 | **aux_continuous_ctx** |
| E29 | S14 | 125.91–126.06 | up/frame | 61 | [49, 49] | 125.749–125.939, 49 (0.37); 126.119–126.747, 49 (0.12) | 0.00 | 0.48 | -12.00 / -12.00 | +0.00 / +0.00 | **aux_other** |
| E30 | S14 | 126.08–126.12 | down/frame | 49 | [61, 61] | 126.119–126.747, 49 (0.43) | 0.43 | 0.00 | +0.00 | -12.00 | **aux_note_at_run** |
| E31 | S15 | 128.41–128.41 | down/frame | 57 | [69, 69] | 128.244–128.493, 69 (0.94); 128.493–128.613, 69 (0.06) | 0.00 | 1.00 | +12.00 / +12.00 | +0.00 / +0.00 | **aux_continuous_ctx** |
| E32 | S16 | 133.06–133.10 | down/frame | 53 | [65, 65] | — | 0.00 | 0.00 | — | — | **aux_gap** |
| E33 | S17 | 182.19–182.25 | down/segment | 45.005 | [56.853, 56.988] | 182.001–182.410, 38 (1.00) | 0.00 | 0.00 | -7.01 | -18.92 | **aux_other** |
| E34 | S18 | 195.39–195.39 | down/frame | 52 | [64, 64] | 195.181–195.311, 52 (0.10); 195.311–195.501, 64 (0.90) | 0.10 | 0.90 | +0.00 / +12.00 | -12.00 / +0.00 | **aux_continuous_ctx** |
| E35 | S18 | 195.63–195.71 | down/frame | 50 | [60, 62] | 195.691–195.790, 50 (0.35); 195.790–196.957, 62 (0.08) | 0.35 | 0.08 | +0.00 / +12.00 | -11.00 / +1.00 | **aux_note_at_run** |
| E36 | S18 | 197.63–197.68 | down/frame | 49 | [61, 61] | 196.957–197.846, 61 (1.00) | 0.00 | 1.00 | +12.00 | +0.00 | **aux_continuous_ctx** |
| E37 | S18 | 197.70–197.74 | up/frame | 61 | [49, 50] | 196.957–197.846, 61 (1.00) | 1.00 | 0.00 | +0.00 | +11.50 | **aux_note_at_run** |
| E38 | S18 | 198.78–198.81 | down/frame | 53 | [65, 64] | 198.564–198.883, 53 (0.90); 198.883–199.093, 64 (0.10) | 0.90 | 0.10 | +0.00 / +11.00 | -11.50 / -0.50 | **aux_note_at_run** |
| E39 | S18 | 199.96–200.11 | up/note | 61.087 | [49.7, 49.88] | 199.761–199.980, 50 (0.35); 199.980–200.141, 62 (0.46); 200.141–201.058, 62 (0.19) | 0.65 | 0.35 | -11.09 / +0.91 / +0.91 | +0.21 / +12.21 / +12.21 | **aux_note_at_run** |
| E40 | S18 | 200.62–200.62 | up/frame | 62 | [50, 50] | 200.141–201.058, 62 (1.00) | 1.00 | 0.00 | +0.00 | +12.00 | **aux_note_at_run** |
| E41 | S19 | 206.29–206.29 | up/frame | 77 | [65, 65] | 206.097–206.566, 65 (1.00) | 0.00 | 1.00 | -12.00 | +0.00 | **aux_continuous_ctx** |
| E42 | S20 | 233.19–233.28 | down/segment | 45.415 | [56.35, 56.79] | 233.235–233.744, 57 (0.51) | 0.00 | 0.51 | +11.59 | +0.43 | **aux_other** |
| E43 | S20 | 233.30–233.45 | up/frame | 57 | [45, 44.5] | 233.235–233.744, 57 (0.90) | 0.90 | 0.00 | +0.00 | +12.25 | **aux_note_at_run** |
| E44 | S20 | 233.47–233.54 | down/frame | 44.5 | [57, 57] | 233.235–233.744, 57 (1.00) | 0.00 | 1.00 | +12.50 | +0.00 | **aux_continuous_ctx** |

Выход: `morningdaw/AmyWinehouse-BackToBlack/morningdaw-compare-BackToBlack-2026-12-18.json` SHA-256 `dc4a3c9d230bcd8226c2678ab357835eb4463faf6a53d4de3530f50b148330e6`.

---

## 4. Скриншоты MorningDaw (4 PNG, 1920×1031) — тот же набор, что в AUX-04 (SHA совпадают)

Все — «Clip editor → Коррекция высоты тона», `Amy Winehouse - Back To Black_vocals`, 44100 Гц, **«Нот: 428»**, сетка C2–C5: красный waveform, белая кривая питча + нотные сегменты.

| файл | шкала (такты → время) | покрывает (по окну шкалы) | что видно | SHA-256 |
|---|---|---|---|---|
| `MorningDaw_M6QPs0m1DA.png` | 9–37 · 0:16.000–1:12.000; плейхед такт 21 = 0:40.000 | ≈16–72 с → E1–E15 (S1–S10; в т.ч. S7 54.0–57.0) | waveform + питч + ноты, C2–C5 | `454b28f550a3776736282655da02c5b3c5c00feccfa17f503fca92a4c38080e0` |
| `MorningDaw_VIWV6B38fw.png` | 37–65 · 1:12.000–2:08.000 | ≈72–128 с → E16–E30, в т.ч. **S13 (114.1–117.9)** и **S14 (122.0–126.1)** | waveform + питч + ноты | `50fc4e59a79606adb6fc0156478adccd4cbb1818f9e70350732442e1a32fbd1a` |
| `MorningDaw_k51fNoTIA6.png` | 65–93 · 2:08.000–3:04.000 | ≈128–184 с → E31–E33 (S15 128.4, S16 133.1, S17 182.2) | waveform + питч + ноты; длинные участки | `6933a284d91eb116ecf631b8c8e6983aca3c4fe8840efc2b9b3a4ab5a1263061` |
| `MorningDaw_lt98nXJIXm.png` | 93–117 · 3:04.000–3:52.000 | ≈184–240 с → E34–E44, в т.ч. **S18 (195.4–200.6)**, S19 (206.3), S20 (233.2–233.5 у края) | waveform + питч + ноты; длинные плато C4/C5 | `52a78c304d106f2886f4089f549ae87c9ed3f23beea8cd100e9994ac4ee25b5d` |

*`visual_review`: 006 — описания выше (изображения просмотрены в AUX-04, файлы те же по SHA); 702_1 / OWNER могут перепроверить (файлы в `morningdaw/AmyWinehouse-BackToBlack/`, SHA в MANIFEST).*

---

## 5. Границы и замечания

- `ref_run = NOT_AVAILABLE`, `ref_kinds = NOT_AVAILABLE`; статус данных — `AUX_VIEW / pseudo_reference`; события — `AUX_OBSERVATION`; `OWNER_CONFIRMED` не присваивался; никаких вердиктов REAL_SHIFT/ERROR.
- `vj_metric_v2.py` / `vj_newtrack_check.py` не изменялись (использованы только `smf_notes`/`parse_smf`).
- `src/` не тронут (porcelain 88), commit/push нет, A/held-out/golden/rev3.4/§4 не трогались.
- Замечания: (1) UI «Нот: 428» vs 441 в MIDI — не разбиралось; (2) очень короткая нота 0.001 с на 33.249 (midi 62) — 1 шт; (3) end MIDI 234.143 vs аудио 241.3 → −7157 мс (хвост), но vs последнее voiced −33 мс; (4) `S`-серии и `ref`-метрики не пересчитывались.
- **STOP** после отчёта.

— 006 · 2026-12-18 · MORNINGDAW-AUX-04R · AUX_VIEW / OBSERVATION.
