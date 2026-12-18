# 006 · MORNINGDAW-AUX-03 · Radiohead — Creep · 2026-12-18

**От:** 006 (Диагност, WSL/Linux, read-only) · **Кому:** 007 / 702_1
**Задача:** `MORNINGDAW-AUX-03` (промт 006 2026-12-18)
**Статус:** **AUX_VIEW / OBSERVATION** — данные MorningDaw = **pseudo_reference**, НЕ ground truth, НЕ канон, НЕ `ref_run/ref_kinds`. События — `AUX_OBSERVATION` (никаких вердиктов REAL_SHIFT/ERROR; `OWNER_CONFIRMED` не присваивался). `ref_run/ref_kinds = NOT_AVAILABLE`.
**Границы:** `src/` не менялся (porcelain 88), commit/push нет; A/held-out/golden/rev3.4/§4 не трогались; `vj_metric_v2.py` / `vj_newtrack_check.py` не менялись (использованы как парсер `smf_notes`/`parse_smf`).

---

## 0. Итог (коротко)

- INTAKE: `team-m/reports/observations/newtracks-2026-12-18/morningdaw/Radiohead-Creep/` — скопированы MIDI, 4 PNG, `export.json`, `lyrics.txt` (7 файлов) + `MANIFEST.json` `e0e5d3d0…`; mp3/cover/stems не копировались (SHA+путь). **vocals.mp3 SHA совпал** с `vocalsSha256` F1-записи Creep (`eb0f530b…`) — **да**.
- MIDI (`vj_metric_v2.smf_notes`): **298 нот**, start 20.04 → end 231.07 с (span 211.03 с), PPQ 480, tempo 120.0 bpm, format 1 / 2 трека; midi 40…81 (медиана 57); длительности 0.070…2.404 с (медиана 0.264); нот <0.15 с — **57**. UI на скринах: «Нот: 282» (≠ 298, расхождение 16 — не разбиралось).
- Offset MIDI↔аудио: **−7.8 мс** (метод: медиана pitch-matched ±2 пт, n=157; без pitch −12.0 мс, n=157; первая нота vs первое voiced **+135.6 мс**); MIDI max end 231.07 vs аудио 238.6 → **−7530 мс** (хвост). Подгонки не было.
- Сверка 27 событий (AUX): **aux_note_at_run 16** · **aux_continuous_ctx 11** · **aux_gap 0** · **aux_other 0**. У E1–E8, E10, E13, E15–E16, E18–E19, E21–E22, E24–E25, E27 есть нота на высоте run (run_cov 0.46…1.00); у E2, E4, E8, E9, E11, E12, E14, E17, E20, E23, E26 окно ≥0.8 покрыто нотами на высоте ctx.
- 4 PNG просмотрены (006 видит изображения) — описания в §5; 702_1/OWNER могут перепроверить.

---

## 1. INTAKE + SHA

Каталог: `team-m/reports/observations/newtracks-2026-12-18/morningdaw/Radiohead-Creep/`
`MANIFEST.json` SHA-256 `e0e5d3d0def4dc6eb584571e7496741d774e63a833819d0c8480cf13a2d85974` (status `AUX_VIEW_PSEUDO_REFERENCE`; note «MorningDaw export, not ground truth; not for canonical ref metrics»).

| файл | type | размер | SHA-256 |
|---|---|---|---|
| `MorningDaw_DG0n4Gbpur.png` | png | 225922 | `4a8deeb2166350237156efb088b6c68fc2638568316098edca4bb85ce81df385` |
| `MorningDaw_McVms6XAck.png` | png | 259932 | `6b43970c1d7c053c82552dda20b21919f3d507fa400f90bceaa141b484a7d13c` |
| `MorningDaw_gSu3oUdORi.png` | png | 257914 | `b9e30486a37fe5f2a5f5ba38b355b617ad4cd17bd8d97100cb37647e82aab8dd` |
| `MorningDaw_z47TMrzTPM.png` | png | 236558 | `b938bb878b64c747943ad64b6a40994b0679420a9aee921f774b750aafef44a0` |
| `Radiohead-Creep_vocals Melody - Radiohead-Creep_vocals Melody.mid` | midi | 2863 | `6e944253fa13af80377599d67b89dee7c47d6c237f48a6ededccdde78173061d` |
| `export.json` | json | 10540 | `a0b3f88134b72e3442d512bee3568216990d6ad141680374e085a11536b13278` |
| `lyrics.txt` | txt | 796 | `b857dd1be9e90c1eb587c347d9c75688d19e5d60b992a09253f1587b7f002f31` |

Не копировались (SHA + путь — в `MANIFEST.json` → `not_copied`): `Radiohead-Creep.mp3`, `Radiohead-Creep_vocals.mp3`, `cover.jpg`, `stems/{bass,drums,guitar,keys,other}.mp3` (8 файлов).

**Проверка vocals:** SHA `Radiohead-Creep_vocals.mp3` = `eb0f530b053ff17b4dae72f2d2234c9a32896ff7fdfdc00b919c133a0b56b72c` совпадает с `vocalsSha256` F1-записи Creep (`raw/f1-contour-Radiohead-Creep.json`: `sha256:eb0f530b…`, trackId `1797610023452`) → **ДА, match**.

---

## 2. MIDI-разбор (`vj_metric_v2.smf_notes` / `parse_smf`)

| параметр | значение |
|---|---|
| нот | **298** |
| min start | 20.04 с |
| max end | 231.07 с |
| span MIDI | 211.03 с; аудио 238.6 с → последняя нота заканчивается на **−7530 мс** до конца аудио; первая нота на 20.04 с |
| PPQ (division) | 480 · format 1 · ntrks 2 |
| темп | 120.0 bpm (tempo 500000 µs/qn, один) |
| midi min / max / median | 40 / 81 / 57 |
| длительности min / median / max | 0.070 / 0.264 / 2.404 с |
| нот < 0.15 с | **57** из 298 |
| velocity min / max / median | 15 / 127 / 97 |
| UI «Нот: N» | **282** (на всех 4 скринах) vs 298 в MIDI → расхождение 16 — не разбиралось |

**Оценка offset MIDI↔аудио (без подгонки):**

| метод | n | результат |
|---|---|---|
| медиана (ближайший старт MIDI-ноты с \|Δpitch\|≤2 − старт contour note) | 157 | **−7.8 мс** (p25 −28, p75 +39, p90 +190; \|d\|<250 мс — 134, <500 мс — 146) |
| медиана (ближайший старт MIDI-ноты, без pitch) | 157 | −12.0 мс (mean −19.9; \|d\|<500 мс — 153) |
| первая нота vs первое voiced (F1) | — | 20.04 vs 19.904 → **+135.6 мс** |
| конец: max end 231.07 vs аудио 238.6 | — | **−7530.2 мс**; vs последнее voiced 230.549 → +520.5 мс; vs конец последней contour note 230.571 → +499.1 мс |

**offset_ms = −7.8** (метод: pitch-matched медиана, n=157) → MIDI выровнен по аудио ≈ без сдвига (медиана −8 мс; крайняя первая нота +136 мс).

---

## 3. Сверка с нашими 27 событиями (AUX_OBSERVATION)

Наши события: `raw/pitchline-bounces-Radiohead-Creep-2026-12-18.json` (SHA `5ee8c8ee…`), серии `S1×1, S2×1, S3×6, S4×3, S5×6, S6×8, S7×1, S8×1`. Окно сверки: `[tStart−0.1, tEnd+0.1]`; в таблице — все пересекающие ноты MorningDaw (s–e, midi, cov = доля окна).
**Правила AUX-классификации (описательные, не вердикт):** `aux_note_at_run` — есть пересекающая нота с \|midi−runMed\|≤1.0; `aux_continuous_ctx` — таких нет, и union-покрытие окна нотами с \|midi−ctx_mean\|≤1.5 ≥0.8; `aux_gap` — пересекающих нот нет; `aux_other` — остальное (cov<0.8). `Δ к run` = midi − runMed; `Δ к ctx` = midi − mean(ctx); при нескольких нотах — списком в порядке таблицы. `run_cov` — суммарная cov окна нотами на высоте run.

| # | серия | окно (с) | dir/src | runMed | ctx | ноты MorningDaw ∩ окна (s–e, midi (cov)) | cov ctx | Δ к run | Δ к ctx | AUX-класс |
|---|---|---|---|---|---|---|---|---|---|
| E1 | S1 | 73.131–73.216 | up/segment | 70.487 | [57.672, 59.228] | 72.929–73.079, 70 (0.17); 73.079–73.278, 71 (0.70); 73.278–73.618, 59 (0.13) | 0.13 | −0.49 / +0.51 / −11.49 | +11.55 / +12.55 / +0.55 | **aux_note_at_run** (run_cov 0.87) |
| E2 | S2 | 131.755–131.797 | down/frame | 39 | [52, 51] | 131.656–131.785, 52 (0.53); 131.785–132.315, 51 (0.46) | 0.99 | +13.00 / +12.00 | +0.50 / −0.50 | **aux_continuous_ctx** |
| E3 | S3 | 136.000–136.085 | up/segment | 69.432 | [58.205, 58.379] | 135.726–135.966, 57 (0.23); 135.966–136.096, 69 (0.46); 136.096–136.794, 71 (0.31) | 0.23 | −12.43 / −0.43 / +1.57 | −1.29 / +10.71 / +12.71 | **aux_note_at_run** (run_cov 0.46) |
| E4 | S3 | 136.107–136.149 | down/frame | 58 | [69, 71] | 135.966–136.096, 69 (0.37); 136.096–136.794, 71 (0.63) | 1.00 | +11.00 / +13.00 | −1.00 / +1.00 | **aux_continuous_ctx** |
| E5 | S3 | 136.171–136.320 | up/frame | 71 | [58, 59] | 135.966–136.096, 69 (0.07); 136.096–136.794, 71 (0.93) | 0.00 | −2.00 / +0.00 | +10.50 / +12.50 | **aux_note_at_run** (run_cov 0.93) |
| E6 | S3 | 136.469–136.491 | up/frame | 71.5 | [59, 59] | 136.096–136.794, 71 (1.00) | 0.00 | −0.50 | +12.00 | **aux_note_at_run** (run_cov 1.00) |
| E7 | S3 | 136.619–136.683 | up/frame | 72 | [59, 59] | 136.096–136.794, 71 (1.00) | 0.00 | −1.00 | +12.00 | **aux_note_at_run** (run_cov 1.00) |
| E8 | S3 | 136.704–136.768 | down/frame | 59 | [72, 71] | 136.096–136.794, 71 (0.72); 136.794–137.214, 71 (0.28) | 1.00 | +12.00 / +12.00 | −0.50 / −0.50 | **aux_continuous_ctx** |
| E9 | S4 | 145.173–145.237 | down/frame | 62 | [74, 74] | 145.035–145.425, 74 (1.00) | 1.00 | +12.00 | +0.00 | **aux_continuous_ctx** |
| E10 | S4 | 145.259–145.387 | up/frame | 74 | [62, 61.5] | 145.035–145.425, 74 (0.81); 145.425–145.594, 62 (0.19) | 0.19 | +0.00 / −12.00 | +12.25 / +0.25 | **aux_note_at_run** (run_cov 0.81) |
| E11 | S4 | 145.899–145.963 | up/segment | 73.215 | [60.632, 60.579] | 145.594–145.824, 59 (0.10); 145.824–146.223, 61 (0.91) | 0.91 | −14.22 / −12.22 | −1.61 / +0.39 | **aux_continuous_ctx** |
| E12 | S5 | 170.027–170.176 | down/frame | 67 | [79, 79] | 169.579–171.466, 79 (1.00) | 1.00 | +12.00 | +0.00 | **aux_continuous_ctx** |
| E13 | S5 | 170.197–170.325 | up/frame | 79 | [67, 67] | 169.579–171.466, 79 (1.00) | 0.00 | +0.00 | +12.00 | **aux_note_at_run** (run_cov 1.00) |
| E14 | S5 | 170.347–170.496 | down/frame | 67 | [79, 79] | 169.579–171.466, 79 (1.00) | 1.00 | +12.00 | +0.00 | **aux_continuous_ctx** |
| E15 | S5 | 170.517–170.581 | up/frame | 79 | [67, 67] | 169.579–171.466, 79 (1.00) | 0.00 | +0.00 | +12.00 | **aux_note_at_run** (run_cov 1.00) |
| E16 | S5 | 171.264–171.328 | up/frame | 79 | [67, 67] | 169.579–171.466, 79 (1.00) | 0.00 | +0.00 | +12.00 | **aux_note_at_run** (run_cov 1.00) |
| E17 | S5 | 172.075–172.160 | down/frame | 66 | [78, 78] | 171.734–172.283, 78 (1.00) | 1.00 | +12.00 | +0.00 | **aux_continuous_ctx** |
| E18 | S6 | 179.947–179.968 | up/frame | 79.5 | [69, 67] | 177.502–179.906, 69 (0.27); 179.906–181.193, 79 (0.73) | 0.27 | −10.50 / −0.50 | +1.00 / +11.00 | **aux_note_at_run** (run_cov 0.73) |
| E19 | S6 | 180.075–180.181 | up/frame | 80 | [67, 67] | 179.906–181.193, 79 (1.00) | 0.00 | −1.00 | +12.00 | **aux_note_at_run** (run_cov 1.00) |
| E20 | S6 | 180.203–180.267 | down/frame | 67 | [80, 80] | 179.906–181.193, 79 (1.00) | 1.00 | +12.00 | −1.00 | **aux_continuous_ctx** |
| E21 | S6 | 180.288–180.373 | up/frame | 80 | [67, 67] | 179.906–181.193, 79 (1.00) | 0.00 | −1.00 | +12.00 | **aux_note_at_run** (run_cov 1.00) |
| E22 | S6 | 180.651–180.693 | up/frame | 79 | [67, 67] | 179.906–181.193, 79 (1.00) | 0.00 | +0.00 | +12.00 | **aux_note_at_run** (run_cov 1.00) |
| E23 | S6 | 181.525–181.568 | down/frame | 66 | [79, 78] | 181.193–182.321, 79 (1.00) | 1.00 | +13.00 | +0.50 | **aux_continuous_ctx** |
| E24 | S6 | 181.589–181.675 | up/frame | 78 | [66, 66] | 181.193–182.321, 79 (1.00) | 0.00 | +1.00 | +13.00 | **aux_note_at_run** (run_cov 1.00) |
| E25 | S6 | 182.123–182.251 | up/frame | 79 | [66, 67] | 181.193–182.321, 79 (0.91); 182.321–182.560, 79 (0.09) | 0.00 | +0.00 / +0.00 | +12.50 / +12.50 | **aux_note_at_run** (run_cov 1.00) |
| E26 | S7 | 187.733–187.776 | down/frame | 43 | [55, 55] | 187.050–187.988, 55 (1.00) | 1.00 | +12.00 | +0.00 | **aux_continuous_ctx** |
| E27 | S8 | 215.147–215.189 | down/frame | 40 | [51, 51] | 214.677–215.106, 51 (0.24); 215.106–215.266, 40 (0.66); 215.266–215.964, 51 (0.10) | 0.34 | +11.00 / +0.00 / +11.00 | +0.00 / −11.00 / +0.00 | **aux_note_at_run** (run_cov 0.66) |

**Счётчики:** `aux_note_at_run` **16** (E1, E3, E5, E6, E7, E10, E13, E15, E16, E18, E19, E21, E22, E24, E25, E27) · `aux_continuous_ctx` **11** (E2, E4, E8, E9, E11, E12, E14, E17, E20, E23, E26) · `aux_gap` 0 · `aux_other` 0.
*Это факты AUX-данных, не вердикт.*

Выход: `morningdaw/Radiohead-Creep/morningdaw-compare-Creep-2026-12-18.json` SHA-256 `e2be60e4322fb37f24b3d0d5cbb36fb7070a225affb081767bde109627b31339`.

---

## 4. Скриншоты MorningDaw (4 PNG, 1920×1031) — визуальный просмотр 006

Все — «Clip editor → Коррекция высоты тона», `Radiohead-Creep_vocals`, 44100 Гц / 16-bit / **238.66 с**, «Нот: 282», сетка C2–C6: красный waveform, белая кривая питча + нотные сегменты.

| файл | шкала (такты → время) | покрывает наши события | что видно | SHA-256 |
|---|---|---|---|---|
| `MorningDaw_z47TMrzTPM.png` | 13–37 · 0:24.000–1:12.000; плейхед такт 25 = 0:48.000 | — (E1 1:13.1 — за правым краем шкалы) | окно ≈24–72 с; waveform + питч + ноты | `b938bb878b64c747943ad64b6a40994b0679420a9aee921f774b750aafef44a0` |
| `MorningDaw_gSu3oUdORi.png` | 37–65 · 1:12.000–2:08.000 | E1 (73.131 ≈ 1:13.1) | окно ≈72–128 с | `b9e30486a37fe5f2a5f5ba38b355b617ad4cd17bd8d97100cb37647e82aab8dd` |
| `MorningDaw_McVms6XAck.png` | 65–93 · 2:08.000–3:04.000 | E2–E25 (2:11.8 … 3:02.3) | окно ≈128–184 с — зоны E2, S3, S4, S5 и начало S6; скачки между высокими (C5) и средними (C4) нотами | `6b43970c1d7c053c82552dda20b21919f3d507fa400f90bceaa141b484a7d13c` |
| `MorningDaw_DG0n4Gbpur.png` | 89–117 · 2:56.000–3:52.000 | E18–E27 (2:59.9 … 3:35.1) | окно ≈176–232 с — хвост S6, E26 (3:07.7), E27 (3:35.1), финал до 3:52 | `4a8deeb2166350237156efb088b6c68fc2638568316098edca4bb85ce81df385` |

*`visual_review`: 006 — описания выше; 702_1 / OWNER могут перепроверить (файлы в `morningdaw/Radiohead-Creep/`, SHA в MANIFEST).*

---

## 5. Границы и замечания

- `ref_run = NOT_AVAILABLE`, `ref_kinds = NOT_AVAILABLE`; статус данных — `AUX_VIEW / pseudo_reference`; события — `AUX_OBSERVATION`; `OWNER_CONFIRMED` не присваивался; никаких вердиктов REAL_SHIFT/ERROR.
- `vj_metric_v2.py` / `vj_newtrack_check.py` не изменялись (использованы только `smf_notes`/`parse_smf`).
- `src/` не тронут (porcelain 88), commit/push нет, A/held-out/golden/rev3.4/§4 не трогались.
- Замечания: (1) UI «Нот: 282» vs 298 в MIDI — не разбиралось; (2) end MIDI 231.07 vs аудио 238.6 → −7530 мс (хвост); (3) first-note vs first-voiced +135.6 мс при медиане −7.8 мс; (4) `S`-серии и `ref`-метрики не пересчитывались.
- **STOP** после отчёта.

— 006 · 2026-12-18 · MORNINGDAW-AUX-03 · AUX_VIEW / OBSERVATION.
