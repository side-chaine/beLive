# 006 · MORNINGDAW-AUX-02 · Земфира — ИСКАЛА · 2026-12-18

**От:** 006 (Диагност, WSL/Linux, read-only) · **Кому:** 007 / 702_1
**Задача:** `MORNINGDAW-AUX-02` (промт 006 2026-12-18)
**Статус:** **AUX_VIEW / OBSERVATION** — данные MorningDaw = **pseudo_reference**, НЕ ground truth, НЕ канон, НЕ `ref_run/ref_kinds`. События — `AUX_OBSERVATION` (никаких вердиктов REAL_SHIFT/ERROR; `OWNER_CONFIRMED` не присваивался). `ref_run/ref_kinds = NOT_AVAILABLE`.
**Границы:** `src/` не менялся (porcelain 88), commit/push нет; A/held-out/golden/rev3.4/§4 не трогались; `vj_metric_v2.py` / `vj_newtrack_check.py` не менялись (использованы как парсер `smf_notes`/`parse_smf`).

---

## 0. Итог (коротко)

- INTAKE: `team-m/reports/observations/newtracks-2026-12-18/morningdaw/Zemfira-ISKALA/` — скопированы MIDI, 6 PNG, `export.json`, `lyrics.txt` (9 файлов) + `MANIFEST.json` `57367845…`; mp3/cover/stems не копировались (SHA+путь). **vocals.mp3 SHA совпал** с `vocalsSha256` F1-записи ИСКАЛА (`3622cb2d…`) — **да**.
- MIDI (`vj_metric_v2.smf_notes`): **419 нот**, start 20.269 → end 208.422 с (span 188.153 с), PPQ 480, tempo 120.0 bpm, format 1 / 2 трека; midi 40…77 (медиана 65); длительности 0.070…1.307 с (медиана 0.250); нот <0.15 с — **88**. UI на скринах: «Нот: 403» (≠ 419, расхождение 16 — не разбиралось).
- Offset MIDI↔аудио: **−11.5 мс** (метод: медиана pitch-matched ±2 пт, n=232; без pitch −12.0 мс, n=233; первая нота vs первое voiced **−19.2 мс**); MIDI max end 208.422 vs аудио 214.0 → **−5578 мс** (хвост). Подгонки не было.
- Сверка 10 событий (AUX): **aux_note_at_run 3** (E6, E8, E10) · **aux_continuous_ctx 5** (E1–E4, E9) · **aux_gap 0** · **aux_other 2** (E5, E7). У E6/E8/E10 нота на высоте run перекрывает окно на 0.60 / 0.19 / 0.68; у E1–E4, E9 окно полностью (1.00) покрыто нотами на высоте ctx; E5 — пересекает только нота midi 45 (cov 0.14), E7 — ctx-нота 74 покрывает 49% окна (<0.8).
- 6 PNG просмотрены (006 видит изображения) — описания в §5; 702_1/OWNER могут перепроверить.

---

## 1. INTAKE + SHA

Каталог: `team-m/reports/observations/newtracks-2026-12-18/morningdaw/Zemfira-ISKALA/`
`MANIFEST.json` SHA-256 `57367845e21c6dabe69ea61e57524420f124f8e49c378ed3054aad70ae5db3ee` (status `AUX_VIEW_PSEUDO_REFERENCE`; note «MorningDaw export, not ground truth; not for canonical ref metrics»).

| файл | type | размер | SHA-256 |
|---|---|---|---|
| `MorningDaw_1LMFDMEbNk.png` | png | 284052 | `c1398ac54d7ab0f7b4bc0c931980c416e2d843f964de5cdfa4815bdfdc065bb3` |
| `MorningDaw_93Gy0ks4Ks.png` | png | 252524 | `e4d2da9f599206026c40754ae1d10f9690ff53c782d07bfd43e31980886936fb` |
| `MorningDaw_TzTvmSJX7s.png` | png | 263445 | `d1f456d836760f566e96f3728fa54807f78e3b71e33dbbe0aa8e641e73244f60` |
| `MorningDaw_eFLRTBkye4.png` | png | 272862 | `94f1e5c66b65e717cc19071db2b7ccbe40f682c4b6c9ffaaf01669008c94dc2c` |
| `MorningDaw_eX6bvJqTY7.png` | png | 225515 | `047adface68094f2d8afe9cb40da34304bd6dad3d236e11d80fb7bd971462588` |
| `MorningDaw_j8s3NKWUYj.png` | png | 246595 | `348d9827f72eec3c2d3cc3668e93c8f0a02f10b37fcfa06d06bb20a7e23d7829` |
| `export.json` | json | 10677 | `0e1e74722f22df8eb8f22983d4cbc536dbbed4ea7f97e2865785212d409a3416` |
| `lyrics.txt` | txt | 1281 | `1c6f3a1974e1f68807390cd36fc090e597f615f3994b67f05fd844944eab5a30` |
| `Земфира-ИСКАЛА_vocals Melody - Земфира-ИСКАЛА_vocals Melody.mid` | midi | 3983 | `163a1fde140e86462db247981a5f947cf496d4169989ddff9a6e027aeb8958f4` |

Не копировались (SHA + путь — в `MANIFEST.json` → `not_copied`): `Земфира-ИСКАЛА.mp3`, `Земфира-ИСКАЛА_vocals.mp3`, `cover.jpg`, `stems/{bass,drums,guitar,keys,other}.mp3` (8 файлов).

**Проверка vocals:** SHA `Земфира-ИСКАЛА_vocals.mp3` = `3622cb2dcc2761e6d104146904e53e66f91d4075a516e62b5994d187fdb2054b` совпадает с `vocalsSha256` F1-записи ИСКАЛА (`raw/f1-contour-Zemfira-ISKALA.json`: `sha256:3622cb2d…`, trackId `1797610105122`) → **ДА, match**.

---

## 2. MIDI-разбор (`vj_metric_v2.smf_notes` / `parse_smf`)

| параметр | значение |
|---|---|
| нот | **419** |
| min start | 20.269 с |
| max end | 208.422 с |
| span MIDI | 188.153 с; аудио 214.0 с → последняя нота заканчивается на **−5578 мс** до конца аудио; первая нота на 20.269 с |
| PPQ (division) | 480 · format 1 · ntrks 2 |
| темп | 120.0 bpm (tempo 500000 µs/qn, один) |
| midi min / max / median | 40 / 77 / 65 |
| длительности min / median / max | 0.070 / 0.250 / 1.307 с |
| нот < 0.15 с | **88** из 419 |
| velocity min / max / median | 13 / 127 / 86 |
| UI «Нот: N» | **403** (на всех 6 скринах) vs 419 в MIDI → расхождение 16 — не разбиралось |

**Оценка offset MIDI↔аудио (без подгонки):**

| метод | n | результат |
|---|---|---|
| медиана (ближайший старт MIDI-ноты с \|Δpitch\|≤2 − старт contour note) | 232 | **−11.5 мс** (p25 −21, p75 +6, p90 +52; \|d\|<250 мс — 213, <500 мс — 222) |
| медиана (ближайший старт MIDI-ноты, без pitch) | 233 | −12.0 мс (mean −7.3; \|d\|<500 мс — 231) |
| первая нота vs первое voiced (F1) | — | 20.269 vs 20.288 → **−19.2 мс** |
| конец: max end 208.422 vs аудио 214.0 | — | **−5578.1 мс**; vs последнее voiced 205.184 → +3237.9 мс; vs конец последней contour note 205.205 → +3216.5 мс |

**offset_ms = −11.5** (метод: pitch-matched медиана, n=232) → MIDI выровнен по аудио без заметного сдвига (≈ −12 мс).

---

## 3. Сверка с нашими 10 событиями (AUX_OBSERVATION)

Наши события: `raw/pitchline-bounces-Zemfira-ISKALA-2026-12-18.json` (SHA `233859e3…`). Серии: S1×1 (E1), S2×3 (E2–E4), S3×6 (E5–E10). Окно сверки: `[tStart−0.1, tEnd+0.1]`; для каждого — пересекающие ноты MorningDaw + ближайшая к середине (в таблице — все пересекающие; cov = доля окна).
**Правила AUX-классификации (описательные, не вердикт):** `aux_note_at_run` — есть пересекающая нота с \|midi−runMed\|≤1.0; `aux_continuous_ctx` — таких нет, и union-покрытие окна нотами с \|midi−ctx_mean\|≤1.5 ≥0.8; `aux_gap` — пересекающих нот нет; `aux_other` — остальное (cov<0.8). `Δ к run` = midi − runMed; `Δ к ctx` = midi − mean(ctx).

| # | окно (с) | dir/src | runMed | ctx | ноты MorningDaw ∩ окна (s–e, midi, cov) | cov ctx | Δ к run | Δ к ctx | AUX-класс |
|---|---|---|---|---|---|---|---|---|
| E1 | 156.053–156.096 | down/segment | 52.274 | [64.311, 64.508] | 155.601–156.060, 64 (0.44); 156.060–156.259, 64 (0.56) | 1.00 | +11.73 | −0.41 | **aux_continuous_ctx** |
| E2 | 174.976–175.040 | up/frame | 76 | [64, 64] | 174.428–175.646, 64 (1.00) | 1.00 | −12 | 0.0 | **aux_continuous_ctx** |
| E3 | 175.616–175.659 | up/frame | 76 | [64, 64] | 174.428–175.646, 64 (0.535); 175.646–176.154, 64 (0.465) | 1.00 | −12 | 0.0 | **aux_continuous_ctx** |
| E4 | 176.235–176.299 | up/frame | 74 | [63, 63] | 175.646–176.154, 64 (0.072); 176.154–176.344, 62 (0.72); 176.344–176.833, 64 (0.208) | 1.00 | −10 / −12 / −10 | +1.0 / −1.0 / +1.0 | **aux_continuous_ctx** |
| E5 | 179.584–179.691 | up/segment | 75.613 | [62.479, 63.903] | 179.747–179.876, 45 (0.143) | 0.00 | −30.61 | −18.19 | **aux_other** |
| E6 | 181.184–181.333 | up/frame | 74 | [62, 62] | 180.994–181.164, 62 (0.229); 181.164–181.373, 74 (0.599) | 0.23 | −12 / 0 | 0.0 / +12.0 | **aux_note_at_run** (run_cov 0.60) |
| E7 | 181.355–181.397 | down/frame | 62 | [74, 74] | 181.164–181.373, 74 (0.488) | 0.49 | +12 | 0.0 | **aux_other** |
| E8 | 181.419–181.504 | up/segment | 74.34 | [62.281, 62.57] | 181.164–181.373, 74 (0.189); 181.512–181.622, 53 (0.323) | 0.00 | −0.34 / −21.34 | +11.57 / −9.43 | **aux_note_at_run** (run_cov 0.19) |
| E9 | 182.699–182.741 | down/frame | 64 | [77, 77] | 182.520–182.899, 77 (1.00) | 1.00 | +13 | 0.0 | **aux_continuous_ctx** |
| E10 | 182.763–182.912 | up/frame | 77 | [64, 65] | 182.520–182.899, 77 (0.676); 182.899–183.069, 65 (0.324) | 0.32 | 0 / −12 | +12.5 / +0.5 | **aux_note_at_run** (run_cov 0.68) |

**Счётчики:** `aux_note_at_run` 3 (E6, E8, E10) · `aux_continuous_ctx` 5 (E1–E4, E9) · `aux_gap` 0 · `aux_other` 2 (E5, E7).
Замечания к фактам: у E6/E8/E10 есть нота на высоте run, но её перекрытие окна разное (0.60 / 0.19 / 0.68); у E1–E4/E9 окно целиком занято нотами на высоте ctx; у E5 пересекает только низкая нота midi 45 (cov 0.14); у E7 ctx-нота 74 перекрывает 49%. Это **факты AUX-данных, не вердикт**.

Выход: `morningdaw/Zemfira-ISKALA/morningdaw-compare-ISKALA-2026-12-18.json` SHA-256 `7caa4d5b23f2f64b3695648d61c009cccbcc13ba4c87c499bd63a8032cae687a`.

---

## 4. Скриншоты MorningDaw (6 PNG, 1920×1031) — визуальный просмотр 006

Все — «Clip editor → Коррекция высоты тона», `Земфира-ИСКАЛА_vocals`, 44100 Гц / 16-bit / **214.02 с**, «Нот: 403», сетка C2–C5: красный waveform, белая кривая питча + нотные сегменты.

| файл | шкала (такты → время) | покрывает наши события | что видно | SHA-256 |
|---|---|---|---|---|
| `MorningDaw_1LMFDMEbNk.png` | 11–25 · 0:20.000–0:48.000; плейхед такт 25 = 0:48.000 | — | окно ≈20–48 с (самое начало; первая нота MIDI 20.269 с); waveform + питч + ноты C2–C5 | `c1398ac54d7ab0f7b4bc0c931980c416e2d843f964de5cdfa4815bdfdc065bb3` |
| `MorningDaw_TzTvmSJX7s.png` | 25–39 · 0:48.000–1:16.000 | — | окно ≈48–76 с; то же представление | `d1f456d836760f566e96f3728fa54807f78e3b71e33dbbeaa8e641e73244f60` |
| `MorningDaw_eX6bvJqTY7.png` | 39–51 · 1:16.000–1:40.000 | — | окно ≈76–100 с | `047adface68094f2d8afe9cb40da34304bd6dad3d236e11d80fb7bd971462588` |
| `MorningDaw_eFLRTBkye4.png` | 61–75 · 2:00.000–2:28.000 | — | окно ≈120–148 с | `94f1e5c66b65e717cc19071db2b7ccbe40f682c4b6c9ffaaf01669008c94dc2c` |
| `MorningDaw_93Gy0ks4Ks.png` | 75–89 · 2:28.000–2:56.000 | E1 (2:36.1), E2 (2:55.0) | окно ≈148–176 с — зоны E1 и E2 (E2 у правого края окна) | `e4d2da9f599206026c40754ae1d10f9690ff53c782d07bfd43e31980886936fb` |
| `MorningDaw_j8s3NKWUYj.png` | 89–103 · 2:56.000–3:24.000 | E3–E10 (2:55.6–3:02.9; E3 на левой границе) | окно ≈176–204 с — кластер E3–E10: длинные высокие плато (C5) и короткие скачки/переходы в районе 3:00–3:03 | `348d9827f72eec3c2d3cc3668e93c8f0a02f10b37fcfa06d06bb20a7e23d7829` |

*`visual_review`: 006 — описания выше; 702_1 / OWNER могут перепроверить (файлы в `morningdaw/Zemfira-ISKALA/`, SHA в MANIFEST).*

---

## 5. Границы и замечания

- `ref_run = NOT_AVAILABLE`, `ref_kinds = NOT_AVAILABLE`; статус данных — `AUX_VIEW / pseudo_reference`; события — `AUX_OBSERVATION`; `OWNER_CONFIRMED` не присваивался; никаких вердиктов REAL_SHIFT/ERROR.
- `vj_metric_v2.py` / `vj_newtrack_check.py` не изменялись (использованы только `smf_notes`/`parse_smf`).
- `src/` не тронут (porcelain 88), commit/push нет, A/held-out/golden/rev3.4/§4 не трогались.
- Замечания: (1) UI «Нот: 403» vs 419 в MIDI — не разбиралось; (2) end MIDI 208.422 vs аудио 214.0 → −5578 мс (хвост); (3) E5/E7 — `aux_other` (cov_ctx 0.0 / 0.49); (4) `S`-серии и `ref`-метрики не пересчитывались.
- **STOP** после отчёта.

— 006 · 2026-12-18 · MORNINGDAW-AUX-02 · AUX_VIEW / OBSERVATION.
