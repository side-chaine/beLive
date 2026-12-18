# 006 · MORNINGDAW-AUX-04 · Amy Winehouse — Back To Black · 2026-12-18

**От:** 006 (Диагност, WSL/Linux, read-only) · **Кому:** 007 / 702_1
**Задача:** `MORNINGDAW-AUX-04` (промт 006 2026-12-18)
**Статус:** **AUX_VIEW / OBSERVATION** · **`midi_status = NOT_AVAILABLE`** — данные MorningDaw = **pseudo_reference**, НЕ ground truth, НЕ канон, НЕ `ref_run/ref_kinds`; `OWNER_CONFIRMED` не присваивался; `ref_run/ref_kinds = NOT_AVAILABLE`.
**Границы:** `src/` не менялся (porcelain 88), commit/push нет; A/held-out/golden/rev3.4/§4 не трогались; `vj_metric_v2.py` / `vj_newtrack_check.py` не менялись.

---

## 0. Итог (коротко)

- **В `C:\Users\nikit\Downloads\Amy Winehouse - Back To Black\` файла MIDI нет** (ни `*.mid`, ни `*Melody*`; проверено 18.12 20:12; в папке только 4 PNG, mp3/vocals, `export.json`, `lyrics.txt`, `cover.jpg`, `stems/`). → **`midi_status = NOT_AVAILABLE`**. По промту: **offset и сверка с 44 событиями НЕ выполнялись**; отчёт с явным MIDI NOT_AVAILABLE; **STOP**.
- INTAKE выполнен: `team-m/reports/observations/newtracks-2026-12-18/morningdaw/AmyWinehouse-BackToBlack/` — 4 PNG, `export.json`, `lyrics.txt` (6 файлов) + `MANIFEST.json` `31f79891…` (`AUX_VIEW_PSEUDO_REFERENCE`, `midi_status: NOT_AVAILABLE`); mp3/cover/stems не копировались (SHA+путь).
- **vocals.mp3 SHA совпал** с `vocalsSha256` F1-записи Back To Black (`e972182b…`) — **да**.
- 4 PNG просмотрены (006 видит изображения) — описания в §4; в UI «Нот: 428» (сравнивать не с чем — MIDI нет).
- Если OWNER добавит `*_vocals Melody*.mid` — полный протокол (MIDI-разбор + offset + сверка 44 событий) будет выполнен; сейчас — STOP.

---

## 1. INTAKE + SHA

Каталог: `team-m/reports/observations/newtracks-2026-12-18/morningdaw/AmyWinehouse-BackToBlack/`
`MANIFEST.json` SHA-256 `31f7989183b8ece9cf244c728f70662e6e2867714149f1ced8d70ee8a18911c5` (status `AUX_VIEW_PSEUDO_REFERENCE`; note «not ground truth; not for canonical ref metrics»; `midi_status: NOT_AVAILABLE`).

| файл | type | размер | SHA-256 |
|---|---|---|---|
| `MorningDaw_M6QPs0m1DA.png` | png | 283445 | `454b28f550a3776736282655da02c5b3c5c00feccfa17f503fca92a4c38080e0` |
| `MorningDaw_VIWV6B38fw.png` | png | 300377 | `50fc4e59a79606adb6fc0156478adccd4cbb1818f9e70350732442e1a32fbd1a` |
| `MorningDaw_k51fNoTIA6.png` | png | 290222 | `6933a284d91eb116ecf631b8c8e6983aca3c4fe8840efc2b9b3a4ab5a1263061` |
| `MorningDaw_lt98nXJIXm.png` | png | 285131 | `52a78c304d106f2886f4089f549ae87c9ed3f23beea8cd100e9994ac4ee25b5d` |
| `export.json` | json | 12334 | `adffe984e1f72c1ca1fe3e014e7e76cd7b470f3b93ccde3615177db573c01391` |
| `lyrics.txt` | txt | 959 | `b5e1fe58261ca2d5070e8705ef29fd2f54bbdec9fd763adfee37850f8112ccf1` |

Не копировались (SHA + путь — в `MANIFEST.json` → `not_copied`): `Amy Winehouse - Back To Black.mp3`, `Amy Winehouse - Back To Black_vocals.mp3`, `cover.jpg`, `stems/{bass,drums,guitar,keys,other}.mp3` (8 файлов).

**Проверка vocals:** SHA `Amy Winehouse - Back To Black_vocals.mp3` = `e972182be7c7506752322a08b993823123e6fa4228d11a96acf661d805f12918` совпадает с `vocalsSha256` F1-записи Back To Black (`raw/f1-contour-AmyWinehouse-BackToBlack.json`: `sha256:e972182b…`, trackId `1797609918058`) → **ДА, match**.

---

## 2. MIDI — NOT_AVAILABLE

- `midi_status = NOT_AVAILABLE`: в папке `C:/Users/nikit/Downloads/Amy Winehouse - Back To Black/` при проверке 18.12 20:12 файлы `*.mid` / `*.midi` / `*Melody*` отсутствуют.
- Поэтому **п. 2 (MIDI-разбор: ноты, PPQ/темп, midi-статистика, offset)** и **п. 3 (сверка с 44 событиями)** **не выполнялись**. `midi = null`, `offset = null`, `compare = null` в JSON.
- Контекст (не сверялось): наши события — `raw/pitchline-bounces-AmyWinehouse-BackToBlack-2026-12-18.json` (SHA `7e15815a…`, counts: 11310/8710/706/299, **44 события / 20 серий**; S13×7 114.1–117.9, S18×7 195.4–200.6, S14×6 122.0–126.1, S7×3 54.0–57.0, S20×3 233.2–233.5).

---

## 3. Скриншоты MorningDaw (4 PNG, 1920×1031) — визуальный просмотр 006

Все — «Clip editor → Коррекция высоты тона», `Amy Winehouse - Back To Black_vocals`, 44100 Гц, **«Нот: 428»**, сетка C2–C5: красный waveform, белая кривая питча + нотные сегменты.

| файл | шкала (такты → время) | покрывает наши события (по окну шкалы) | что видно | SHA-256 |
|---|---|---|---|---|
| `MorningDaw_M6QPs0m1DA.png` | 9–37 · 0:16.000–1:12.000; плейхед такт 21 = 0:40.000 | окно ≈16–72 с → E1–E15 (S1–S10; в т.ч. S7 54.0–57.0) | waveform + питч + ноты, C2–C5 | `454b28f550a3776736282655da02c5b3c5c00feccfa17f503fca92a4c38080e0` |
| `MorningDaw_VIWV6B38fw.png` | 37–65 · 1:12.000–2:08.000 | окно ≈72–128 с → E16–E30, в т.ч. **S13 (114.1–117.9)** и **S14 (122.0–126.1)** | waveform + питч + ноты | `50fc4e59a79606adb6fc0156478adccd4cbb1818f9e70350732442e1a32fbd1a` |
| `MorningDaw_k51fNoTIA6.png` | 65–93 · 2:08.000–3:04.000 | окно ≈128–184 с → E31–E33 (S15 128.4, S16 133.1, S17 182.2) | waveform + питч + ноты; длинные участки | `6933a284d91eb116ecf631b8c8e6983aca3c4fe8840efc2b9b3a4ab5a1263061` |
| `MorningDaw_lt98nXJIXm.png` | 93–117 · 3:04.000–3:52.000 | окно ≈184–240 с → E34–E44, в т.ч. **S18 (195.4–200.6)**, S19 (206.3), **S20 (233.2–233.5 — у правого края)** | waveform + питч + ноты; длинные плато C4/C5 | `52a78c304d106f2886f4089f549ae87c9ed3f23beea8cd100e9994ac4ee25b5d` |

*Покрытие событий указано **по диапазону шкалы** (не сверка с нотами — MIDI нет). `visual_review`: 006 — описания выше; 702_1 / OWNER могут перепроверить (файлы в `morningdaw/AmyWinehouse-BackToBlack/`, SHA в MANIFEST).*

---

## 4. Границы и замечания

- `ref_run = NOT_AVAILABLE`, `ref_kinds = NOT_AVAILABLE`; статус данных — `AUX_VIEW / pseudo_reference`; `OWNER_CONFIRMED` не присваивался; `midi_status = NOT_AVAILABLE` → offset/сравнение не выполнялись; **STOP**.
- `vj_metric_v2.py` / `vj_newtrack_check.py` не изменялись (не запускались).
- `src/` не тронут (porcelain 88), commit/push нет, A/held-out/golden/rev3.4/§4 не трогались.
- Замечание: в UI «Нот: 428» — только как факт скрина (MIDI для сравнения нет).
- **STOP** после отчёта.

— 006 · 2026-12-18 · MORNINGDAW-AUX-04 · AUX_VIEW / OBSERVATION · MIDI NOT_AVAILABLE.
