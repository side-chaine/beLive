# 006 · MORNINGDAW-AUX-01 · Jeff Buckley — Hallelujah · 2026-12-18

**От:** 006 (Диагност, WSL/Linux, read-only) · **Кому:** 007 / 702_1
**Задача:** `MORNINGDAW-AUX-01` (промт 006 2026-12-18)
**Статус:** **AUX_VIEW / OBSERVATION** — данные MorningDaw = **pseudo_reference**, НЕ ground truth, НЕ канон, НЕ `ref_run/ref_kinds`. События — `AUX_OBSERVATION` (никаких вердиктов REAL_SHIFT/ERROR; `OWNER_CONFIRMED` не присваивался). `ref_run/ref_kinds = NOT_AVAILABLE`.
**Границы:** `src/` не менялся (porcelain 88), commit/push нет; A/held-out/golden/rev3.4/§4 не трогались; `vj_metric_v2.py` / `vj_newtrack_check.py` не менялись (использованы как парсер `smf_notes`/`parse_smf`).

---

## 0. Итог (коротко)

- INTAKE: `team-m/reports/observations/newtracks-2026-12-18/morningdaw/JeffBuckley-Hallelujah/` — скопированы MIDI, 7 PNG, `export.json`, `lyrics.txt` (10 файлов) + `MANIFEST.json` (`80f387c1…`); mp3 не копировались (SHA+путь в манифесте). **vocals.mp3 SHA совпал** с `vocalsSha256` F1-записи Hallelujah (`3157af44…`) — **да**.
- MIDI (`vj_metric_v2.smf_notes`): **521 нота**, start 59.629 → end 406.002 с (span 346.373 с), PPQ 480, tempo 120.0 bpm, format 1 / 2 трека; midi 41…79 (медиана 56); нота <0.15 с — 87; длительности 0.070…15.515 с (медиана 0.299).
- Offset MIDI↔аудио: **−3.2 мс** (метод: медиана `ближайший старт MIDI-ноты (|Δpitch|≤2) − старт contour note`, n=172; все-ноты: −7.3 мс, n=173; первая нота vs первое voiced: **+23.8 мс**); MIDI max end 406.002 vs аудио 411.63 → **−5628 мс** (хвост). Подгонки не было.
- Сверка с нашими 10 событиями (AUX): **aux_note_at_run 0 · aux_continuous_ctx 8 · aux_gap 0 · aux_other 2** (E4, E9 — покрытие ctx-нотой 0.74 < 0.8). Ни у одного события нет ноты MorningDaw на высоте run (`runMed ±1`); в 8/10 окно полностью покрыто нотами на высоте ctx (непрерывный контекст).
- 7 PNG просмотрены (006 видит изображения) — описания в §5; 702_1/OWNER могут перепроверить.

---

## 1. INTAKE + SHA

Каталог: `team-m/reports/observations/newtracks-2026-12-18/morningdaw/JeffBuckley-Hallelujah/`
`MANIFEST.json` SHA-256 `80f387c12cb0b511ba0f0428b61f58106aa8a66eb79b29688b50e13943bec29c` (status `AUX_VIEW_PSEUDO_REFERENCE`; note «MorningDaw export, not ground truth; not for canonical ref metrics»).

| файл | type | размер | SHA-256 |
|---|---|---|---|
| `Jeff Buckley - Hallelujah_vocals Melody - Jeff Buckley - Hallelujah_vocals Melody.mid` | midi | 4885 | `637f5826fc786a8357e5b42061360eb50ea3e8ff8c0c1d13269c80f2beffa7e9` |
| `MorningDaw_0T7YlqmHK0.png` | png | 242268 | `c82fb66c6ba70cfab0777af578b02bed247926632dc86550c7177c2c3b28a49e` |
| `MorningDaw_NxzUlVO414.png` | png | 237364 | `8a3b85b5bb330af73b9f4beea4f164de0ca4160ce2721fd112c5b6858c8d8c59` |
| `MorningDaw_O2fcTCNLQ3.png` | png | 242507 | `00bb15f09df9a2b02efd8ac5aa0889e08d36ab3829649476add9e116798f559d` |
| `MorningDaw_c9W1JRH0Ht.png` | png | 200997 | `cdc37d6afd936e59fc23d830c09863739d892d12bd4625d6024916355ce467e3` |
| `MorningDaw_dT1Hwb8FEL.png` | png | 228934 | `bdeca6f9c1153c5543d94a4bc4ded995388224fb3a309b2e6655a3be8bbb03cc` |
| `MorningDaw_gTBBq3Dtjq.png` | png | 238528 | `c75f40015b4221356c546edee329d0605bedf530206bdda8aea20a59670072e3` |
| `MorningDaw_xppcxTdbb9.png` | png | 220426 | `70f0f07ab51ca7ca5cbc91758e6060a0fd5ef36dd69572eea8b873ffc89d841c` |
| `export.json` | json | 16794 | `f5c34b0e69be018613e81be31ac549cf8bcaa6c00bafc4872bb2a809225cb657` |
| `lyrics.txt` | txt | 1483 | `e8466e8a2abc1a93939179907d736609a1753de862a37b84f960d1fbb8fe0f9d` |

Не копировались (SHA + путь):
| файл | размер | SHA-256 |
|---|---|---|
| `Jeff Buckley - Hallelujah_vocals.mp3` | 16466590 | `3157af440d883a5dbf2823579f06c9b930e36a1e0497154366a72d90a45e519b` |
| `Jeff Buckley - Hallelujah.mp3` | 16466590 | `39fff07f720777e0951f8d958e3272dd4f5b9155d7a3f0c89b2cc08ac88b3c0c` |

**Проверка vocals:** SHA `vocals.mp3` = `3157af44…` совпадает с `vocalsSha256` F1-записи Hallelujah (`raw/f1-contour-JeffBuckley-Hallelujah.json`: `sha256:3157af44…`, trackId `1797610203927`) → **ДА, match**.

---

## 2. MIDI-разбор (`vj_metric_v2.smf_notes` / `parse_smf`)

| параметр | значение |
|---|---|
| нот | **521** |
| min start | 59.629 с |
| max end | 406.002 с |
| span MIDI | 346.373 с; аудио 411.63 с → последняя нота заканчивается на **−5628 мс** до конца аудио; первая нота на 59.629 с |
| PPQ (division) | 480 · format 1 · ntrks 2 |
| темп | 120.0 bpm (tempo 500000 µs/qn, один) |
| midi min / max / median | 41 / 79 / 56 |
| длительности нот min / median / max | 0.070 / 0.299 / 15.515 с |
| нот < 0.15 с | **87** из 521 |
| velocity min / max / median | 10 / 127 / 75 |

**Оценка offset MIDI↔аудио (без подгонки):**

| метод | n | результат |
|---|---|---|
| медиана (ближайший старт MIDI-ноты с \|Δpitch\|≤2 − старт contour note) | 172 | **−3.2 мс** (p25 −16, p75 +74, p90 +576; \|d\|<250 мс — 136, <500 мс — 150) |
| медиана (ближайший старт MIDI-ноты, без pitch) | 173 | −7.3 мс (mean +6.4; \|d\|<500 мс — 170) |
| первая нота vs первое voiced (F1) | — | 59.629 vs 59.605 → **+23.8 мс** |
| конец: max end 406.002 vs аудио 411.63 | — | **−5627.9 мс**; vs последнее voiced 405.184 → +818.1 мс; vs конец последней contour note 405.099 → +903.4 мс |

**offset_ms = −3.2** (метод: pitch-matched медиана, n=172) → MIDI выровнен по аудио без заметного сдвига (в пределах ±10 мс по медиане; хвост в конце — просто тишина/неразмеченный финал).

---

## 3. Сверка с нашими 10 событиями (AUX_OBSERVATION)

Наши события: `raw/pitchline-bounces-JeffBuckley-Hallelujah-2026-12-18.json` (SHA `0f86959f…`). Окно сверки: `[tStart−0.1, tEnd+0.1]`; для каждого — пересекающие ноты MorningDaw + ближайшая к середине (она же в таблице).
**Правила AUX-классификации (описательные, не вердикт):** `aux_note_at_run` — есть пересекающая нота с \|midi−runMed\|≤1.0; `aux_continuous_ctx` — таких нет, и union-покрытие окна нотами с \|midi−ctx_mean\|≤1.5 ≥0.8; `aux_gap` — пересекающих нот нет; `aux_other` — остальное. `Δ к run` = midi − runMed; `Δ к ctx` = midi − mean(ctx).

| # | окно (с) | dir/src | runMed | ctx | ноты MorningDaw ∩ окна (s–e, midi) | cov | Δ к run | Δ к ctx | AUX-класс |
|---|---|---|---|---|---|---|---|---|
| E1 | 80.363–80.405 | up/frame | 74 | [62, 61] | 80.123–80.592, 62 | 1.00 | −12 | +0.5 | **aux_continuous_ctx** |
| E2 | 89.216–89.280 | down/frame | 45 | [57, 57] | 88.304–90.080, 57 | 1.00 | +12 | 0.0 | **aux_continuous_ctx** |
| E3 | 93.163–93.248 | down/segment | 40.262 | [52.459, 51.794] | 91.736–93.972, 52 | 1.00 | +11.74 | −0.13 | **aux_continuous_ctx** |
| E4 | 127.147–127.189 | up/frame | 72 | [60, 59] | 126.926–127.226, 60 | 0.74 | −12 | +0.5 | **aux_other** |
| E5 | 178.197–178.219 | up/segment | 72.434 | [60.071, 59.908] | 177.551–178.150, 60; 178.150–178.400, 60 | 1.00 | −12.43 | +0.01 | **aux_continuous_ctx** |
| E6 | 180.544–180.587 | up/frame | 74 | [62.5, 62] | 180.246–181.293, 62 | 1.00 | −12 | −0.25 | **aux_continuous_ctx** |
| E7 | 233.152–233.195 | up/frame | 76 | [64, 63] | 232.646–233.295, 64; 233.295–233.733, 62 | 1.00 | −12 / −14 | +0.5 / −1.5 | **aux_continuous_ctx** |
| E8 | 310.400–310.464 | down/segment | 43.387 | [55.647, 53.887] | 309.821–310.490, 55; 310.490–311.018, 54 | 1.00 | +11.61 / +10.61 | +0.23 / −0.77 | **aux_continuous_ctx** |
| E9 | 312.320–312.363 | down/frame | 40 | [53, 52.5] | 312.266–312.445, 53 | 0.74 | +13 | +0.25 | **aux_other** |
| E10 | 323.861–323.904 | up/frame | 74 | [63, 62] | 323.500–324.548, 62 | 1.00 | −12 | −0.5 | **aux_continuous_ctx** |

**Счётчики:** `aux_note_at_run` 0 · `aux_continuous_ctx` 8 · `aux_gap` 0 · `aux_other` 2 (E4, E9 — окно покрыто ctx-нотой на 74% (<80%), дальше нота кончается/разрыв). Ни одного `aux_note_at_run`: ноты MorningDaw на высоте нашего run (`runMed ±1`) в окнах событий нет; в 8 из 10 окно целиком занято нотами на высоте ctx — но это **не вердикт**, а факт AUX-данных.

Выход: `morningdaw/JeffBuckley-Hallelujah/morningdaw-compare-Hallelujah-2026-12-18.json` SHA-256 `111a680fe08f1f20631ea92fd10dc287a63e75413b867a2a5c943f4221f159ef`.

---

## 4. Скриншоты MorningDaw (7 PNG, 1920×1020) — визуальный просмотр 006

Все — «Clip editor → Коррекция высоты тона», `Jeff Buckley - Hallelujah_vocals`, 44100 Гц / 16-bit, «Нот: 479»: красный waveform, сетка по нотам C3–C5, белая кривая питча + розовые/белые сегменты нот.
*(Замечание: в UI «Нот: 479», а MIDI-файл даёт 521 ноту — расхождение 42 не разбиралось.)*

| файл | шкала (такты → время) | покрывает наши события | что видно | SHA-256 |
|---|---|---|---|---|
| `MorningDaw_dT1Hwb8FEL.png` | 33–49 · 1:04.000–1:36.000; плейхед такт 45 = 1:28.000 | E1 (80.363), E2 (89.216), E3 (93.163) | окно ≈64–98 с; волна+питч+ноты, ход мелодии в районе C3–C5 | `bdeca6f9c1153c5543d94a4bc4ded995388224fb3a309b2e6655a3be8bbb03cc` |
| `MorningDaw_gTBBq3Dtjq.png` | 57–77 · 1:52.000–2:32.000 | E4 (127.147) | окно ≈112–152 с; то же представление | `c75f40015b4221356c546edee329d0605bedf530206bdda8aea20a59670072e3` |
| `MorningDaw_NxzUlVO414.png` | 81–101 · 2:40.000–3:20.000 | E5 (178.197), E6 (180.544) | окно ≈160–200 с | `8a3b85b5bb330af73b9f4beea4f164de0ca4160ce2721fd112c5b6858c8d8c59` |
| `MorningDaw_O2fcTCNLQ3.png` | 105–125 · 3:28.000–4:08.000 | E7 (233.152) | окно ≈208–248 с; waveform + кривая питча + ноты, сетка C3–C5 | `00bb15f09df9a2b02efd8ac5aa0889e08d36ab3829649476add9e116798f559d` |
| `MorningDaw_0T7YlqmHK0.png` | 153–173 · 5:04.000–5:44.000 | E8 (310.400), E9 (312.320), E10 (323.861) | окно ≈304–344 с; waveform + кривая питча + ноты, сетка C3–C5 | `c82fb66c6ba70cfab0777af578b02bed247926632dc86550c7177c2c3b28a49e` |
| `MorningDaw_xppcxTdbb9.png` | 173–193 · 5:44.000–6:24.000 | — (хвост 344–384 с) | переход к длинным выдержанным нотам (C4) | `70f0f07ab51ca7ca5cbc91758e6060a0fd5ef36dd69572eea8b873ffc89d841c` |
| `MorningDaw_c9W1JRH0Ht.png` | 185–205 · 6:08.000–6:48.000 | — (финал 368–408 с) | долгие ноты C4 и ниже, «Нот: 479» | `cdc37d6afd936e59fc23d830c09863739d892d12bd4625d6024916355ce467e3` |

*`visual_review`: 006 — описания выше; 702_1 / OWNER могут перепроверить (файлы в `morningdaw/JeffBuckley-Hallelujah/`, SHA в MANIFEST).*

---

## 5. Границы и замечания

- `ref_run = NOT_AVAILABLE`, `ref_kinds = NOT_AVAILABLE`; статус данных — `AUX_VIEW / pseudo_reference`; события — `AUX_OBSERVATION`; `OWNER_CONFIRMED` не присваивался; никаких вердиктов REAL_SHIFT/ERROR.
- `vj_metric_v2.py` / `vj_newtrack_check.py` не изменялись (использованы только `smf_notes`/`parse_smf`).
- `src/` не тронут (porcelain 88), commit/push нет, A/held-out/golden/rev3.4/§4 не трогались.
- Замечания: (1) UI «Нот: 479» vs 521 в MIDI — не разбиралось; (2) end MIDI 406.002 vs аудио 411.63 → −5628 мс (хвост); (3) E4/E9 — `aux_other` (cov 0.74); (4) `S`-серии/`ref`-метрики не пересчитывались.
- **STOP** после отчёта.

— 006 · 2026-12-18 · MORNINGDAW-AUX-01 · AUX_VIEW / OBSERVATION.
